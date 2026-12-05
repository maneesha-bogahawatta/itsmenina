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
