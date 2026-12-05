-- =============================================================
--  itsmenina — database setup
--  Paste this whole file into Supabase → SQL Editor → Run.
--  It is safe to run again (it only creates what is missing).
-- =============================================================

-- ---------- Tables ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'itsmenina',
  tagline text default 'Little treasures, softly made',
  whatsapp_number text default '94770000000',
  currency text default 'Rs.',
  hero_title text default 'Make a wish, little one',
  hero_subtitle text default 'Jewellery, clothes and tiny treasures for the fans of Nina stories.',
  hero_image_url text,
  announcement text default 'Orders are placed on WhatsApp — we reply with love 🌼',
  tiktok_url text default 'https://www.tiktok.com/',
  instagram_url text,
  about_text text default 'itsmenina began as a handful of gentle stories on TikTok. Nina''s world is calm, warm and a little magical, like a dandelion at golden hour. This little shop brings that feeling to things you can wear and keep.',
  updated_at timestamptz default now()
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  audience text not null default 'girls' check (audience in ('girls','boys','everyone')),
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

-- ---------- Starter categories (edit any time in the admin page) ----------
insert into public.categories (name, slug, audience, description, sort_order) values
  ('Jewellery',     'jewellery',     'girls',    'Dainty pieces that catch the light', 1),
  ('Girls'' Clothes','girls-clothes', 'girls',    'Soft, comfy and dreamy outfits',      2),
  ('Accessories',   'accessories',   'everyone', 'Clips, bags and little extras',       3),
  ('Boys'' Corner', 'boys-corner',   'boys',     'Cool, calm picks for the boys',       4)
on conflict (slug) do nothing;

-- ---------- IMPORTANT: make yourself the admin ----------
-- Replace the email below with the email you will log in with, then run this line.
-- insert into public.admins (email) values ('you@example.com') on conflict do nothing;
