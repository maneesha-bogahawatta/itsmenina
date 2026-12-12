-- =====================================================================
-- 10 · Visitor analytics: see who visits, what they look at and where they came from
-- Anonymous: a random visitor number saved in the browser. No names, emails,
-- phone numbers or IP addresses are stored. Admins and bots are not counted.
-- Safe to run more than once. Run it in Supabase → SQL Editor → Run.
-- =====================================================================

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  visitor_id uuid not null,                 -- random number saved in the visitor's browser
  session_id uuid not null,                 -- random number for one visit (one browser tab)
  path text not null,                       -- page, e.g. /product/gold-hoops (no ?query)
  source text not null default 'direct',    -- tiktok, instagram, facebook, whatsapp, google, direct, other…
  referrer text,                            -- website they came from, host name only (e.g. www.tiktok.com)
  utm_source text,
  utm_medium text,
  utm_campaign text,
  device text not null default 'desktop' check (device in ('mobile','tablet','desktop')),
  signed_in boolean not null default false, -- only yes/no, never who
  created_at timestamptz not null default now()
);
create index if not exists page_views_created_idx on public.page_views(created_at desc);
create index if not exists page_views_visitor_idx on public.page_views(visitor_id, created_at desc);
alter table public.page_views enable row level security;
-- Visitors never read or write the table directly. Views come in through track_view().
drop policy if exists "admin page views" on public.page_views;
create policy "admin page views" on public.page_views for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Record one page view ----------
create or replace function public.track_view(
  p_visitor uuid, p_session uuid, p_path text,
  p_source text default 'direct', p_referrer text default null,
  p_utm_source text default null, p_utm_medium text default null, p_utm_campaign text default null,
  p_device text default 'desktop'
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ua text;
  v_path text := left(split_part(split_part(coalesce(p_path, ''), '?', 1), '#', 1), 200);
begin
  if p_visitor is null or p_session is null or v_path !~ '^/' then return; end if;
  if v_path like '/admin%' then return; end if;
  -- Admins browsing their own shop are not counted.
  if public.is_admin() then return; end if;
  -- Bots and link previews (Google, Facebook, WhatsApp previews, test tools) are not counted.
  begin
    v_ua := lower(coalesce(current_setting('request.headers', true)::json ->> 'user-agent', ''));
  exception when others then v_ua := '';
  end;
  if v_ua = '' or v_ua ~ '(bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|uptime|facebookexternalhit|whatsapp/|curl|wget|python|axios|node-fetch|go-http|java/|phantom|selenium|playwright|puppeteer)' then
    return;
  end if;
  -- Spam guard: at most 300 views an hour from one browser.
  if (select count(*) from page_views where visitor_id = p_visitor and created_at > now() - interval '1 hour') >= 300 then
    return;
  end if;

  insert into page_views (visitor_id, session_id, path, source, referrer, utm_source, utm_medium, utm_campaign, device, signed_in)
  values (
    p_visitor, p_session, v_path,
    coalesce(nullif(left(lower(regexp_replace(coalesce(p_source, ''), '[^a-zA-Z0-9_.-]', '', 'g')), 30), ''), 'direct'),
    nullif(left(lower(regexp_replace(coalesce(p_referrer, ''), '[^a-zA-Z0-9.-]', '', 'g')), 100), ''),
    nullif(left(trim(coalesce(p_utm_source, '')), 60), ''),
    nullif(left(trim(coalesce(p_utm_medium, '')), 60), ''),
    nullif(left(trim(coalesce(p_utm_campaign, '')), 80), ''),
    case when p_device in ('mobile','tablet','desktop') then p_device else 'desktop' end,
    auth.uid() is not null
  );
end $$;
revoke all on function public.track_view(uuid, uuid, text, text, text, text, text, text, text) from public;
grant execute on function public.track_view(uuid, uuid, text, text, text, text, text, text, text) to anon, authenticated;

-- ---------- Numbers for the admin Visitors tab ----------
-- Days are counted in Sri Lanka time.
create or replace function public.analytics_summary(p_days int default 7)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_days int := greatest(1, least(coalesce(p_days, 7), 400));
  v_tz text := 'Asia/Colombo';
  v_from timestamptz := date_trunc('day', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo' - make_interval(days => v_days - 1);
  v_prev timestamptz := v_from - make_interval(days => v_days);
  r jsonb;
begin
  if not public.is_admin() then raise exception 'Only admins can see visitor numbers'; end if;

  with v as (select * from page_views where created_at >= v_from),
  pv as (select * from page_views where created_at >= v_prev and created_at < v_from),
  firsts as (
    select visitor_id, min(created_at) as first_at from page_views
    where visitor_id in (select distinct visitor_id from v) group by visitor_id
  )
  select jsonb_build_object(
    'from', v_from,
    'days', v_days,
    'totals', jsonb_build_object(
      'visitors', (select count(distinct visitor_id) from v),
      'views', (select count(*) from v),
      'visits', (select count(distinct session_id) from v),
      'new_visitors', (select count(*) from firsts where first_at >= v_from),
      'signed_in', (select count(distinct visitor_id) from v where signed_in),
      'prev_visitors', (select count(distinct visitor_id) from pv),
      'prev_views', (select count(*) from pv)
    ),
    'live', (select count(distinct visitor_id) from page_views where created_at > now() - interval '5 minutes'),
    'today', jsonb_build_object(
      'visitors', (select count(distinct visitor_id) from v where (created_at at time zone v_tz)::date = (now() at time zone v_tz)::date),
      'views', (select count(*) from v where (created_at at time zone v_tz)::date = (now() at time zone v_tz)::date)
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day::date, 'visitors', coalesce(x.visitors, 0), 'views', coalesce(x.views, 0)) order by d.day)
      from generate_series((v_from at time zone v_tz)::date, (now() at time zone v_tz)::date, interval '1 day') as d(day)
      left join (
        select (created_at at time zone v_tz)::date as day, count(distinct visitor_id) as visitors, count(*) as views
        from v group by 1
      ) x on x.day = d.day::date
    ), '[]'::jsonb),
    'pages', coalesce((
      select jsonb_agg(t) from (
        select path, count(*) as views, count(distinct visitor_id) as visitors
        from v where path not like '/product/%' group by path order by 2 desc, 1 limit 15
      ) t), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(t) from (
        select substr(path, 10) as slug, count(*) as views, count(distinct visitor_id) as visitors
        from v where path like '/product/%' group by 1 order by 2 desc, 1 limit 15
      ) t), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(t) from (
        select source, count(distinct visitor_id) as visitors, count(*) as views
        from v group by source order by 2 desc, 1
      ) t), '[]'::jsonb),
    'referrers', coalesce((
      select jsonb_agg(t) from (
        select referrer, count(distinct visitor_id) as visitors
        from v where referrer is not null group by referrer order by 2 desc, 1 limit 10
      ) t), '[]'::jsonb),
    'campaigns', coalesce((
      select jsonb_agg(t) from (
        select coalesce(utm_campaign, utm_source) as campaign, count(distinct visitor_id) as visitors
        from v where coalesce(utm_campaign, utm_source) is not null group by 1 order by 2 desc, 1 limit 10
      ) t), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(t) from (
        select device, count(distinct visitor_id) as visitors
        from v group by device order by 2 desc
      ) t), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(t) from (
        select created_at, path, source, device, signed_in, left(visitor_id::text, 4) as visitor
        from page_views order by created_at desc limit 40
      ) t), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.analytics_summary(int) from public, anon;
