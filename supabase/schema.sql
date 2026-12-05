-- =============================================================
--  itsmenina — database setup
--  Paste this whole file into Supabase → SQL Editor → Run.
--  It is safe to run again (it only creates what is missing).
-- =============================================================

-- ---------- Tables ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'itsmenina',
  tagline text default 'Cute finds for Nina fans',
  whatsapp_number text default '94770000000',
  currency text default 'Rs.',
  hero_title text default 'Cute styles, happy smiles',
  hero_subtitle text default 'Sparkly jewellery and fun outfits for girls, plus cool picks for boys. Loved by the Nina stories fam.',
  hero_image_url text,
  announcement text default 'Free island-wide delivery over Rs. 7,500 💖',
  tiktok_url text default 'https://www.tiktok.com/',
  instagram_url text,
  messenger_url text,
  contact_phone text,
  contact_email text,
  address text,
  opening_hours text default 'Every day · 9.00 AM to 8.00 PM (WhatsApp)',
  delivery_fee numeric(12,2) default 400,
  free_delivery_over numeric(12,2) default 7500,
  popup_enabled boolean default true,
  popup_title text default 'Want 10% off? 💖',
  popup_text text default 'Join the itsmenina club and get 10% off your first order.',
  discount_code text default 'WISH10',
  about_text text default 'itsmenina started with the Nina stories on TikTok, and the fam kept asking where to get Nina''s cute looks. So here they are! Fun jewellery, comfy clothes and little treats, picked by Nina and shipped to your door.',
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

-- Places an order. Prices are always taken from the products table, never from the browser.
create or replace function public.place_order(
  p_name text, p_phone text, p_address text, p_city text, p_notes text, p_items jsonb
) returns table (order_no text, total numeric, delivery_fee numeric)
language plpgsql security definer set search_path = public as $$
declare
  v_items jsonb := '[]';
  v_sub numeric := 0;
  v_fee numeric := 0;
  v_set record;
  it jsonb;
  pr record;
  q int;
begin
  if coalesce(trim(p_name), '') = '' or length(regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g')) < 9 then
    raise exception 'Please enter your name and a valid phone number';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'Your bag is empty';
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
  select * into v_set from settings where id = 1;
  v_fee := case when v_set.free_delivery_over is not null and v_sub >= v_set.free_delivery_over then 0
                else coalesce(v_set.delivery_fee, 0) end;
  return query
    insert into orders (customer_name, phone, address, city, notes, items, subtotal, delivery_fee, total)
    values (left(trim(p_name),120), left(trim(p_phone),40), left(p_address,500), left(p_city,80), left(p_notes,1000),
            v_items, v_sub, v_fee, v_sub + v_fee)
    returning orders.order_no, orders.total, orders.delivery_fee;
end $$;

-- Lets a customer check their order with order number + phone.
create or replace function public.track_order(p_order_no text, p_phone text)
returns table (order_no text, status text, items jsonb, total numeric, created_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select o.order_no, o.status, o.items, o.total, o.created_at, o.updated_at
  from orders o
  where upper(o.order_no) = upper(trim(p_order_no))
    and right(regexp_replace(o.phone, '[^0-9]', '', 'g'), 9) = right(regexp_replace(p_phone, '[^0-9]', '', 'g'), 9)
  limit 1;
$$;

grant execute on function public.place_order(text,text,text,text,text,jsonb) to anon, authenticated;
grant execute on function public.track_order(text,text) to anon, authenticated;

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
Add items to your bag and tap "Send order on WhatsApp". We confirm everything in the chat.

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
  ('Girls'' Clothes','girls-clothes', 'girls',    'Soft, comfy and dreamy outfits',      2),
  ('Accessories',   'accessories',   'everyone', 'Clips, bags and little extras',       3),
  ('Boys'' Corner', 'boys-corner',   'boys',     'Cool, calm picks for the boys',       4),
  ('Little Ones',   'little-ones',   'kids',     'Tiny outfits and soft toys',          5)
on conflict (slug) do nothing;

-- ---------- IMPORTANT: make yourself the admin ----------
-- Replace the email below with the email you will log in with, then run this line.
-- insert into public.admins (email) values ('you@example.com') on conflict do nothing;
