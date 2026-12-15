-- =====================================================================
-- 19 · Gift labels and tags for smarter search
--  Adds three lists to every product, edited in Admin → Products:
--   * gift_for   who it's a good gift for: her, him, kid, anyone
--   * occasions  birthday, anniversary, thanks, congrats, just-because
--   * tags       free words, e.g. sweet, office, chocolate lover
--  Search uses them, so "gift for men" finds men's pieces, chocolates and
--  other gifts for him, and one product can show up in many searches and
--  gift collections (/shop?gift=him, /shop?occasion=birthday) while it
--  keeps its one main category.
--  Empty lists mean "automatic": who it's for comes from the category
--  (Women → her, Men → him, Kids → kid, Everyone → anyone), and gift-type
--  categories (chocolates, cute gifts, jewellery…) count for every occasion.
--  So nothing changes for a product until you tick something for it.
-- Safe to run more than once.
-- Run it in Supabase → SQL Editor → New query → paste → Run.
-- =====================================================================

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
