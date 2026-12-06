import type { Product, Settings } from "./types";

export function money(value: number | null | undefined, currency = "Rs.") {
  if (value == null) return "";
  return `${currency} ${Number(value).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  })}`;
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function cleanPhone(n: string | null | undefined) {
  return (n ?? "").replace(/[^0-9]/g, "");
}

/** The shop's public address (never a preview/protected deployment URL). */
export function siteUrl() {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  return typeof window !== "undefined" ? window.location.origin : "";
}

// Note: WhatsApp shows emoji from wa.me links as "?" on some phones and computers,
// so messages we pre-write use plain text only.
export function whatsappLink(
  settings: Settings,
  product: Product,
  options: { size?: string; color?: string; qty?: number },
) {
  const lines = [
    `Hi ${settings.store_name}! I'd like to ask about:`,
    ``,
    `*${product.name}*`,
    `Price: ${money(product.price, settings.currency ?? "Rs.")}`,
  ];
  if (options.size) lines.push(`Size: ${options.size}`);
  if (options.color) lines.push(`Colour: ${options.color}`);
  if (options.qty && options.qty > 1) lines.push(`Quantity: ${options.qty}`);
  lines.push(``, `${siteUrl()}/product/${product.slug}`);
  return plainWhatsappLink(settings, lines.join("\n"));
}

export function plainWhatsappLink(settings: Settings, message: string) {
  return `https://wa.me/${cleanPhone(settings.whatsapp_number)}?text=${encodeURIComponent(message)}`;
}

export function isNew(p: Product) {
  return p.is_new;
}

export function orderWhatsappText(
  settings: Settings,
  order: { order_no: string; name: string; phone: string; address: string; city: string; notes: string },
  lines: { name: string; qty: number; price: number; size?: string; color?: string; sku?: string | null }[],
  subtotal: number,
  deliveryFee: number,
  coupon?: { code: string; discount: number; label?: string } | null,
  payment?: "cod" | "bank" | null,
) {
  const discount = coupon?.discount ?? 0;
  const cur = settings.currency ?? "Rs.";
  const m = (n: number) => money(n, cur);
  let couponLabel = (coupon?.label ?? "").replace(/\s*\(demo\)/, "");
  const pct = /^([\d.]+)% off$/.exec(couponLabel);
  // A % coupon that hit its maximum: say so, so the numbers add up for the customer.
  if (pct && discount < Math.round((subtotal * Number(pct[1])) / 100)) couponLabel = `${pct[1]}% off, max ${m(discount)}`;
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const out = [
    `Hi ${settings.store_name}! I'd like to place an order.`,
    ``,
    `*ORDER ${order.order_no}*`,
    ``,
    `*Items (${count})*`,
    ...lines.flatMap((l, i) => {
      const opts = [l.size && `Size ${l.size}`, l.color].filter(Boolean).join(", ");
      return [
        `${i + 1}. ${l.name}${opts ? ` (${opts})` : ""}`,
        `    ${l.qty} x ${m(l.price)} = ${m(l.price * l.qty)}${l.sku ? `  [${l.sku}]` : ""}`,
      ];
    }),
    ``,
    `*Bill*`,
    `Subtotal: ${m(subtotal)}`,
    ...(coupon && discount > 0 ? [`Coupon ${coupon.code}${couponLabel ? ` (${couponLabel})` : ""}: - ${m(discount)}`] : []),
    `Delivery: ${deliveryFee ? m(deliveryFee) : "Free"}`,
    `*Total to pay: ${m(subtotal - discount + deliveryFee)}*`,
    ...(coupon && discount > 0 ? [`(You save ${m(discount)})`] : []),
    ``,
    `*Delivery details*`,
    `Name: ${order.name}`,
    `Phone: ${order.phone}`,
    `Address: ${order.address.split(/\n/).map((x) => x.trim().replace(/,$/, "")).filter(Boolean).join(", ")}`,
    `City: ${order.city}`,
  ];
  if (order.notes.trim()) out.push(`Note: ${order.notes.trim()}`);
  const total = m(subtotal - discount + deliveryFee);
  const pay =
    payment === "bank"
      ? [`*Payment: Bank deposit*`, `I've paid ${total} and uploaded my payment slip with this order. Please confirm when you receive it.`]
      : payment === "cod"
        ? [`*Payment: Cash on delivery*`, `I'll pay ${total} when my parcel arrives.`]
        : [`Payment: cash on delivery or bank transfer`];
  out.push(``, ...pay, ``, `Track this order: ${siteUrl()}/track-order`);
  return out.join("\n");
}

export function deliveryFor(settings: Settings, subtotal: number) {
  if (settings.free_delivery_over != null && subtotal >= settings.free_delivery_over) return 0;
  return settings.delivery_fee ?? 0;
}

export const NINA_TIKTOK = "https://www.tiktok.com/@nina_0_0_";

/**
 * The shop's TikTok profile link. Uses the admin setting when it points at a profile,
 * otherwise Nina's page. A normal https link opens the TikTok app on phones that have it.
 */
export function tiktokLink(s: { tiktok_url: string | null }) {
  let u = (s.tiktok_url ?? "").trim();
  if (/^@[\w.]+$/.test(u)) u = `https://www.tiktok.com/${u}`;
  else if (u && !/^https?:\/\//i.test(u)) u = `https://${u}`;
  return /tiktok\.com\/@[\w.]+/i.test(u) ? u : NINA_TIKTOK;
}
