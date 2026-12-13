-- =====================================================================
-- 14 · First-order discount without an account + codes that work together
--  * "First order only" codes work WITHOUT an account. We check the phone
--    number and email (and the account, if signed in) against earlier orders,
--    so a customer who has ordered before can't use it again.
--  * Every other code needs the customer to be signed in.
--  * "Uses per customer" now counts by phone number, email AND account, so
--    the same person can't reuse a code by changing one of them.
--  * "Can be used with other codes": a customer can add up to 3 such codes on
--    one order. The discounts are ADDED TOGETHER, each worked out on the
--    item total. Example: 10% + 15% on Rs. 10,000 = Rs. 1,000 + Rs. 1,500
--    = Rs. 2,500 off (25%).
-- Rules each code already has: minimum order, maximum discount, total uses,
-- uses per customer, start and expiry. Total uses are checked with the code
-- locked, so two orders at the same second can't both take the last use.
-- Needs updates 01, 04, 08 and 12 first.
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

-- ---------- New coupon options ----------
do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'coupons' and column_name = 'first_order_only') then
    alter table public.coupons add column first_order_only boolean not null default false;
    alter table public.coupons add column combinable boolean not null default false;
    -- First run only: the homepage code becomes the no-account first-order offer.
    update public.coupons c set first_order_only = true, combinable = true
      where c.code = (select upper(regexp_replace(coalesce(s.discount_code, ''), '\s', '', 'g')) from public.settings s where s.id = 1);
  end if;
end $$;

-- ---------- One order can now have more than one code ----------
alter table public.coupon_redemptions drop constraint if exists coupon_redemptions_order_id_key;
create unique index if not exists coupon_redemptions_order_coupon on public.coupon_redemptions (order_id, coupon_id);
-- Who used it, so "uses per customer" also counts by email and account (not just phone).
alter table public.coupon_redemptions add column if not exists email_key text;
alter table public.coupon_redemptions add column if not exists user_id uuid;
update public.coupon_redemptions r set email_key = lower(o.email), user_id = o.user_id
  from public.orders o where o.id = r.order_id and r.email_key is null and r.user_id is null;
create index if not exists coupon_redemptions_email on public.coupon_redemptions (coupon_id, email_key);
create index if not exists coupon_redemptions_user on public.coupon_redemptions (coupon_id, user_id);

-- Every code used on the order: [{id, code, discount}]. discount_code keeps a readable "A + B".
alter table public.orders add column if not exists coupons jsonb not null default '[]'::jsonb;
update public.orders
   set coupons = jsonb_build_array(jsonb_build_object('id', coupon_id, 'code', discount_code, 'discount', discount))
 where coupon_id is not null and coupons = '[]'::jsonb;

-- Fast "has this person ordered before?" checks.
create index if not exists orders_phone_key_idx on public.orders ((right(regexp_replace(phone, '[^0-9]', '', 'g'), 9)));
create index if not exists orders_email_lower_idx on public.orders ((lower(email)));

-- The old trigger refused every coupon for guests. Now place_order decides: first-order codes are fine without an account.
create or replace function public.orders_set_user()
returns trigger language plpgsql set search_path = public as $$
begin
  new.user_id := auth.uid();   -- null for guests; can't be faked from the browser
  return new;
end $$;

-- ---------- Has this customer ordered before? (internal) ----------
create or replace function public._has_ordered_before(p_phone_key text, p_email text, p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from orders o
    where o.status <> 'cancelled'
      and (
        (p_phone_key is not null and length(p_phone_key) >= 9 and right(regexp_replace(o.phone, '[^0-9]', '', 'g'), 9) = p_phone_key)
        or (p_email is not null and lower(o.email) = lower(p_email))
        or (p_user is not null and o.user_id = p_user)
      )
  );
$$;
revoke all on function public._has_ordered_before(text, text, uuid) from public, anon, authenticated;

-- ---------- Check a list of codes together (internal) ----------
-- Returns one row per code. Raises a friendly error if any code can't be used.
create or replace function public._coupons_apply(p_codes text[], p_subtotal numeric, p_phone_key text, p_email text, p_lock boolean)
returns table (id uuid, code text, discount numeric, label text)
language plpgsql security definer set search_path = public as $$
declare
  v_codes text[];
  v_code text;
  c coupons;
  v_d numeric;
  v_left numeric := p_subtotal;
  v_uid uuid := auth.uid();
  v_first boolean;
  v_used int;
