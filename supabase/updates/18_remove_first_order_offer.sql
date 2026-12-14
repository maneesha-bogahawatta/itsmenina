-- =====================================================================
-- 18 · Remove the 10% first-order offer (for now)
--  * Hides the 10% strip on the homepage.
--  * Takes the first-order code off the homepage, the members box,
--    My account and checkout.
--  * Switches off that one coupon code (e.g. WISH10) so it can't be used at
--    checkout either. It is NOT deleted.
-- Sale prices and every other coupon are left exactly as they are.
--
-- To bring it back later: Admin → Coupons → switch the code back to Active,
-- then Admin → Settings → Homepage offer → turn the strip on and type the
-- code in "First-order code". (Or run the UNDO part at the bottom.)
--
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

-- Remember what was there, so the undo can put it back.
create table if not exists public.first_order_offer_backup (
  id int primary key default 1 check (id = 1),
  popup_enabled boolean,
  discount_code text,
  saved_at timestamptz not null default now()
);
alter table public.first_order_offer_backup enable row level security;
drop policy if exists "admin read first order backup" on public.first_order_offer_backup;
create policy "admin read first order backup" on public.first_order_offer_backup for select using (public.is_admin());

insert into public.first_order_offer_backup (id, popup_enabled, discount_code)
  select 1, s.popup_enabled, s.discount_code from public.settings s
   where s.id = 1 and s.discount_code is not null and s.discount_code <> ''
on conflict (id) do nothing;

-- Switch off the first-order coupon code.
update public.coupons c set active = false
  from public.first_order_offer_backup b
 where c.code = upper(regexp_replace(b.discount_code, '\s', '', 'g')) and c.active;

-- Hide the offer on the site.
update public.settings set popup_enabled = false, discount_code = null, updated_at = now() where id = 1;

-- Check: both should be 0.
select
  (select count(*) from public.settings where id = 1 and (popup_enabled or discount_code is not null)) as offer_still_on_site,
  (select count(*) from public.coupons c join public.first_order_offer_backup b
     on c.code = upper(regexp_replace(b.discount_code, '\s', '', 'g')) where c.active) as code_still_active;


-- =====================================================================
-- UNDO (only to bring the 10% offer back exactly as before).
-- Select from "begin;" to "commit;" and Run.
-- =====================================================================
-- begin;
-- update public.coupons c set active = true
--   from public.first_order_offer_backup b
--  where c.code = upper(regexp_replace(b.discount_code, '\s', '', 'g'));
-- update public.settings s
--    set popup_enabled = b.popup_enabled, discount_code = b.discount_code, updated_at = now()
--   from public.first_order_offer_backup b
--  where s.id = 1;
-- delete from public.first_order_offer_backup;
-- commit;
