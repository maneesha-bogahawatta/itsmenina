import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import nodemailer from "nodemailer";
import type { Order, Settings } from "@/lib/types";
import { statusMessage, type UpdateStatus } from "@/lib/orderMessages";
import { noteWithoutDelivery, prettyDate, whenLabel } from "@/lib/giftDelivery";

/**
 * Server-only helpers for order emails.
 *
 * Vercel environment variables:
 *   SUPABASE_SECRET_KEY        – Supabase → Project Settings → API Keys → secret key
 *                                (SUPABASE_SERVICE_ROLE_KEY works too)
 *
 * Sending, option 1 (free, no domain needed): a Gmail account
 *   GMAIL_USER                 – e.g. itsmenina.orders@gmail.com
 *   GMAIL_APP_PASSWORD         – Google Account → Security → App passwords (needs 2-Step Verification)
 *
 * Sending, option 2 (later, with your own domain): Resend. Used when GMAIL_* is not set.
 *   RESEND_API_KEY             – from resend.com → API Keys
 *   ORDER_EMAIL_FROM           – e.g. "itsmenina <orders@yourdomain.lk>" (a domain verified in Resend)
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

/** Full-access database client. Only ever used on the server. */
export function serviceClient(): SupabaseClient | null {
  if (!url || !secretKey) return null;
  return createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Checks the browser's sign-in token belongs to an admin. Returns their email, or null. */
export async function adminFromRequest(req: Request): Promise<string | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || !url || !publicKey) return null;
  const sb = createClient(url, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: u } = await sb.auth.getUser(token);
  if (!u.user?.email) return null;
  const { data: ok } = await sb.rpc("is_admin");
  return ok ? u.user.email.toLowerCase() : null;
}

const gmailUser = () => process.env.GMAIL_USER?.trim();
const gmailPass = () => process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

export function emailReady() {
  return { gmail: !!(gmailUser() && gmailPass()), resend: !!process.env.RESEND_API_KEY, database: !!secretKey };
}

const FROM = () => process.env.ORDER_EMAIL_FROM?.trim() || "itsmenina <onboarding@resend.dev>";

