"use client";

import { useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { cleanPhone, money } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";
import type { AdminData } from "./page";
import { Btn, Card, downloadCsv, inputCls, timeAgo } from "./ui";

export const STATUSES: { key: OrderStatus; label: string; cls: string }[] = [
  { key: "new", label: "New", cls: "bg-[#f1e3bd] text-[#7a5d1d]" },
  { key: "confirmed", label: "Confirmed", cls: "bg-[#e4ead2] text-[#4f5a26]" },
  { key: "packed", label: "Packed", cls: "bg-[#e7e2f0] text-[#5a4a78]" },
  { key: "shipped", label: "Shipped", cls: "bg-[#dbe7ee] text-[#2f5466]" },
  { key: "delivered", label: "Delivered", cls: "bg-[#d9ecd9] text-[#2f6a35]" },
  { key: "cancelled", label: "Cancelled", cls: "bg-[#f3dcd8] text-[#8a3a31]" },
];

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
  const cur = data.settings?.currency ?? "Rs.";

  const list = data.orders.filter(
    (o) =>
      (!filter || o.status === filter) &&
      (!q || [o.order_no, o.customer_name, o.phone, o.city].join(" ").toLowerCase().includes(q.toLowerCase())),
  );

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
        address: o.address,
        city: o.city,
        items: o.items.map((i) => `${i.qty}x ${i.name}${i.size ? ` (${i.size})` : ""}${i.color ? ` ${i.color}` : ""}`).join("; "),
        subtotal: o.subtotal,
        delivery: o.delivery_fee,
        coupon: o.discount_code ?? "",
        discount: o.discount,
        total: o.total,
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
                            <a className="ml-3 font-semibold text-[#1d9b50]" target="_blank" rel="noreferrer" href={`https://wa.me/${cleanPhone(o.phone).replace(/^0/, "94")}?text=${encodeURIComponent(`Hi ${o.customer_name}! About your itsmenina order ${o.order_no}...`)}`}>WhatsApp ↗</a>
                          </p>
                          <p className="whitespace-pre-line text-moss/80">{[o.address, o.city].filter(Boolean).join(", ")}</p>
                          {o.notes && <p className="rounded-xl bg-cream p-2.5 text-moss">“{o.notes}”</p>}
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
