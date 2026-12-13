import { adminFromRequest, sendConfirmation, sendEmail, serviceClient, siteUrl, statusEmail } from "@/lib/server/email";
import { isUpdateStatus } from "@/lib/orderMessages";
import type { Order, Settings } from "@/lib/types";

/**
 * Admin → Orders: tell the customer about their order by email.
 *   kind "status"        – after an admin changes the status (once per status, unless resend).
 *   kind "confirmation"  – send the "We got your order" email again.
 * Every email is saved with the order (order_emails).
 */
export async function POST(req: Request) {
  const admin = await adminFromRequest(req);
  if (!admin) return Response.json({ ok: false, error: "Please sign in as an admin again" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { order_id?: string; kind?: string; resend?: boolean } | null;
  if (!body?.order_id) return Response.json({ ok: false, error: "Missing order" }, { status: 400 });

  const sb = serviceClient();
  if (!sb) return Response.json({ ok: false, error: "Email is not set up yet (SUPABASE_SECRET_KEY missing in Vercel)" }, { status: 503 });

  const { data: o } = await sb.from("orders").select("*").eq("id", body.order_id).maybeSingle();
  const order = o as Order | null;
  if (!order) return Response.json({ ok: false, error: "Order not found" }, { status: 404 });
  if (!order.email) return Response.json({ ok: true, skipped: "no-email" });

  const { data: s } = await sb.from("settings").select("*").eq("id", 1).maybeSingle();
  const settings = (s ?? {}) as Partial<Settings> & { status_emails?: boolean };
  const site = siteUrl(req);

  if (body.kind === "confirmation") {
    const sent = await sendConfirmation(sb, order, settings, site, admin);
    return Response.json(sent.ok ? { ok: true, sent: order.email } : { ok: false, error: sent.error }, { status: sent.ok ? 200 : 502 });
  }

  if (!isUpdateStatus(order.status)) return Response.json({ ok: true, skipped: "status" });
  if (settings.status_emails === false && !body.resend) return Response.json({ ok: true, skipped: "off" });
  const mail = statusEmail(order, settings, order.status, site);
  // Once per status: clicking Shipped → Packed → Shipped again doesn't email twice.
  if (!body.resend) {
    const { data: before } = await sb.from("order_emails").select("id").eq("order_id", order.id).eq("subject", mail.subject).limit(1);
    if (before?.length) return Response.json({ ok: true, skipped: "already" });
  }
  const sent = await sendEmail({ to: [order.email], ...mail, replyTo: settings.contact_email || admin });
  if (!sent.ok) {
    console.error("Status email failed:", order.order_no, order.status, sent.error);
    return Response.json({ ok: false, error: sent.error }, { status: 502 });
  }
  await sb.from("order_emails").insert({ order_id: order.id, to_email: order.email, subject: mail.subject, body: mail.text, sent_by: admin });
  return Response.json({ ok: true, sent: order.email });
}
