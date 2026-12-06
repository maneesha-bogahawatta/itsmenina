-- =====================================================================
-- itsmenina · Google sign-in on your own site (no "supabase.co" on Google's screen)
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- The Client ID is public (Google shows it in the page anyway). Never put the Client SECRET here.
-- =====================================================================
alter table public.settings add column if not exists google_client_id text;
notify pgrst, 'reload schema';