begin
  select coalesce(array_agg(x order by ord), '{}') into v_codes from (
    select distinct on (x) x, ord from unnest(p_codes) with ordinality as t(raw, ord),
      lateral (select upper(regexp_replace(coalesce(raw, ''), '\s', '', 'g')) as x) n
    where x <> '' order by x, ord
  ) d;
  if array_length(v_codes, 1) is null then return; end if;
  if array_length(v_codes, 1) > 3 then raise exception 'You can use up to 3 codes on one order'; end if;

  foreach v_code in array v_codes loop
    if p_lock then
      -- Lock the coupon row so two orders can never use the last remaining use at the same time.
      select * into c from coupons where coupons.code = v_code for update;
    else
      select * into c from coupons where coupons.code = v_code;
    end if;
    if not found then raise exception 'The code % is not valid', v_code; end if;
    if array_length(v_codes, 1) > 1 and not c.combinable then
      raise exception 'The code % can''t be used with other codes', v_code;
    end if;
    if not c.first_order_only and v_uid is null then
      raise exception 'Please sign in to use the code %', v_code;
    end if;
    -- Uses per customer: the same phone number, email or account counts as the same customer.
    select count(*) into v_used from coupon_redemptions r
      where r.coupon_id = c.id
        and ((p_phone_key is not null and length(p_phone_key) >= 9 and r.phone_key = p_phone_key)
          or (p_email is not null and r.email_key = lower(p_email))
          or (v_uid is not null and r.user_id = v_uid));
    if v_used >= c.per_customer_limit then
      raise exception 'You have already used the code %', v_code;
    end if;
    if c.first_order_only then
      v_first := not public._has_ordered_before(p_phone_key, p_email, v_uid);
      if not v_first then
        raise exception 'The code % is for first orders only. It looks like you have ordered with us before', v_code;
      end if;
    end if;
    begin
      v_d := public._coupon_discount(c, p_subtotal, p_phone_key);
    exception when raise_exception then
      raise exception '% (%)', sqlerrm, v_code;
    end;
    v_d := least(v_d, v_left);           -- added together, never more than the item total
    v_left := v_left - v_d;
    id := c.id; code := c.code; discount := v_d;
    label := case when c.kind = 'percent' then trim(to_char(c.value, 'FM990.##')) || '% off'
                  else 'Rs. ' || to_char(c.value, 'FM999,999,990') || ' off' end
             || case when c.first_order_only then ' · first order' else '' end;
    return next;
  end loop;
end $$;
revoke all on function public._coupons_apply(text[], numeric, text, text, boolean) from public, anon, authenticated;

create or replace function public._items_subtotal(p_items jsonb)
returns numeric language plpgsql stable security definer set search_path = public as $$
declare v_sub numeric := 0; it jsonb; pr record;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then raise exception 'Your cart is empty'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    select price into pr from products where products.id = (it->>'product_id')::uuid and is_published;
    if found then v_sub := v_sub + pr.price * greatest(1, least(50, coalesce((it->>'qty')::int, 1))); end if;
  end loop;
  return v_sub;
end $$;
revoke all on function public._items_subtotal(jsonb) from public, anon, authenticated;

