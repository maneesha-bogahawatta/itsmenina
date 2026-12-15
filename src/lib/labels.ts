import type { Category, Product } from "./types";
import { GIFT_FOR, OCCASIONS, type GiftFor, type Occasion } from "./gifts";

/**
 * Gift labels and tags (19 SQL).
 *
 * Every product keeps its one main category (menus, breadcrumbs), and can also carry:
 *  - gift_for:  who it's a good gift for (her, him, kid, anyone)
 *  - occasions: birthday, anniversary, thanks, congrats, just-because
 *  - tags:      free words (lowercase, no #) that search and "You may also like" use
 *
 * Empty gift_for / occasions mean "automatic": worked out from the category, so nothing is blank
 * before the admin has looked at a product (and before the SQL update is installed).
 */

export const GIFT_FOR_KEYS = GIFT_FOR.map((f) => f.key);
export const OCCASION_KEYS = OCCASIONS.map((o) => o.key);

const AUDIENCE_GIFT: Record<string, GiftFor[]> = { girls: ["her"], boys: ["him"], kids: ["kid"], everyone: ["anyone"] };
/** Categories whose items make a good gift for any occasion, unless the admin says otherwise. */
const GIFTY = /chocolate|sweet|treat|cute|gift|plush|toy|jewel|necklace|earring|bracelet|ring|anklet|candle|flower|keepsake/i;

/** The product's category and its parents, nearest first. */
export function categoryChain(categories: Category[], p: Pick<Product, "category_id">): Category[] {
  const out: Category[] = [];
  let c = categories.find((x) => x.id === p.category_id);
  for (let i = 0; c && i < 5; i++) {
    out.push(c);
    const parent: string | null = c.parent_id;
    c = parent ? categories.find((x) => x.id === parent) : undefined;
  }
  return out;
}

export function autoGiftFor(categories: Category[], p: Pick<Product, "category_id">): GiftFor[] {
  const c = categories.find((x) => x.id === p.category_id);
  return c ? AUDIENCE_GIFT[c.audience] ?? ["anyone"] : [];
}

export function autoOccasions(categories: Category[], p: Pick<Product, "category_id" | "name">): Occasion[] {
  const chain = categoryChain(categories, p);
  return chain.some((c) => GIFTY.test(c.name) || GIFTY.test(c.slug)) ? [...OCCASION_KEYS] : [];
}

export function giftForOf(categories: Category[], p: Product): GiftFor[] {
  const own = (p.gift_for ?? []).filter((x): x is GiftFor => (GIFT_FOR_KEYS as string[]).includes(x));
  return own.length ? own : autoGiftFor(categories, p);
}

export function occasionsOf(categories: Category[], p: Product): Occasion[] {
  const own = (p.occasions ?? []).filter((x): x is Occasion => (OCCASION_KEYS as string[]).includes(x));
  return own.length ? own : autoOccasions(categories, p);
}

/** Lowercase, no #, single spaces, no duplicates. */
export function cleanTags(list: string[]): string[] {
  const out: string[] = [];
  for (const raw of list) {
    const t = raw.toLowerCase().replace(/#/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (t && !out.includes(t)) out.push(t);
  }
  return out.slice(0, 30);
}

/** Is this a gift for that person? "anyone" items count too unless strict. */
export function giftFits(categories: Category[], p: Product, who: GiftFor, strict = false): 0 | 1 | 2 {
  if (who === "anyone") return 2;
  const g = giftForOf(categories, p);
  if (g.includes(who)) return 2;
  if (!strict && g.includes("anyone")) return 1;
  return 0;
}

/**
 * How well another product goes with this one, for "You may also like".
 * Same category counts most, then shared tags, sister categories, and being a gift for the same person.
 */
export function relatedScore(categories: Category[], base: Product, other: Product): number {
  if (other.id === base.id) return 0;
  let s = 0;
  const cat = categories.find((c) => c.id === base.category_id);
  const oc = categories.find((c) => c.id === other.category_id);
  if (cat && oc) {
    if (oc.id === cat.id) s += 3;
    else if ((cat.parent_id && (oc.parent_id === cat.parent_id || oc.id === cat.parent_id)) || oc.parent_id === cat.id) s += 2;
    else if (oc.audience === cat.audience) s += 0.5;
  }
  const tags = new Set(base.tags ?? []);
  for (const t of other.tags ?? []) if (tags.has(t)) s += 2;
  const mine = giftForOf(categories, base).filter((x) => x !== "anyone");
  const theirs = giftForOf(categories, other);
  if (mine.some((x) => theirs.includes(x))) s += 1;
  if (s > 0 && other.best_seller) s += 0.75;
  if (s > 0 && !other.in_stock) s -= 1;
  return s;
}