grant execute on function public.analytics_summary(int) to authenticated;

-- ---------- Clean-up: visit counts kept 13 months ----------
create or replace function public.analytics_cleanup()
returns void language sql security definer set search_path = public as $$
  delete from page_views where created_at < now() - interval '13 months';
$$;
revoke all on function public.analytics_cleanup() from public, anon, authenticated;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule('itsmenina-analytics-cleanup') where exists (select 1 from cron.job where jobname = 'itsmenina-analytics-cleanup');
  perform cron.schedule('itsmenina-analytics-cleanup', '50 21 * * *', 'select public.analytics_cleanup()');
exception when others then
  raise notice 'Daily clean-up not scheduled (%). You can enable pg_cron in Database → Extensions and run this file again.', sqlerrm;
end $$;

-- ---------- Privacy policy: explain visit counting (version 1.2) ----------
update public.pages set
  body = replace(replace(replace(replace(body,
    '**Version 1.1 · Last updated 6 December 2026**',
    '**Version 1.2 · Last updated 12 December 2026**'),
    '| You browse | Which product order buttons are pressed (no name, phone or device ID). Your cart, wishlist and saved details stay on your own device |',
    '| You browse | The pages and products you view, the site or app you came from (for example TikTok or Instagram), whether you use a phone or a computer, and which product order buttons are pressed. We link these with a random visitor number saved in your browser, not your name, phone or IP address. Your cart, wishlist and saved details stay on your own device |'),
    'We do not use advertising trackers or analytics cookies.',
    'We do not use advertising trackers or third-party analytics. We count visits ourselves, only to see which products and pages are popular and where our visitors come from. You can clear the visitor number at any time by clearing your browser data.'),
    '- **Order-button counts (no personal data):** 12 months.',
    '- **Order-button counts (no personal data):** 12 months.' || chr(10) || '- **Visit counts (random visitor number, no name or contact details):** 13 months, then deleted.'),
  updated_at = now()
where slug = 'privacy' and body not like '%Visit counts%';
update public.settings set privacy_version = '1.2'
where id = 1 and coalesce(privacy_version, '1.0') in ('1.0', '1.1')
  and exists (select 1 from public.pages where slug = 'privacy' and body like '%Visit counts%');

notify pgrst, 'reload schema';
