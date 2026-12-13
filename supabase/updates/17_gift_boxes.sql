-- =====================================================================
-- 17 · Gift box builder + Chocolates and Cute gifts
--  * Two new shop categories: Chocolates and Cute Gifts (for everyone).
--  * Two hidden categories that hold the builder's boxes and wrapping:
--      "Gift boxes"    (slug gift-boxes)
--      "Gift wrapping" (slug gift-wrapping)
--    They never show in the shop, menus or search. Anything you put in them
--    shows up as a choice on the /gift-box page, with its photo and price.
--  * A third hidden category, "Gift packing" (slug gift-packing), holds the
--    packing charge added once to every gift box (packing by hand + the card).
--  * Two starter boxes, two starter wrappings and a Rs. 200 packing charge.
--    Change every name, price and photo in Admin → Gift boxes.
-- No table changes. Safe to run more than once.
-- Run it in Supabase → SQL Editor → New query → paste → Run.
-- =====================================================================

insert into public.categories (name, slug, audience, description, sort_order) values
  ('Chocolates',    'chocolates',    'everyone', 'Sweet little treats for every occasion',           6),
  ('Cute Gifts',    'cute-gifts',    'everyone', 'Soft toys, keepsakes and little surprises',        7),
  ('Gift boxes',    'gift-boxes',    'everyone', 'Boxes for the gift box builder (hidden from the shop)',  98),
  ('Gift wrapping', 'gift-wrapping', 'everyone', 'Wrapping for the gift box builder (hidden from the shop)', 99),
  ('Gift packing',  'gift-packing',  'everyone', 'Packing charge for the gift box builder (hidden from the shop)', 100)
on conflict (slug) do nothing;

insert into public.products (name, slug, description, price, category_id, is_new, is_published, in_stock, sort_order)
select v.name, v.slug, v.description, v.price, c.id, false, true, true, v.sort_order
from (values
  ('Blush Keepsake Box',         'gift-box-blush',  'Soft pink box with a lid. Keeps forever.',   650, 'gift-boxes',    1),
  ('Kraft Classic Box',          'gift-box-kraft',  'Natural kraft box with tissue paper.',       450, 'gift-boxes',    2),
  ('Satin Ribbon Bow',           'gift-wrap-satin', 'A big berry satin bow on top.',              250, 'gift-wrapping', 1),
  ('Gold Ribbon & Dried Flower', 'gift-wrap-gold',  'Golden ribbon with a little dried flower.',  350, 'gift-wrapping', 2),
  ('Gift packing & message card','gift-packing-fee','Packed by hand with tissue paper, and your message written on a card.', 200, 'gift-packing', 1)
) as v(name, slug, description, price, cat_slug, sort_order)
join public.categories c on c.slug = v.cat_slug
on conflict (slug) do nothing;
