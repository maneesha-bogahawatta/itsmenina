import { adminFromRequest, adminMessageEmail, sendEmail, serviceClient, siteUrl } from "@/lib/server/email";
import type { Order, Settings } from "@/lib/types";

/** An admin emails a customer about their order. Every email is saved with the order. */
export async function POST(req: Request) {
  const admin = await adminFromRequest(req);
  if (!admin) return Response.json({ ok: false, error: "Please sign in as an admin again" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { order_id?: string; to?: string; subject?: string; message?: string } | null;
  const subject = String(body?.subject ?? "").trim().slice(0, 200);
  const message = String(body?.message ?? "").trim().slice(0, 5000);
  if (!body?.order_id || !subject || !message) return Response.json({ ok: false, error: "Write a subject and a message" }, { status: 400 });

  const sb = serviceClient();
  if (!sb) return Response.json({ ok: false, error: "Email is not set up yet (SUPABASE_SECRET_KEY missing in Vercel)" }, { status: 503 });

  const { data: o } = await sb.from("orders").select("*").eq("id", body.order_id).maybeSingle();
  const order = o as Order | null;
  if (!order) return Response.json({ ok: false, error: "Order not found" }, { status: 404 });
  const to = String(body.to || order.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return Response.json({ ok: false, error: "This order has no valid email address" }, { status: 400 });

  const { data: s } = await sb.from("settings").select("*").eq("id", 1).maybeSingle();
  const settings = (s ?? {}) as Partial<Settings>;
  const mail = adminMessageEmail(order, settings, message, siteUrl(req));
  const sent = await sendEmail({ to: [to], subject, ...mail, replyTo: settings.contact_email || admin });
  if (!sent.ok) return Response.json({ ok: false, error: sent.error }, { status: 502 });

  // Save the address on the order if it had none, and keep a copy of the email.
  if (!order.email) await sb.from("orders").update({ email: to }).eq("id", order.id);
  await sb.from("order_emails").insert({ order_id: order.id, to_email: to, subject, body: message, sent_by: admin });
  return Response.json({ ok: true });
}
