import type { Category, Product, Settings } from "./types";

// Shown only until Supabase is connected, so the site never looks empty.
export const defaultSettings: Settings = {
  store_name: "itsmenina",
  tagline: "Little treasures, softly made",
  whatsapp_number: "94770000000",
  currency: "Rs.",
  hero_title: "Make a wish, little one",
  hero_subtitle:
    "Jewellery, clothes and tiny treasures for the fans of Nina stories.",
  hero_image_url: null,
  announcement: "Orders are placed on WhatsApp — we reply with love 🌼",
  tiktok_url: "https://www.tiktok.com/",
  instagram_url: null,
  about_text:
    "itsmenina began as a handful of gentle stories on TikTok. Nina's world is calm, warm and a little magical, like a dandelion at golden hour. This little shop brings that feeling to things you can wear and keep.",
};

export const demoCategories: Category[] = [
  { id: "c1", name: "Jewellery", slug: "jewellery", audience: "girls", description: "Dainty pieces that catch the light", image_url: null, sort_order: 1 },
  { id: "c2", name: "Girls' Clothes", slug: "girls-clothes", audience: "girls", description: "Soft, comfy and dreamy outfits", image_url: null, sort_order: 2 },
  { id: "c3", name: "Accessories", slug: "accessories", audience: "everyone", description: "Clips, bags and little extras", image_url: null, sort_order: 3 },
  { id: "c4", name: "Boys' Corner", slug: "boys-corner", audience: "boys", description: "Cool, calm picks for the boys", image_url: null, sort_order: 4 },
];

const p = (
  id: string,
  name: string,
  category_id: string,
  price: number,
  extra: Partial<Product> = {},
): Product => ({
  id,
  name,
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  description:
    "A gentle little piece from the itsmenina collection. Made to feel soft, look sweet and last for many golden afternoons.",
  price,
  compare_at_price: null,
  category_id,
  images: [],
  sizes: [],
  colors: [],
  in_stock: true,
  featured: false,
  is_published: true,
  collab_brand: null,
  sort_order: 0,
  ...extra,
});

export const demoProducts: Product[] = [
  p("p1", "Dandelion Wish Necklace", "c1", 2450, { featured: true, colors: ["Gold", "Silver"] }),
  p("p2", "Golden Hour Hoop Earrings", "c1", 1850, { featured: true, compare_at_price: 2200 }),
  p("p3", "Seed Pearl Bracelet", "c1", 1650, { colors: ["Cream", "Blush"] }),
  p("p4", "Meadow Linen Dress", "c2", 5900, { featured: true, sizes: ["XS", "S", "M", "L"], colors: ["Cream", "Sage"] }),
  p("p5", "Soft Cloud Cardigan", "c2", 4750, { sizes: ["S", "M", "L"] }),
  p("p6", "Sunlit Ribbon Hair Clips", "c3", 950, { featured: true, colors: ["Butter", "Olive", "White"] }),
  p("p7", "Little Wishes Tote Bag", "c3", 2100),
  p("p8", "Quiet Field Tee", "c4", 2900, { sizes: ["S", "M", "L", "XL"], colors: ["Olive", "Sand"] }),
  p("p9", "Breeze Cap", "c4", 1950, { in_stock: false }),
];
