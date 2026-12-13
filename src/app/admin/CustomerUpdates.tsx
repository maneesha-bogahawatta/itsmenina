"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { isUpdateStatus, statusWhatsappText, waNumber } from "@/lib/orderMessages";
import type { Order, Settings } from "@/lib/types";
import { timeAgo } from "./ui";

export type EmailState = "sending" | "sent" | "no-email" | "off" | "already" | "status" | { error: string };

/** Calls the admin email endpoint with the admin's sign-in. */
export async function notifyCustomer(orderId: string, kind: "status" | "confirmation", resend = false): Promise<EmailState> {
  const { data: s } = await supabase!.auth.getSession();
  const res = await fetch("/api/admin/notify-customer", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.session?.access_token ?? ""}` },
    body: JSON.stringify({ order_id: orderId, kind, resend }),
  }).catch(() => null);
  const out = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string; sent?: string; skipped?: string } | null;
  if (!out) return { error: "Could not reach the website. Check your internet and try again." };
  if (!out.ok) return { error: out.error ?? "Could not send the email" };
  if (out.skipped) return out.skipped as EmailState;
  return "sent";
}

/** "Confirmation email: sent ✓ / failed" line with a resend button. */
export function ConfirmationStatus({ order, onChange }: { order: Order; onChange: (patch: Partial<Order>) => void }) {
  const [state, setState] = useState<EmailState | null>(null);
  if (!order.email || !("customer_emailed_at" in order)) return null;
  const resend = async () => {
    setState("sending");
    const r = await notifyCustomer(order.id, "confirmation");
    setState(r);
    if (r === "sent") onChange({ customer_emailed_at: new Date().toISOString(), customer_email_error: null });
    else if (typeof r === "object") onChange({ customer_email_error: r.error });
  };
  const failed = !order.customer_emailed_at && (!!order.customer_email_error || (state !== null && typeof state === "object"));
  return (
    <div className={`mt-2 rounded-lg px-2.5 py-2 text-xs ${failed ? "bg-[#fbeeec] text-[#a6483f]" : "bg-white text-moss/75 ring-1 ring-linen"}`}>
      {order.customer_emailed_at ? (
        <span>✓ Order confirmation emailed {timeAgo(order.customer_emailed_at)}</span>
      ) : failed ? (
        <span>⚠️ Confirmation email did not send: {state && typeof state === "object" ? state.error : order.customer_email_error}</span>
      ) : (
        <span>Order confirmation email not sent yet</span>
      )}
      <button type="button" disabled={state === "sending"} onClick={resend} className="ml-2 font-bold text-gold underline disabled:opacity-50">
        {state === "sending" ? "Sending…" : order.customer_emailed_at ? "Send again" : "Send now"}
      </button>
    </div>
  );
}

/** Under the status buttons: tell the customer about the new status (email is automatic, WhatsApp one tap). */
export function StatusUpdate({ order, settings, email, onEmail }: { order: Order; settings: Settings | null; email: EmailState | undefined; onEmail: (s: EmailState) => void }) {
  if (!isUpdateStatus(order.status)) return null;
  const site = typeof window === "undefined" ? "" : window.location.origin;
  const text = statusWhatsappText(order, settings, order.status, site);
  const wa = `https://wa.me/${waNumber(order.phone)}?text=${encodeURIComponent(text)}`;
  const send = async () => {
    onEmail("sending");
    onEmail(await notifyCustomer(order.id, "status", true));
  };
  const label =
    email === "sending" ? "Emailing the customer…"
    : email === "sent" ? `✓ Emailed ${order.email}`
    : email === "already" ? `Already emailed about this step`
    : email === "off" ? "Status emails are off (Settings)"
    : email === "no-email" || !order.email ? "No email on this order, send it on WhatsApp"
    : typeof email === "object" ? `⚠️ Email failed: ${email.error}`
    : null;
  return (
    <div className="mt-3 rounded-xl bg-paper p-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-moss/60">Tell {order.customer_name.split(" ")[0]} about this step</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {order.phone && (
          <a href={wa} target="_blank" rel="noreferrer" className="btn-wa inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold">💬 Send on WhatsApp</a>
        )}
        {order.email && email !== "sending" && email !== "sent" && (
          <button type="button" onClick={send} className="inline-flex items-center gap-1.5 rounded-full bg-bark px-3.5 py-2 text-xs font-bold text-cream">
            ✉️ {email === "already" || typeof email === "object" ? "Email again" : "Email update"}
          </button>
        )}
        {label && <span className={`text-xs ${typeof email === "object" ? "font-semibold text-[#a6483f]" : email === "sent" ? "font-semibold text-[#1d9b50]" : "text-moss/65"}`}>{label}</span>}
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-[11px] text-moss/55">See the message</summary>
        <p className="mt-1 whitespace-pre-line rounded-lg bg-white p-2.5 text-xs text-moss/80 ring-1 ring-linen">{text}</p>
      </details>
    </div>
  );
}
