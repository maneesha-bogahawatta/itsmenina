-- =====================================================================
-- itsmenina · Coupon codes
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

-- ---------- Tables ----------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  kind text not null default 'percent' check (kind in ('percent','fixed')),
  value numeric(12,2) not null check (value > 0),
  max_discount numeric(12,2) check (max_discount is null or max_discount > 0),  -- cap for % coupons
  min_order numeric(12,2) not null default 0 check (min_order >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit int check (usage_limit is null or usage_limit > 0),          -- total uses, null = unlimited
  per_customer_limit int not null default 1 check (per_customer_limit > 0), -- uses per phone number
  used_count int not null default 0,
  active boolean not null default true,
  note text,
  created_at timestamptz default now(),
  constraint coupon_percent_max check (kind <> 'percent' or value <= 100),
  constraint coupon_code_format check (code ~ '^[A-Z0-9_-]{3,30}$')
);
create unique index if not exists coupons_code_key on public.coupons (code);

create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons(id) on delete cascade,
  order_id uuid not null unique references public.orders(id) on delete cascade, -- one coupon per order
  phone_key text not null,
  discount numeric(12,2) not null default 0,
  created_at timestamptz default now()
);
create index if not exists coupon_redemptions_lookup on public.coupon_redemptions (coupon_id, phone_key);

alter table public.orders add column if not exists discount numeric(12,2) not null default 0;
alter table public.orders add column if not exists coupon_id uuid references public.coupons(id) on delete set null;

-- Only admins can see or change coupons. Customers can never list them.
alter table public.coupons enable row level security;
alter table public.coupon_redemptions enable row level security;
drop policy if exists "admin manage coupons" on public.coupons;
create policy "admin manage coupons" on public.coupons for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin read redemptions" on public.coupon_redemptions;
create policy "admin read redemptions" on public.coupon_redemptions for select using (public.is_admin());

-- Codes are always stored in capitals without spaces.
create or replace function public.coupons_normalise() returns trigger language plpgsql as $$
begin
  new.code := upper(regexp_replace(coalesce(new.code, ''), '\s', '', 'g'));
  return new;
end $$;
drop trigger if exists coupons_normalise on public.coupons;
create trigger coupons_normalise before insert or update of code on public.coupons
  for each row execute function public.coupons_normalise();

-- ---------- Shared check (internal) ----------
-- Returns the discount for a coupon, or raises a friendly error.
create or replace function public._coupon_discount(c public.coupons, p_subtotal numeric, p_phone_key text)
returns numeric language plpgsql stable security definer set search_path = public as $$
declare
  v_used int;
  v_discount numeric;
begin
  if not c.active
     or (c.starts_at is not null and now() < c.starts_at) then
    raise exception 'This code is not valid';
  end if;
  if c.expires_at is not null and now() >= c.expires_at then
    raise exception 'This code has expired';
  end if;
  if c.usage_limit is not null and c.used_count >= c.usage_limit then
    raise exception 'This code has reached its usage limit';
  end if;
  if p_phone_key is not null then
    select count(*) into v_used from coupon_redemptions r where r.coupon_id = c.id and r.phone_key = p_phone_key;
    if v_used >= c.per_customer_limit then
      raise exception 'You have already used this code';
    end if;
  end if;
  if p_subtotal < c.min_order then
    raise exception 'Spend at least Rs. % to use this code', to_char(c.min_order, 'FM999,999,990');
  end if;
  v_discount := case when c.kind = 'percent' then round(p_subtotal * c.value / 100, 0) else c.value end;
  if c.max_discount is not null then v_discount := least(v_discount, c.max_discount); end if;
  return greatest(0, least(v_discount, p_subtotal));
end $$;
revoke all on function public._coupon_discount(public.coupons, numeric, text) from public, anon, authenticated;

