import type { Category, Product } from "./types";

export function searchProducts<T extends { name: string; description: string | null; collab_brand: string | null; colors: string[]; sku: string | null }>(list: T[], q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list.filter((p) => {
    const hay = [p.name, p.description, p.collab_brand, p.sku, ...p.colors].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/* ---------- Recent searches (this device only) ---------- */
const RECENT_KEY = "itsmenina:recent-searches";
export const RECENT_EVENT = "itsmenina:recent-searches";

export function getRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}
function setRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6)));
    window.dispatchEvent(new Event(RECENT_EVENT));
  } catch {
    /* ignore */
  }
}
export function addRecent(term: string) {
  const t = term.trim().replace(/\s+/g, " ").slice(0, 60);
  if (t.length < 2) return;
  setRecent([t, ...getRecent().filter((x) => x.toLowerCase() !== t.toLowerCase())]);
}
export function removeRecent(term: string) {
  setRecent(getRecent().filter((x) => x !== term));
}
export function clearRecent() {
  setRecent([]);
}

/** Categories that hold the most published products: used for "Popular searches" and the rotating hints. */
export function popularTerms(products: Product[], categories: Category[], max = 8): string[] {
  const count = new Map<string, number>();
  for (const p of products) if (p.category_id) count.set(p.category_id, (count.get(p.category_id) ?? 0) + (p.best_seller ? 3 : 1));
  const byCat = categories
    .filter((c) => count.has(c.id))
    .sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0))
    .map((c) => c.name);
  const brands = [...new Set(products.map((p) => p.collab_brand).filter(Boolean) as string[])];
  const seen = new Set<string>();
  return [...byCat, ...brands]
    .filter((t) => {
      const k = t.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, max);
}

/** Splits text so the parts that match the typed words can be highlighted. */
export function highlight(text: string, q: string): { t: string; hit: boolean }[] {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 0);
  if (!words.length) return [{ t: text, hit: false }];
  const esc = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(${esc.join("|")})`, "gi");
  return text
    .split(re)
    .filter(Boolean)
    .map((t) => ({ t, hit: words.includes(t.toLowerCase()) }));
}
