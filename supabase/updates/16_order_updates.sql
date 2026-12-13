-- =====================================================================
-- 16 · Keep customers updated after they order
--  * The website remembers whether the customer's confirmation email went out
--    (and why not, if it failed), so admins can see it and resend it.
--  * Shop setting: email the customer when an admin changes the order status
--    (Confirmed, Packed, Shipped, Delivered, Cancelled). On by default.
--  * Track order also gives the customer's first name, city and the price
--    breakdown, so customers can download their order slip from there.
-- Needs 12_order_emails.sql first. Safe to run more than once.
-- Run it in Supabase → SQL Editor → New query → paste → Run.
-- =====================================================================

-- ---------- Confirmation email: sent or failed ----------
alter table public.orders add column if not exists customer_emailed_at timestamptz;
alter table public.orders add column if not exists customer_email_error text;

-- ---------- Shop setting: status emails to customers (on/off) ----------
alter table public.settings add column if not exists status_emails boolean not null default true;

-- ---------- Track order: enough for the order slip (no full address) ----------
drop function if exists public.track_order(text,text);
create or replace function public.track_order(p_order_no text, p_phone text)
returns table (order_no text, status text, items jsonb, subtotal numeric, delivery_fee numeric, total numeric,
               discount numeric, discount_code text, created_at timestamptz, updated_at timestamptz,
               payment_method text, payment_status text, first_name text, city text)
language sql stable security definer set search_path = public as $$
  select o.order_no, o.status, o.items, o.subtotal, o.delivery_fee, o.total, o.discount, o.discount_code,
         o.created_at, o.updated_at, o.payment_method, o.payment_status,
         split_part(trim(o.customer_name), ' ', 1), o.city
  from orders o
  where upper(o.order_no) = upper(trim(p_order_no))
    and coalesce(o.phone, '') <> ''
    and right(regexp_replace(o.phone, '[^0-9]', '', 'g'), 9) = right(regexp_replace(p_phone, '[^0-9]', '', 'g'), 9)
  limit 1;
$$;
revoke all on function public.track_order(text,text) from public;
grant execute on function public.track_order(text,text) to anon, authenticated;
