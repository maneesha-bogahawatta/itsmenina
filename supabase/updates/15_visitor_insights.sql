-- =====================================================================
-- 15 · Visitor insights: visitor codes, visit history, searches, add-to-bag,
--      sales funnel, busiest times and links to customer accounts and orders.
-- Needs 10_analytics.sql first. Safe to run more than once.
-- Run it in Supabase → SQL Editor → New query → paste → Run.
--
-- Privacy: still no IP addresses, no third-party trackers. Searches that look like a
-- phone number or email are not saved. A visitor is linked to a customer only when
-- they sign in or place an order. Deleting an account deletes the visit history linked
-- to it. Everything is kept 13 months. The privacy policy is updated to version 1.3.
-- =====================================================================

-- ---------- Visitors: one row per browser, with a short code admins can search ----------
create table if not exists public.visitors (
  id uuid primary key,                       -- the random visitor number saved in the browser
  code text not null unique,                 -- short code shown in admin, e.g. K7Q2MX
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  first_source text,
  user_id uuid references auth.users(id) on delete set null   -- set only when they sign in
);
create index if not exists visitors_user_idx on public.visitors(user_id);
create index if not exists visitors_last_idx on public.visitors(last_seen desc);
alter table public.visitors enable row level security;
drop policy if exists "admin visitors" on public.visitors;
create policy "admin visitors" on public.visitors for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Things visitors do besides opening pages ----------
create table if not exists public.visitor_events (
  id bigint generated always as identity primary key,
  visitor_id uuid not null,
  session_id uuid not null,
  kind text not null check (kind in ('search','search_click','category','add_to_cart','favourite','order')),
  term text,                 -- search words (lower case)
  results int,               -- how many products the search found
  product_id uuid,           -- product added, favourited or clicked
  category text,             -- category slug
  qty int,
  order_no text,
  created_at timestamptz not null default now()
);
create index if not exists visitor_events_created_idx on public.visitor_events(created_at desc);
create index if not exists visitor_events_visitor_idx on public.visitor_events(visitor_id, created_at desc);
create index if not exists visitor_events_session_idx on public.visitor_events(session_id);
create index if not exists page_views_session_idx on public.page_views(session_id);
alter table public.visitor_events enable row level security;
drop policy if exists "admin visitor events" on public.visitor_events;
create policy "admin visitor events" on public.visitor_events for all using (public.is_admin()) with check (public.is_admin());

-- Which visitor placed a website order (only the random number, set right after ordering).
alter table public.orders add column if not exists visitor_id uuid;
create index if not exists orders_visitor_idx on public.orders(visitor_id);

-- ---------- Helpers ----------
create or replace function public._visitor_code()
returns text language plpgsql volatile set search_path = public as $$
declare
  a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- no I, O, 0 or 1, so codes are easy to read out
  c text;
begin
  loop
    c := '';
    for i in 1..6 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists (select 1 from visitors where code = c);
  end loop;
  return c;
end $$;
revoke all on function public._visitor_code() from public, anon, authenticated;

-- true when the request comes from a bot, a link preview or a test tool
create or replace function public._is_bot()
returns boolean language plpgsql stable set search_path = public as $$
declare v_ua text;
begin
  begin
    v_ua := lower(coalesce(current_setting('request.headers', true)::json ->> 'user-agent', ''));
  exception when others then v_ua := '';
  end;
  return v_ua = '' or v_ua ~ '(bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|uptime|facebookexternalhit|whatsapp/|curl|wget|python|axios|node-fetch|go-http|java/|phantom|selenium|playwright|puppeteer)';
end $$;
revoke all on function public._is_bot() from public, anon, authenticated;