let gmail: ReturnType<typeof nodemailer.createTransport> | null = null;
async function sendWithGmail(m: { to: string[]; subject: string; html: string; text: string; replyTo?: string | null }) {
  const user = gmailUser()!;
  gmail ??= nodemailer.createTransport({ service: "gmail", auth: { user, pass: gmailPass()! } });
  const name = (process.env.ORDER_EMAIL_NAME?.trim() || "itsmenina").replace(/["<>]/g, "");
  try {
    await gmail.sendMail({
      from: { name, address: user },
      to: m.to,
      subject: m.subject,
      html: m.html,
      text: m.text,
      ...(m.replyTo ? { replyTo: m.replyTo } : {}),
    });
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: /Invalid login|BadCredentials|535/i.test(msg) ? "Gmail refused the login. Check GMAIL_USER and GMAIL_APP_PASSWORD (use an App password, not your normal password)." : `Gmail: ${msg.slice(0, 200)}` };
  }
}

export async function sendEmail(msg: {
  to: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const to = [...new Set(msg.to.map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 50);
  if (!to.length) return { ok: false, error: "No one to send to" };
  if (gmailUser() && gmailPass()) return sendWithGmail({ ...msg, to });
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "Email is not set up yet (add GMAIL_USER and GMAIL_APP_PASSWORD in Vercel)" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM(),
        to,
        subject: msg.subject.slice(0, 200),
        html: msg.html,
        text: msg.text,
        ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
      }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      return { ok: false, error: body?.message ?? `Email service said ${res.status}` };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not reach the email service" };
  }
}

// ---------------------------------------------------------------- templates

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const money = (n: number, cur: string) => `${cur} ${Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const digits = (s: string | null | undefined) => (s ?? "").replace(/[^0-9]/g, "");
/** Sri Lankan numbers: 0771234567 → 94771234567 for WhatsApp links. */
export const waNumber = (phone: string) => {
  const d = digits(phone);
  return d.length === 10 && d.startsWith("0") ? `94${d.slice(1)}` : d.length === 9 ? `94${d}` : d;
};

export function siteUrl(req?: Request) {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return req ? new URL(req.url).origin : "";
}

const addr = (o: Order) =>
  [...(o.address ?? "").split(/\n/).map((x) => x.trim().replace(/,$/, "")), o.city ?? ""].filter(Boolean).join(", ");
const payLabel = (o: Order) => (o.payment_method === "bank" ? "Bank deposit (slip uploaded)" : "Cash on delivery");

function wrap(title: string, inner: string, footer: string) {
  return `<!doctype html><html><body style="margin:0;background:#f6f1e7;font-family:Helvetica,Arial,sans-serif;color:#2b2b2b">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">
<div style="background:#ffffff;border-radius:16px;padding:24px;border:1px solid #e8dfcc">
<h1 style="margin:0 0 4px;font-family:Georgia,serif;font-weight:normal;font-size:26px;color:#1e2a44">${title}</h1>
${inner}
</div>
<p style="font-size:12px;color:#8a8576;text-align:center;margin-top:16px">${footer}</p>
</div></body></html>`;
}

function itemsTable(o: Order, cur: string) {
  const rows = o.items
    .map((i) => {
      const opts = [i.size && `Size ${esc(i.size)}`, i.color && esc(i.color)].filter(Boolean).join(" · ");
      return `<tr>
<td style="padding:8px 0;border-bottom:1px solid #f0e9da;vertical-align:top"><b>${esc(i.name)}</b>${opts ? `<br><span style="color:#6b6656;font-size:13px">${opts}</span>` : ""}${i.sku ? `<br><span style="color:#a19c8c;font-size:12px">SKU ${esc(i.sku)}</span>` : ""}</td>
<td style="padding:8px;border-bottom:1px solid #f0e9da;text-align:center;vertical-align:top;white-space:nowrap">${i.qty} × ${esc(money(i.price, cur))}</td>
<td style="padding:8px 0;border-bottom:1px solid #f0e9da;text-align:right;vertical-align:top;white-space:nowrap"><b>${esc(money(i.price * i.qty, cur))}</b></td>
</tr>`;
    })
    .join("");
  const line = (l: string, v: string, style = "") => `<tr><td colspan="2" style="padding:3px 0;${style}">${l}</td><td style="padding:3px 0;text-align:right;${style}">${v}</td></tr>`;
  return `<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:12px">
<tr><th style="text-align:left;font-size:11px;text-transform:uppercase;color:#8a8576;padding-bottom:4px">Item</th><th style="font-size:11px;text-transform:uppercase;color:#8a8576">Qty × price</th><th style="text-align:right;font-size:11px;text-transform:uppercase;color:#8a8576">Amount</th></tr>
${rows}
${line("Subtotal", esc(money(o.subtotal, cur)))}
${o.discount > 0 ? line(`Coupon ${esc(o.discount_code ?? "")}`, `− ${esc(money(o.discount, cur))}`, "color:#1d9b50") : ""}
${line("Delivery", o.delivery_fee ? esc(money(o.delivery_fee, cur)) : "Free")}
${line("<b>Total</b>", `<b style="font-size:18px">${esc(money(o.total, cur))}</b>`)}
</table>`;
}

function itemsText(o: Order, cur: string) {
  return [
    ...o.items.map((i, k) => {
      const opts = [i.size && `Size ${i.size}`, i.color].filter(Boolean).join(", ");
      return `${k + 1}. ${i.name}${opts ? ` (${opts})` : ""}${i.sku ? ` [${i.sku}]` : ""}\n   ${i.qty} x ${money(i.price, cur)} = ${money(i.price * i.qty, cur)}`;
    }),
    ``,
    `Subtotal: ${money(o.subtotal, cur)}`,
    ...(o.discount > 0 ? [`Coupon ${o.discount_code ?? ""}: - ${money(o.discount, cur)}`] : []),
    `Delivery: ${o.delivery_fee ? money(o.delivery_fee, cur) : "Free"}`,
    `TOTAL: ${money(o.total, cur)}`,
  ].join("\n");
}

/** The gift delivery box in order emails (20 SQL). */
function giftHtml(o: Order, forAdmin: boolean) {
  const g = o.gift_delivery;
  if (!g) return "";
  const rows = [
    `<b>Arrive:</b> ${esc(whenLabel(g, true))}`,
    g.to_receiver ? `<b>To:</b> ${esc(g.receiver_name)}${forAdmin ? ` · <a href="tel:${esc(g.receiver_phone)}">${esc(g.receiver_phone)}</a>` : ""}` : `<b>To:</b> ${forAdmin ? "the buyer" : "you"}`,
    g.surprise ? (forAdmin ? `<b style="color:#b8325a">SURPRISE:</b> call the buyer, not the receiver` : `We'll keep it a surprise and call you if the rider needs help.`) : "",
    g.directions ? `<b>Directions:</b> ${esc(g.directions)}` : "",
    g.special ? `<b>Special request:</b> “${esc(g.special)}”<br><span style="color:#92400e;font-size:13px">${forAdmin ? "Agree it with the customer on WhatsApp (if possible, extra cost)." : "If you haven't yet, send it to us on WhatsApp so we can confirm it and any extra cost."}</span>` : "",
  ].filter(Boolean);
  return `<div style="margin:16px 0 0;padding:12px 14px;background:#fff3f6;border:1px solid #f6c1cf;border-radius:12px;font-size:14px;line-height:1.6">
<div style="font-size:11px;font-weight:bold;letter-spacing:.12em;text-transform:uppercase;color:#b8325a">🎁 Gift delivery</div>
${rows.join("<br>")}
</div>`;
}

