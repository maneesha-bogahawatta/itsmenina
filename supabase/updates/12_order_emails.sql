-- =====================================================================
-- 12 · Order on the website + order emails
--  * Customers give an email at checkout (for their confirmation and replies).
--  * Admins get an email with the full order the moment it is placed.
--  * Admins can email the customer from the order, and every email is kept.
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

-- ---------- Shop setting: email admins about new orders (on/off) ----------
alter table public.settings add column if not exists order_alerts boolean not null default true;

-- ---------- Which admins get the new-order email ----------
alter table public.admins add column if not exists order_emails boolean not null default true;

create or replace function public.set_admin_order_emails(p_email text, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only admins can change this'; end if;
  update admins set order_emails = coalesce(p_on, true) where lower(email) = lower(trim(coalesce(p_email, '')));
end $$;
revoke all on function public.set_admin_order_emails(text, boolean) from public, anon;
grant execute on function public.set_admin_order_emails(text, boolean) to authenticated;

-- ---------- Orders: customer email, and when admins were emailed ----------
alter table public.orders add column if not exists email text;
alter table public.orders add column if not exists admin_emailed_at timestamptz;

-- When a customer is erased for privacy (name becomes "Deleted customer"), their email goes too.
create or replace function public.orders_forget_email() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.customer_name = 'Deleted customer' then new.email := null; end if;
  return new;
end $$;
drop trigger if exists orders_forget_email on public.orders;
create trigger orders_forget_email before update of customer_name on public.orders
  for each row execute function public.orders_forget_email();
update public.orders set email = null where customer_name = 'Deleted customer' and email is not null;

-- ---------- Emails sent to customers from the admin dashboard ----------
create table if not exists public.order_emails (
  id bigint generated always as identity primary key,
  order_id uuid references public.orders(id) on delete cascade,
  to_email text not null,
  subject text not null,
  body text not null,
  sent_by text,                         -- admin's email
  created_at timestamptz not null default now()
);
create index if not exists order_emails_order_idx on public.order_emails(order_id, created_at desc);
alter table public.order_emails enable row level security;
drop policy if exists "admin read order emails" on public.order_emails;
create policy "admin read order emails" on public.order_emails for select using (public.is_admin());
-- Rows are written only by the website's server (secret key), never from a browser.

-- ---------- Place order (now with the customer's email) ----------
drop function if exists public.place_order(text,text,text,text,text,jsonb,text,text,text);
drop function if exists public.place_order(text,text,text,text,text,jsonb,text,text,text,text);
create or replace function public.place_order(
  p_name text, p_phone text, p_address text, p_city text, p_notes text, p_items jsonb,
  p_coupon text default null, p_payment text default 'cod', p_slip text default null, p_email text default null
) returns table (order_no text, total numeric, delivery_fee numeric, discount numeric)
language plpgsql security definer set search_path = public as $$
declare
  v_items jsonb := '[]';
  v_sub numeric := 0;
  v_fee numeric := 0;
  v_disc numeric := 0;
  v_set record;
  it jsonb;
  pr record;
  q int;
  c coupons;
  v_code text := nullif(upper(regexp_replace(coalesce(p_coupon,''), '\s', '', 'g')), '');
  v_key text := right(regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g'), 9);
  v_pay text := lower(coalesce(nullif(trim(p_payment), ''), 'cod'));
  v_slip text := nullif(trim(p_slip), '');
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_order record;
begin
  if coalesce(trim(p_name), '') = '' or length(regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g')) < 9 then
    raise exception 'Please enter your name and a valid phone number';
  end if;
  if v_email is not null and (length(v_email) > 200 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'Please check your email address';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'Your cart is empty';
  end if;

  select * into v_set from settings where id = 1;

  -- Payment checks happen here, so they can't be skipped from the browser.
  if v_pay not in ('cod', 'bank') then raise exception 'Please choose how you want to pay'; end if;
  if v_pay = 'cod' and not coalesce(v_set.cod_enabled, true) then
    raise exception 'Cash on delivery is not available right now. Please pay by bank deposit.';
  end if;
  if v_pay = 'bank' then
    if not coalesce(v_set.bank_enabled, false) then raise exception 'Bank deposit is not available right now'; end if;
    if v_slip is null then raise exception 'Please upload your payment slip'; end if;
    if not exists (select 1 from storage.objects where bucket_id = 'payment-slips' and name = v_slip) then
      raise exception 'We could not find your payment slip. Please upload it again.';
    end if;
    if exists (select 1 from orders where payment_slip = v_slip) then
      raise exception 'This payment slip is already used for another order';
    end if;
  else
    v_slip := null;
  end if;

  for it in select * from jsonb_array_elements(p_items) loop
    select id, name, price, sku into pr from products
      where id = (it->>'product_id')::uuid and is_published;
    if not found then continue; end if;
    q := greatest(1, least(50, coalesce((it->>'qty')::int, 1)));
    v_sub := v_sub + pr.price * q;
    v_items := v_items || jsonb_build_object(
      'product_id', pr.id, 'name', pr.name, 'sku', pr.sku, 'price', pr.price, 'qty', q,
      'size', left(it->>'size', 40), 'color', left(it->>'color', 40));
  end loop;
  if jsonb_array_length(v_items) = 0 then raise exception 'These items are no longer available'; end if;

  if v_code is not null then
    -- Lock the coupon row so two orders can never use the last remaining use at the same time.
    select * into c from coupons where coupons.code = v_code for update;
    if not found then raise exception 'This code is not valid'; end if;
    v_disc := public._coupon_discount(c, v_sub, v_key);
  end if;

  v_fee := case when v_set.free_delivery_over is not null and v_sub >= v_set.free_delivery_over then 0
                else coalesce(v_set.delivery_fee, 0) end;

  insert into orders (customer_name, phone, email, address, city, notes, items, subtotal, delivery_fee, discount, total,
                      discount_code, coupon_id, payment_method, payment_status, payment_slip)
  values (left(trim(p_name),120), left(trim(p_phone),40), v_email, left(p_address,500), left(p_city,80), left(p_notes,1000),
          v_items, v_sub, v_fee, v_disc, v_sub - v_disc + v_fee, case when v_code is not null then c.code end,
          case when v_code is not null then c.id end,
          v_pay, case when v_pay = 'bank' then 'checking' else 'unpaid' end, v_slip)
  returning orders.id, orders.order_no, orders.total, orders.delivery_fee, orders.discount into v_order;

  if v_code is not null then
    insert into coupon_redemptions (coupon_id, order_id, phone_key, discount) values (c.id, v_order.id, v_key, v_disc);
    update coupons set used_count = used_count + 1 where id = c.id;
  end if;

  return query select v_order.order_no, v_order.total, v_order.delivery_fee, v_order.discount;
end $$;
revoke all on function public.place_order(text,text,text,text,text,jsonb,text,text,text,text) from public;
grant execute on function public.place_order(text,text,text,text,text,jsonb,text,text,text,text) to anon, authenticated;

-- ---------- Privacy policy: email is now collected at checkout (version 1.2) ----------
update public.pages set
  body = replace(replace(replace(body,
    '**Version 1.1 · Last updated 6 December 2026**', '**Version 1.2 · Last updated 12 December 2026**'),
    '**Version 1.0 · Last updated 6 December 2026**', '**Version 1.2 · Last updated 12 December 2026**'),
    '| You use a coupon |',
    '| You order on the website | Your email address, to send your order confirmation and answer you about your order |' || chr(10) || '| You use a coupon |'),
  updated_at = now()
where slug = 'privacy' and body not like '%send your order confirmation%' and body like '%| You use a coupon |%';
update public.settings set privacy_version = '1.2'
where id = 1 and coalesce(privacy_version, '1.0') in ('1.0', '1.1')
  and exists (select 1 from public.pages where slug = 'privacy' and body like '%send your order confirmation%');

notify pgrst, 'reload schema';
