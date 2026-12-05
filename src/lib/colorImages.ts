import type { Product } from "./types";

/** Photos the admin linked to a colour (only ones still on the product). */
export function colorPhotos(p: Product, color?: string | null): string[] {
  if (!color || !p.color_images) return [];
  const linked = p.color_images[color] ?? [];
  return linked.filter((u) => p.images.includes(u));
}

/** Photos linked to any colour. */
function taggedPhotos(p: Product) {
  return new Set(Object.values(p.color_images ?? {}).flat());
}

/**
 * Gallery to show for the chosen colour: that colour's photos first, then the
 * general photos that are not linked to any colour. Falls back to every photo.
 */
export function galleryFor(p: Product, color?: string | null): string[] {
  const mine = colorPhotos(p, color);
  if (!mine.length) return p.images;
  const tagged = taggedPhotos(p);
  return [...mine, ...p.images.filter((u) => !tagged.has(u))];
}

/** Main picture for a product in a given colour (cart, checkout, quick add). */
export function imageFor(p: Product, color?: string | null): string | undefined {
  return colorPhotos(p, color)[0] ?? p.images[0];
}

/** Keep only colours that still exist and photos that are still on the product. */
export function cleanColorImages(map: Record<string, string[]> | null | undefined, colors: string[], images: string[]) {
  const out: Record<string, string[]> = {};
  for (const c of colors) {
    const list = (map?.[c] ?? []).filter((u) => images.includes(u));
    if (list.length) out[c] = list;
  }
  return out;
}

/** First photo of each colour, for the little pictures on colour buttons. */
export function colorThumbs(p: Product): Record<string, string | undefined> | undefined {
  if (!p.color_images) return undefined;
  const out: Record<string, string | undefined> = {};
  for (const c of p.colors) out[c] = colorPhotos(p, c)[0];
  return Object.values(out).some(Boolean) ? out : undefined;
}
