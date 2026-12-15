-- =============================================================
--  itsmenina — database setup
--  Paste this whole file into Supabase → SQL Editor → Run.
--  It is safe to run again (it only creates what is missing).
-- =============================================================

-- ---------- Tables ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'itsmenina',
  tagline text default 'Jewellery, clothing & accessories',
  whatsapp_number text default '94704884193',
  currency text default 'Rs.',
  hero_title text default 'New season styles',
  hero_subtitle text default 'Jewellery, clothing and accessories for women, men and kids. Delivered island-wide with cash on delivery.',
  hero_image_url text,
  announcement text default 'Free island-wide delivery over Rs. 7,500',
  tiktok_url text default 'https://www.tiktok.com/@nina_0_0_',
  instagram_url text,
  messenger_url text,
  contact_phone text,
  contact_email text,
  address text,
  opening_hours text default 'Every day · 9.00 AM to 8.00 PM (WhatsApp)',
  delivery_fee numeric(12,2) default 400,
  free_delivery_over numeric(12,2) default 7500,
  popup_enabled boolean default true,
  popup_title text default 'Want 10% off?',
  popup_text text default 'Sign up and get 10% off your first order.',
  discount_code text default 'WISH10',
  about_text text default 'It all started with the Nina stories on TikTok. You kept asking where to find the looks, so we opened a shop for them: jewellery, clothing and accessories for women, men and kids, chosen by Nina and delivered island-wide with cash on delivery.',
  updated_at timestamptz default now()
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  audience text not null default 'girls' check (audience in ('girls','boys','kids','everyone')),
  parent_id uuid references public.categories(id) on delete set null,
  description text,
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  price numeric(12,2) not null default 0,
  compare_at_price numeric(12,2),
  category_id uuid references public.categories(id) on delete set null,
  images text[] not null default '{}',
  sizes text[] not null default '{}',
  colors text[] not null default '{}',
  in_stock boolean not null default true,
  featured boolean not null default false,
  is_published boolean not null default true,
  collab_brand text,             -- fill in for brand collaboration products
  sku text,                      -- product code shown on the product page
  stock_qty int,                 -- leave empty if you don't count stock
  details text,                  -- one per line, e.g. "Fabric: Cotton"
  is_new boolean not null default true,
  best_seller boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'newsletter' check (kind in ('newsletter','contact','collab')),
  name text,
  email text,
  phone text,
  message text,
  page text,
  status text not null default 'new' check (status in ('new','contacted','done')),
  created_at timestamptz default now()
);

create table if not exists public.order_clicks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text,
  price numeric(12,2),
  options text,
  page text,
  created_at timestamptz default now()
);

-- Who is allowed into the admin page. Add your email below.
create table if not exists public.admins (
  email text primary key
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------- Security (Row Level Security) ----------
alter table public.settings     enable row level security;
alter table public.categories   enable row level security;
alter table public.products     enable row level security;
alter table public.leads        enable row level security;
alter table public.order_clicks enable row level security;
alter table public.admins       enable row level security;

drop policy if exists "public read settings" on public.settings;
create policy "public read settings" on public.settings for select using (true);
drop policy if exists "admin write settings" on public.settings;
create policy "admin write settings" on public.settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories for select using (true);
drop policy if exists "admin write categories" on public.categories;
create policy "admin write categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read products" on public.products;
create policy "public read products" on public.products for select using (is_published or public.is_admin());
drop policy if exists "admin write products" on public.products;
create policy "admin write products" on public.products for all using (public.is_admin()) with check (public.is_admin());

-- Visitors can leave their details, but only the admin can read them.
drop policy if exists "anyone add lead" on public.leads;
create policy "anyone add lead" on public.leads for insert with check (true);
drop policy if exists "admin manage leads" on public.leads;
create policy "admin manage leads" on public.leads for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone log order click" on public.order_clicks;
create policy "anyone log order click" on public.order_clicks for insert with check (true);
drop policy if exists "admin manage order clicks" on public.order_clicks;
create policy "admin manage order clicks" on public.order_clicks for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin read admins" on public.admins;
create policy "admin read admins" on public.admins for select using (public.is_admin());

-- ---------- Image storage ----------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "public read product images" on storage.objects;
create policy "public read product images" on storage.objects for select using (bucket_id = 'product-images');
drop policy if exists "admin upload product images" on storage.objects;
create policy "admin upload product images" on storage.objects for insert with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admin update product images" on storage.objects;
create policy "admin update product images" on storage.objects for update using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admin delete product images" on storage.objects;
create policy "admin delete product images" on storage.objects for delete using (bucket_id = 'product-images' and public.is_admin());


-- ---------- Home page banners ----------
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text,
  subtitle text,
  image_url text,
  link_url text default '/shop',
  button_text text default 'Shop now',
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz default now()
);

-- ---------- Info pages (size guide, delivery, FAQ...) ----------
create table if not exists public.pages (
  slug text primary key,
  title text not null,
  body text not null default '',
  updated_at timestamptz default now()
);

