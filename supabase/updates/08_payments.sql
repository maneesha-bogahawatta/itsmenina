-- =====================================================================
-- 08 · Payments: cash on delivery or bank deposit (with payment slip)
-- Safe to run more than once.
-- =====================================================================

-- ---------- Shop settings ----------
alter table public.settings add column if not exists cod_enabled boolean not null default true;
alter table public.settings add column if not exists bank_enabled boolean not null default false;
alter table public.settings add column if not exists bank_name text;
alter table public.settings add column if not exists bank_branch text;
alter table public.settings add column if not exists bank_account_name text;
alter table public.settings add column if not exists bank_account_no text;

-- ---------- Orders ----------
alter table public.orders add column if not exists payment_method text not null default 'cod';
alter table public.orders add column if not exists payment_status text not null default 'unpaid';
alter table public.orders add column if not exists payment_slip text;      -- path in the private "payment-slips" bucket
alter table public.orders add column if not exists paid_at timestamptz;
do $$ begin
  alter table public.orders add constraint orders_payment_method_chk check (payment_method in ('cod','bank'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.orders add constraint orders_payment_status_chk check (payment_status in ('unpaid','checking','paid','problem'));
exception when duplicate_object then null; end $$;
-- A slip can belong to one order only.
create unique index if not exists orders_payment_slip_key on public.orders(payment_slip) where payment_slip is not null;

-- Stamp the date when an order is marked paid.
create or replace function public.orders_paid_stamp() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.payment_status = 'paid' and old.payment_status is distinct from 'paid' then new.paid_at := now();
  elsif new.payment_status <> 'paid' then new.paid_at := null;
  end if;
  return new;
end $$;
drop trigger if exists orders_paid_stamp on public.orders;
create trigger orders_paid_stamp before update of payment_status on public.orders
  for each row execute function public.orders_paid_stamp();

-- ---------- Private storage for payment slips ----------
-- Not public: only admins can open a slip. Customers (and guests) can only upload a new one.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-slips', 'payment-slips', false, 5242880,
        array['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "anyone upload payment slip" on storage.objects;
create policy "anyone upload payment slip" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'payment-slips'
              and name ~ '^slips/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|heic|heif|pdf)$');
drop policy if exists "admin read payment slips" on storage.objects;
create policy "admin read payment slips" on storage.objects for select
  using (bucket_id = 'payment-slips' and public.is_admin());
drop policy if exists "admin delete payment slips" on storage.objects;
create policy "admin delete payment slips" on storage.objects for delete
  using (bucket_id = 'payment-slips' and public.is_admin());

-- Slip files waiting to be removed. Files can only be deleted through the Storage API,
-- so the admin dashboard empties this list each time it opens.
create table if not exists public.slip_trash (
  path text primary key,
  added_at timestamptz not null default now()
);
alter table public.slip_trash enable row level security;
drop policy if exists "admin slip trash" on public.slip_trash;
create policy "admin slip trash" on public.slip_trash for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Place order (now with payment) ----------
drop function if exists public.place_order(text,text,text,text,text,jsonb,text);
drop function if exists public.place_order(text,text,text,text,text,jsonb,text,text,text);
create or replace function public.place_order(
  p_name text, p_phone text, p_address text, p_city text, p_notes text, p_items jsonb,
  p_coupon text default null, p_payment text default 'cod', p_slip text default null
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
  v_order record;
begin
  if coalesce(trim(p_name), '') = '' or length(regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g')) < 9 then
    raise exception 'Please enter your name and a valid phone number';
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

  insert into orders (customer_name, phone, address, city, notes, items, subtotal, delivery_fee, discount, total,
                      discount_code, coupon_id, payment_method, payment_status, payment_slip)
  values (left(trim(p_name),120), left(trim(p_phone),40), left(p_address,500), left(p_city,80), left(p_notes,1000),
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
revoke all on function public.place_order(text,text,text,text,text,jsonb,text,text,text) from public;
grant execute on function public.place_order(text,text,text,text,text,jsonb,text,text,text) to anon, authenticated;

-- ---------- Track order also shows the payment ----------
drop function if exists public.track_order(text,text);
create or replace function public.track_order(p_order_no text, p_phone text)
returns table (order_no text, status text, items jsonb, total numeric, discount numeric, created_at timestamptz,
               updated_at timestamptz, payment_method text, payment_status text)
language sql stable security definer set search_path = public as $$
  select o.order_no, o.status, o.items, o.total, o.discount, o.created_at, o.updated_at, o.payment_method, o.payment_status
  from orders o
  where upper(o.order_no) = upper(trim(p_order_no))
    and right(regexp_replace(o.phone, '[^0-9]', '', 'g'), 9) = right(regexp_replace(p_phone, '[^0-9]', '', 'g'), 9)
  limit 1;
$$;
revoke all on function public.track_order(text,text) from public;
grant execute on function public.track_order(text,text) to anon, authenticated;

-- ---------- Privacy: slips are removed with the person, and after 1 year ----------
create or replace function public._erase_person(p_user uuid, p_email text)
returns void language plpgsql security definer set search_path = public as $$
declare v_email text := lower(nullif(trim(p_email), ''));
declare v_phones text[];
begin
  select array_agg(distinct right(regexp_replace(phone, '[^0-9]', '', 'g'), 9)) into v_phones
    from (select phone from orders where p_user is not null and user_id = p_user
          union all select phone from profiles where p_user is not null and id = p_user) x
    where coalesce(phone, '') <> '';
  insert into slip_trash (path) select payment_slip from orders
    where p_user is not null and user_id = p_user and payment_slip is not null
    on conflict do nothing;
  update orders set customer_name = 'Deleted customer', phone = '', address = null, city = null, notes = null,
                    user_id = null, payment_slip = null
    where (p_user is not null and user_id = p_user);
  delete from leads where (v_email is not null and lower(email) = v_email)
    or (v_phones is not null and right(regexp_replace(coalesce(phone,''), '[^0-9]', '', 'g'), 9) = any(v_phones));
  if p_user is not null then
    delete from auth.users where id = p_user;   -- also deletes the profile
  end if;
end $$;
revoke all on function public._erase_person(uuid, text) from public, anon, authenticated;

create or replace function public.privacy_cleanup()
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from leads where created_at < now() - interval '2 years';
  delete from order_clicks where created_at < now() - interval '12 months';
  -- Payment slips: kept 1 year after the order, then removed.
  insert into slip_trash (path) select payment_slip from orders
    where payment_slip is not null and created_at < now() - interval '1 year' on conflict do nothing;
  update orders set payment_slip = null where payment_slip is not null and created_at < now() - interval '1 year';
  -- Slips uploaded at checkout but never used for an order (left after 1 day).
  insert into slip_trash (path)
    select o.name from storage.objects o
    where o.bucket_id = 'payment-slips' and o.created_at < now() - interval '1 day'
      and not exists (select 1 from orders where payment_slip = o.name)
    on conflict do nothing;
  update orders set customer_name = 'Deleted customer', phone = '', address = null, city = null, notes = null
    where created_at < now() - interval '6 years' and customer_name <> 'Deleted customer';
end $$;
revoke all on function public.privacy_cleanup() from public, anon, authenticated;

-- ---------- Privacy policy: add payment slips (version 1.1) ----------
update public.pages set
  body = replace(replace(replace(body,
    '**Version 1.0 · Last updated 6 December 2026**',
    '**Version 1.1 · Last updated 6 December 2026**'),
    '| You use a coupon |',
    '| You pay by bank deposit | A photo or PDF of your payment slip. Only our admins can see it |' || chr(10) || '| You use a coupon |'),
    '- **Accounts:** until you delete your account.',
    '- **Payment slips:** 1 year after the order, then deleted.' || chr(10) || '- **Accounts:** until you delete your account.'),
  updated_at = now()
where slug = 'privacy' and body not like '%payment slip%';
update public.settings set privacy_version = '1.1'
where id = 1 and coalesce(privacy_version, '1.0') = '1.0'
  and exists (select 1 from public.pages where slug = 'privacy' and body like '%payment slip%');

notify pgrst, 'reload schema';
