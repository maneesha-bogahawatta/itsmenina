-- =====================================================================
-- itsmenina · Customer accounts (sign in with email, Google or Facebook)
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- Shopping and ordering still work without an account.
-- Coupons need a signed-in customer.
-- =====================================================================

-- ---------- Customer profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  address text,
  city text,
  wants_updates boolean not null default true,   -- new stock and offers
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "insert own profile" on public.profiles;
create policy "insert own profile" on public.profiles for insert with check (id = auth.uid());

-- Customers can't change their own email or sign-up date here (email is managed by sign-in).
create or replace function public.profiles_guard()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and not public.is_admin() then
    new.email := old.email;
    new.created_at := old.created_at;
  end if;
  new.full_name := left(nullif(trim(new.full_name), ''), 120);
  new.phone := left(nullif(trim(new.phone), ''), 40);
  new.address := left(new.address, 500);
  new.city := left(new.city, 80);
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.profiles_guard();

-- Make a profile automatically when someone signs up (email, Google or Facebook).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, wants_updates)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
          coalesce((new.raw_user_meta_data ->> 'wants_updates')::boolean, true))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for people who already have a login (e.g. admins).
insert into public.profiles (id, email, full_name)
select id, email, coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name') from auth.users
on conflict (id) do nothing;

-- ---------- Orders belong to the signed-in customer ----------
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;
create index if not exists orders_user_id_idx on public.orders(user_id);

create or replace function public.orders_set_user()
returns trigger language plpgsql set search_path = public as $$
begin
  new.user_id := auth.uid();   -- null for guests; can't be faked from the browser
  if new.coupon_id is not null and new.user_id is null then
    raise exception 'Please sign in to use a coupon';
  end if;
  return new;
end $$;
drop trigger if exists orders_set_user on public.orders;
create trigger orders_set_user before insert on public.orders
  for each row execute function public.orders_set_user();

drop policy if exists "customer read own orders" on public.orders;
create policy "customer read own orders" on public.orders for select using (user_id is not null and user_id = auth.uid());

-- ---------- Coupons need sign-in (preview at checkout) ----------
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
  if auth.uid() is null then raise exception 'Please sign in to use a coupon'; end if;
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
grant execute on function public.check_coupon(text, jsonb, text) to anon, authenticated;

-- ---------- Sign-in buttons shown on the site (turn on after setting up each provider) ----------
alter table public.settings add column if not exists auth_google boolean not null default false;
alter table public.settings add column if not exists auth_facebook boolean not null default false;

notify pgrst, 'reload schema';
