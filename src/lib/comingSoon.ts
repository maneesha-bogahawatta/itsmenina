import type { Category, Product } from "./types";
import { categoryFamily, inDepartment } from "./store";

/**
 * "Coming soon" is worked out from real product counts, never from a setting.
 * The moment a category (or a whole department) gets its first published product,
 * everything that uses these helpers switches back to the normal shop on its own.
 */

export function familyCount(categories: Category[], products: Product[], id: string) {
  const fam = new Set(categoryFamily(categories, id));
  return products.filter((p) => p.category_id && fam.has(p.category_id)).length;
}

export function deptCount(categories: Category[], products: Product[], dept: string) {
  return products.filter((p) => inDepartment(categories, p, dept)).length;
}

/** Product counts for every category family, in one pass. */
export function countsById(categories: Category[], products: Product[]) {
  const out: Record<string, number> = {};
  for (const c of categories) out[c.id] = familyCount(categories, products, c.id);
  return out;
}

/** Which little rail of things to hang, and the jokes that go with it. */
export type SoonTheme = "men" | "kids" | "jewellery" | "accessories" | "women" | "general";

export function themeFor(name: string, audience?: string): SoonTheme {
  const n = name.toLowerCase();
  if (/jewel|necklace|earring|bracelet|ring|anklet/.test(n)) return "jewellery";
  if (/access|bag|clip|cap|hat|scarf|belt/.test(n)) return "accessories";
  if (audience === "kids" || /kid|little|baby|child|toddler/.test(n)) return "kids";
  if (audience === "boys" || /\bmen|boy|guy|gent/.test(n)) return "men";
  if (audience === "girls" || /women|ladies|girl|dress|frock|top|skirt/.test(n)) return "women";
  return "general";
}

type Copy = {
  /** big playful headline; {name} is swapped for the section name */
  headline: string;
  sub: string;
  /** rotating "what we're doing right now" lines */
  status: string[];
  /** what a hanger says when you poke it */
  pokes: string[];
};

export const SOON_COPY: Record<SoonTheme, Copy> = {
  men: {
    headline: "The guys are still choosing an outfit.",
    sub: "{name} is getting ready behind this curtain. Yes, it's taking a while. No, we're not surprised.",
    status: [
      "Ironing collars (carefully this time)…",
      "Arguing about which cap is cooler…",
      "Looking for the other sock…",
      "Asking Nina for a second opinion…",
      "Folding tees into perfect squares…",
    ],
    pokes: ["Bro, not yet!", "Still buttoning up…", "Two more minutes. Maybe ten.", "Hey, that tickles!", "Patience, my friend."],
  },
  kids: {
    headline: "Shh… the little ones' corner is napping.",
    sub: "{name} is busy getting tiny, soft and very cute. It wakes up soon, we promise.",
    status: [
      "Folding very tiny socks…",
      "Counting buttons (we lost count)…",
      "Squeeze-testing every plushie…",
      "Washing it all in extra gentle mode…",
      "Hiding from bedtime…",
    ],
    pokes: ["Zzz… five more minutes!", "Shhh, they're sleeping!", "Tiny clothes, big plans.", "Boop! 🍼", "Not nap time over yet!"],
  },
  jewellery: {
    headline: "We're polishing every sparkle.",
    sub: "{name} is getting its shine on. Good things take a little buffing.",
    status: [
      "Untangling necklaces (send help)…",
      "Helping earrings find their pair…",
      "Teaching rings to sparkle on cue…",
      "Breathing on it and wiping it, very professionally…",
      "Checking every clasp twice…",
    ],
    pokes: ["Careful, freshly polished!", "Ooh, shiny, right?", "Not yet, still sparkling up.", "✨ Soon ✨", "No touching the bling!"],
  },
  accessories: {
    headline: "The little extras are still packing their bags.",
    sub: "{name} is nearly ready. They just can't decide what to bring.",
    status: [
      "Clipping all the hair clips together…",
      "Choosing each bag's best side…",
      "Matching every scrunchie to a mood…",
      "Untwisting the straps…",
      "Making sure nothing gets left behind…",
    ],
    pokes: ["Still packing!", "One sec, where's my zip?", "Almost almost ready.", "Hey, I'm accessorising!", "Soon, cutie."],
  },
  women: {
    headline: "This rail is still getting dressed.",
    sub: "{name} is almost ready for you. Steaming, styling, final mirror check.",
    status: [
      "Steaming out the very last crease…",
      "Picking the perfect hanger…",
      "Doing a final mirror check…",
      "Asking Nina: this one or that one?",
      "Swapping the outfit one more time…",
    ],
    pokes: ["Not yet, still in the fitting room!", "Two minutes, darling.", "Zip me up first!", "Ooh, careful!", "Soon, promise 💛"],
  },
  general: {
    headline: "Almost dressed. Nearly. Kind of.",
    sub: "{name} is getting ready behind the curtain. Check back soon, or let us tell you when it's here.",
    status: [
      "Steaming out the creases…",
      "Straightening every hanger…",
      "Picking out the best pieces…",
      "Asking Nina for the final yes…",
      "Tidying up the shelves…",
    ],
    pokes: ["Not yet!", "Still getting ready…", "Hey, that tickles!", "Soon, promise!", "Patience 💛"],
  },
};

export const NUDGE_REPLIES = [
  "Nudged! Someone dropped a hanger. 😅",
  "Okay okay, they're running now. 🏃",
  "Three nudges? You really want this!",
  "Nina says: soon, pinky promise. 🤞",
  "The team has been told. Twice. Loudly.",
  "Fine, we're opening… just kidding. Leave your email ↓",
];
