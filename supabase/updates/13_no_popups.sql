-- =====================================================================
-- itsmenina · No more popups (privacy notice + 10% off popup removed)
-- Optional, safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- The privacy policy no longer says customers are asked "on your next visit":
-- they now agree when they create an account, and members see changes in My account.
-- =====================================================================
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
