"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { money } from "@/lib/format";
import { OrderContact } from "./OrderContact";
import { ConfirmationStatus, StatusUpdate, notifyCustomer, type EmailState } from "./CustomerUpdates";
import { isUpdateStatus } from "@/lib/orderMessages";
import type { Order, OrderStatus, PaymentStatus } from "@/lib/types";
import { SLIP_BUCKET } from "@/lib/store";
import type { AdminData } from "./page";
import { Btn, Card, downloadCsv, inputCls, timeAgo } from "./ui";
import { areaLabel, daysUntil, noteWithoutDelivery, prettyDate, whenLabel, type GiftDelivery } from "@/lib/giftDelivery";
import { cleanPhone } from "@/lib/format";

/** "Today", "Tomorrow", "in 3 days", "2 days late". */
function dueText(d: string | null) {
  const n = daysUntil(d);
  if (n == null) return "As soon as ready";
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  return n > 0 ? `in ${n} days` : `${-n} day${n === -1 ? "" : "s"} ago`;
}

function GiftBadge({ g, status }: { g: GiftDelivery; status: OrderStatus }) {
  const n = daysUntil(g.date);
  const open = status !== "delivered" && status !== "cancelled";
  const urgent = open && n != null && n <= 1;
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${urgent ? "bg-[#b8325a] text-white" : "bg-[#fff3f6] text-[#b8325a] ring-1 ring-[#f6c1cf]"}`}>
      🎁 {g.date ? `Deliver ${prettyDate(g.date)}${open ? ` · ${dueText(g.date)}` : ""}` : g.area === "outside" ? "Gift · courier" : "Gift · ASAP"}
      {g.special ? " · ✨ Special" : ""}
    </span>
  );
}

function GiftDetails({ o, g, store }: { o: Order; g: GiftDelivery; store: string }) {
  const d = cleanPhone(o.phone);
  const num = d.length === 10 && d.startsWith("0") ? `94${d.slice(1)}` : d.length === 9 ? `94${d}` : d;
  const waBuyer = `https://wa.me/${num}?text=${encodeURIComponent(`Hi ${o.customer_name}! This is ${store} about the special request on your gift order ${o.order_no}.`)}`;
  return (
    <div className="rounded-xl bg-[#fff3f6] p-3 ring-1 ring-[#f6c1cf]">
      <p className="text-xs font-extrabold uppercase tracking-wider text-[#b8325a]">🎁 Gift delivery</p>
      <p className="mt-1 font-semibold text-bark">{whenLabel(g, true)} <span className="font-normal text-moss/60">({dueText(g.date)})</span></p>
      {g.area && <p className="text-xs font-semibold text-moss/70">📍 {areaLabel(g.area)}</p>}
      {g.to_receiver ? (
        <p className="mt-1 text-moss">
          To <b className="text-bark">{g.receiver_name}</b> · <a className="underline" href={`tel:${g.receiver_phone}`}>{g.receiver_phone}</a>
        </p>
      ) : (
        <p className="mt-1 text-moss">Deliver to the buyer (they give it themselves)</p>
      )}
      {g.surprise && <p className="mt-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-[#b8325a]">🤫 Surprise: rider calls the buyer ({o.phone}), not the receiver</p>}
      {g.directions && <p className="mt-1.5 text-xs text-moss/80">📍 {g.directions}</p>}
      {g.special && (
        <div className="mt-2 rounded-lg bg-white p-2.5 ring-1 ring-[#fcd34d]">
          <p className="text-xs font-bold text-[#92400e]">✨ Special request: agree it on WhatsApp</p>
          <p className="mt-0.5 text-sm text-bark">“{g.special}”</p>
          <a href={waBuyer} target="_blank" rel="noreferrer" className="mt-1.5 inline-block text-xs font-bold text-[#1d9b50] underline">WhatsApp the buyer about it ↗</a>
        </div>
      )}
    </div>
  );
}

export const STATUSES: { key: OrderStatus; label: string; cls: string }[] = [
  { key: "new", label: "New", cls: "bg-[#f1e3bd] text-[#7a5d1d]" },
  { key: "confirmed", label: "Confirmed", cls: "bg-[#e4ead2] text-[#4f5a26]" },
  { key: "packed", label: "Packed", cls: "bg-[#e7e2f0] text-[#5a4a78]" },
  { key: "shipped", label: "Shipped", cls: "bg-[#dbe7ee] text-[#2f5466]" },
  { key: "delivered", label: "Delivered", cls: "bg-[#d9ecd9] text-[#2f6a35]" },
  { key: "cancelled", label: "Cancelled", cls: "bg-[#f3dcd8] text-[#8a3a31]" },
];

