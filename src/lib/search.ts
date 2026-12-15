import type { Category, Product } from "./types";
import { GIFT_FOR, OCCASIONS, type GiftFor, type Occasion } from "./gifts";
import { categoryChain, giftFits, occasionsOf } from "./labels";

/* ---------- Understanding what people type ---------- */

/** Little words that say nothing about the product. */
const STOP = new Set("a an the for to of and or with my our your some something me i im want need looking idea ideas buy on in from any please".split(" "));

/** Words for people. Demographic words (men, women, kids) find their section; the rest (dad, wife…) also mean "a gift". */
const PEOPLE: Record<string, { who: GiftFor; gift: boolean }> = {};
const addPeople = (who: GiftFor, gift: boolean, words: string) => words.split(" ").forEach((w) => (PEOPLE[w] = { who, gift }));
addPeople("him", false, "men man mens men's male gents boys boy");
addPeople("him", true, "him he his guy guys boyfriend bf husband hubby dad daddy father brother bro uncle grandpa grandfather fiance");
addPeople("her", false, "women woman womens women's ladies lady female girls girl");
addPeople("her", true, "her she hers girlfriend gf wife wifey mum mom mummy mommy mother sister sis aunt aunty auntie grandma grandmother granny fiancee");
addPeople("kid", false, "kid kids child children childrens baby babies toddler toddlers newborn");
addPeople("kid", true, "son daughter nephew niece");

const GIFT_WORDS = new Set("gift gifts gifting present presents surprise hamper hampers".split(" "));
const OCCASION_WORDS: Record<string, Occasion> = {
  birthday: "birthday", birthdays: "birthday", bday: "birthday", "b'day": "birthday",
  anniversary: "anniversary", anniversaries: "anniversary", valentine: "anniversary", valentines: "anniversary", "valentine's": "anniversary",
  thanks: "thanks", thank: "thanks", thankyou: "thanks", appreciation: "thanks",
  congrats: "congrats", congratulations: "congrats", graduation: "congrats", graduate: "congrats", promotion: "congrats", wedding: "congrats",
};

