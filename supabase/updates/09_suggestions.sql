-- =====================================================================
-- 09 · Suggestions: customers share ideas, ask us to find a dress, upload photos
-- No sign-in needed. Safe to run more than once.
-- =====================================================================

create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  topic text not null default 'idea' check (topic in ('find','idea','question','feedback')),
  message text not null check (length(message) between 3 and 2000),
  name text check (length(name) <= 80),
  contact text check (length(contact) <= 120),        -- phone or email, optional, only if they want a reply
  photos text[] not null default '{}',                 -- paths in the private "suggestion-photos" bucket
  status text not null default 'new' check (status in ('new','seen','done')),
  admin_note text,
  ip_key text,                                         -- shortened, hashed address used only to stop spam
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists suggestions_created_idx on public.suggestions(created_at desc);
alter table public.suggestions enable row level security;
-- Nobody reads or writes directly except admins. Customers send through submit_suggestion().
drop policy if exists "admin suggestions" on public.suggestions;
create policy "admin suggestions" on public.suggestions for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Private photo storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('suggestion-photos', 'suggestion-photos', false, 5242880,
        array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "anyone upload suggestion photo" on storage.objects;
create policy "anyone upload suggestion photo" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'suggestion-photos'
              and name ~ '^s/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|heic|heif)$');
drop policy if exists "admin read suggestion photos" on storage.objects;
create policy "admin read suggestion photos" on storage.objects for select
  using (bucket_id = 'suggestion-photos' and public.is_admin());
drop policy if exists "admin delete suggestion photos" on storage.objects;
create policy "admin delete suggestion photos" on storage.objects for delete
  using (bucket_id = 'suggestion-photos' and public.is_admin());

-- Files waiting to be removed (files can only be deleted through the Storage API;
-- the admin dashboard empties this list when it opens).
create table if not exists public.file_trash (
  bucket text not null,
  path text not null,
  added_at timestamptz not null default now(),
  primary key (bucket, path)
);
alter table public.file_trash enable row level security;
drop policy if exists "admin file trash" on public.file_trash;
create policy "admin file trash" on public.file_trash for all using (public.is_admin()) with check (public.is_admin());

-- When an admin deletes a suggestion, its photos go to the clean-up list.
create or replace function public.suggestions_trash_photos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into file_trash (bucket, path) select 'suggestion-photos', p from unnest(old.photos) p on conflict do nothing;
  return old;
end $$;
drop trigger if exists suggestions_trash_photos on public.suggestions;
create trigger suggestions_trash_photos after delete on public.suggestions
  for each row execute function public.suggestions_trash_photos();
revoke all on function public.suggestions_trash_photos() from public, anon, authenticated;

-- ---------- Send a suggestion ----------
create or replace function public.submit_suggestion(
  p_topic text, p_message text, p_name text default null, p_contact text default null, p_photos text[] default '{}'
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_msg text := trim(coalesce(p_message, ''));
  v_photos text[] := coalesce(p_photos, '{}');
  v_ip text;
  v_key text;
  p text;
begin
  if length(v_msg) < 3 then raise exception 'Please write a few words'; end if;
  if length(v_msg) > 2000 then raise exception 'Please keep it under 2000 characters'; end if;
  if coalesce(p_topic, '') not in ('find','idea','question','feedback') then p_topic := 'idea'; end if;
  if cardinality(v_photos) > 3 then raise exception 'You can add up to 3 photos'; end if;
  foreach p in array v_photos loop
    if not exists (select 1 from storage.objects where bucket_id = 'suggestion-photos' and name = p) then
      raise exception 'A photo did not upload. Please add it again.';
    end if;
    if exists (select 1 from suggestions where p = any(photos)) then raise exception 'A photo did not upload. Please add it again.'; end if;
  end loop;

  -- Spam guard: at most 5 notes per hour from the same connection.
  begin
    v_ip := split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1);
  exception when others then v_ip := '';
  end;
  v_key := case when v_ip <> '' then left(md5(v_ip || 'itsmenina'), 16) end;
  if v_key is not null and (select count(*) from suggestions where ip_key = v_key and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Thanks! You have sent a lot of notes. Please try again in a little while.';
  end if;

  insert into suggestions (topic, message, name, contact, photos, ip_key, user_id)
  values (p_topic, v_msg, nullif(left(trim(coalesce(p_name, '')), 80), ''), nullif(left(trim(coalesce(p_contact, '')), 120), ''),
          v_photos, v_key, auth.uid());
end $$;
revoke all on function public.submit_suggestion(text, text, text, text, text[]) from public;
grant execute on function public.submit_suggestion(text, text, text, text, text[]) to anon, authenticated;

-- ---------- Clean-up: suggestions kept 1 year; unused photos removed after 1 day ----------
create or replace function public.suggestions_cleanup()
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from suggestions where created_at < now() - interval '1 year';   -- trigger queues their photos
  insert into file_trash (bucket, path)
    select 'suggestion-photos', o.name from storage.objects o
    where o.bucket_id = 'suggestion-photos' and o.created_at < now() - interval '1 day'
      and not exists (select 1 from suggestions s where o.name = any(s.photos))
    on conflict do nothing;
end $$;
revoke all on function public.suggestions_cleanup() from public, anon, authenticated;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule('itsmenina-suggestions-cleanup') where exists (select 1 from cron.job where jobname = 'itsmenina-suggestions-cleanup');
  perform cron.schedule('itsmenina-suggestions-cleanup', '40 21 * * *', 'select public.suggestions_cleanup()');
exception when others then
  raise notice 'Daily clean-up not scheduled (%). You can enable pg_cron in Database → Extensions and run this file again.', sqlerrm;
end $$;

-- ---------- Privacy policy: mention suggestions ----------
update public.pages set
  body = replace(replace(body,
    '| You use a coupon |',
    '| You send a suggestion | Your note, any photos you add, and your name and contact only if you give them |' || chr(10) || '| You use a coupon |'),
    '- **Accounts:** until you delete your account.',
    '- **Suggestions and their photos:** 1 year, then deleted.' || chr(10) || '- **Accounts:** until you delete your account.'),
  updated_at = now()
where slug = 'privacy' and body not like '%You send a suggestion%';

notify pgrst, 'reload schema';