create or replace function public._touch_visitor(p_visitor uuid, p_source text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into visitors (id, code, first_seen, last_seen, first_source, user_id)
  values (p_visitor, _visitor_code(), now(), now(), p_source, auth.uid())
  on conflict (id) do update set
    last_seen = now(),
    user_id = coalesce(auth.uid(), visitors.user_id);
end $$;
revoke all on function public._touch_visitor(uuid, text) from public, anon, authenticated;

-- Give every visitor counted before this update a code too.
insert into public.visitors (id, code, first_seen, last_seen, first_source)
select f.visitor_id, public._visitor_code(), f.first_at, f.last_at, f.source
from (
  select distinct on (visitor_id) visitor_id, source,
         min(created_at) over (partition by visitor_id) as first_at,
         max(created_at) over (partition by visitor_id) as last_at
  from public.page_views order by visitor_id, created_at
) f
on conflict (id) do nothing;

-- ---------- Record one page view (same as before, plus the visitor row) ----------
create or replace function public.track_view(
  p_visitor uuid, p_session uuid, p_path text,
  p_source text default 'direct', p_referrer text default null,
  p_utm_source text default null, p_utm_medium text default null, p_utm_campaign text default null,
  p_device text default 'desktop'
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_path text := left(split_part(split_part(coalesce(p_path, ''), '?', 1), '#', 1), 200);
  v_source text := coalesce(nullif(left(lower(regexp_replace(coalesce(p_source, ''), '[^a-zA-Z0-9_.-]', '', 'g')), 30), ''), 'direct');
begin
  if p_visitor is null or p_session is null or v_path !~ '^/' then return; end if;
  if v_path like '/admin%' then return; end if;
  -- Admins browsing their own shop are not counted.
  if public.is_admin() then return; end if;
  -- Bots and link previews (Google, Facebook, WhatsApp previews, test tools) are not counted.
  if public._is_bot() then return; end if;
  -- Spam guard: at most 300 views an hour from one browser.
  if (select count(*) from page_views where visitor_id = p_visitor and created_at > now() - interval '1 hour') >= 300 then
    return;
  end if;

  insert into page_views (visitor_id, session_id, path, source, referrer, utm_source, utm_medium, utm_campaign, device, signed_in)
  values (
    p_visitor, p_session, v_path, v_source,
    nullif(left(lower(regexp_replace(coalesce(p_referrer, ''), '[^a-zA-Z0-9.-]', '', 'g')), 100), ''),
    nullif(left(trim(coalesce(p_utm_source, '')), 60), ''),
    nullif(left(trim(coalesce(p_utm_medium, '')), 60), ''),
    nullif(left(trim(coalesce(p_utm_campaign, '')), 80), ''),
    case when p_device in ('mobile','tablet','desktop') then p_device else 'desktop' end,
    auth.uid() is not null
  );
  perform _touch_visitor(p_visitor, v_source);
end $$;
revoke all on function public.track_view(uuid, uuid, text, text, text, text, text, text, text) from public;
grant execute on function public.track_view(uuid, uuid, text, text, text, text, text, text, text) to anon, authenticated;

-- ---------- Record a search, add-to-bag, favourite or category ----------
create or replace function public.track_event(
  p_visitor uuid, p_session uuid, p_kind text,
  p_term text default null, p_results int default null,
  p_product uuid default null, p_category text default null, p_qty int default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_term text := nullif(left(regexp_replace(lower(trim(coalesce(p_term, ''))), '\s+', ' ', 'g'), 60), '');
begin
  if p_visitor is null or p_session is null then return; end if;
  if p_kind not in ('search','search_click','category','add_to_cart','favourite') then return; end if;
  if public.is_admin() or public._is_bot() then return; end if;
  if (select count(*) from visitor_events where visitor_id = p_visitor and created_at > now() - interval '1 hour') >= 200 then
    return;
  end if;
  if p_kind in ('search', 'search_click') then
    -- Never keep searches that look like a phone number or an email address.
    if v_term is null or length(v_term) < 2 or v_term ~ '@' or v_term ~ '[0-9][0-9 +-]{6,}' then return; end if;
  else
    v_term := null;
  end if;
  if p_kind in ('add_to_cart', 'favourite', 'search_click') and p_product is not null
     and not exists (select 1 from products where id = p_product) then
    return;
  end if;

  insert into visitor_events (visitor_id, session_id, kind, term, results, product_id, category, qty)
  values (
    p_visitor, p_session, p_kind, v_term,
    case when p_kind = 'search' then greatest(0, least(coalesce(p_results, 0), 100000)) end,
    p_product,
    case when p_kind = 'category' then nullif(left(lower(regexp_replace(coalesce(p_category, ''), '[^a-zA-Z0-9_-]', '', 'g')), 80), '') end,
    case when p_kind = 'add_to_cart' then greatest(1, least(coalesce(p_qty, 1), 50)) end
  );
  perform _touch_visitor(p_visitor, null);
end $$;
revoke all on function public.track_event(uuid, uuid, text, text, int, uuid, text, int) from public;
grant execute on function public.track_event(uuid, uuid, text, text, int, uuid, text, int) to anon, authenticated;

-- ---------- Link a just-placed website order to the visitor who placed it ----------
-- The phone number must match and the order must be less than 30 minutes old.
create or replace function public.link_order_visit(p_visitor uuid, p_session uuid, p_order_no text, p_phone text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  o record;
  v_key text := right(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), 9);
begin
  if p_visitor is null or p_session is null or length(v_key) < 9 then return; end if;
  if public.is_admin() or public._is_bot() then return; end if;
  select id, order_no, user_id into o from orders
  where order_no = upper(trim(p_order_no)) and visitor_id is null
    and created_at > now() - interval '30 minutes'
    and right(regexp_replace(phone, '[^0-9]', '', 'g'), 9) = v_key;
  if not found then return; end if;
  update orders set visitor_id = p_visitor where id = o.id;
  insert into visitor_events (visitor_id, session_id, kind, order_no) values (p_visitor, p_session, 'order', o.order_no);
  perform _touch_visitor(p_visitor, null);
  if o.user_id is not null then
    update visitors set user_id = o.user_id where id = p_visitor and user_id is null;
  end if;
end $$;
revoke all on function public.link_order_visit(uuid, uuid, text, text) from public;
grant execute on function public.link_order_visit(uuid, uuid, text, text) to anon, authenticated;

-- ---------- The big report for the admin Visitors page ----------
-- Days and hours are in Sri Lanka time.
create or replace function public.analytics_report(p_days int default 7)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_days int := greatest(1, least(coalesce(p_days, 7), 400));
  v_tz text := 'Asia/Colombo';
  v_from timestamptz := date_trunc('day', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo' - make_interval(days => v_days - 1);
  r jsonb;
begin
  if not public.is_admin() then raise exception 'Only admins can see visitor numbers'; end if;

  with v as (select * from page_views where created_at >= v_from),
  e as (select * from visitor_events where created_at >= v_from),
  -- one row per visit (session)
  s as (
    select session_id,
           (array_agg(visitor_id order by created_at))[1] as visitor_id,
           (array_agg(source order by created_at))[1] as source,
           (array_agg(path order by created_at))[1] as landing,
           (array_agg(device order by created_at))[1] as device,
           min(created_at) as started, max(created_at) as ended, count(*) as views,
           bool_or(path like '/product/%') as saw_product,
           bool_or(path = '/checkout') as saw_checkout
    from v group by session_id
  ),
  -- the visitor's very first visit ever, to tell new from returning
  firsts as (
    select distinct on (visitor_id) visitor_id, session_id as first_session
    from page_views where visitor_id in (select visitor_id from s)
    order by visitor_id, created_at
  ),
  ord as (
    select e.session_id, o.order_no, o.total
    from e join orders o on o.order_no = e.order_no
    where e.kind = 'order' and o.status <> 'cancelled'
  ),
  sx as (
    select s.*,
           (f.first_session = s.session_id) as is_new,
           exists (select 1 from e where e.session_id = s.session_id and e.kind = 'add_to_cart') as carted,
           exists (select 1 from e where e.session_id = s.session_id and e.kind = 'search') as searched,
           coalesce((select sum(total) from ord where ord.session_id = s.session_id), 0) as revenue,
           exists (select 1 from ord where ord.session_id = s.session_id) as ordered
    from s left join firsts f on f.visitor_id = s.visitor_id
  ),
  web_orders as (
    select * from orders where created_at >= v_from and status <> 'cancelled'
  ),
  sold as (
    select (it->>'product_id')::uuid as product_id,
           count(distinct o.id) as orders,
           sum(coalesce((it->>'qty')::int, 1)) as qty,
           sum(coalesce((it->>'qty')::int, 1) * coalesce((it->>'price')::numeric, 0)) as revenue
    from web_orders o, jsonb_array_elements(case when jsonb_typeof(o.items) = 'array' then o.items else '[]'::jsonb end) it
    where (it->>'product_id') ~ '^[0-9a-f-]{36}$'
    group by 1
  ),
  pviews as (
    select p.id as product_id, count(*) as views, count(distinct v.visitor_id) as viewers, count(distinct v.session_id) as visits
    from v join products p on p.slug = substr(v.path, 10)
    where v.path like '/product/%' group by p.id
  ),
  pcart as (
    select product_id, count(distinct session_id) as carts, sum(qty) as cart_qty
    from e where kind = 'add_to_cart' and product_id is not null group by 1
  ),
  pfav as (
    select product_id, count(distinct visitor_id) as favs from e where kind = 'favourite' and product_id is not null group by 1
  ),
  pall as (
    select coalesce(pv.product_id, pc.product_id, sd.product_id, pf.product_id) as product_id,
           coalesce(pv.views, 0) as views, coalesce(pv.viewers, 0) as viewers, coalesce(pv.visits, 0) as visits,
           coalesce(pc.carts, 0) as carts, coalesce(pf.favs, 0) as favs,
           coalesce(sd.orders, 0) as orders, coalesce(sd.qty, 0) as qty, coalesce(sd.revenue, 0) as revenue
    from pviews pv
    full join pcart pc on pc.product_id = pv.product_id
    full join sold sd on sd.product_id = coalesce(pv.product_id, pc.product_id)
    full join pfav pf on pf.product_id = coalesce(pv.product_id, pc.product_id, sd.product_id)
  ),
  srch as (select * from e where kind = 'search')
  select jsonb_build_object(
    'from', v_from,
    'days', v_days,

    'funnel', (select jsonb_build_object(
      'visits', count(*),
      'product', count(*) filter (where saw_product),
      'cart', count(*) filter (where carted),
      'checkout', count(*) filter (where saw_checkout or ordered),
      'ordered', count(*) filter (where ordered),
      'revenue', coalesce(sum(revenue), 0),
      'abandoned', count(*) filter (where carted and not ordered)
    ) from sx),

    'engagement', (select jsonb_build_object(
      'visits', count(*),
      'visitors', count(distinct visitor_id),
      'pages_per_visit', round(coalesce(avg(views), 0), 1),
      'one_page', count(*) filter (where views = 1),
      'avg_minutes', round(coalesce(avg(extract(epoch from (ended - started)) / 60) filter (where views > 1), 0)::numeric, 1),
      'searched', count(*) filter (where searched)
    ) from sx),

    'new_returning', coalesce((
      select jsonb_agg(t order by t.kind) from (
        select case when is_new then 'new' else 'returning' end as kind,
               count(distinct visitor_id) as visitors, count(*) as visits,
               count(*) filter (where carted) as carts, count(*) filter (where ordered) as orders,
               coalesce(sum(revenue), 0) as revenue
        from sx group by 1
      ) t), '[]'::jsonb),

    'by_source', coalesce((
      select jsonb_agg(t order by t.visits desc) from (
        select source, count(distinct visitor_id) as visitors, count(*) as visits,
               count(*) filter (where saw_product) as product, count(*) filter (where carted) as carts,
               count(*) filter (where ordered) as orders, coalesce(sum(revenue), 0) as revenue
        from sx group by source
      ) t), '[]'::jsonb),

    'by_device', coalesce((
      select jsonb_agg(t order by t.visits desc) from (
        select device, count(*) as visits, count(*) filter (where carted) as carts, count(*) filter (where ordered) as orders
        from sx group by device
      ) t), '[]'::jsonb),

    'landing', coalesce((
      select jsonb_agg(t order by t.visits desc) from (
        select landing as path, count(*) as visits, count(*) filter (where views = 1) as left_at_once,
               count(*) filter (where ordered) as orders
        from sx group by landing order by count(*) desc limit 12
      ) t), '[]'::jsonb),

    -- 7 × 24 grid: 1 = Monday … 7 = Sunday
    'hours', coalesce((
      select jsonb_agg(t) from (
        select coalesce(a.dow, b.dow) as dow, coalesce(a.hour, b.hour) as hour,
               coalesce(a.visits, 0) as visits, coalesce(b.orders, 0) as orders
        from (
          select extract(isodow from started at time zone v_tz)::int as dow, extract(hour from started at time zone v_tz)::int as hour, count(*) as visits
          from sx group by 1, 2
        ) a
        full join (
          select extract(isodow from created_at at time zone v_tz)::int as dow, extract(hour from created_at at time zone v_tz)::int as hour, count(*) as orders
          from web_orders group by 1, 2
        ) b on a.dow = b.dow and a.hour = b.hour
      ) t), '[]'::jsonb),

    'searches', jsonb_build_object(
      'total', (select count(*) from srch),
      'people', (select count(distinct visitor_id) from srch),
      'none', (select count(*) from srch where results = 0),
      'top', coalesce((
        select jsonb_agg(t order by t.searches desc, t.term) from (
          select term, count(*) as searches, count(distinct visitor_id) as people,
                 (array_agg(results order by created_at desc))[1] as results,
                 (select count(*) from e c where c.kind = 'search_click' and c.term = srch.term) as clicks,
                 max(created_at) as last_at
          from srch group by term order by count(*) desc, term limit 40
        ) t), '[]'::jsonb),
      'zero', coalesce((
        select jsonb_agg(t order by t.searches desc, t.term) from (
          select term, count(*) as searches, count(distinct visitor_id) as people, max(created_at) as last_at
          from srch where results = 0 group by term order by count(*) desc, term limit 25
        ) t), '[]'::jsonb),
      'clicked', coalesce((
        select jsonb_agg(t order by t.clicks desc) from (
          select term, product_id, count(*) as clicks from e
          where kind = 'search_click' and product_id is not null
          group by term, product_id order by count(*) desc limit 20
        ) t), '[]'::jsonb)
    ),

    'categories', coalesce((
      select jsonb_agg(t order by t.views desc) from (
        select category as slug, count(*) as views, count(distinct visitor_id) as people
        from e where kind = 'category' and category is not null group by category order by count(*) desc limit 20
      ) t), '[]'::jsonb),

    'products', coalesce((
      select jsonb_agg(t) from (
        select * from pall where product_id is not null
        order by views desc, orders desc limit 60
      ) t), '[]'::jsonb),
    'products_sold', coalesce((
      select jsonb_agg(t) from (
        select * from pall where product_id is not null and orders > 0
        order by qty desc, revenue desc limit 20
      ) t), '[]'::jsonb),

    'abandoned_products', coalesce((
      select jsonb_agg(t) from (
        select ev.product_id, count(distinct ev.session_id) as visits
        from e ev join sx on sx.session_id = ev.session_id and not sx.ordered
        where ev.kind = 'add_to_cart' and ev.product_id is not null
        group by ev.product_id order by count(distinct ev.session_id) desc limit 10
      ) t), '[]'::jsonb),

    'orders_total', (select jsonb_build_object('orders', count(*), 'revenue', coalesce(sum(total), 0),
                       'linked', count(*) filter (where visitor_id is not null)) from web_orders),

    'visitors', coalesce((
      select jsonb_agg(t order by t.last_at desc) from (
        select vi.code, vi.first_seen, max(sx.ended) as last_at, count(*) as visits, sum(sx.views) as views,
               (array_agg(sx.source order by sx.started desc))[1] as source,
               (array_agg(sx.device order by sx.started desc))[1] as device,
               bool_or(sx.is_new) as is_new, bool_or(sx.carted) as carted, count(*) filter (where sx.ordered) as orders,
               coalesce(pr.full_name, pr.email, (select o.customer_name from orders o where o.visitor_id = vi.id order by o.created_at desc limit 1)) as name
        from sx join visitors vi on vi.id = sx.visitor_id
        left join profiles pr on pr.id = vi.user_id
        group by vi.id, vi.code, vi.first_seen, pr.full_name, pr.email
        order by max(sx.ended) desc limit 40
      ) t), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(t order by t.created_at desc) from (
        select pv.created_at, pv.path, pv.source, pv.device, pv.signed_in, vi.code
        from page_views pv left join visitors vi on vi.id = pv.visitor_id
        order by pv.created_at desc limit 40
      ) t), '[]'::jsonb),
    'loyal', coalesce((
      select jsonb_agg(t order by t.visits desc, t.last_at desc) from (
        select vi.code, count(*) as visits, sum(sx.views) as views, max(sx.ended) as last_at,
               count(*) filter (where sx.ordered) as orders,
               coalesce(pr.full_name, pr.email, (select o.customer_name from orders o where o.visitor_id = vi.id order by o.created_at desc limit 1)) as name
        from sx join visitors vi on vi.id = sx.visitor_id
        left join profiles pr on pr.id = vi.user_id
        group by vi.id, vi.code, pr.full_name, pr.email
        having count(*) > 1
        order by count(*) desc, max(sx.ended) desc limit 15
      ) t), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.analytics_report(int) from public, anon;
grant execute on function public.analytics_report(int) to authenticated;

-- ---------- Find visitors by code, name, email, phone or order number ----------
create or replace function public.analytics_find_visitors(p_q text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  q text := trim(coalesce(p_q, ''));
  v_code text := upper(regexp_replace(q, '[^a-zA-Z0-9]', '', 'g'));
  v_digits text := right(regexp_replace(q, '[^0-9]', '', 'g'), 9);
  r jsonb;
begin
  if not public.is_admin() then raise exception 'Only admins can see visitor numbers'; end if;
  if length(q) < 2 then return '[]'::jsonb; end if;
  with hits as (
    select id from visitors where code like v_code || '%' and length(v_code) >= 2
    union
    select vi.id from visitors vi join profiles p on p.id = vi.user_id
      where p.full_name ilike '%' || q || '%' or p.email ilike '%' || q || '%'
         or (length(v_digits) >= 7 and right(regexp_replace(coalesce(p.phone, ''), '[^0-9]', '', 'g'), 9) like '%' || v_digits)
    union
    select o.visitor_id from orders o where o.visitor_id is not null and (
      o.order_no ilike q || '%' or o.customer_name ilike '%' || q || '%' or o.email ilike '%' || q || '%'
      or (length(v_digits) >= 7 and right(regexp_replace(o.phone, '[^0-9]', '', 'g'), 9) like '%' || v_digits))
    union
    -- visitors who used the same account as a matching order
    select vi.id from visitors vi join orders o on o.user_id = vi.user_id
      where vi.user_id is not null and (o.order_no ilike q || '%' or o.customer_name ilike '%' || q || '%'
        or (length(v_digits) >= 7 and right(regexp_replace(o.phone, '[^0-9]', '', 'g'), 9) like '%' || v_digits))
  )
  select coalesce(jsonb_agg(t order by t.last_seen desc), '[]'::jsonb) into r from (
    select vi.code, vi.first_seen, vi.last_seen, vi.first_source,
           (select count(distinct session_id) from page_views pv where pv.visitor_id = vi.id) as visits,
           coalesce(p.full_name, p.email, (select o.customer_name from orders o where o.visitor_id = vi.id order by o.created_at desc limit 1)) as name
    from visitors vi left join profiles p on p.id = vi.user_id
    where vi.id in (select id from hits)
    order by vi.last_seen desc limit 30
  ) t;
  return r;
end $$;
revoke all on function public.analytics_find_visitors(text) from public, anon;
grant execute on function public.analytics_find_visitors(text) to authenticated;

-- ---------- One visitor's full history ----------
create or replace function public.analytics_visitor(p_code text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  vi record;
  r jsonb;
begin
  if not public.is_admin() then raise exception 'Only admins can see visitor numbers'; end if;
  select * into vi from visitors where code = upper(regexp_replace(coalesce(p_code, ''), '[^a-zA-Z0-9]', '', 'g'));
  if not found then return null; end if;

  select jsonb_build_object(
    'code', vi.code,
    'first_seen', vi.first_seen,
    'last_seen', vi.last_seen,
    'first_source', vi.first_source,
    'account', (select jsonb_build_object('name', p.full_name, 'email', p.email, 'phone', p.phone, 'since', p.created_at)
                from profiles p where p.id = vi.user_id),
    'orders', coalesce((
      select jsonb_agg(t order by t.created_at desc) from (
        select order_no, customer_name, total, status, created_at, (visitor_id = vi.id) as from_this_browser
        from orders where visitor_id = vi.id or (vi.user_id is not null and user_id = vi.user_id)
        order by created_at desc limit 30
      ) t), '[]'::jsonb),
    'totals', (select jsonb_build_object(
        'visits', count(distinct session_id), 'views', count(*),
        'products', count(distinct path) filter (where path like '/product/%'),
        'devices', coalesce(jsonb_agg(distinct device), '[]'::jsonb))
      from page_views where visitor_id = vi.id),
    'searches', coalesce((
      select jsonb_agg(t order by t.times desc) from (
        select term, count(*) as times, min(results) as results from visitor_events
        where visitor_id = vi.id and kind = 'search' group by term order by count(*) desc limit 20
      ) t), '[]'::jsonb),
    'top_products', coalesce((
      select jsonb_agg(t order by t.views desc) from (
        select substr(path, 10) as slug, count(*) as views from page_views
        where visitor_id = vi.id and path like '/product/%' group by 1 order by 2 desc limit 10
      ) t), '[]'::jsonb),
    'visits', coalesce((
      select jsonb_agg(t order by t.started desc) from (
        select pv.session_id,
               min(pv.created_at) as started, max(pv.created_at) as ended,
               (array_agg(pv.source order by pv.created_at))[1] as source,
               (array_agg(pv.device order by pv.created_at))[1] as device,
               (array_agg(pv.referrer order by pv.created_at))[1] as referrer,
               (array_agg(coalesce(pv.utm_campaign, pv.utm_source) order by pv.created_at))[1] as campaign,
               (
                 select jsonb_agg(x order by x.at) from (
                   select created_at as at, 'view' as kind, path, null::text as term, null::int as results,
                          null::uuid as product_id, null::int as qty, null::text as order_no, null::text as category
                   from page_views where session_id = pv.session_id and visitor_id = vi.id
                   union all
                   select created_at, kind, null, term, results, product_id, qty, order_no, category
                   from visitor_events where session_id = pv.session_id and visitor_id = vi.id
                 ) x
               ) as steps
        from page_views pv where pv.visitor_id = vi.id
        group by pv.session_id
        order by min(pv.created_at) desc limit 50
      ) t), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.analytics_visitor(text) from public, anon;
grant execute on function public.analytics_visitor(text) to authenticated;

-- ---------- Signed-in customers can download their own visit history (My account) ----------
create or replace function public.my_visit_history()
returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'visitor_code', vi.code,
    'first_seen', vi.first_seen,
    'last_seen', vi.last_seen,
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('at', created_at, 'page', path, 'came_from', source, 'device', device) order by created_at), '[]'::jsonb)
              from (select * from page_views where visitor_id = vi.id order by created_at desc limit 2000) p),
    'searches_and_actions', (select coalesce(jsonb_agg(jsonb_build_object('at', created_at, 'action', kind, 'search', term, 'order', order_no) order by created_at), '[]'::jsonb)
              from (select * from visitor_events where visitor_id = vi.id order by created_at desc limit 2000) ev)
  )), '[]'::jsonb)
  from visitors vi where auth.uid() is not null and vi.user_id = auth.uid();
$$;
revoke all on function public.my_visit_history() from public, anon;
grant execute on function public.my_visit_history() to authenticated;

-- ---------- Deleting an account also deletes the visit history linked to it ----------
create or replace function public.visitors_forget_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update orders set visitor_id = null where visitor_id in (select id from visitors where user_id = old.id);
  delete from visitor_events where visitor_id in (select id from visitors where user_id = old.id);
  delete from page_views where visitor_id in (select id from visitors where user_id = old.id);
  delete from visitors where user_id = old.id;
  return old;
end $$;
revoke all on function public.visitors_forget_user() from public, anon, authenticated;
drop trigger if exists visitors_forget_user on auth.users;
create trigger visitors_forget_user before delete on auth.users
  for each row execute function public.visitors_forget_user();

-- ---------- Clean-up: everything kept 13 months ----------
create or replace function public.analytics_cleanup()
returns void language sql security definer set search_path = public as $$
  delete from page_views where created_at < now() - interval '13 months';
  delete from visitor_events where created_at < now() - interval '13 months';
  delete from visitors where last_seen < now() - interval '13 months';
  update orders set visitor_id = null where visitor_id is not null and created_at < now() - interval '13 months';
$$;
revoke all on function public.analytics_cleanup() from public, anon, authenticated;

-- ---------- Privacy policy: version 1.3 ----------
update public.pages set
  body = regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(body,
    '\*\*Version 1\.[0-2] · Last updated [^*]+\*\*',
    '**Version 1.3 · Last updated 13 December 2026**'),
    '\| You browse \|[^\n]*\|',
    '| You browse | The pages and products you view, what you search for on our site, when you add something to your bag or wishlist, the day and time of your visit, the site or app you came from (for example TikTok or Instagram) and whether you use a phone or a computer. We link these with a random visitor number saved in your browser, never your IP address. If you sign in or place an order, we also link that visitor number to your account or order, so we can see what helps customers choose. Your cart, wishlist and saved details themselves stay on your own device |'),
    'We do not use advertising trackers or (third-party analytics|analytics cookies)\.( We count visits ourselves[^.]*\.)?( You can clear the visitor number[^.]*\.)?',
    'We do not use advertising trackers or third-party analytics. We count visits ourselves, only to learn which products people like, what they search for, the busiest times and where our visitors come from. Searches that look like a phone number or email address are not saved. You can clear the visitor number at any time by clearing your browser data.'),
    '- \*\*To keep the shop safe,\*\*',
    '- **To improve the shop,** for example stocking what people search for and posting when most people visit. We never use your visits for advertising or share them.' || chr(10) || '- **To keep the shop safe,**'),
    '- \*\*Visit counts \(random visitor number, no name or contact details\):\*\* 13 months, then deleted\.',
    '- **Visit history (pages, searches, visitor number):** 13 months, then deleted. Deleting your account also deletes the visit history linked to it.'),
  updated_at = now()
where slug = 'privacy' and body not like '%Version 1.3 ·%' and body like '%| You browse |%';

update public.settings set privacy_version = '1.3'
where id = 1 and coalesce(privacy_version, '1.0') in ('1.0', '1.1', '1.2')
  and exists (select 1 from public.pages where slug = 'privacy' and body like '%Version 1.3 ·%');

notify pgrst, 'reload schema';
