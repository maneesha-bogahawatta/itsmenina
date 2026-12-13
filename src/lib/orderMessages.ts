import type { Order, OrderStatus, Settings } from "@/lib/types";

/**
 * What we tell the customer at each step of their order.
 * Used by the status emails (server) and the prefilled WhatsApp messages (admin).
 */
export type UpdateStatus = Exclude<OrderStatus, "new">;
export const UPDATE_STATUSES: UpdateStatus[] = ["confirmed", "packed", "shipped", "delivered", "cancelled"];
export const isUpdateStatus = (s: string): s is UpdateStatus => (UPDATE_STATUSES as string[]).includes(s);

const money = (n: number, cur: string) => `${cur} ${Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

type Msg = { subject: string; title: string; lines: string[] };

export function statusMessage(o: Pick<Order, "order_no" | "customer_name" | "total" | "payment_method" | "payment_status">, s: Partial<Settings> | null, status: UpdateStatus): Msg {
  const store = s?.store_name ?? "itsmenina";
  const cur = s?.currency ?? "Rs.";
  const first = (o.customer_name || "").trim().split(/\s+/)[0] || "there";
  const cash = o.payment_method !== "bank" && o.payment_status !== "paid" ? `Please keep ${money(o.total, cur)} ready for the delivery.` : null;
  switch (status) {
    case "confirmed":
      return {
        subject: `Your order ${o.order_no} is confirmed`,
        title: `Your order is confirmed, ${first}!`,
        lines: [
          `Thank you for shopping with ${store}! We've confirmed your order ${o.order_no} and we're getting it ready.`,
          ...(o.payment_method === "bank" && o.payment_status === "paid" ? ["We received your bank deposit. Thank you!"] : []),
          `We'll let you know when it's packed and on the way.`,
        ],
      };
    case "packed":
      return {
        subject: `Your order ${o.order_no} is packed`,
        title: `Packed with love 💛`,
        lines: [`Hi ${first}, your order ${o.order_no} is packed and will be handed to the courier soon.`],
      };
    case "shipped":
      return {
        subject: `Your order ${o.order_no} is on the way`,
        title: `Your order is on the way!`,
        lines: [
          `Hi ${first}, good news! Your order ${o.order_no} has been sent and should reach you in 2-4 working days.`,
          ...(cash ? [cash] : []),
          `The courier may call you on the number you gave us before delivering.`,
        ],
      };
    case "delivered":
      return {
        subject: `Your order ${o.order_no} was delivered`,
        title: `Delivered! Enjoy, ${first} 💛`,
        lines: [
          `Your order ${o.order_no} has been delivered. We hope you love it!`,
          `If anything isn't right, just reply to this message and we'll help.`,
        ],
      };
    case "cancelled":
      return {
        subject: `Your order ${o.order_no} was cancelled`,
        title: `Your order was cancelled`,
        lines: [
          `Hi ${first}, your order ${o.order_no} has been cancelled.`,
          `If you didn't expect this or have any questions, just reply to this message and we'll sort it out.`,
        ],
      };
  }
}

/** The prefilled WhatsApp text admins send with one tap. */
export function statusWhatsappText(o: Order, s: Partial<Settings> | null, status: UpdateStatus, site: string) {
  const m = statusMessage(o, s, status);
  const store = s?.store_name ?? "itsmenina";
  return [`*${m.title}*`, ``, ...m.lines, ``, `Track your order: ${site}/track-order`, ``, `— ${store}`].join("\n");
}

/** 0771234567 → 94771234567 (Sri Lanka) for wa.me links. */
export function waNumber(phone: string) {
  const d = (phone ?? "").replace(/[^0-9]/g, "");
  return d.length === 10 && d.startsWith("0") ? `94${d.slice(1)}` : d.length === 9 ? `94${d}` : d;
}
