/** Ready-made size charts the admin can start from, plus helpers for image charts. */
export type ChartTemplate = { key: string; name: string; title: string; body: string };

export const STANDARD_CHARTS: ChartTemplate[] = [
  {
    key: "size-guide-men-shirts",
    name: "Men's shirts (Sri Lanka standard)",
    title: "Size guide · Men's shirts",
    body: "Standard Sri Lankan men's shirt sizes. Measure a shirt that fits you well and compare.\n\n| Size | Collar | Chest | Length | Shoulder | Sleeve (long) |\n|---|---|---|---|---|---|\n| S | 14.5 | 38 | 28 | 17 | 24 |\n| M | 15 | 40 | 29 | 17.5 | 24.5 |\n| L | 15.5 | 42 | 30 | 18 | 25 |\n| XL | 16 | 44 | 31 | 18.5 | 25.5 |\n| XXL | 16.5 | 46 | 32 | 19 | 26 |\n| 3XL | 17 | 48 | 32.5 | 19.5 | 26 |\n\nAll measurements in inches.\n\n- **Collar:** around the base of the neck, with one finger of room.\n- **Chest:** across the chest from armpit to armpit, then double it.\n- **Length:** from the top of the shoulder to the bottom hem.\n\nBetween two sizes? Pick the bigger one, or message us on WhatsApp and we will help.",
  },
  {
    key: "size-guide-women",
    name: "Women's clothing",
    title: "Size guide · Women's clothing",
    body: "Not sure about your size? Message us on WhatsApp with your height and usual size and we will help you choose.\n\n| Size | Bust | Waist | Hip |\n|---|---|---|---|\n| XS | 32 | 26 | 34 |\n| S | 34 | 28 | 36 |\n| M | 36 | 30 | 38 |\n| L | 38 | 32 | 40 |\n| XL | 40 | 34 | 42 |\n\nAll measurements in inches.",
  },
  {
    key: "size-guide-rings",
    name: "Rings",
    title: "Size guide · Rings",
    body: "Measure the inside of a ring that fits you well.\n\n| Size | Inside diameter |\n|---|---|\n| 5 | 15.7 mm |\n| 6 | 16.5 mm |\n| 7 | 17.3 mm |\n| 8 | 18.1 mm |\n| 9 | 18.9 mm |\n\nNo ring to measure? Wrap a strip of paper around your finger, mark where it meets, measure the length in mm and send it to us on WhatsApp.",
  },
  {
    key: "size-guide-men-trousers",
    name: "Men's trousers",
    title: "Size guide · Men's trousers",
    body: "| Size | Waist | Hip | Length |\n|---|---|---|---|\n| 28 | 28 | 36 | 40 |\n| 30 | 30 | 38 | 40.5 |\n| 32 | 32 | 40 | 41 |\n| 34 | 34 | 42 | 41.5 |\n| 36 | 36 | 44 | 42 |\n| 38 | 38 | 46 | 42 |\n\nAll measurements in inches. Measure your waist where you usually wear your trousers.",
  },
  {
    key: "size-guide-kids",
    name: "Kids' clothing",
    title: "Size guide · Kids' clothing",
    body: "| Size | Age | Height (cm) | Chest |\n|---|---|---|---|\n| 0-6M | 0–6 months | 56–68 | 17 |\n| 6-12M | 6–12 months | 68–80 | 18 |\n| 1-2Y | 1–2 years | 80–92 | 19.5 |\n| 3-4Y | 3–4 years | 98–104 | 21 |\n| 5-6Y | 5–6 years | 110–116 | 22.5 |\n| 7-8Y | 7–8 years | 122–128 | 24.5 |\n\nChest in inches. If your child is between sizes, choose the bigger one.",
  },
];

/** An image chart is stored as a page whose body starts with ![alt](https://…). */
const IMG_RE = /^!\[([^\]]*)\]\((https:\/\/[^)\s]+)\)\s*/;

export function chartImage(body: string): { url: string; alt: string; notes: string } | null {
  const m = body.trim().match(IMG_RE);
  return m ? { alt: m[1], url: m[2], notes: body.trim().slice(m[0].length).trim() } : null;
}

export function imageBody(url: string, alt: string, notes: string) {
  const safeAlt = alt.replace(/[[\]]/g, "");
  return `![${safeAlt}](${url})${notes.trim() ? `\n\n${notes.trim()}` : ""}`;
}

/** Path inside the storage bucket for a public URL, or null if it is not one of ours. */
export function storagePath(url: string, bucket: string) {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const i = url.indexOf(marker);
  return i >= 0 ? decodeURIComponent(url.slice(i + marker.length).split("?")[0]) : null;
}
