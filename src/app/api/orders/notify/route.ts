import { adminOrderEmail, sendConfirmation, sendEmail, serviceClient, siteUrl } from "@/lib/server/email";
import type { Order, Settings } from "@/lib/types";

/**
 * Called by the checkout right after an order is placed.
 * Emails the admins the full order (once per order) and sends the customer a confirmation.
 * The caller must know the order number and the phone number on it, like Track order.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { order_no?: string; phone?: string } | null;
  const orderNo = String(body?.order_no ?? "").trim().toUpperCase().slice(0, 30);
  const phone9 = String(body?.phone ?? "").replace(/[^0-9]/g, "").slice(-9);
  if (!orderNo || phone9.length < 9) return Response.json({ ok: false, error: "Missing order" }, { status: 400 });

  const sb = serviceClient();
  if (!sb) return Response.json({ ok: false, error: "Order emails are not set up yet" }, { status: 503 });

  const { data: rows } = await sb.from("orders").select("*").ilike("order_no", orderNo).limit(1);
  const order = rows?.[0] as (Order & { admin_emailed_at?: string | null }) | undefined;
  if (!order || order.phone.replace(/[^0-9]/g, "").slice(-9) !== phone9) {
    return Response.json({ ok: false, error: "Order not found" }, { status: 404 });
  }
  // Only for fresh orders, and only once.
  if (order.admin_emailed_at || Date.now() - new Date(order.created_at).getTime() > 2 * 60 * 60 * 1000) {
    return Response.json({ ok: true, skipped: true });
  }
  const { data: claimed } = await sb
    .from("orders")
    .update({ admin_emailed_at: new Date().toISOString() })
    .eq("id", order.id)
    .is("admin_emailed_at", null)
    .select("id");
  if (!claimed?.length) return Response.json({ ok: true, skipped: true });

  const { data: s } = await sb.from("settings").select("*").eq("id", 1).maybeSingle();
  const settings = (s ?? {}) as Partial<Settings> & { order_alerts?: boolean };
  const site = siteUrl(req);
  const result: { admins?: string; customer?: string } = {};

  if (settings.order_alerts !== false) {
    const { data: admins } = await sb.from("admins").select("email, order_emails");
    // The shop's own inbox always gets it too: the sending Gmail, the Contact email in Settings,
    // and any extra addresses in ORDER_ALERT_EMAILS (comma-separated).
    const to = [
      ...(admins ?? []).filter((a) => a.order_emails !== false).map((a) => a.email as string),
      process.env.GMAIL_USER ?? "",
      settings.contact_email ?? "",
      ...(process.env.ORDER_ALERT_EMAILS ?? "").split(","),
    ].map((e) => e.trim()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
    const mail = adminOrderEmail(order, settings, site);
    const sent = await sendEmail({ to, ...mail, replyTo: order.email || null });
    result.admins = sent.ok ? "sent" : sent.error;
    // Let a retry happen if it failed.
    if (!sent.ok) await sb.from("orders").update({ admin_emailed_at: null }).eq("id", order.id);
  }

  // The customer's confirmation: sent once, and the result is saved on the order so admins can see it and resend.
  if (order.email && !(order as Order & { customer_emailed_at?: string | null }).customer_emailed_at) {
    const sent = await sendConfirmation(sb, order, settings, site, null);
    result.customer = sent.ok ? "sent" : sent.error;
  } else if (!order.email) {
    result.customer = "no email on the order";
  }

  if (result.admins && result.admins !== "sent") console.error("Order email to admins failed:", order.order_no, result.admins);
  return Response.json({ ok: true, ...result });
}
