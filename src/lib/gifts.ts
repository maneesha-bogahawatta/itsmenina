import type { CartItem, Category, Product } from "./types";

/**
 * Gift box builder.
 *
 * Boxes and wrapping are ordinary products in two hidden categories, so the admin manages them
 * in Products (photo, name, price, on/off) and checkout charges for them like any other item.
 * These categories never show in the shop, menus or search.
 */
export const GIFT_BOX_SLUG = "gift-boxes";
export const GIFT_WRAP_SLUG = "gift-wrapping";
/** One product here = the gift packing charge added to every gift box (its price is set in Admin → Gift boxes). */
export const GIFT_FEE_SLUG = "gift-packing";
export const PACKAGING_SLUGS = [GIFT_BOX_SLUG, GIFT_WRAP_SLUG, GIFT_FEE_SLUG];

export type GiftFor = "her" | "him" | "kid" | "anyone";
export type Occasion = "birthday" | "anniversary" | "thanks" | "congrats" | "just-because";

export const GIFT_FOR: { key: GiftFor; label: string; emoji: string; audiences: string[] }[] = [
  { key: "her", label: "For her", emoji: "💐", audiences: ["girls", "everyone"] },
  { key: "him", label: "For him", emoji: "🎩", audiences: ["boys", "everyone"] },
  { key: "kid", label: "For a little one", emoji: "🧸", audiences: ["kids", "everyone"] },
  { key: "anyone", label: "For anyone", emoji: "💛", audiences: ["girls", "boys", "kids", "everyone"] },
];

export const OCCASIONS: { key: Occasion; label: string; emoji: string; notes: string[] }[] = [
  {
    key: "birthday",
    label: "Birthday",
    emoji: "🎂",
    notes: ["Happy birthday! May this year be your sweetest one yet.", "Another year more wonderful. Happy birthday, love!", "Made you a little box of happy. Happy birthday!"],
  },
  {
    key: "anniversary",
    label: "Anniversary",
    emoji: "💞",
    notes: ["Every day with you is my favourite. Happy anniversary.", "Still choosing you, every single day.", "To us, and to many more years of this."],
  },
  {
    key: "thanks",
    label: "Thank you",
    emoji: "🌼",
    notes: ["Thank you for being you. This is a little hug in a box.", "You made my day so many times. Thank you!", "A small thank you for a big heart."],
  },
  {
    key: "congrats",
    label: "Congrats",
    emoji: "🎓",
    notes: ["So proud of you! You did it.", "Big congratulations! The best is yet to come.", "Look at you go! Congratulations."],
  },
  {
    key: "just-because",
    label: "Just because",
    emoji: "💛",
    notes: ["No reason. Just thinking of you.", "Saw these and thought of you.", "A little box of smiles, just because."],
  },
];

export type GiftMeta = {
  id: string;
  for: GiftFor;
  occasion: Occasion;
  to: string;
  from: string;
  message: string;
  hidePrices: boolean;
  /** Names kept here too, so the order note reads well even with the built-in (free) options. */
  boxName: string;
  wrapName: string;
  /** Product ids of the box and wrap, if they are real products (charged at checkout). */
  boxId: string | null;
  wrapId: string | null;
  /** The gift packing charge's product id, if the shop charges one. */
  feeId?: string | null;
};

/** A box or wrap the shopper can choose. Real products, or the built-in ones until the admin adds their own. */
export type PackOption = {
  id: string;
  name: string;
  price: number;
  image: string | null;
  description: string | null;
  /** true = a real product, added to the cart and charged */
  real: boolean;
  colour: string;
  accent: string;
};

/** Picks colours for the box drawing from the option's name. */
export function packColours(name: string): { colour: string; accent: string } {
  const n = name.toLowerCase();
  if (/blush|pink|rose|peony/.test(n)) return { colour: "#f6c6d2", accent: "#b8325a" };
  if (/kraft|brown|natural|paper|rustic/.test(n)) return { colour: "#d9b48a", accent: "#7a4b23" };
  if (/black|noir|midnight/.test(n)) return { colour: "#262a36", accent: "#f4b400" };
  if (/navy|blue/.test(n)) return { colour: "#1e2a44", accent: "#f4b400" };
  if (/white|ivory|pearl|cream/.test(n)) return { colour: "#f7f3ec", accent: "#c9a24a" };
  if (/red|ruby|berry/.test(n)) return { colour: "#c8264b", accent: "#ffd7e0" };
  if (/lilac|lavender|purple/.test(n)) return { colour: "#d9c8f0", accent: "#6b3fa0" };
  if (/mint|sage|green/.test(n)) return { colour: "#cfe8da", accent: "#1d7a55" };
  if (/gold|yellow|sun/.test(n)) return { colour: "#fbe3a0", accent: "#b07c00" };
  return { colour: "#f6c6d2", accent: "#b8325a" };
}