-- ---------- Orders (sent to WhatsApp, saved here) ----------
create sequence if not exists public.order_no_seq start 1001;
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('NN-' || nextval('public.order_no_seq')),
  customer_name text not null,
  phone text not null,
  address text,
  city text,
  notes text,
  items jsonb not null default '[]',
  subtotal numeric(12,2) not null default 0,
  delivery_fee numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  discount_code text,
  status text not null default 'new' check (status in ('new','confirmed','packed','shipped','delivered','cancelled')),
  admin_note text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.banners enable row level security;
alter table public.pages   enable row level security;
alter table public.orders  enable row level security;

drop policy if exists "public read banners" on public.banners;
create policy "public read banners" on public.banners for select using (active or public.is_admin());
drop policy if exists "admin write banners" on public.banners;
create policy "admin write banners" on public.banners for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read pages" on public.pages;
create policy "public read pages" on public.pages for select using (true);
drop policy if exists "admin write pages" on public.pages;
create policy "admin write pages" on public.pages for all using (public.is_admin()) with check (public.is_admin());

-- Customers never read the orders table directly; they use the two functions below.
drop policy if exists "admin manage orders" on public.orders;
create policy "admin manage orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());

-- place_order, track_order and coupon codes are defined at the end of this file.

insert into public.pages (slug, title, body) values
('size-guide', 'Size guide', 'Not sure about your size? Message us on WhatsApp with your height and usual size and we will help you choose.

## Clothes (inches)
| Size | Bust | Waist | Hip |
|---|---|---|---|
| XS | 32 | 26 | 34 |
| S | 34 | 28 | 36 |
| M | 36 | 30 | 38 |
| L | 38 | 32 | 40 |
| XL | 40 | 34 | 42 |

## Rings
Measure the inside of a ring that fits you. 16 mm = size 6, 17 mm = size 7, 18 mm = size 8.'),
('delivery-returns', 'Delivery & returns', '## Delivery
We deliver island-wide within 2–5 working days. Cash on delivery is available.

## Exchanges
If something is not quite right, message us within 7 days of delivery. Items must be unworn with tags attached. Earrings cannot be exchanged for hygiene reasons.'),
('faq', 'FAQ', '## How do I order?
Add items to your cart and tap "Send order on WhatsApp". We confirm everything in the chat.

## How do I pay?
Cash on delivery or bank transfer. We share details in WhatsApp.

## How can I track my order?
Use the Track Order page with your order number and phone number.'),
('privacy', 'Privacy policy', 'We only use your details to deliver your order and, if you join our list, to send you news. We never sell your information.'),
('terms', 'Terms & conditions', 'Prices and availability can change. An order is confirmed only after we confirm it with you on WhatsApp.')
on conflict (slug) do nothing;

-- ---------- Starter categories (edit any time in the admin page) ----------
insert into public.categories (name, slug, audience, description, sort_order) values
  ('Jewellery',     'jewellery',     'girls',    'Dainty pieces that catch the light', 1),
  ('Women''s Clothing','girls-clothes', 'girls',    'Dresses, tops and everyday outfits',      2),
  ('Accessories',   'accessories',   'everyone', 'Clips, bags and little extras',       3),
  ('Men & Boys', 'boys-corner',   'boys',     'Tees, caps and everyday picks',       4),
  ('Little Ones',   'little-ones',   'kids',     'Tiny outfits and soft toys',          5)
on conflict (slug) do nothing;

-- ---------- IMPORTANT: make yourself the admin ----------
-- Replace the email below with the email you will log in with, then run this line.
-- insert into public.admins (email) values ('you@example.com') on conflict do nothing;

-- =====================================================================
-- Orders and coupon codes (same as supabase/updates/01_coupons.sql)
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

-- =====================================================================
-- Size guides per product (same as supabase/updates/02_size_guides.sql)
-- =====================================================================

-- Which size guide a product shows (the guide's page slug). Empty = no size guide.
alter table public.products add column if not exists size_guide text;

-- Ready-made guides. You can edit or add more in Admin → Info pages.
insert into public.pages (slug, title, body) values
('size-guide-men-shirts', 'Size guide · Men''s shirts', 'Standard Sri Lankan men''s shirt sizes. Measure a shirt that fits you well and compare.

| Size | Collar | Chest | Length | Shoulder | Sleeve (long) |
|---|---|---|---|---|---|
| S | 14.5 | 38 | 28 | 17 | 24 |
| M | 15 | 40 | 29 | 17.5 | 24.5 |
| L | 15.5 | 42 | 30 | 18 | 25 |
| XL | 16 | 44 | 31 | 18.5 | 25.5 |
| XXL | 16.5 | 46 | 32 | 19 | 26 |
| 3XL | 17 | 48 | 32.5 | 19.5 | 26 |

All measurements in inches.

- **Collar:** around the base of the neck, with one finger of room.
- **Chest:** across the chest from armpit to armpit, then double it.
- **Length:** from the top of the shoulder to the bottom hem.

Between two sizes? Pick the bigger one, or message us on WhatsApp and we will help.'),
('size-guide-women', 'Size guide · Women''s clothing', 'Not sure about your size? Message us on WhatsApp with your height and usual size and we will help you choose.

| Size | Bust | Waist | Hip |
|---|---|---|---|
| XS | 32 | 26 | 34 |
| S | 34 | 28 | 36 |
| M | 36 | 30 | 38 |
| L | 38 | 32 | 40 |
| XL | 40 | 34 | 42 |

All measurements in inches.'),
('size-guide-rings', 'Size guide · Rings', 'Measure the inside of a ring that fits you well.

| Size | Inside diameter |
|---|---|
| 5 | 15.7 mm |
| 6 | 16.5 mm |
| 7 | 17.3 mm |
| 8 | 18.1 mm |
| 9 | 18.9 mm |

No ring to measure? Wrap a strip of paper around your finger, mark where it meets, measure the length in mm and send it to us on WhatsApp.')
on conflict (slug) do nothing;

-- Add the men's shirts table to the general size guide page (only if it was never edited for shirts).
update public.pages
set body = body || E'\n\n## Men''s shirts (inches)\n| Size | Collar | Chest | Length | Shoulder |\n|---|---|---|---|---|\n| S | 14.5 | 38 | 28 | 17 |\n| M | 15 | 40 | 29 | 17.5 |\n| L | 15.5 | 42 | 30 | 18 |\n| XL | 16 | 44 | 31 | 18.5 |\n| XXL | 16.5 | 46 | 32 | 19 |\n| 3XL | 17 | 48 | 32.5 | 19.5 |',
    updated_at = now()
where slug = 'size-guide' and body not ilike '%shirt%';

-- Admins can remove extra size guides they created.
drop policy if exists "admin write pages" on public.pages;
create policy "admin write pages" on public.pages for all using (public.is_admin()) with check (public.is_admin());

notify pgrst, 'reload schema';

-- =====================================================================
-- itsmenina · Photos for each colour
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

-- Which product photos belong to which colour, e.g. {"Black": ["https://…/1.webp"], "Red": ["https://…/2.webp"]}
-- Empty {} = all photos are shown for every colour (the normal behaviour).
alter table public.products add column if not exists color_images jsonb not null default '{}'::jsonb;

notify pgrst, 'reload schema';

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

-- =====================================================================
-- itsmenina · Manage admins from the dashboard
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

alter table public.admins add column if not exists added_at timestamptz default now();
alter table public.admins add column if not exists added_by text;
alter table public.admins add column if not exists note text;

-- Add an admin (only admins can do this).
create or replace function public.add_admin(p_email text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v text := lower(trim(coalesce(p_email, '')));
begin
  if not public.is_admin() then raise exception 'Only admins can add admins'; end if;
  if v !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Please enter a valid email'; end if;
  insert into admins (email, added_at, added_by, note)
  values (v, now(), lower(auth.jwt() ->> 'email'), left(nullif(trim(p_note), ''), 120))
  on conflict (email) do update set note = coalesce(excluded.note, admins.note);
end $$;

-- Remove an admin. You can't remove yourself or the last admin, so nobody gets locked out.
create or replace function public.remove_admin(p_email text)
returns void language plpgsql security definer set search_path = public as $$
declare v text := lower(trim(coalesce(p_email, '')));
begin
  if not public.is_admin() then raise exception 'Only admins can remove admins'; end if;
  if v = lower(auth.jwt() ->> 'email') then raise exception 'You can''t remove yourself. Ask another admin to do it.'; end if;
  if (select count(*) from admins) <= 1 then raise exception 'There must be at least one admin'; end if;
  delete from admins where lower(email) = v;
end $$;

revoke all on function public.add_admin(text, text) from public, anon;
revoke all on function public.remove_admin(text) from public, anon;
grant execute on function public.add_admin(text, text) to authenticated;
grant execute on function public.remove_admin(text) to authenticated;

notify pgrst, 'reload schema';

-- =====================================================================
-- itsmenina · Google sign-in on your own site (no "supabase.co" on Google's screen)
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- The Client ID is public (Google shows it in the page anyway). Never put the Client SECRET here.
-- =====================================================================
alter table public.settings add column if not exists google_client_id text;
notify pgrst, 'reload schema';

-- =====================================================================
-- itsmenina · Privacy (Sri Lanka Personal Data Protection Act)
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

-- ---------- Policy version (bump it when the policy changes; visitors are asked to agree again) ----------
alter table public.settings add column if not exists privacy_version text not null default '1.0';

-- ---------- New privacy policy page ----------
insert into public.pages (slug, title, body) values ('privacy', 'Privacy policy', '**Version 1.0 · Last updated 6 December 2026**

This policy explains what personal information itsmenina collects, why we collect it, how we keep it safe and what you can ask us to do with it. We follow Sri Lanka''s Personal Data Protection Act, No. 9 of 2022 (as amended).

## Who we are
itsmenina is an online shop owned by S. Peiris, Malabe, Western Province, Sri Lanka. We decide how your information is used (the "controller" under the Act).

- **Privacy contact:** contactnina00@gmail.com
- **Website:** https://itsmenina.vercel.app

## What we collect
We only collect what we need to sell and deliver to you.

| When | What we collect |
|---|---|
| You place an order | Name, phone or WhatsApp number, delivery address, city, order notes, the items you buy |
| You create an account | Email, password (stored scrambled, we can''t see it), name; and if you add them: phone, address, city |
| You sign in with Google | Your name, email and profile picture from Google |
| You join our list or send a message | Email and/or phone, your message |
| You use a coupon | The code, and a short form of your phone number to stop the same person reusing it |
| You browse | Which product order buttons are pressed (no name, phone or device ID). Your cart, wishlist and saved details stay on your own device |

We do not use advertising trackers or analytics cookies. We do not knowingly collect information about children under 16. Kids'' items are bought by parents or guardians.

## Why we use it
- **To take, deliver and support your order.** We need this to complete the sale you ask for.
- **To run your account,** show your orders and fill in checkout for you.
- **To send news about new stock and offers,** only if you said yes. You can stop at any time.
- **To answer your messages** and collaboration requests.
- **To keep the shop safe,** prevent coupon misuse and keep the records the law requires (for example tax records).

We never sell your information.

## Who we share it with
Only with services that help us run the shop, and only what they need:

- **Supabase** (database and sign-in), servers in **Singapore**
- **Vercel** (website hosting), servers around the world
- **WhatsApp / Meta**, when you send your order to us on WhatsApp
- **Google**, only if you choose "Continue with Google"
- **Delivery and courier services**, your name, phone and address to deliver your parcel

Some of these services store data outside Sri Lanka. We choose well-known providers that protect data with encryption and strict access controls, as the Act requires.

## How long we keep it
- **Orders:** 6 years, for accounting and tax. After that we remove your name, phone and address.
- **Messages and newsletter sign-ups:** up to 2 years after your last contact, or until you ask us to delete them.
- **Accounts:** until you delete your account.
- **Order-button counts (no personal data):** 12 months.

## How we protect it
Your information is stored in a secured database that only approved admins can open, using encrypted connections (HTTPS). Customers can only see their own details. If a data breach ever puts your information at risk, we will tell you and the Data Protection Authority as the law requires.

## Your rights
Under the Act you can:

- **See** the information we hold about you
- **Correct** anything that is wrong
- **Delete** your information. You can delete your account yourself in My account
- **Withdraw consent** for news and offers at any time
- **Object** to how we use your information
- **Complain** to the Data Protection Authority of Sri Lanka (www.dpa.gov.lk)

To ask, email **contactnina00@gmail.com** or message us on WhatsApp. If you are signed in, you can also download or delete your data in **My account**. We reply within one month.

## Changes to this policy
If we change this policy we will update the date and version above and ask you to agree again on your next visit.')
on conflict (slug) do update set title = excluded.title, body = excluded.body, updated_at = now();

-- ---------- Consent records ----------
alter table public.profiles add column if not exists policy_version text;
alter table public.profiles add column if not exists policy_accepted_at timestamptz;
alter table public.profiles add column if not exists updates_consent_at timestamptz;
-- News and offers are opt-in (unticked unless the customer says yes).
alter table public.profiles alter column wants_updates set default false;

alter table public.orders add column if not exists privacy_version text;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, email, full_name, wants_updates, updates_consent_at, policy_version, policy_accepted_at)
  values (new.id, new.email,
          coalesce(m ->> 'full_name', m ->> 'name'),
          coalesce((m ->> 'wants_updates')::boolean, false),
          case when coalesce((m ->> 'wants_updates')::boolean, false) then now() end,
          coalesce(m ->> 'policy_version', (select privacy_version from public.settings where id = 1)),
          now())
  on conflict (id) do nothing;
  return new;
end $$;

-- Keep a timestamp of when someone said yes to news (and clear it when they say no).
create or replace function public.profiles_consent_stamp()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.wants_updates is distinct from old.wants_updates then
    new.updates_consent_at := case when new.wants_updates then now() end;
  end if;
  if tg_op = 'UPDATE' and new.policy_version is distinct from old.policy_version then
    new.policy_accepted_at := now();
  end if;
  return new;
end $$;
drop trigger if exists profiles_consent_stamp on public.profiles;
create trigger profiles_consent_stamp before update on public.profiles
  for each row execute function public.profiles_consent_stamp();

-- Every order remembers which policy version applied when it was placed.
create or replace function public.orders_privacy_version()
returns trigger language plpgsql set search_path = public as $$
begin
  new.privacy_version := (select privacy_version from public.settings where id = 1);
  return new;
end $$;
drop trigger if exists orders_privacy_version on public.orders;
create trigger orders_privacy_version before insert on public.orders
  for each row execute function public.orders_privacy_version();

-- ---------- Right to erasure ----------
-- Remove a person: anonymise their orders (kept for accounting), delete their messages, profile and login.
create or replace function public._erase_person(p_user uuid, p_email text)
returns void language plpgsql security definer set search_path = public as $$
declare v_email text := lower(nullif(trim(p_email), ''));
declare v_phones text[];
begin
  select array_agg(distinct right(regexp_replace(phone, '[^0-9]', '', 'g'), 9)) into v_phones
    from (select phone from orders where p_user is not null and user_id = p_user
          union all select phone from profiles where p_user is not null and id = p_user) x
    where coalesce(phone, '') <> '';
  update orders set customer_name = 'Deleted customer', phone = '', address = null, city = null, notes = null, user_id = null
    where (p_user is not null and user_id = p_user);
  delete from leads where (v_email is not null and lower(email) = v_email)
    or (v_phones is not null and right(regexp_replace(coalesce(phone,''), '[^0-9]', '', 'g'), 9) = any(v_phones));
  if p_user is not null then
    delete from auth.users where id = p_user;   -- also deletes the profile
  end if;
end $$;
revoke all on function public._erase_person(uuid, text) from public, anon, authenticated;

-- A customer deletes their own account.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  if public.is_admin() then raise exception 'Admins must be removed from the admin team before deleting their account'; end if;
  perform public._erase_person(auth.uid(), auth.jwt() ->> 'email');
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- An admin deletes a customer's data after a request.
create or replace function public.admin_delete_customer(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_email text;
begin
  if not public.is_admin() then raise exception 'Only admins can do this'; end if;
  select email into v_email from profiles where id = p_user;
  if v_email is not null and exists (select 1 from admins where lower(email) = lower(v_email)) then
    raise exception 'This person is an admin. Remove them from the admin team first.';
  end if;
  perform public._erase_person(p_user, v_email);
end $$;
revoke all on function public.admin_delete_customer(uuid) from public, anon;
grant execute on function public.admin_delete_customer(uuid) to authenticated;

-- ---------- Automatic clean-up (data is not kept longer than needed) ----------
create or replace function public.privacy_cleanup()
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from leads where created_at < now() - interval '2 years';
  delete from order_clicks where created_at < now() - interval '12 months';
  update orders set customer_name = 'Deleted customer', phone = '', address = null, city = null, notes = null
    where created_at < now() - interval '6 years' and customer_name <> 'Deleted customer';
end $$;
revoke all on function public.privacy_cleanup() from public, anon, authenticated;

-- Run it every day at 3 AM Sri Lanka time (21:30 UTC), if the scheduler is available.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule('itsmenina-privacy-cleanup') where exists (select 1 from cron.job where jobname = 'itsmenina-privacy-cleanup');
  perform cron.schedule('itsmenina-privacy-cleanup', '30 21 * * *', 'select public.privacy_cleanup()');
exception when others then
  raise notice 'Daily clean-up not scheduled (%). You can enable pg_cron in Database → Extensions and run this file again.', sqlerrm;
end $$;

notify pgrst, 'reload schema';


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


-- =====================================================================
-- 09 · Suggestions: customers share ideas, ask us to find a dress, upload photos
-- No sign-in needed. Safe to run more than once.
-- =====================================================================

create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  topic text not null default 'idea' check (topic in ('find','idea','question','feedback')),
  message text not null check (length(message) between 3 and 2000),
  name text check (length(name) <= 80),
  contact text check (length(contact) <= 120),        -- phone or email, optional, only if they want a reply
  photos text[] not null default '{}',                 -- paths in the private "suggestion-photos" bucket
  status text not null default 'new' check (status in ('new','seen','done')),
  admin_note text,
  ip_key text,                                         -- shortened, hashed address used only to stop spam
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists suggestions_created_idx on public.suggestions(created_at desc);
alter table public.suggestions enable row level security;
-- Nobody reads or writes directly except admins. Customers send through submit_suggestion().
drop policy if exists "admin suggestions" on public.suggestions;
create policy "admin suggestions" on public.suggestions for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Private photo storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('suggestion-photos', 'suggestion-photos', false, 5242880,
        array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "anyone upload suggestion photo" on storage.objects;
create policy "anyone upload suggestion photo" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'suggestion-photos'
              and name ~ '^s/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|heic|heif)$');
drop policy if exists "admin read suggestion photos" on storage.objects;
create policy "admin read suggestion photos" on storage.objects for select
  using (bucket_id = 'suggestion-photos' and public.is_admin());
drop policy if exists "admin delete suggestion photos" on storage.objects;
create policy "admin delete suggestion photos" on storage.objects for delete
  using (bucket_id = 'suggestion-photos' and public.is_admin());

-- Files waiting to be removed (files can only be deleted through the Storage API;
-- the admin dashboard empties this list when it opens).
create table if not exists public.file_trash (
  bucket text not null,
  path text not null,
  added_at timestamptz not null default now(),
  primary key (bucket, path)
);
alter table public.file_trash enable row level security;
drop policy if exists "admin file trash" on public.file_trash;
create policy "admin file trash" on public.file_trash for all using (public.is_admin()) with check (public.is_admin());

-- When an admin deletes a suggestion, its photos go to the clean-up list.
create or replace function public.suggestions_trash_photos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into file_trash (bucket, path) select 'suggestion-photos', p from unnest(old.photos) p on conflict do nothing;
  return old;
end $$;
drop trigger if exists suggestions_trash_photos on public.suggestions;
create trigger suggestions_trash_photos after delete on public.suggestions
  for each row execute function public.suggestions_trash_photos();
revoke all on function public.suggestions_trash_photos() from public, anon, authenticated;

-- ---------- Send a suggestion ----------
create or replace function public.submit_suggestion(
  p_topic text, p_message text, p_name text default null, p_contact text default null, p_photos text[] default '{}'
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_msg text := trim(coalesce(p_message, ''));
  v_photos text[] := coalesce(p_photos, '{}');
  v_ip text;
  v_key text;
  p text;
begin
  if length(v_msg) < 3 then raise exception 'Please write a few words'; end if;
  if length(v_msg) > 2000 then raise exception 'Please keep it under 2000 characters'; end if;
  if coalesce(p_topic, '') not in ('find','idea','question','feedback') then p_topic := 'idea'; end if;
  if cardinality(v_photos) > 3 then raise exception 'You can add up to 3 photos'; end if;
  foreach p in array v_photos loop
    if not exists (select 1 from storage.objects where bucket_id = 'suggestion-photos' and name = p) then
      raise exception 'A photo did not upload. Please add it again.';
    end if;
    if exists (select 1 from suggestions where p = any(photos)) then raise exception 'A photo did not upload. Please add it again.'; end if;
  end loop;

  -- Spam guard: at most 5 notes per hour from the same connection.
  begin
    v_ip := split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1);
  exception when others then v_ip := '';
  end;
  v_key := case when v_ip <> '' then left(md5(v_ip || 'itsmenina'), 16) end;
  if v_key is not null and (select count(*) from suggestions where ip_key = v_key and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Thanks! You have sent a lot of notes. Please try again in a little while.';
  end if;

  insert into suggestions (topic, message, name, contact, photos, ip_key, user_id)
  values (p_topic, v_msg, nullif(left(trim(coalesce(p_name, '')), 80), ''), nullif(left(trim(coalesce(p_contact, '')), 120), ''),
          v_photos, v_key, auth.uid());
end $$;
revoke all on function public.submit_suggestion(text, text, text, text, text[]) from public;
grant execute on function public.submit_suggestion(text, text, text, text, text[]) to anon, authenticated;

-- ---------- Clean-up: suggestions kept 1 year; unused photos removed after 1 day ----------
create or replace function public.suggestions_cleanup()
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from suggestions where created_at < now() - interval '1 year';   -- trigger queues their photos
  insert into file_trash (bucket, path)
    select 'suggestion-photos', o.name from storage.objects o
    where o.bucket_id = 'suggestion-photos' and o.created_at < now() - interval '1 day'
      and not exists (select 1 from suggestions s where o.name = any(s.photos))
    on conflict do nothing;
end $$;
revoke all on function public.suggestions_cleanup() from public, anon, authenticated;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule('itsmenina-suggestions-cleanup') where exists (select 1 from cron.job where jobname = 'itsmenina-suggestions-cleanup');
  perform cron.schedule('itsmenina-suggestions-cleanup', '40 21 * * *', 'select public.suggestions_cleanup()');
exception when others then
  raise notice 'Daily clean-up not scheduled (%). You can enable pg_cron in Database → Extensions and run this file again.', sqlerrm;
end $$;

-- ---------- Privacy policy: mention suggestions ----------
update public.pages set
  body = replace(replace(body,
    '| You use a coupon |',
    '| You send a suggestion | Your note, any photos you add, and your name and contact only if you give them |' || chr(10) || '| You use a coupon |'),
    '- **Accounts:** until you delete your account.',
    '- **Suggestions and their photos:** 1 year, then deleted.' || chr(10) || '- **Accounts:** until you delete your account.'),
  updated_at = now()
where slug = 'privacy' and body not like '%You send a suggestion%';

notify pgrst, 'reload schema';

-- =====================================================================
-- 10 · Visitor analytics: see who visits, what they look at and where they came from
-- Anonymous: a random visitor number saved in the browser. No names, emails,
-- phone numbers or IP addresses are stored. Admins and bots are not counted.
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  visitor_id uuid not null,                 -- random number saved in the visitor's browser
  session_id uuid not null,                 -- random number for one visit (one browser tab)
  path text not null,                       -- page, e.g. /product/gold-hoops (no ?query)
  source text not null default 'direct',    -- tiktok, instagram, facebook, whatsapp, google, direct, other…
  referrer text,                            -- website they came from, host name only (e.g. www.tiktok.com)
  utm_source text,
  utm_medium text,
  utm_campaign text,
  device text not null default 'desktop' check (device in ('mobile','tablet','desktop')),
  signed_in boolean not null default false, -- only yes/no, never who
  created_at timestamptz not null default now()
);
create index if not exists page_views_created_idx on public.page_views(created_at desc);
create index if not exists page_views_visitor_idx on public.page_views(visitor_id, created_at desc);
alter table public.page_views enable row level security;
-- Visitors never read or write the table directly. Views come in through track_view().
drop policy if exists "admin page views" on public.page_views;
create policy "admin page views" on public.page_views for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Record one page view ----------
create or replace function public.track_view(
  p_visitor uuid, p_session uuid, p_path text,
  p_source text default 'direct', p_referrer text default null,
  p_utm_source text default null, p_utm_medium text default null, p_utm_campaign text default null,
  p_device text default 'desktop'
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ua text;
  v_path text := left(split_part(split_part(coalesce(p_path, ''), '?', 1), '#', 1), 200);
begin
  if p_visitor is null or p_session is null or v_path !~ '^/' then return; end if;
  if v_path like '/admin%' then return; end if;
  -- Admins browsing their own shop are not counted.
  if public.is_admin() then return; end if;
  -- Bots and link previews (Google, Facebook, WhatsApp previews, test tools) are not counted.
  begin
    v_ua := lower(coalesce(current_setting('request.headers', true)::json ->> 'user-agent', ''));
  exception when others then v_ua := '';
  end;
  if v_ua = '' or v_ua ~ '(bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|uptime|facebookexternalhit|whatsapp/|curl|wget|python|axios|node-fetch|go-http|java/|phantom|selenium|playwright|puppeteer)' then
    return;
  end if;
  -- Spam guard: at most 300 views an hour from one browser.
  if (select count(*) from page_views where visitor_id = p_visitor and created_at > now() - interval '1 hour') >= 300 then
    return;
  end if;

  insert into page_views (visitor_id, session_id, path, source, referrer, utm_source, utm_medium, utm_campaign, device, signed_in)
  values (
    p_visitor, p_session, v_path,
    coalesce(nullif(left(lower(regexp_replace(coalesce(p_source, ''), '[^a-zA-Z0-9_.-]', '', 'g')), 30), ''), 'direct'),
    nullif(left(lower(regexp_replace(coalesce(p_referrer, ''), '[^a-zA-Z0-9.-]', '', 'g')), 100), ''),
    nullif(left(trim(coalesce(p_utm_source, '')), 60), ''),
    nullif(left(trim(coalesce(p_utm_medium, '')), 60), ''),
    nullif(left(trim(coalesce(p_utm_campaign, '')), 80), ''),
    case when p_device in ('mobile','tablet','desktop') then p_device else 'desktop' end,
    auth.uid() is not null
  );
end $$;
revoke all on function public.track_view(uuid, uuid, text, text, text, text, text, text, text) from public;
grant execute on function public.track_view(uuid, uuid, text, text, text, text, text, text, text) to anon, authenticated;

-- ---------- Numbers for the admin Visitors tab ----------
-- Days are counted in Sri Lanka time.
create or replace function public.analytics_summary(p_days int default 7)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_days int := greatest(1, least(coalesce(p_days, 7), 400));
  v_tz text := 'Asia/Colombo';
  v_from timestamptz := date_trunc('day', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo' - make_interval(days => v_days - 1);
  v_prev timestamptz := v_from - make_interval(days => v_days);
  r jsonb;
begin
  if not public.is_admin() then raise exception 'Only admins can see visitor numbers'; end if;

  with v as (select * from page_views where created_at >= v_from),
  pv as (select * from page_views where created_at >= v_prev and created_at < v_from),
  firsts as (
    select visitor_id, min(created_at) as first_at from page_views
    where visitor_id in (select distinct visitor_id from v) group by visitor_id
  )
  select jsonb_build_object(
    'from', v_from,
    'days', v_days,
    'totals', jsonb_build_object(
      'visitors', (select count(distinct visitor_id) from v),
      'views', (select count(*) from v),
      'visits', (select count(distinct session_id) from v),
      'new_visitors', (select count(*) from firsts where first_at >= v_from),
      'signed_in', (select count(distinct visitor_id) from v where signed_in),
      'prev_visitors', (select count(distinct visitor_id) from pv),
      'prev_views', (select count(*) from pv)
    ),
    'live', (select count(distinct visitor_id) from page_views where created_at > now() - interval '5 minutes'),
    'today', jsonb_build_object(
      'visitors', (select count(distinct visitor_id) from v where (created_at at time zone v_tz)::date = (now() at time zone v_tz)::date),
      'views', (select count(*) from v where (created_at at time zone v_tz)::date = (now() at time zone v_tz)::date)
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day::date, 'visitors', coalesce(x.visitors, 0), 'views', coalesce(x.views, 0)) order by d.day)
      from generate_series((v_from at time zone v_tz)::date, (now() at time zone v_tz)::date, interval '1 day') as d(day)
      left join (
        select (created_at at time zone v_tz)::date as day, count(distinct visitor_id) as visitors, count(*) as views
        from v group by 1
      ) x on x.day = d.day::date
    ), '[]'::jsonb),
    'pages', coalesce((
      select jsonb_agg(t) from (
        select path, count(*) as views, count(distinct visitor_id) as visitors
        from v where path not like '/product/%' group by path order by 2 desc, 1 limit 15
      ) t), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(t) from (
        select substr(path, 10) as slug, count(*) as views, count(distinct visitor_id) as visitors
        from v where path like '/product/%' group by 1 order by 2 desc, 1 limit 15
      ) t), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(t) from (
        select source, count(distinct visitor_id) as visitors, count(*) as views
        from v group by source order by 2 desc, 1
      ) t), '[]'::jsonb),
    'referrers', coalesce((
      select jsonb_agg(t) from (
        select referrer, count(distinct visitor_id) as visitors
        from v where referrer is not null group by referrer order by 2 desc, 1 limit 10
      ) t), '[]'::jsonb),
    'campaigns', coalesce((
      select jsonb_agg(t) from (
        select coalesce(utm_campaign, utm_source) as campaign, count(distinct visitor_id) as visitors
        from v where coalesce(utm_campaign, utm_source) is not null group by 1 order by 2 desc, 1 limit 10
      ) t), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(t) from (
        select device, count(distinct visitor_id) as visitors
        from v group by device order by 2 desc
      ) t), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(t) from (
        select created_at, path, source, device, signed_in, left(visitor_id::text, 4) as visitor
        from page_views order by created_at desc limit 40
      ) t), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.analytics_summary(int) from public, anon;
grant execute on function public.analytics_summary(int) to authenticated;

-- ---------- Clean-up: visit counts kept 13 months ----------
create or replace function public.analytics_cleanup()
returns void language sql security definer set search_path = public as $$
  delete from page_views where created_at < now() - interval '13 months';
$$;
revoke all on function public.analytics_cleanup() from public, anon, authenticated;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule('itsmenina-analytics-cleanup') where exists (select 1 from cron.job where jobname = 'itsmenina-analytics-cleanup');
  perform cron.schedule('itsmenina-analytics-cleanup', '50 21 * * *', 'select public.analytics_cleanup()');
exception when others then
  raise notice 'Daily clean-up not scheduled (%). You can enable pg_cron in Database → Extensions and run this file again.', sqlerrm;
end $$;

-- ---------- Privacy policy: explain visit counting (version 1.2) ----------
update public.pages set
  body = replace(replace(replace(replace(body,
    '**Version 1.1 · Last updated 6 December 2026**',
    '**Version 1.2 · Last updated 12 December 2026**'),
    '| You browse | Which product order buttons are pressed (no name, phone or device ID). Your cart, wishlist and saved details stay on your own device |',
    '| You browse | The pages and products you view, the site or app you came from (for example TikTok or Instagram), whether you use a phone or a computer, and which product order buttons are pressed. We link these with a random visitor number saved in your browser, not your name, phone or IP address. Your cart, wishlist and saved details stay on your own device |'),
    'We do not use advertising trackers or analytics cookies.',
    'We do not use advertising trackers or third-party analytics. We count visits ourselves, only to see which products and pages are popular and where our visitors come from. You can clear the visitor number at any time by clearing your browser data.'),
    '- **Order-button counts (no personal data):** 12 months.',
    '- **Order-button counts (no personal data):** 12 months.' || chr(10) || '- **Visit counts (random visitor number, no name or contact details):** 13 months, then deleted.'),
  updated_at = now()
where slug = 'privacy' and body not like '%Visit counts%';
update public.settings set privacy_version = '1.2'
where id = 1 and coalesce(privacy_version, '1.0') in ('1.0', '1.1')
  and exists (select 1 from public.pages where slug = 'privacy' and body like '%Visit counts%');

notify pgrst, 'reload schema';

-- ---------- No more popups (13_no_popups.sql) ----------
update public.pages set
  body = replace(body,
    'ask you to agree again on your next visit.',
    'ask you to agree again when you next create an account or open My account.'),
  updated_at = now()
where slug = 'privacy' and body like '%agree again on your next visit.%';

alter table public.settings alter column popup_text set default 'Create a free account and get 10% off your first order.';
update public.settings set popup_text = 'Create a free account and get 10% off your first order.'
where id = 1 and popup_text = 'Sign up and get 10% off your first order.';

notify pgrst, 'reload schema';

-- ---------- Gift labels and tags (19_gift_labels_and_tags.sql) ----------
alter table public.products add column if not exists gift_for  text[] not null default '{}';
alter table public.products add column if not exists occasions text[] not null default '{}';
alter table public.products add column if not exists tags      text[] not null default '{}';

alter table public.products drop constraint if exists products_gift_for_check;
alter table public.products add constraint products_gift_for_check
  check (gift_for <@ array['her','him','kid','anyone']::text[]);

alter table public.products drop constraint if exists products_occasions_check;
alter table public.products add constraint products_occasions_check
  check (occasions <@ array['birthday','anniversary','thanks','congrats','just-because']::text[]);

alter table public.products drop constraint if exists products_tags_check;
alter table public.products add constraint products_tags_check
  check (cardinality(tags) <= 30);

notify pgrst, 'reload schema';

-- ---------- Gift delivery details (20_gift_delivery.sql) ----------
alter table public.orders   add column if not exists gift_delivery jsonb;
alter table public.settings add column if not exists gift_lead_days int not null default 2;

alter table public.settings drop constraint if exists settings_gift_lead_days_check;
alter table public.settings add constraint settings_gift_lead_days_check check (gift_lead_days between 0 and 30);

-- Quick lookups of upcoming gift deliveries by date.
create index if not exists orders_gift_date_idx on public.orders ((gift_delivery->>'date')) where gift_delivery is not null;

-- The checkout calls this right after place_order. It only works for a fresh
-- order (30 minutes), with the phone number on the order, and only once.
drop function if exists public.save_gift_delivery(text,text,jsonb);
create or replace function public.save_gift_delivery(p_order_no text, p_phone text, p_details jsonb)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  n int;
begin
  if p_details is null or jsonb_typeof(p_details) <> 'object' or length(p_details::text) > 4000 then
    return false;
  end if;
  update orders o
     set gift_delivery = p_details
   where upper(o.order_no) = upper(trim(p_order_no))
     and o.gift_delivery is null
     and o.created_at > now() - interval '30 minutes'
     and coalesce(o.phone, '') <> ''
     and right(regexp_replace(o.phone, '[^0-9]', '', 'g'), 9) = right(regexp_replace(p_phone, '[^0-9]', '', 'g'), 9);
  get diagnostics n = row_count;
  return n > 0;
end;
$$;
revoke all on function public.save_gift_delivery(text,text,jsonb) from public;
grant execute on function public.save_gift_delivery(text,text,jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
