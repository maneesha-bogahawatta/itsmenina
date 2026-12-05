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

export function whatsappLink(
  settings: Settings,
  product: Product,
  options: { size?: string; color?: string; qty?: number; pageUrl?: string },
) {
  const lines = [
    `Hi ${settings.store_name}! 🌼 I'd like to order:`,
    ``,
    `• ${product.name}`,
    `• Price: ${money(product.price, settings.currency ?? "Rs.")}`,
  ];
  if (options.size) lines.push(`• Size: ${options.size}`);
  if (options.color) lines.push(`• Colour: ${options.color}`);
  if (options.qty && options.qty > 1) lines.push(`• Quantity: ${options.qty}`);
  if (options.pageUrl) lines.push(``, options.pageUrl);
  const text = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${cleanPhone(settings.whatsapp_number)}?text=${text}`;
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
  lines: { name: string; qty: number; price: number; size?: string; color?: string }[],
  subtotal: number,
  deliveryFee: number,
  coupon?: { code: string; discount: number } | null,
) {
  const discount = coupon?.discount ?? 0;
  const cur = settings.currency ?? "Rs.";
  const out = [
    `Hi ${settings.store_name}! 🌼 I'd like to place an order.`,
    ``,
    `*Order ${order.order_no}*`,
    ...lines.map((l) => {
      const opts = [l.size && `Size ${l.size}`, l.color && l.color].filter(Boolean).join(", ");
      return `• ${l.qty} × ${l.name}${opts ? ` (${opts})` : ""} — ${money(l.price * l.qty, cur)}`;
    }),
    ``,
    `Subtotal: ${money(subtotal, cur)}`,
    ...(coupon && discount > 0 ? [`Coupon ${coupon.code}: −${money(discount, cur)}`] : []),
    `Delivery: ${deliveryFee ? money(deliveryFee, cur) : "Free"}`,
    `*Total: ${money(subtotal - discount + deliveryFee, cur)}*`,
    ``,
    `Name: ${order.name}`,
    `Phone: ${order.phone}`,
    `Address: ${[order.address, order.city].filter(Boolean).join(", ")}`,
  ];
  if (order.notes) out.push(`Note: ${order.notes}`);
  return out.join("\n");
}

export function deliveryFor(settings: Settings, subtotal: number) {
  if (settings.free_delivery_over != null && subtotal >= settings.free_delivery_over) return 0;
  return settings.delivery_fee ?? 0;
}