export const PAY_STATUS: Record<PaymentStatus, { label: string; cls: string }> = {
  unpaid: { label: "Not paid yet", cls: "bg-paper text-moss/70" },
  checking: { label: "Check slip", cls: "bg-[#fef3c7] text-[#92400e]" },
  paid: { label: "Paid", cls: "bg-[#d9ecd9] text-[#2f6a35]" },
  problem: { label: "Slip problem", cls: "bg-[#f3dcd8] text-[#8a3a31]" },
};

/** Opens a private slip with a short-lived link (only admins can create one). */
async function slipUrl(path: string) {
  const { data } = await supabase!.storage.from(SLIP_BUCKET).createSignedUrl(path, 300);
  return data?.signedUrl ?? null;
}

function SlipPreview({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    slipUrl(path).then((u) => { if (alive) setUrl(u); });
    return () => { alive = false; };
  }, [path]);
  const pdf = path.endsWith(".pdf");
  const heic = /\.hei[cf]$/.test(path);
  if (url === undefined) return <div className="h-40 animate-pulse rounded-xl bg-paper" />;
  if (!url) return <p className="text-xs text-sale">Could not open the slip. It may have been deleted.</p>;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="group block">
      {pdf || heic ? (
        <span className="flex items-center gap-2 rounded-xl bg-paper p-3 text-sm font-semibold text-gold underline">📄 Open slip ({pdf ? "PDF" : "HEIC photo"}) ↗</span>
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Payment slip" className="max-h-72 w-full rounded-xl bg-paper object-contain ring-1 ring-linen" />
          <span className="mt-1 block text-xs font-semibold text-gold group-hover:underline">Open full size ↗</span>
        </>
      )}
    </a>
  );
}