function giftText(o: Order) {
  const g = o.gift_delivery;
  if (!g) return [];
  return [
    `GIFT DELIVERY`,
    `Arrive: ${whenLabel(g, true)}`,
    g.to_receiver ? `To: ${g.receiver_name} (${g.receiver_phone})` : `To: the buyer`,
    ...(g.surprise ? [`Surprise: call the buyer, not the receiver`] : []),
    ...(g.directions ? [`Directions: ${g.directions}`] : []),
    ...(g.special ? [`Special request: ${g.special}`] : []),
    ``,
  ];
}

/** The email admins get for each new order. */
export function adminOrderEmail(o: Order, s: Partial<Settings>, site: string) {
  const cur = s.currency ?? "Rs.";
  const count = o.items.reduce((n, i) => n + i.qty, 0);
  const wa = `https://wa.me/${waNumber(o.phone)}?text=${encodeURIComponent(`Hi ${o.customer_name}! This is ${s.store_name ?? "itsmenina"} about your order ${o.order_no}.`)}`;
  const btn = (href: string, label: string, bg: string) =>
    `<a href="${esc(href)}" style="display:inline-block;margin:4px 6px 4px 0;padding:10px 16px;border-radius:999px;background:${bg};color:#fff;text-decoration:none;font-weight:bold;font-size:14px">${label}</a>`;
  const g = o.gift_delivery;
  const subject = `${g ? `🎁 Gift · ${g.date ? `deliver ${prettyDate(g.date)}` : "ASAP"}${g.special ? " · special request" : ""}` : "🛍️ New order"} ${o.order_no} · ${money(o.total, cur)} · ${o.customer_name}`;
  const notes = g ? noteWithoutDelivery(o.notes) : o.notes;
  const html = wrap(
    `New order ${esc(o.order_no)}`,
    `<p style="margin:0;color:#6b6656">${esc(new Date(o.created_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" }))} · ${count} item${count === 1 ? "" : "s"} · <b>${esc(payLabel(o))}</b></p>
${giftHtml(o, true)}
${itemsTable(o, cur)}
<h2 style="font-size:16px;margin:22px 0 6px;color:#1e2a44">Customer</h2>
<p style="margin:0;line-height:1.6;font-size:14px">
<b>${esc(o.customer_name)}</b><br>
📞 <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a><br>
${o.email ? `✉️ <a href="mailto:${esc(o.email)}">${esc(o.email)}</a><br>` : ""}
📍 ${esc(addr(o))}
</p>
${notes ? `<p style="margin:12px 0 0;padding:10px 12px;background:#fbf7ee;border-radius:10px;font-size:14px;white-space:pre-line">Note from customer: “${esc(notes)}”</p>` : ""}
<h2 style="font-size:16px;margin:22px 0 6px;color:#1e2a44">Payment</h2>
<p style="margin:0;font-size:14px">${esc(payLabel(o))}${o.payment_method === "bank" ? " · check the slip in the admin dashboard and that the money reached the account before confirming." : ` · collect ${esc(money(o.total, cur))} on delivery.`}</p>
<div style="margin-top:20px">
${btn(`${site}/admin`, "Open in admin", "#1e2a44")}
${btn(wa, "WhatsApp customer", "#1d9b50")}
${o.email ? btn(`mailto:${o.email}?subject=${encodeURIComponent(`Your order ${o.order_no}`)}`, "Email customer", "#b08d3c") : ""}
</div>`,
    `You get this because you are an admin of ${esc(s.store_name ?? "itsmenina")}. It goes to the shop inbox and to admins with order emails on (Admin → Admins).`,
  );
  const text = [
    `New order ${o.order_no}`,
    `${count} item(s) · ${payLabel(o)}`,
    ``,
    ...giftText(o),
    itemsText(o, cur),
    ``,
    `CUSTOMER`,
    o.customer_name,
    `Phone: ${o.phone}`,
    ...(o.email ? [`Email: ${o.email}`] : []),
    `Address: ${addr(o)}`,
    ...(notes ? [`Note: ${notes}`] : []),
    ``,
    `Admin: ${site}/admin`,
    `WhatsApp customer: ${wa}`,
  ].join("\n");
  return { subject, html, text };
}