-- ---------- Preview at checkout (does not use up the code) ----------
create or replace function public.check_coupon(p_code text, p_items jsonb, p_phone text default null)
returns table (code text, discount numeric, subtotal numeric, label text)
language plpgsql stable security definer set search_path = public as $$
declare
  c coupons;
  v_sub numeric := 0;
  it jsonb;
  pr record;
  v_key text := nullif(right(regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g'), 9), '');
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then raise exception 'Your cart is empty'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    select price into pr from products where id = (it->>'product_id')::uuid and is_published;
    if found then v_sub := v_sub + pr.price * greatest(1, least(50, coalesce((it->>'qty')::int, 1))); end if;
  end loop;
  select * into c from coupons where coupons.code = upper(regexp_replace(coalesce(p_code,''), '\s', '', 'g'));
  if not found then raise exception 'This code is not valid'; end if;
  if v_key is not null and length(v_key) < 9 then v_key := null; end if;
  return query select c.code, public._coupon_discount(c, v_sub, v_key), v_sub,
    case when c.kind = 'percent' then trim(to_char(c.value, 'FM990.##')) || '% off' else 'Rs. ' || to_char(c.value, 'FM999,999,990') || ' off' end;
end $$;

-- ---------- Place order (now with an optional coupon) ----------
drop function if exists public.place_order(text,text,text,text,text,jsonb);
create or replace function public.place_order(
  p_name text, p_phone text, p_address text, p_city text, p_notes text, p_items jsonb, p_coupon text default null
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
  v_order record;
begin
  if coalesce(trim(p_name), '') = '' or length(regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g')) < 9 then
    raise exception 'Please enter your name and a valid phone number';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'Your cart is empty';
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

  select * into v_set from settings where id = 1;
  v_fee := case when v_set.free_delivery_over is not null and v_sub >= v_set.free_delivery_over then 0
                else coalesce(v_set.delivery_fee, 0) end;

  insert into orders (customer_name, phone, address, city, notes, items, subtotal, delivery_fee, discount, total, discount_code, coupon_id)
  values (left(trim(p_name),120), left(trim(p_phone),40), left(p_address,500), left(p_city,80), left(p_notes,1000),
          v_items, v_sub, v_fee, v_disc, v_sub - v_disc + v_fee, case when v_code is not null then c.code end,
          case when v_code is not null then c.id end)
  returning orders.id, orders.order_no, orders.total, orders.delivery_fee, orders.discount into v_order;

  if v_code is not null then
    insert into coupon_redemptions (coupon_id, order_id, phone_key, discount) values (c.id, v_order.id, v_key, v_disc);
    update coupons set used_count = used_count + 1 where id = c.id;
  end if;

  return query select v_order.order_no, v_order.total, v_order.delivery_fee, v_order.discount;
end $$;

-- When an admin cancels an order, its coupon use is given back (and taken again if un-cancelled).
create or replace function public.orders_coupon_release() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.coupon_id is null or new.status is not distinct from old.status then return new; end if;
  if new.status = 'cancelled' then
    delete from coupon_redemptions where order_id = new.id;
    if found then update coupons set used_count = greatest(0, used_count - 1) where id = new.coupon_id; end if;
  elsif old.status = 'cancelled' then
    insert into coupon_redemptions (coupon_id, order_id, phone_key, discount)
      values (new.coupon_id, new.id, right(regexp_replace(new.phone, '[^0-9]', '', 'g'), 9), new.discount)
      on conflict (order_id) do nothing;
    if found then update coupons set used_count = used_count + 1 where id = new.coupon_id; end if;
  end if;
  return new;
end $$;
drop trigger if exists orders_coupon_release on public.orders;
create trigger orders_coupon_release after update of status on public.orders
  for each row execute function public.orders_coupon_release();

-- Track order also shows the discount.
drop function if exists public.track_order(text,text);
create or replace function public.track_order(p_order_no text, p_phone text)
returns table (order_no text, status text, items jsonb, total numeric, discount numeric, created_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select o.order_no, o.status, o.items, o.total, o.discount, o.created_at, o.updated_at
  from orders o
  where upper(o.order_no) = upper(trim(p_order_no))
    and right(regexp_replace(o.phone, '[^0-9]', '', 'g'), 9) = right(regexp_replace(p_phone, '[^0-9]', '', 'g'), 9)
  limit 1;
$$;

revoke all on function public.place_order(text,text,text,text,text,jsonb,text) from public;
revoke all on function public.check_coupon(text,jsonb,text) from public;
revoke all on function public.track_order(text,text) from public;
revoke all on function public.orders_coupon_release() from public, anon, authenticated;
grant execute on function public.place_order(text,text,text,text,text,jsonb,text) to anon, authenticated;
grant execute on function public.check_coupon(text,jsonb,text) to anon, authenticated;
grant execute on function public.track_order(text,text) to anon, authenticated;

notify pgrst, 'reload schema';
