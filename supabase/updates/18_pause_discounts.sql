-- =====================================================================
-- 18 · Pause every discount on the shop (for now)
--  * Products: the "Old price" (the crossed-out price and the Sale / % off
--    labels) is cleared on every product, so nothing shows as on sale and
--    the Offers link and page disappear on their own.
--    CHOOSE BELOW what customers pay from now on:
--      restore_full_price = true  -> the product goes back to its old (full)
--                                    price. Example: was Rs. 5,500, now
--                                    Rs. 4,750 -> it sells for Rs. 5,500.
--      restore_full_price = false -> keeps today's price (Rs. 4,750) and
--                                    only removes the crossed-out Rs. 5,500.
--  * Coupons: every coupon code is switched off (not deleted). Codes typed at
--    checkout are refused with "This code is not valid".
--  * Homepage: the 10% first-order strip is hidden and the first-order code
--    is taken off the homepage, the members box, My account and checkout.
--
-- Nothing is deleted. The discount tools in Admin stay as they are:
--   Admin → Products → "Old price", Admin → Coupons → Active,
--   Admin → Settings → Homepage offer.
-- Everything changed is saved in public.discount_pause_backup, and the
-- UNDO part at the bottom puts it all back exactly as it was.
--
-- Safe to run more than once (the backup keeps the very first values).
-- Run it in Supabase → SQL Editor → New query → paste → Run.
-- =====================================================================

-- ---------- Backup of everything this changes ----------
create table if not exists public.discount_pause_backup (
  kind text not null check (kind in ('product', 'coupon', 'settings')),
  ref_id text not null,
  data jsonb not null,
  saved_at timestamptz not null default now(),
  primary key (kind, ref_id)
);
alter table public.discount_pause_backup enable row level security;
drop policy if exists "admin read discount backup" on public.discount_pause_backup;
create policy "admin read discount backup" on public.discount_pause_backup for select using (public.is_admin());

insert into public.discount_pause_backup (kind, ref_id, data)
  select 'product', p.id::text, jsonb_build_object('price', p.price, 'compare_at_price', p.compare_at_price)
  from public.products p where p.compare_at_price is not null
on conflict (kind, ref_id) do nothing;

insert into public.discount_pause_backup (kind, ref_id, data)
  select 'coupon', c.id::text, jsonb_build_object('active', c.active, 'code', c.code)
  from public.coupons c where c.active
on conflict (kind, ref_id) do nothing;

insert into public.discount_pause_backup (kind, ref_id, data)
  select 'settings', '1', jsonb_build_object('popup_enabled', s.popup_enabled, 'discount_code', s.discount_code)
  from public.settings s where s.id = 1
on conflict (kind, ref_id) do nothing;

-- ---------- Pause the discounts ----------
do $$
declare
  restore_full_price boolean := true;   -- <<< change to false to keep today's (lower) prices
begin
  if restore_full_price then
    update public.products
       set price = compare_at_price, compare_at_price = null, updated_at = now()
     where compare_at_price is not null and compare_at_price > price;
  end if;
  update public.products
     set compare_at_price = null, updated_at = now()
   where compare_at_price is not null;

  update public.coupons set active = false where active;

  update public.settings set popup_enabled = false, discount_code = null, updated_at = now() where id = 1;
end $$;

-- ---------- Check: all three numbers should be 0 ----------
select
  (select count(*) from public.products where compare_at_price is not null) as products_still_on_sale,
  (select count(*) from public.coupons where active)                        as coupons_still_active,
  (select count(*) from public.settings where id = 1 and (popup_enabled or discount_code is not null)) as homepage_offer_still_on;

-- Worth a look: these texts are typed in Admin and may still mention an offer.
-- select announcement, hero_title, hero_subtitle from public.settings where id = 1;
-- select title, subtitle, button_text from public.banners where active;


-- =====================================================================
-- UNDO (only if you want every paused discount back exactly as before).
-- Select from "begin;" to "commit;" and Run.
-- =====================================================================
-- begin;
-- update public.products p
--    set price = (b.data->>'price')::numeric,
--        compare_at_price = (b.data->>'compare_at_price')::numeric,
--        updated_at = now()
--   from public.discount_pause_backup b
--  where b.kind = 'product' and b.ref_id = p.id::text;
-- update public.coupons c set active = true
--   from public.discount_pause_backup b
--  where b.kind = 'coupon' and b.ref_id = c.id::text;
-- update public.settings s
--    set popup_enabled = (b.data->>'popup_enabled')::boolean,
--        discount_code = b.data->>'discount_code',
--        updated_at = now()
--   from public.discount_pause_backup b
--  where b.kind = 'settings' and s.id = 1;
-- delete from public.discount_pause_backup;
-- commit;
