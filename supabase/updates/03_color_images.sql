-- =====================================================================
-- itsmenina · Photos for each colour
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

-- Which product photos belong to which colour, e.g. {"Black": ["https://…/1.webp"], "Red": ["https://…/2.webp"]}
-- Empty {} = all photos are shown for every colour (the normal behaviour).
alter table public.products add column if not exists color_images jsonb not null default '{}'::jsonb;

notify pgrst, 'reload schema';
