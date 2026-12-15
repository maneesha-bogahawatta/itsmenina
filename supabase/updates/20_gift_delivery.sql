-- =====================================================================
-- 20 · Gift delivery details
--  When an order is a gift (any order with a gift box, or "This is a gift"
--  ticked at checkout), the customer tells us:
--   * who receives it (name + phone for the rider)
--   * the day it should arrive (or "as soon as it's ready") and a time of day
--   * whether it is a surprise (rider calls the buyer, not the receiver)
--   * delivery tips (landmark, gate, office reception…)
--   * anything special they want (flowers, a cake, midnight delivery…)
--     → they are asked to send that on WhatsApp so it can be agreed.
--  All of this is already written into the order note, so it works before
--  this update. This update ALSO saves it in its own column, so
--  Admin → Orders can show "Deliver on" dates and a Gift deliveries list
--  sorted by date. It also adds "how many days we need" for gift orders,
--  set in Admin → Gift boxes.
-- Safe to run more than once.
-- Run it in Supabase → SQL Editor → New query → paste → Run.
-- =====================================================================

alter table public.orders   add column if not exists gift_delivery jsonb;
alter table public.settings add column if not exists gift_lead_days int not null default 2;

alter table public.settings drop constraint if exists settings_gift_lead_days_check;
alter table public.settings add constraint settings_gift_lead_days_check check (gift_lead_days between 0 and 30);

-- Quick lookups of upcoming gift deliveries by date.
create index if not exists orders_gift_date_idx on public.orders ((gift_delivery->>'date')) where gift_delivery is not null;

-- The checkout calls this right after place_order. It only works for a fresh
-- order (30 minutes), with the phone number on the order, and only once.
drop function if exists public.save_gift_delivery(text,text,jsonb);
create or replace function public.save_gift_delivery(p_order_no text, p_phone text, p_details jsonb)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  n int;
begin
  if p_details is null or jsonb_typeof(p_details) <> 'object' or length(p_details::text) > 4000 then
    return false;
  end if;
  update orders o
     set gift_delivery = p_details
   where upper(o.order_no) = upper(trim(p_order_no))
     and o.gift_delivery is null
     and o.created_at > now() - interval '30 minutes'
     and coalesce(o.phone, '') <> ''
     and right(regexp_replace(o.phone, '[^0-9]', '', 'g'), 9) = right(regexp_replace(p_phone, '[^0-9]', '', 'g'), 9);
  get diagnostics n = row_count;
  return n > 0;
end;
$$;
revoke all on function public.save_gift_delivery(text,text,jsonb) from public;
grant execute on function public.save_gift_delivery(text,text,jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