export function OrdersTab({
  data,
  reload,
  patchOrder,
}: {
  data: AdminData;
  reload: () => Promise<void>;
  patchOrder: (id: string, patch: Partial<Order>) => void;
}) {
  const [toast, setToast] = useState<{ id: number; text: string; error?: boolean } | null>(null);
  const [delta, setDelta] = useState<{ id: number; from: OrderStatus; to: OrderStatus } | null>(null);
  const [filter, setFilter] = useState<"" | OrderStatus>("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [view, setView] = useState<"orders" | "taps">("orders");
  const [slipsOnly, setSlipsOnly] = useState(false);
  const [giftsOnly, setGiftsOnly] = useState(false);
  const openGifts = data.orders.filter((o) => o.gift_delivery && o.status !== "delivered" && o.status !== "cancelled");
  // Status emails to customers, per order, for the step just set.
  const [mail, setMail] = useState<Record<string, EmailState>>({});
  const setMailFor = (id: string, st: EmailState) => setMail((m) => ({ ...m, [id]: st }));
  const toCheck = data.orders.filter((o) => o.payment_status === "checking").length;
  const cur = data.settings?.currency ?? "Rs.";

  const list = data.orders.filter(
    (o) =>
      (!filter || o.status === filter) &&
      (!slipsOnly || o.payment_status === "checking") &&
      (!giftsOnly || (!!o.gift_delivery && (filter ? true : o.status !== "delivered" && o.status !== "cancelled"))) &&
      (!q || [o.order_no, o.customer_name, o.phone, o.city, o.gift_delivery?.receiver_name ?? ""].join(" ").toLowerCase().includes(q.toLowerCase())),
  );
  // Gift deliveries: the soonest day first ("as soon as ready" ones go first, they are due now).
  if (giftsOnly) list.sort((a, b) => (a.gift_delivery?.date ?? "0").localeCompare(b.gift_delivery?.date ?? "0"));

  const seq = useRef(0);
  const flash = (text: string, error = false, ms = 1300) => {
    const id = ++seq.current;
    setToast({ id, text, error });
    window.setTimeout(() => setToast((t) => (t?.id === id ? null : t)), ms);
  };
  const setStatus = async (o: Order, to: OrderStatus) => {
    if (o.status === to) return;
    const from = o.status;
    const id = ++seq.current;
    patchOrder(o.id, { status: to }); // counts change straight away
    setDelta({ id, from, to });
    window.setTimeout(() => setDelta((d) => (d?.id === id ? null : d)), 1800);
    flash(`${o.order_no} moved to ${label(to)}`);
    const { error } = await supabase!.from("orders").update({ status: to, updated_at: new Date().toISOString() }).eq("id", o.id);
    if (error) {
      patchOrder(o.id, { status: from });
      setDelta(null);
      flash(`Could not update ${o.order_no}. Please try again.`, true, 3500);
      return;
    }
    reload();
    // Email the customer about the new step (the server sends each step only once).
    if (isUpdateStatus(to)) {
      if (!o.email) setMailFor(o.id, "no-email");
      else {
        setMailFor(o.id, "sending");
        setMailFor(o.id, await notifyCustomer(o.id, "status"));
      }
    }
  };
  const setPayment = async (o: Order, to: PaymentStatus) => {
    if (o.payment_status === to) return;
    const from = o.payment_status;
    patchOrder(o.id, { payment_status: to });
    flash(`${o.order_no}: ${PAY_STATUS[to].label}`);
    const { error } = await supabase!.from("orders").update({ payment_status: to, updated_at: new Date().toISOString() }).eq("id", o.id);
    if (error) {
      patchOrder(o.id, { payment_status: from });
      flash(`Could not update ${o.order_no}. Please try again.`, true, 3500);
    }
  };
  const saveNote = async (o: Order, admin_note: string) => {
    await supabase!.from("orders").update({ admin_note }).eq("id", o.id);
  };

  const exportCsv = () =>
    downloadCsv(
      "itsmenina-orders.csv",
      list.map((o) => ({
        order_no: o.order_no,
        date: new Date(o.created_at).toLocaleString(),
        status: o.status,
        name: o.customer_name,
        phone: o.phone,
        email: o.email ?? "",
        address: o.address,
        city: o.city,
        items: o.items.map((i) => `${i.qty}x ${i.name}${i.size ? ` (${i.size})` : ""}${i.color ? ` ${i.color}` : ""}`).join("; "),
        subtotal: o.subtotal,
        delivery: o.delivery_fee,
        coupon: o.discount_code ?? "",
        discount: o.discount,
        total: o.total,
        payment: o.payment_method === "bank" ? "Bank deposit" : o.payment_method === "cod" ? "Cash on delivery" : "",
        payment_status: o.payment_status ? PAY_STATUS[o.payment_status].label : "",
        gift_area: areaLabel(o.gift_delivery?.area),
        gift_deliver_on: o.gift_delivery ? (o.gift_delivery.date ?? "ASAP") : "",
        gift_time: o.gift_delivery?.time && o.gift_delivery.time !== "any" ? o.gift_delivery.time : "",
        gift_receiver: o.gift_delivery?.to_receiver ? `${o.gift_delivery.receiver_name} ${o.gift_delivery.receiver_phone}` : "",
        gift_surprise: o.gift_delivery?.surprise ? "yes" : "",
        gift_special: o.gift_delivery?.special ?? "",
        notes: o.notes,
      })),
    );

  return (
    <div>
      <div className="mb-5 inline-flex rounded-full bg-white p-1 ring-1 ring-linen">
        <button onClick={() => setView("orders")} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${view === "orders" ? "bg-gold text-cream" : "text-moss"}`}>Cart orders ({data.orders.length})</button>
        <button onClick={() => setView("taps")} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${view === "taps" ? "bg-gold text-cream" : "text-moss"}`}>Single-item taps ({data.clicks.length})</button>
      </div>

      {view === "taps" ? (
        <Taps data={data} />
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {toCheck > 0 || slipsOnly ? (
                <button onClick={() => setSlipsOnly(!slipsOnly)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold ${slipsOnly ? "bg-[#92400e] text-white" : "bg-[#fef3c7] text-[#92400e] ring-1 ring-[#fcd34d]"}`}>
                  🏦 Slips to check ({toCheck})
                </button>
              ) : null}
              {openGifts.length > 0 || giftsOnly ? (
                <button onClick={() => setGiftsOnly(!giftsOnly)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold ${giftsOnly ? "bg-[#b8325a] text-white" : "bg-[#fff3f6] text-[#b8325a] ring-1 ring-[#f6c1cf]"}`}>
                  🎁 Gift deliveries ({openGifts.length})
                </button>
              ) : null}
              <Chip active={!filter} onClick={() => setFilter("")}>All</Chip>
              {STATUSES.map((s) => (
                <Chip key={s.key} active={filter === s.key} onClick={() => setFilter(s.key)}>
                  {s.label} ({data.orders.filter((o) => o.status === s.key).length})
                  {delta && (delta.from === s.key || delta.to === s.key) && (
                    <sup key={delta.id} className={`delta-sup ml-0.5 text-[11px] font-bold ${delta.to === s.key ? "text-[#1d9b50]" : "text-sale"}`}>
                      {delta.to === s.key ? "+1" : "−1"}
                    </sup>
                  )}
                </Chip>
              ))}
            </div>
            <div className="flex gap-2">
              <input className={`${inputCls} sm:w-56`} placeholder="Search name, phone, NN-…" value={q} onChange={(e) => setQ(e.target.value)} />
              <Btn variant="ghost" onClick={exportCsv}>CSV</Btn>
            </div>
          </div>

          {list.length === 0 && <p className="py-16 text-center text-moss/60">No orders here yet. They appear when customers check out their bag.</p>}

          <div className="grid gap-3">
            {list.map((o) => {
              const st = STATUSES.find((s) => s.key === o.status)!;
              const isOpen = open === o.id;
              return (
                <div key={o.id} className={`rounded-2xl bg-white ring-1 ${o.status === "new" ? "ring-gold" : "ring-linen"}`}>
                  <button onClick={() => setOpen(isOpen ? null : o.id)} className="flex w-full items-center gap-3 p-4 text-left">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-lg text-bark">{o.order_no}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}>{st.label}</span>
                        {o.payment_method && (
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${o.payment_method === "bank" ? PAY_STATUS[o.payment_status ?? "checking"].cls : o.payment_status === "paid" ? PAY_STATUS.paid.cls : "bg-paper text-moss/70"}`}>
                            {o.payment_method === "bank" ? `🏦 Bank · ${PAY_STATUS[o.payment_status ?? "checking"].label}` : `💵 COD${o.payment_status === "paid" ? " · Paid" : ""}`}
                          </span>
                        )}
                        {o.gift_delivery && <GiftBadge g={o.gift_delivery} status={o.status} />}
                        <span className="text-xs text-moss/50">{timeAgo(o.created_at)}</span>
                      </div>
                      <p className="truncate text-sm text-moss/80">{o.customer_name} · {o.city} · {o.items.reduce((s, i) => s + i.qty, 0)} items</p>
                    </div>
                    <span className="font-bold text-moss">{money(o.total, cur)}</span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-linen p-4">
                      <div className="grid gap-5 md:grid-cols-2">
                        <div>
                          <ul className="divide-y divide-linen text-sm">
                            {o.items.map((i, k) => (
                              <li key={k} className="flex justify-between gap-3 py-1.5">
                                <span>{i.qty} × {i.name}{i.size ? ` · ${i.size}` : ""}{i.color ? ` · ${i.color}` : ""}{i.sku ? <span className="text-moss/40"> ({i.sku})</span> : null}</span>
                                <span className="font-semibold">{money(i.price * i.qty, cur)}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="mt-2 space-y-0.5 text-right text-sm text-moss/70">
                            {o.discount > 0 && (
                              <p className="text-[#1d9b50]">
                                Coupon <span className="font-mono font-semibold">{o.discount_code}</span> −{money(o.discount, cur)}
                              </p>
                            )}
                            <p>Delivery {o.delivery_fee ? money(o.delivery_fee, cur) : "free"}</p>
                            <p className="font-serif text-lg text-bark">Total {money(o.total, cur)}</p>
                          </div>
                        </div>
                        <div className="space-y-2 text-sm">
                          <p className="font-semibold text-bark">{o.customer_name}</p>
                          <p>
                            <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a>
                            {o.email && <a className="ml-3 underline" href={`mailto:${o.email}`}>{o.email}</a>}
                          </p>
                          <p className="whitespace-pre-line text-moss/80">{[o.address, o.city].filter(Boolean).join(", ")}</p>
                          {o.gift_delivery && <GiftDetails o={o} g={o.gift_delivery} store={data.settings?.store_name ?? "itsmenina"} />}
                          {(o.gift_delivery ? noteWithoutDelivery(o.notes) : o.notes) && (
                            <p className="whitespace-pre-line rounded-xl bg-cream p-2.5 text-moss">“{o.gift_delivery ? noteWithoutDelivery(o.notes) : o.notes}”</p>
                          )}
                          <OrderContact order={o} settings={data.settings} onEmail={(email) => patchOrder(o.id, { email })} />
                          <ConfirmationStatus order={o} onChange={(p) => patchOrder(o.id, p)} />
                          {o.payment_method && (
                            <div className="rounded-xl bg-paper p-3">
                              <p className="text-xs font-semibold uppercase tracking-wider text-moss/60">Payment</p>
                              <p className="mt-0.5 font-semibold text-bark">
                                {o.payment_method === "bank" ? "🏦 Bank deposit" : "💵 Cash on delivery"} · <span className="font-normal">{PAY_STATUS[o.payment_status ?? "unpaid"].label}</span>
                                {o.paid_at && <span className="text-xs font-normal text-moss/60"> ({new Date(o.paid_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })})</span>}
                              </p>
                              {o.payment_method === "bank" && (
                                <div className="mt-2">
                                  {o.payment_slip ? <SlipPreview path={o.payment_slip} /> : <p className="text-xs text-moss/60">The slip has been deleted (privacy clean-up).</p>}
                                  <p className="mt-2 text-xs text-moss/60">Check the amount <b>{money(o.total, cur)}</b> reached your account before confirming.</p>
                                </div>
                              )}
                              <div className="mt-2 flex flex-wrap gap-2">
                                {(o.payment_method === "bank" ? (["checking", "paid", "problem"] as PaymentStatus[]) : (["unpaid", "paid"] as PaymentStatus[])).map((k) => (
                                  <button key={k} onClick={() => setPayment(o, k)} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${o.payment_status === k ? PAY_STATUS[k].cls + " ring-2 ring-moss/30" : "bg-white text-moss/60 hover:text-moss"}`}>
                                    {k === "paid" ? (o.payment_method === "bank" ? "✓ Payment received" : "✓ Cash received") : k === "problem" ? "Problem with slip" : PAY_STATUS[k].label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                          <textarea defaultValue={o.admin_note ?? ""} onBlur={(e) => saveNote(o, e.target.value)} placeholder="Private note (tracking number, payment received…)" className={`${inputCls} min-h-16`} />
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {STATUSES.map((s) => (
                          <button key={s.key} onClick={() => setStatus(o, s.key)} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${o.status === s.key ? s.cls + " ring-2 ring-moss/30" : "bg-cream text-moss/60 hover:text-moss"}`}>
                            {s.label}
                          </button>
                        ))}
                      </div>
                      <StatusUpdate order={o} settings={data.settings} email={mail[o.id]} onEmail={(st) => setMailFor(o.id, st)} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {toast && (
        <div key={toast.id} role="status" aria-live="polite" className={`toast-flash pointer-events-none fixed bottom-8 left-1/2 z-50 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-xl ${toast.error ? "bg-[#a6483f]" : "bg-bark"}`}>
          {toast.error ? "⚠️ " : "✓ "}
          {toast.text}
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm ${active ? "bg-gold text-white" : "bg-white ring-1 ring-linen"}`}>{children}</button>;
}

function Taps({ data }: { data: AdminData }) {
  const currency = data.settings?.currency ?? "Rs.";
  const counts = new Map<string, number>();
  data.clicks.forEach((c) => counts.set(c.product_name ?? "?", (counts.get(c.product_name ?? "?") ?? 0) + 1));
  data.orders.forEach((o) => o.items.forEach((i) => counts.set(i.name, (counts.get(i.name) ?? 0) + i.qty)));
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = top[0]?.[1] ?? 1;
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1.4fr]">
      <Card>
        <h3 className="font-serif text-2xl text-bark">Most wanted</h3>
        <p className="text-xs text-moss/60">From cart orders and single-item WhatsApp taps</p>
        <div className="mt-4 space-y-3">
          {top.map(([name, n]) => (
            <div key={name}>
              <div className="flex justify-between text-sm"><span className="truncate pr-2 text-moss">{name}</span><span className="font-semibold">{n}</span></div>
              <div className="mt-1 h-2 rounded-full bg-paper"><div className="h-2 rounded-full bg-gold" style={{ width: `${(n / max) * 100}%` }} /></div>
            </div>
          ))}
          {!top.length && <p className="text-sm text-moss/60">Nothing yet.</p>}
        </div>
      </Card>
      <Card>
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-2xl text-bark">“Order just this” taps</h3>
          <Btn variant="ghost" onClick={() => downloadCsv("itsmenina-whatsapp-taps.csv", data.clicks as unknown as Record<string, unknown>[])}>CSV</Btn>
        </div>
        <p className="text-xs text-moss/60">People who tapped WhatsApp on a single product. The chat itself is in your WhatsApp.</p>
        <ul className="mt-3 divide-y divide-linen">
          {data.clicks.slice(0, 100).map((c) => (
            <li key={c.id} className="flex justify-between gap-3 py-2.5 text-sm">
              <span>
                <span className="font-semibold text-bark">{c.product_name}</span>
                {c.options && <span className="text-moss/60"> · {c.options}</span>}
                <span className="block text-xs text-moss/60">{money(c.price, currency)}</span>
              </span>
              <span className="shrink-0 text-xs text-moss/50">{timeAgo(c.created_at)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function label(k: OrderStatus) {
  return STATUSES.find((s) => s.key === k)?.label ?? k;
}