/** "We got your order" email for the customer. */
export function customerOrderEmail(o: Order, s: Partial<Settings>, site: string) {
  const cur = s.currency ?? "Rs.";
  const store = s.store_name ?? "itsmenina";
  const pay =
    o.payment_method === "bank"
      ? `You paid by bank deposit. We'll check your slip and confirm your order soon.`
      : `You'll pay <b>${esc(money(o.total, cur))}</b> in cash when your parcel arrives.`;
  const wa = s.whatsapp_number ? `https://wa.me/${digits(s.whatsapp_number)}?text=${encodeURIComponent(`Hi ${store}! About my order ${o.order_no}`)}` : null;
  const subject = `Order ${o.order_no} received - ${store}`;
  const html = wrap(
    `Thank you, ${esc(o.customer_name.split(" ")[0])}!`,
    `<p style="margin:0;color:#6b6656">We received your order <b>${esc(o.order_no)}</b>. We'll contact you soon to confirm it.</p>
${itemsTable(o, cur)}
<p style="font-size:14px;margin:18px 0 0">${pay}</p>
<p style="font-size:14px;margin:12px 0 0"><b>Delivering to:</b> ${esc(addr(o))}</p>
${giftHtml(o, false)}
<p style="font-size:14px;margin:18px 0 0">Track your order anytime: <a href="${esc(site)}/track-order">${esc(site.replace(/^https?:\/\//, ""))}/track-order</a> (order number + your phone number).</p>
${wa ? `<p style="font-size:14px;margin:12px 0 0">Questions? Just reply to this email${wa ? `, or <a href="${esc(wa)}">chat with us on WhatsApp</a>` : ""}.</p>` : ""}`,
    `${esc(store)} · You get this email because you placed an order on our website.`,
  );
  const text = [
    `Thank you, ${o.customer_name}!`,
    `We received your order ${o.order_no}. We'll contact you soon to confirm it.`,
    ``,
    itemsText(o, cur),
    ``,
    o.payment_method === "bank" ? `Paid by bank deposit. We'll check your slip.` : `Cash on delivery: ${money(o.total, cur)}`,
    `Delivering to: ${addr(o)}`,
    ...(o.gift_delivery ? [``, ...giftText(o).slice(0, -1)] : []),
    ``,
    `Track your order: ${site}/track-order`,
    ...(wa ? [`WhatsApp us: ${wa}`] : []),
  ].join("\n");
  return { subject, html, text };
}

/** A message an admin writes to a customer from the order page. */
export function adminMessageEmail(o: Order, s: Partial<Settings>, message: string, site: string) {
  const store = s.store_name ?? "itsmenina";
  const html = wrap(
    esc(store),
    `<div style="font-size:15px;line-height:1.6;white-space:pre-wrap;margin-top:12px">${esc(message)}</div>
<p style="font-size:13px;color:#6b6656;margin:20px 0 0">Order <b>${esc(o.order_no)}</b> · <a href="${esc(site)}/track-order">Track your order</a></p>`,
    `${esc(store)} · Reply to this email to answer us.`,
  );
  const text = `${message}\n\nOrder ${o.order_no} · Track: ${site}/track-order`;
  return { html, text };
}