-- ---------- Preview at checkout (does not use up the codes) ----------
create or replace function public.check_coupons(p_codes text[], p_items jsonb, p_phone text default null, p_email text default null)
returns table (code text, discount numeric, label text, combinable boolean, first_order_only boolean)
language plpgsql security definer set search_path = public as $$
declare
  v_key text := nullif(right(regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g'), 9), '');
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
begin
  if v_key is not null and length(v_key) < 9 then v_key := null; end if;
  return query
    select a.code, a.discount, a.label, c.combinable, c.first_order_only
    from public._coupons_apply(p_codes, public._items_subtotal(p_items), v_key, v_email, false) a
    join coupons c on c.id = a.id;
end $$;
revoke all on function public.check_coupons(text[], jsonb, text, text) from public;
grant execute on function public.check_coupons(text[], jsonb, text, text) to anon, authenticated;

-- The old one-code check, kept for older pages: now also works for guests.
create or replace function public.check_coupon(p_code text, p_items jsonb, p_phone text default null)
returns table (code text, discount numeric, subtotal numeric, label text)
language plpgsql security definer set search_path = public as $$
declare v_sub numeric := public._items_subtotal(p_items);
  v_key text := nullif(right(regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g'), 9), '');
begin
  if v_key is not null and length(v_key) < 9 then v_key := null; end if;
  return query select a.code, a.discount, v_sub, a.label from public._coupons_apply(array[p_code], v_sub, v_key, null, false) a;
end $$;
grant execute on function public.check_coupon(text, jsonb, text) to anon, authenticated;

-- ---------- Place order (now with several codes) ----------
drop function if exists public.place_order(text,text,text,text,text,jsonb,text,text,text,text);
drop function if exists public.place_order(text,text,text,text,text,jsonb,text,text,text,text,text[]);
create or replace function public.place_order(
  p_name text, p_phone text, p_address text, p_city text, p_notes text, p_items jsonb,
  p_coupon text default null, p_payment text default 'cod', p_slip text default null, p_email text default null,
  p_coupons text[] default null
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
  r record;
  v_used jsonb := '[]';
  v_codes text[] := coalesce(p_coupons, '{}') || case when nullif(trim(coalesce(p_coupon, '')), '') is not null then array[p_coupon] else '{}' end;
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

  -- First-order codes: stop two orders with the same phone or email going through at the same moment.
  perform pg_advisory_xact_lock(hashtext('first-order:' || v_key));
  if v_email is not null then perform pg_advisory_xact_lock(hashtext('first-order:' || v_email)); end if;

  for r in select * from public._coupons_apply(v_codes, v_sub, v_key, v_email, true) loop
    v_disc := v_disc + r.discount;
    v_used := v_used || jsonb_build_object('id', r.id, 'code', r.code, 'discount', r.discount);
  end loop;

  v_fee := case when v_set.free_delivery_over is not null and v_sub >= v_set.free_delivery_over then 0
                else coalesce(v_set.delivery_fee, 0) end;

  insert into orders (customer_name, phone, email, address, city, notes, items, subtotal, delivery_fee, discount, total,
                      discount_code, coupon_id, coupons, payment_method, payment_status, payment_slip)
  values (left(trim(p_name),120), left(trim(p_phone),40), v_email, left(p_address,500), left(p_city,80), left(p_notes,1000),
          v_items, v_sub, v_fee, v_disc, v_sub - v_disc + v_fee,
          (select string_agg(e->>'code', ' + ') from jsonb_array_elements(v_used) e),
          (v_used->0->>'id')::uuid, v_used,
          v_pay, case when v_pay = 'bank' then 'checking' else 'unpaid' end, v_slip)
  returning orders.id, orders.order_no, orders.total, orders.delivery_fee, orders.discount into v_order;

  insert into coupon_redemptions (coupon_id, order_id, phone_key, email_key, user_id, discount)
    select (e->>'id')::uuid, v_order.id, v_key, v_email, auth.uid(), (e->>'discount')::numeric from jsonb_array_elements(v_used) e;
  update coupons set used_count = used_count + 1 where id in (select (e->>'id')::uuid from jsonb_array_elements(v_used) e);

  return query select v_order.order_no, v_order.total, v_order.delivery_fee, v_order.discount;
end $$;
revoke all on function public.place_order(text,text,text,text,text,jsonb,text,text,text,text,text[]) from public;
grant execute on function public.place_order(text,text,text,text,text,jsonb,text,text,text,text,text[]) to anon, authenticated;

-- ---------- Cancelling an order gives every code's use back (and takes it again if un-cancelled) ----------
create or replace function public.orders_coupon_release() returns trigger
language plpgsql security definer set search_path = public as $$
declare e jsonb; n int;
begin
  if new.status is not distinct from old.status then return new; end if;
  if new.status = 'cancelled' then
    for e in select * from jsonb_array_elements(coalesce(new.coupons, '[]'::jsonb)) loop
      delete from coupon_redemptions where order_id = new.id and coupon_id = (e->>'id')::uuid;
      get diagnostics n = row_count;
      if n > 0 then update coupons set used_count = greatest(0, used_count - 1) where id = (e->>'id')::uuid; end if;
    end loop;
  elsif old.status = 'cancelled' then
    for e in select * from jsonb_array_elements(coalesce(new.coupons, '[]'::jsonb)) loop
      insert into coupon_redemptions (coupon_id, order_id, phone_key, email_key, user_id, discount)
        select (e->>'id')::uuid, new.id, right(regexp_replace(new.phone, '[^0-9]', '', 'g'), 9), lower(new.email), new.user_id, coalesce((e->>'discount')::numeric, 0)
        where exists (select 1 from coupons where id = (e->>'id')::uuid)
        on conflict (order_id, coupon_id) do nothing;
      get diagnostics n = row_count;
      if n > 0 then update coupons set used_count = used_count + 1 where id = (e->>'id')::uuid; end if;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists orders_coupon_release on public.orders;
create trigger orders_coupon_release after update of status on public.orders
  for each row execute function public.orders_coupon_release();
revoke all on function public.orders_coupon_release() from public, anon, authenticated;

-- ---------- Homepage wording: no account needed for the 10% ----------
alter table public.settings alter column popup_title set default 'New here? Get 10% off';
alter table public.settings alter column popup_text set default 'Use the code at checkout on your first order. No account needed.';
update public.settings set
  popup_title = 'New here? Get 10% off',
  popup_text = 'Use the code at checkout on your first order. No account needed.'
where id = 1
  and coalesce(popup_title, 'Want 10% off?') = 'Want 10% off?'
  and coalesce(popup_text, '') in ('', 'Create a free account and get 10% off your first order.', 'Sign up and get 10% off your first order.');

-- ---------- Privacy policy: say how first-order codes are checked ----------
update public.pages set
  body = replace(body,
    '| You use a coupon | The code, and a short form of your phone number to stop the same person reusing it |',
    '| You use a coupon | The code, and a short form of your phone number to stop the same person reusing it. For first-order codes we check your phone number and email against earlier orders |'),
  updated_at = now()
where slug = 'privacy' and body not like '%For first-order codes%';

notify pgrst, 'reload schema';
