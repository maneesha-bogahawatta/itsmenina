-- =====================================================================
-- 11 · New WhatsApp number: 076 910 5626 (wa.me/94769105626)
-- Updates the saved shop setting and the default for new installs.
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- (Or change it by hand in /admin → Settings → WhatsApp number.)
-- =====================================================================

update public.settings set whatsapp_number = '94769105626', updated_at = now() where id = 1;
alter table public.settings alter column whatsapp_number set default '94769105626';

-- If the old number was also typed in as the contact phone, swap that too.
update public.settings set contact_phone = '076 910 5626'
where id = 1 and regexp_replace(coalesce(contact_phone, ''), '[^0-9]', '', 'g') in ('0704884193', '94704884193', '704884193');