/** "earrings" → "earring", "dresses" → "dress", "berries" → "berry". Used on both sides, so it only has to be consistent. */
export function stem(w: string): string {
  w = w.replace(/'s$/, "").replace(/'/g, "");
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && /(ss|x|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/#/g, " ")
    .split(/[^a-z0-9'&]+/)
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter(Boolean);

export type Understood = {
  /** Who it's for, from words like men, him, dad, wife, kids. */
  who: GiftFor | null;
  /** The words that said who (kept so a product called "Dad Mug" still matches "dad"). */
  whoWords: string[];
  /** They're shopping for a gift: "gift", "present", an occasion, or a word like dad / wife / "for him". */
  gift: boolean;
  giftWords: string[];
  occasion: Occasion | null;
  occasionWords: string[];
  /** Everything else, stemmed: each must be found in the product. */
  terms: string[];
};

export function understand(q: string): Understood {
  const raw = words(q);
  const u: Understood = { who: null, whoWords: [], gift: false, giftWords: [], occasion: null, occasionWords: [], terms: [] };
  raw.forEach((w, i) => {
    const person = PEOPLE[w] ?? PEOPLE[stem(w)];
    if (person) {
      u.who ??= person.who;
      u.whoWords.push(stem(w));
      // "gift for men", "something for my boyfriend": "for" before a person means a gift
      if (person.gift || raw.slice(Math.max(0, i - 2), i).includes("for")) u.gift = true;
    } else if (GIFT_WORDS.has(w)) {
      u.gift = true;
      u.giftWords.push(stem(w));
    } else if (OCCASION_WORDS[w]) {
      u.occasion ??= OCCASION_WORDS[w];
      u.occasionWords.push(stem(w));
      u.gift = true;
    } else if (!STOP.has(w)) u.terms.push(stem(w));
  });
  return u;
}

/** Short label for what search understood, e.g. "Gifts for him", "Birthday gifts", or null. */
export function understoodLabel(u: Understood): string | null {
  const who = u.who ? GIFT_FOR.find((f) => f.key === u.who)!.label.replace(/^For /, "for ") : "";
  const occ = u.occasion ? OCCASIONS.find((o) => o.key === u.occasion)!.label : "";
  if (u.gift && (who || occ)) return `${occ ? `${occ} gifts` : "Gifts"}${who ? ` ${who}` : ""}`;
  if (u.gift) return "Gift ideas";
  return null;
}

/* ---------- Matching and ranking ---------- */

type Indexed = { cats: Category[]; fields: { w: number; words: string[] }[]; all: Set<string> };
const cache = new WeakMap<Product, Indexed>();

function indexOf(p: Product, categories: Category[]): Indexed {
  const hit = cache.get(p);
  if (hit && hit.cats === categories) return hit;
  const f = (w: number, ...texts: (string | null | undefined)[]) => {
    const ws = texts.flatMap((t) => (t ? words(t) : []));
    // "t-shirt" also as "tshirt"
    for (const t of texts) if (t) for (const m of t.toLowerCase().matchAll(/[a-z0-9]+(?:-[a-z0-9]+)+/g)) ws.push(m[0].replace(/-/g, ""));
    return { w, words: ws.map(stem) };
  };
  const chain = categoryChain(categories, p);
  const fields = [
    f(6, p.name),
    f(5, ...(p.tags ?? [])),
    f(4, ...chain.map((c) => c.name), p.collab_brand),
    f(3, ...p.colors, p.sku),
    f(1, p.description, p.details),
  ];
  const idx = { cats: categories, fields, all: new Set(fields.flatMap((x) => x.words)) };
  cache.set(p, idx);
  return idx;
}

/** Best weight of a field holding this word (whole word, or the start of one while typing "neckl…"). */
function wordWeight(ix: Indexed, term: string): number {
  let best = 0;
  for (const fl of ix.fields) {
    if (fl.w <= best) continue;
    if (fl.words.some((w) => w === term || (term.length >= 2 && w.startsWith(term)))) best = fl.w;
  }
  return best;
}
const hasAny = (ix: Indexed, list: string[]) => list.some((w) => ix.all.has(w));

/**
 * Search that understands people and gifts, ranked best match first.
 * "gift for men" → gifts for him (men's pieces first, then chocolates and other gifts for anyone).
 * Words are matched whole, so "men" no longer finds "women".
 */
export function searchProducts(list: Product[], q: string, categories: Category[]): Product[] {
  const u = understand(q);
  if (!q.trim()) return list;
  if (!u.terms.length && !u.who && !u.gift) return [];

  const run = (minTerms: number) => {
    const scored: { p: Product; s: number; i: number }[] = [];
    list.forEach((p, i) => {
      const ix = indexOf(p, categories);
      let s = 0;
      let matched = 0;
      for (const t of u.terms) {
        const w = wordWeight(ix, t);
        if (w) {
          matched++;
          s += w;
        }
      }
      if (matched < minTerms) return;

      if (u.who) {
        const fit = giftFits(categories, p, u.who, !u.gift);
        if (fit === 2) s += 10;
        else if (fit === 1) s += 2;
        else if (hasAny(ix, u.whoWords)) s += 4;
        else return;
      }
      const occ = occasionsOf(categories, p);
      if (u.occasion) {
        if (occ.includes(u.occasion)) s += 3;
        else if (hasAny(ix, u.occasionWords)) s += 3;
        else if (!u.terms.length && !u.who) return;
      }
      if (u.gift) {
        if (occ.length || hasAny(ix, u.giftWords)) s += 3;
        else if (!u.terms.length && !u.who) return;
      }
      if (u.terms.length && p.name.toLowerCase().includes(u.terms.join(" "))) s += 4;
      s += (p.best_seller ? 1 : 0) + (p.featured ? 0.5 : 0) - (p.in_stock === false ? 3 : 0);
      scored.push({ p, s, i });
    });
    return scored.sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.p);
  };

  const strict = run(u.terms.length);
  // Nothing has every word: show what has the most of them rather than an empty page
  if (!strict.length && u.terms.length > 1) return run(1);
  return strict;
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
