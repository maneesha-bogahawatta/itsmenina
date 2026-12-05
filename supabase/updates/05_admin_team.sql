-- =====================================================================
-- itsmenina · Manage admins from the dashboard
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

alter table public.admins add column if not exists added_at timestamptz default now();
alter table public.admins add column if not exists added_by text;
alter table public.admins add column if not exists note text;

-- Add an admin (only admins can do this).
create or replace function public.add_admin(p_email text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v text := lower(trim(coalesce(p_email, '')));
begin
  if not public.is_admin() then raise exception 'Only admins can add admins'; end if;
  if v !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Please enter a valid email'; end if;
  insert into admins (email, added_at, added_by, note)
  values (v, now(), lower(auth.jwt() ->> 'email'), left(nullif(trim(p_note), ''), 120))
  on conflict (email) do update set note = coalesce(excluded.note, admins.note);
end $$;

-- Remove an admin. You can't remove yourself or the last admin, so nobody gets locked out.
create or replace function public.remove_admin(p_email text)
returns void language plpgsql security definer set search_path = public as $$
declare v text := lower(trim(coalesce(p_email, '')));
begin
  if not public.is_admin() then raise exception 'Only admins can remove admins'; end if;
  if v = lower(auth.jwt() ->> 'email') then raise exception 'You can''t remove yourself. Ask another admin to do it.'; end if;
  if (select count(*) from admins) <= 1 then raise exception 'There must be at least one admin'; end if;
  delete from admins where lower(email) = v;
end $$;

revoke all on function public.add_admin(text, text) from public, anon;
revoke all on function public.remove_admin(text) from public, anon;
grant execute on function public.add_admin(text, text) to authenticated;
grant execute on function public.remove_admin(text) to authenticated;

notify pgrst, 'reload schema';
