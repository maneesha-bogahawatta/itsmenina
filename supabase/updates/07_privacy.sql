-- =====================================================================
-- itsmenina · Privacy (Sri Lanka Personal Data Protection Act)
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

-- ---------- Policy version (bump it when the policy changes; visitors are asked to agree again) ----------
alter table public.settings add column if not exists privacy_version text not null default '1.0';

-- ---------- New privacy policy page ----------
insert into public.pages (slug, title, body) values ('privacy', 'Privacy policy', '**Version 1.0 · Last updated 6 December 2026**

This policy explains what personal information itsmenina collects, why we collect it, how we keep it safe and what you can ask us to do with it. We follow Sri Lanka''s Personal Data Protection Act, No. 9 of 2022 (as amended).

## Who we are
itsmenina is an online shop owned by S. Peiris, Malabe, Western Province, Sri Lanka. We decide how your information is used (the "controller" under the Act).

- **Privacy contact:** contactnina00@gmail.com
- **Website:** https://itsmenina.vercel.app

## What we collect
We only collect what we need to sell and deliver to you.

| When | What we collect |
|---|---|
| You place an order | Name, phone or WhatsApp number, delivery address, city, order notes, the items you buy |
| You create an account | Email, password (stored scrambled, we can''t see it), name; and if you add them: phone, address, city |
| You sign in with Google | Your name, email and profile picture from Google |
| You join our list or send a message | Email and/or phone, your message |
| You use a coupon | The code, and a short form of your phone number to stop the same person reusing it |
| You browse | Which product order buttons are pressed (no name, phone or device ID). Your cart, wishlist and saved details stay on your own device |

We do not use advertising trackers or analytics cookies. We do not knowingly collect information about children under 16. Kids'' items are bought by parents or guardians.

## Why we use it
- **To take, deliver and support your order.** We need this to complete the sale you ask for.
- **To run your account,** show your orders and fill in checkout for you.
- **To send news about new stock and offers,** only if you said yes. You can stop at any time.
- **To answer your messages** and collaboration requests.
- **To keep the shop safe,** prevent coupon misuse and keep the records the law requires (for example tax records).

We never sell your information.

## Who we share it with
Only with services that help us run the shop, and only what they need:

- **Supabase** (database and sign-in), servers in **Singapore**
- **Vercel** (website hosting), servers around the world
- **WhatsApp / Meta**, when you send your order to us on WhatsApp
- **Google**, only if you choose "Continue with Google"
- **Delivery and courier services**, your name, phone and address to deliver your parcel

Some of these services store data outside Sri Lanka. We choose well-known providers that protect data with encryption and strict access controls, as the Act requires.

## How long we keep it
- **Orders:** 6 years, for accounting and tax. After that we remove your name, phone and address.
- **Messages and newsletter sign-ups:** up to 2 years after your last contact, or until you ask us to delete them.
- **Accounts:** until you delete your account.
- **Order-button counts (no personal data):** 12 months.

## How we protect it
Your information is stored in a secured database that only approved admins can open, using encrypted connections (HTTPS). Customers can only see their own details. If a data breach ever puts your information at risk, we will tell you and the Data Protection Authority as the law requires.

## Your rights
Under the Act you can:

- **See** the information we hold about you
- **Correct** anything that is wrong
- **Delete** your information. You can delete your account yourself in My account
- **Withdraw consent** for news and offers at any time
- **Object** to how we use your information
- **Complain** to the Data Protection Authority of Sri Lanka (www.dpa.gov.lk)

To ask, email **contactnina00@gmail.com** or message us on WhatsApp. If you are signed in, you can also download or delete your data in **My account**. We reply within one month.

## Changes to this policy
If we change this policy we will update the date and version above and ask you to agree again on your next visit.')
on conflict (slug) do update set title = excluded.title, body = excluded.body, updated_at = now();

-- ---------- Consent records ----------
alter table public.profiles add column if not exists policy_version text;
alter table public.profiles add column if not exists policy_accepted_at timestamptz;
alter table public.profiles add column if not exists updates_consent_at timestamptz;
-- News and offers are opt-in (unticked unless the customer says yes).
alter table public.profiles alter column wants_updates set default false;

alter table public.orders add column if not exists privacy_version text;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, email, full_name, wants_updates, updates_consent_at, policy_version, policy_accepted_at)
  values (new.id, new.email,
          coalesce(m ->> 'full_name', m ->> 'name'),
          coalesce((m ->> 'wants_updates')::boolean, false),
          case when coalesce((m ->> 'wants_updates')::boolean, false) then now() end,
          coalesce(m ->> 'policy_version', (select privacy_version from public.settings where id = 1)),
          now())
  on conflict (id) do nothing;
  return new;