/** Email to the customer when an admin moves their order to a new status. */
export function statusEmail(o: Order, s: Partial<Settings>, status: UpdateStatus, site: string) {
  const store = s.store_name ?? "itsmenina";
  const cur = s.currency ?? "Rs.";
  const m = statusMessage(o, s, status);
  const steps: [UpdateStatus | "new", string][] = [["new", "Received"], ["confirmed", "Confirmed"], ["packed", "Packed"], ["shipped", "On the way"], ["delivered", "Delivered"]];
  const at = steps.findIndex(([k]) => k === status);
  const bar =
    status === "cancelled"
      ? ""
      : `<table style="width:100%;border-collapse:separate;border-spacing:4px 0;margin:18px 0 4px"><tr>${steps
          .map(([, l], i) => `<td style="width:20%;text-align:center;vertical-align:top"><div style="height:6px;border-radius:6px;background:${i <= at ? "#b08d3c" : "#ece4d3"}"></div><div style="font-size:11px;margin-top:6px;color:${i === at ? "#1e2a44" : "#a19c8c"};${i === at ? "font-weight:bold" : ""}">${l}</div></td>`)
          .join("")}</tr></table>`;
  const wa = s.whatsapp_number ? `https://wa.me/${digits(s.whatsapp_number)}?text=${encodeURIComponent(`Hi ${store}! About my order ${o.order_no}`)}` : null;
  const count = o.items.reduce((n, i) => n + i.qty, 0);
  const html = wrap(
    esc(m.title),
    `${bar}
${m.lines.map((l) => `<p style="font-size:15px;line-height:1.6;margin:12px 0 0">${esc(l)}</p>`).join("")}
<p style="font-size:13px;color:#6b6656;margin:18px 0 0;padding:10px 12px;background:#fbf7ee;border-radius:10px">Order <b>${esc(o.order_no)}</b> · ${count} item${count === 1 ? "" : "s"} · ${esc(money(o.total, cur))}</p>
<p style="margin:20px 0 0"><a href="${esc(site)}/track-order" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#1e2a44;color:#fff;text-decoration:none;font-weight:bold;font-size:14px">Track my order</a>${wa ? ` <a href="${esc(wa)}" style="display:inline-block;margin-left:6px;padding:10px 18px;border-radius:999px;background:#1d9b50;color:#fff;text-decoration:none;font-weight:bold;font-size:14px">WhatsApp us</a>` : ""}</p>`,
    `${esc(store)} · You get this email because you placed an order on our website. Reply to this email to talk to us.`,
  );
  const text = [m.title, ``, ...m.lines, ``, `Order ${o.order_no} · ${money(o.total, cur)}`, `Track your order: ${site}/track-order`, ...(wa ? [`WhatsApp us: ${wa}`] : [])].join("\n");
  return { subject: m.subject, html, text };
}

/**
 * Sends the customer's order confirmation and remembers how it went on the order
 * (customer_emailed_at / customer_email_error, 16 SQL), plus a copy in order_emails.
 */
export async function sendConfirmation(sb: SupabaseClient, order: Order, settings: Partial<Settings>, site: string, sentBy: string | null) {
  if (!order.email) return { ok: false, error: "This order has no email address" };
  const mail = customerOrderEmail(order, settings, site);
  const sent = await sendEmail({ to: [order.email], ...mail, replyTo: settings.contact_email || null });
  if (sent.ok) {
    await sb.from("orders").update({ customer_emailed_at: new Date().toISOString(), customer_email_error: null }).eq("id", order.id);
    await sb.from("order_emails").insert({ order_id: order.id, to_email: order.email, subject: mail.subject, body: mail.text, sent_by: sentBy });
  } else {
    console.error("Order confirmation to customer failed:", order.order_no, sent.error);
    await sb.from("orders").update({ customer_email_error: String(sent.error ?? "Unknown error").slice(0, 300) }).eq("id", order.id);
  }
  return sent;
}
