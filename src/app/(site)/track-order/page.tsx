"use client";

import { useEffect, useState } from "react";
import { trackOrder, useStore } from "@/lib/store";
import { money, plainWhatsappLink } from "@/lib/format";
import type { OrderLine, OrderStatus } from "@/lib/types";
import { Sparkle } from "@/components/Sparkle";
import { WhatsAppIcon } from "@/components/Icons";
import { OrderSlip } from "@/components/OrderSlip";

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: "new", label: "Received" },
  { key: "confirmed", label: "Confirmed" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "On the way" },
  { key: "delivered", label: "Delivered" },
];

type Result = { order_no: string; status: OrderStatus; items: OrderLine[]; total: number; discount?: number; created_at: string; updated_at: string; payment_method?: string | null; payment_status?: string | null;
  /** From the 16 update. */
  subtotal?: number; delivery_fee?: number; discount_code?: string | null; first_name?: string | null; city?: string | null };

export default function TrackOrderPage() {
  const { settings } = useStore();
  const [no, setNo] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<Result | null>(null);

  useEffect(() => {
    try {
      const last = JSON.parse(localStorage.getItem("itsmenina:last-order") ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (last) { setNo(last.order_no); setPhone(last.phone); }
    } catch { /* ignore */ }
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setRes(null);
    const { data, error } = await trackOrder(no, phone);
    setBusy(false);
    if (error) setErr(error);
    else setRes(data as Result);
  };

  const stepIdx = res ? STEPS.findIndex((s) => s.key === res.status) : -1;
  const input = "w-full rounded-2xl bg-white px-4 py-3.5 text-[15px] ring-1 ring-linen outline-none focus:ring-2 focus:ring-gold";

  return (
    <div className="mx-auto max-w-xl px-5 pt-14">
      <div className="text-center">
        <Sparkle className="mx-auto h-14 w-14 text-olive" />
        <h1 className="mt-2 font-serif text-5xl text-bark">Track your order</h1>
        <p className="mt-2 text-moss/70">Enter your order number (like NN-1024, it is in your confirmation email) and your phone number.</p>
      </div>
      <form onSubmit={submit} className="mt-8 grid gap-3">
        <input className={`${input} uppercase`} required placeholder="Order number" value={no} onChange={(e) => setNo(e.target.value)} />
        <input className={input} required type="tel" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <button disabled={busy} className="btn-nav h-13 rounded-full py-3.5 text-sm font-bold transition disabled:opacity-60">{busy ? "Looking…" : "Track order"}</button>
      </form>
      {err && <p className="mt-5 rounded-2xl bg-paper p-4 text-center text-sm text-moss">{err}</p>}

      {res && (
        <div className="mt-8 rounded-xl bg-white p-6 ring-1 ring-linen fade-up">
          <div className="flex items-baseline justify-between">
            <p className="font-serif text-2xl text-bark">{res.order_no}</p>
            <p className="text-xs text-moss/60">{new Date(res.created_at).toLocaleDateString()}</p>
          </div>
          {res.status === "cancelled" ? (
            <p className="mt-4 rounded-xl bg-[#fbeeec] p-3 text-sm text-[#a6483f]">This order was cancelled. Message us if you have questions.</p>
          ) : (
            <ol className="mt-6 grid grid-cols-5 gap-1">
              {STEPS.map((s, i) => (
                <li key={s.key} className="text-center">
                  <div className={`mx-auto h-2 rounded-full ${i <= stepIdx ? "bg-gold" : "bg-linen"}`} />
                  <p className={`mt-2 text-[11px] leading-tight ${i === stepIdx ? "font-bold text-bark" : "text-moss/50"}`}>{s.label}</p>
                </li>
              ))}
            </ol>
          )}
          <ul className="mt-6 divide-y divide-linen text-sm">
            {res.items.map((it, i) => (
              <li key={i} className="flex justify-between gap-3 py-2">
                <span className="text-moss">{it.qty} × {it.name}{it.size ? ` (${it.size})` : ""}</span>
                <span className="font-semibold">{money(it.price * it.qty, settings.currency ?? "Rs.")}</span>
              </li>
            ))}
          </ul>
          {Number(res.discount) > 0 && (
            <p className="mt-3 text-right text-sm text-[#1d9b50]">Coupon discount −{money(Number(res.discount), settings.currency ?? "Rs.")}</p>
          )}
          <p className="mt-1 text-right font-serif text-xl text-bark">Total {money(res.total, settings.currency ?? "Rs.")}</p>
          {res.payment_method && (
            <p className="mt-1 text-right text-sm text-moss/75">
              {res.payment_method === "bank" ? "Bank deposit" : "Cash on delivery"} ·{" "}
              <b className={res.payment_status === "paid" ? "text-[#1d9b50]" : res.payment_status === "problem" ? "text-sale" : "text-bark"}>
                {res.payment_status === "paid" ? "Paid ✓" : res.payment_status === "checking" ? "Checking your slip" : res.payment_status === "problem" ? "Problem with slip, we'll message you" : "Pay on delivery"}
              </b>
            </p>
          )}
          <OrderSlip
            className="mt-5"
            data={{
              order_no: res.order_no,
              created_at: res.created_at,
              status_label: res.status === "cancelled" ? "Cancelled" : STEPS[stepIdx]?.label,
              name: res.first_name,
              city: res.city,
              items: res.items,
              subtotal: res.subtotal != null ? Number(res.subtotal) : res.items.reduce((n, i) => n + i.price * i.qty, 0),
              discount: Number(res.discount ?? 0),
              discount_code: res.discount_code,
              delivery_fee: res.delivery_fee != null ? Number(res.delivery_fee) : Math.max(0, Number(res.total) + Number(res.discount ?? 0) - res.items.reduce((n, i) => n + i.price * i.qty, 0)),
              total: Number(res.total),
              payment_method: res.payment_method,
              payment_status: res.payment_status,
            }}
            shop={{ store: settings.store_name ?? "itsmenina", currency: settings.currency ?? "Rs.", whatsapp: settings.whatsapp_number, email: settings.contact_email, site: typeof window === "undefined" ? "" : window.location.origin }}
          />
          <a href={plainWhatsappLink(settings, `Hi! A question about my order ${res.order_no}`)} target="_blank" rel="noreferrer" className="mt-5 flex items-center justify-center gap-2 btn-wa rounded-full py-3 text-sm font-bold transition">
            <WhatsAppIcon /> Ask about this order
          </a>
        </div>
      )}
    </div>
  );
}
