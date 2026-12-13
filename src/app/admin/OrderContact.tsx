"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { cleanPhone, money } from "@/lib/format";
import type { Order, Settings } from "@/lib/types";
import { inputCls, timeAgo } from "./ui";

type Sent = { id: number; to_email: string; subject: string; body: string; sent_by: string | null; created_at: string };

/** Ready-made messages. Admins can edit them before sending. */
function templates(o: Order, s: Settings | null) {
  const cur = s?.currency ?? "Rs.";
  const store = s?.store_name ?? "itsmenina";
  const first = o.customer_name.split(" ")[0];
  const items = o.items.map((i) => `- ${i.qty} x ${i.name}${[i.size && `Size ${i.size}`, i.color].filter(Boolean).length ? ` (${[i.size && `Size ${i.size}`, i.color].filter(Boolean).join(", ")})` : ""}`).join("\n");
  const pay = o.payment_method === "bank" ? "We received your bank deposit." : `Please keep ${money(o.total, cur)} ready for the delivery.`;
  return [
    {
      key: "confirm",
      label: "Order confirmed",
      subject: `Your order ${o.order_no} is confirmed`,
      body: `Hi ${first},\n\nThank you for shopping with ${store}! Your order ${o.order_no} is confirmed:\n\n${items}\n\nTotal: ${money(o.total, cur)}\n${pay}\n\nWe'll let you know when it's on the way.\n\nWith love,\n${store}`,
    },
    {
      key: "shipped",
      label: "On the way",
      subject: `Your order ${o.order_no} is on the way`,
      body: `Hi ${first},\n\nGood news! Your order ${o.order_no} has been sent and should reach you in 2-4 working days.\n\n${o.payment_method === "bank" ? "" : `Please keep ${money(o.total, cur)} ready for the delivery.\n\n`}With love,\n${store}`,
    },
    {
      key: "question",
      label: "Question",
      subject: `About your order ${o.order_no}`,
      body: `Hi ${first},\n\nThank you for your order ${o.order_no}. \n\nWith love,\n${store}`,
    },
  ];
}

const waLink = (o: Order, text: string) => {
  const d = cleanPhone(o.phone);
  const n = d.length === 10 && d.startsWith("0") ? `94${d.slice(1)}` : d.length === 9 ? `94${d}` : d;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
};

export function OrderContact({ order, settings, onEmail }: { order: Order; settings: Settings | null; onEmail: (email: string) => void }) {
  const tpl = templates(order, settings);
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState(order.email ?? "");
  const [subject, setSubject] = useState(tpl[0].subject);
  const [body, setBody] = useState(tpl[0].body);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [sent, setSent] = useState<Sent[] | null>(null);
  const ready = settings?.order_alerts !== undefined;

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    supabase!
      .from("order_emails")
      .select("id,to_email,subject,body,sent_by,created_at")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => { if (alive) setSent((data ?? []) as Sent[]); });
    return () => { alive = false; };
  }, [order.id, ready]);

  const pick = (k: string) => {
    const t = tpl.find((x) => x.key === k)!;
    setSubject(t.subject);
    setBody(t.body);
  };

  const send = async () => {
    setMsg(null);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to.trim())) return setMsg({ text: "Enter the customer's email address", bad: true });
    setBusy(true);
    const { data: s } = await supabase!.auth.getSession();
    const res = await fetch("/api/admin/email-customer", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.session?.access_token ?? ""}` },
      body: JSON.stringify({ order_id: order.id, to: to.trim(), subject, message: body }),
    }).catch(() => null);
    const out = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    setBusy(false);
    if (!out?.ok) return setMsg({ text: out?.error ?? "Could not send. Please try again.", bad: true });
    setMsg({ text: `Email sent to ${to.trim()}` });
    setSent((l) => [{ id: Date.now(), to_email: to.trim(), subject, body, sent_by: null, created_at: new Date().toISOString() }, ...(l ?? [])]);
    if (!order.email) onEmail(to.trim().toLowerCase());
    setOpen(false);
  };

  const waText = `Hi ${order.customer_name}! This is ${settings?.store_name ?? "itsmenina"} about your order ${order.order_no}.`;

  return (
    <div className="rounded-xl bg-paper p-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-moss/60">Contact customer</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <a href={waLink(order, waText)} target="_blank" rel="noreferrer" className="btn-wa inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold">💬 WhatsApp</a>
        {ready ? (
          <button onClick={() => setOpen(!open)} className="inline-flex items-center gap-1.5 rounded-full bg-bark px-3.5 py-2 text-xs font-bold text-cream">✉️ Email{order.email ? "" : "…"}</button>
        ) : order.email ? (
          <a href={`mailto:${order.email}?subject=${encodeURIComponent(`Your order ${order.order_no}`)}`} className="inline-flex items-center gap-1.5 rounded-full bg-bark px-3.5 py-2 text-xs font-bold text-cream">✉️ Email</a>
        ) : null}
        <a href={`tel:${order.phone}`} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-bark ring-1 ring-linen">📞 Call</a>
      </div>
      {!ready && <p className="mt-2 text-[11px] text-moss/55">Run the order emails update (12 SQL) to email customers from here.</p>}
      {msg && <p className={`mt-2 text-xs font-semibold ${msg.bad ? "text-[#a6483f]" : "text-[#1d9b50]"}`}>{msg.bad ? "⚠️ " : "✓ "}{msg.text}</p>}

      {open && (
        <div className="mt-3 space-y-2">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {tpl.map((t) => (
              <button key={t.key} type="button" onClick={() => pick(t.key)} className="shrink-0 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-moss ring-1 ring-linen hover:ring-gold">{t.label}</button>
            ))}
          </div>
          <input className={inputCls} type="email" placeholder="Customer email" value={to} onChange={(e) => setTo(e.target.value)} />
          <input className={inputCls} placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} />
          <textarea className={`${inputCls} min-h-44`} value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-moss/55">Replies come back to {settings?.contact_email || "your email"}.</span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-full px-3 py-2 text-xs font-semibold text-moss/60">Cancel</button>
              <button type="button" disabled={busy || !subject.trim() || !body.trim()} onClick={send} className="rounded-full bg-gold px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{busy ? "Sending…" : "Send email"}</button>
            </div>
          </div>
        </div>
      )}

      {!!sent?.length && (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-semibold text-moss/70">Emails sent ({sent.length})</summary>
          <ul className="mt-2 space-y-2">
            {sent.map((e) => (
              <li key={e.id} className="rounded-lg bg-white p-2.5 text-xs ring-1 ring-linen">
                <p className="font-semibold text-bark">{e.subject}</p>
                <p className="text-moss/55">to {e.to_email} · {timeAgo(e.created_at)}{e.sent_by ? ` · by ${e.sent_by}` : ""}</p>
                <p className="mt-1 whitespace-pre-line text-moss/80">{e.body}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