end $$;

-- Keep a timestamp of when someone said yes to news (and clear it when they say no).
create or replace function public.profiles_consent_stamp()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.wants_updates is distinct from old.wants_updates then
    new.updates_consent_at := case when new.wants_updates then now() end;
  end if;
  if tg_op = 'UPDATE' and new.policy_version is distinct from old.policy_version then
    new.policy_accepted_at := now();
  end if;
  return new;
end $$;
drop trigger if exists profiles_consent_stamp on public.profiles;
create trigger profiles_consent_stamp before update on public.profiles
  for each row execute function public.profiles_consent_stamp();

-- Every order remembers which policy version applied when it was placed.
create or replace function public.orders_privacy_version()
returns trigger language plpgsql set search_path = public as $$
begin
  new.privacy_version := (select privacy_version from public.settings where id = 1);
  return new;
end $$;
drop trigger if exists orders_privacy_version on public.orders;
create trigger orders_privacy_version before insert on public.orders
  for each row execute function public.orders_privacy_version();

-- ---------- Right to erasure ----------
-- Remove a person: anonymise their orders (kept for accounting), delete their messages, profile and login.
create or replace function public._erase_person(p_user uuid, p_email text)
returns void language plpgsql security definer set search_path = public as $$
declare v_email text := lower(nullif(trim(p_email), ''));
declare v_phones text[];
begin
  select array_agg(distinct right(regexp_replace(phone, '[^0-9]', '', 'g'), 9)) into v_phones
    from (select phone from orders where p_user is not null and user_id = p_user
          union all select phone from profiles where p_user is not null and id = p_user) x
    where coalesce(phone, '') <> '';
  update orders set customer_name = 'Deleted customer', phone = '', address = null, city = null, notes = null, user_id = null
    where (p_user is not null and user_id = p_user);
  delete from leads where (v_email is not null and lower(email) = v_email)
    or (v_phones is not null and right(regexp_replace(coalesce(phone,''), '[^0-9]', '', 'g'), 9) = any(v_phones));
  if p_user is not null then
    delete from auth.users where id = p_user;   -- also deletes the profile
  end if;
end $$;
revoke all on function public._erase_person(uuid, text) from public, anon, authenticated;

-- A customer deletes their own account.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  if public.is_admin() then raise exception 'Admins must be removed from the admin team before deleting their account'; end if;
  perform public._erase_person(auth.uid(), auth.jwt() ->> 'email');
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- An admin deletes a customer's data after a request.
create or replace function public.admin_delete_customer(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_email text;
begin
  if not public.is_admin() then raise exception 'Only admins can do this'; end if;
  select email into v_email from profiles where id = p_user;
  if v_email is not null and exists (select 1 from admins where lower(email) = lower(v_email)) then
    raise exception 'This person is an admin. Remove them from the admin team first.';
  end if;
  perform public._erase_person(p_user, v_email);
end $$;
revoke all on function public.admin_delete_customer(uuid) from public, anon;
grant execute on function public.admin_delete_customer(uuid) to authenticated;

-- ---------- Automatic clean-up (data is not kept longer than needed) ----------
create or replace function public.privacy_cleanup()
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from leads where created_at < now() - interval '2 years';
  delete from order_clicks where created_at < now() - interval '12 months';
  update orders set customer_name = 'Deleted customer', phone = '', address = null, city = null, notes = null
    where created_at < now() - interval '6 years' and customer_name <> 'Deleted customer';
end $$;
revoke all on function public.privacy_cleanup() from public, anon, authenticated;

-- Run it every day at 3 AM Sri Lanka time (21:30 UTC), if the scheduler is available.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule('itsmenina-privacy-cleanup') where exists (select 1 from cron.job where jobname = 'itsmenina-privacy-cleanup');
  perform cron.schedule('itsmenina-privacy-cleanup', '30 21 * * *', 'select public.privacy_cleanup()');
exception when others then
  raise notice 'Daily clean-up not scheduled (%). You can enable pg_cron in Database → Extensions and run this file again.', sqlerrm;
end $$;

notify pgrst, 'reload schema';
