-- =====================================================================
-- itsmenina · Size guides per product
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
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