/** Used until the admin adds products to the Gift boxes / Gift wrapping categories. Not charged. */
export const BUILTIN_BOXES: PackOption[] = [
  { id: "builtin-box-blush", name: "Blush keepsake box", price: 0, image: null, description: "Soft pink, keeps forever", real: false, ...packColours("blush") },
  { id: "builtin-box-kraft", name: "Kraft classic box", price: 0, image: null, description: "Natural and simple", real: false, ...packColours("kraft") },
];
export const BUILTIN_WRAPS: PackOption[] = [
  { id: "builtin-wrap-satin", name: "Satin ribbon bow", price: 0, image: null, description: "A big berry bow on top", real: false, colour: "#b8325a", accent: "#b8325a" },
  { id: "builtin-wrap-gold", name: "Gold ribbon & dried flower", price: 0, image: null, description: "Golden ribbon with a little flower", real: false, colour: "#e0a800", accent: "#e0a800" },
];

export function toPackOption(p: Product, kind: "box" | "wrap"): PackOption {
  const c = packColours(`${p.name} ${p.colors[0] ?? ""}`);
  return {
    id: p.id,
    name: p.name,
    price: p.price,
    image: p.images[0] ?? null,
    description: p.description,
    real: true,
    ...(kind === "wrap" ? { colour: c.accent, accent: c.accent } : c),
  };
}

export function isPackagingCategory(c: Pick<Category, "slug">) {
  return PACKAGING_SLUGS.includes(c.slug);
}

/** The builder's shelves, worked out from the shop's own category names. */
export type Shelf = { key: string; label: string; emoji: string; categoryIds: string[] };

export function giftShelves(categories: Category[]): Shelf[] {
  const tops = categories.filter((c) => !c.parent_id);
  const family = (id: string): string[] => [id, ...categories.filter((c) => c.parent_id === id).flatMap((c) => family(c.id))];
  const pick = (re: RegExp) => tops.filter((c) => re.test(c.name) || re.test(c.slug)).flatMap((c) => family(c.id));
  const shelves: Shelf[] = [
    { key: "chocolates", label: "Chocolates", emoji: "🍫", categoryIds: pick(/chocolate|sweet|treat/i) },
    { key: "jewellery", label: "Jewellery", emoji: "💍", categoryIds: pick(/jewel|necklace|earring|bracelet|ring/i) },
    { key: "cute", label: "Cute gifts", emoji: "🧸", categoryIds: pick(/cute|gift|plush|toy/i) },
    { key: "accessories", label: "Accessories", emoji: "🎀", categoryIds: pick(/access|bag|clip/i) },
  ];
  return shelves;
}

/** Emoji to stand in for a product photo in the box drawing. */
export function giftEmoji(categories: Category[], p: Product) {
  const names: string[] = [];
  let c = categories.find((x) => x.id === p.category_id);
  for (let i = 0; c && i < 4; i++) {
    names.push(c.name);
    const parent: string | null = c.parent_id;
    c = parent ? categories.find((x) => x.id === parent) : undefined;
  }
  const s = `${p.name} ${names.join(" ")}`.toLowerCase();
  if (/chocolate|truffle|cocoa|sweet|candy/.test(s)) return "🍫";
  if (/necklace|pendant/.test(s)) return "📿";
  if (/earring|ring|jewel|bracelet|anklet/.test(s)) return "💍";
  if (/plush|bunny|teddy|bear|toy/.test(s)) return "🧸";
  if (/candle/.test(s)) return "🕯️";
  if (/mug|cup/.test(s)) return "☕";
  if (/flower|rose|bouquet/.test(s)) return "🌷";
  if (/clip|scrunch|bow|ribbon|hair/.test(s)) return "🎀";
  if (/bag|tote|purse/.test(s)) return "👜";
  if (/cap|hat/.test(s)) return "🧢";
  if (/tee|shirt|dress|top|cardigan|romper/.test(s)) return "👗";
  return "🎁";
}

export const GIFTS_KEY = "itsmenina:gifts";

/** The gift box notes added to the order, so the team knows what to pack and what to write on the card. */
export function giftNotes(cart: CartItem[], gifts: Record<string, GiftMeta>, products: Product[]) {
  const ids = [...new Set(cart.map((c) => c.gift).filter(Boolean))] as string[];
  return ids
    .map((id, n) => {
      const g = gifts[id];
      if (!g) return "";
      const items = cart
        .filter((c) => c.gift === id && ![g.boxId, g.wrapId, g.feeId].includes(c.product_id))
        .map((c) => {
          const p = products.find((x) => x.id === c.product_id);
          return `${c.qty} x ${p?.name ?? "item"}${[c.size, c.color].filter(Boolean).length ? ` (${[c.size, c.color].filter(Boolean).join(", ")})` : ""}`;
        });
      const occ = OCCASIONS.find((o) => o.key === g.occasion)?.label ?? "";
      return [
        `🎁 GIFT BOX ${ids.length > 1 ? n + 1 : ""}`.trim() + ` · ${occ}`,
        `Box: ${g.boxName} · Wrap: ${g.wrapName}`,
        `Inside: ${items.join("; ")}`,
        g.to || g.from ? `Card: To ${g.to || "-"}, from ${g.from || "-"}` : "",
        g.message ? `Message: "${g.message}"` : "",
        g.hidePrices ? "No prices in the parcel" : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .filter(Boolean)
    .join("\n\n");
}
