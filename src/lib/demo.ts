import type { Banner, Category, InfoPage, Product, Settings } from "./types";

// Shown only until Supabase is connected, so the site never looks empty.
export const defaultSettings: Settings = {
  store_name: "itsmenina",
  tagline: "Cute finds for Nina fans",
  whatsapp_number: "94770000000",
  currency: "Rs.",
  hero_title: "Cute styles, happy smiles",
  hero_subtitle: "Sparkly jewellery and fun outfits for girls, plus cool picks for boys. Loved by the Nina stories fam.",
  hero_image_url: null,
  announcement: "Free island-wide delivery over Rs. 7,500 💖",
  tiktok_url: "https://www.tiktok.com/",
  instagram_url: null,
  about_text:
    "itsmenina started with the Nina stories on TikTok, and the fam kept asking where to get Nina's cute looks. So here they are! Fun jewellery, comfy clothes and little treats, picked by Nina and shipped to your door.",
  messenger_url: null,
  contact_phone: null,
  contact_email: null,
  address: null,
  opening_hours: "Every day · 9.00 AM to 8.00 PM (WhatsApp)",
  delivery_fee: 400,
  free_delivery_over: 7500,
  popup_enabled: true,
  popup_title: "Want 10% off? 💖",
  popup_text: "Join the itsmenina club and get 10% off your first order.",
  discount_code: "WISH10",
};

const c = (id: string, name: string, slug: string, audience: Category["audience"], sort: number, parent: string | null = null, description: string | null = null): Category => ({
  id, name, slug, audience, parent_id: parent, description, image_url: null, sort_order: sort,
});

export const demoCategories: Category[] = [
  c("c1", "Jewellery", "jewellery", "girls", 1, null, "Dainty pieces that catch the light"),
  c("c2", "Girls' Clothes", "girls-clothes", "girls", 2, null, "Soft, comfy and dreamy outfits"),
  c("c3", "Accessories", "accessories", "everyone", 3, null, "Clips, bags and little extras"),
  c("c4", "Boys' Corner", "boys-corner", "boys", 4, null, "Cool, calm picks for the boys"),
  c("c5", "Little Ones", "little-ones", "kids", 5, null, "Tiny outfits and soft toys"),
  c("c11", "Necklaces", "necklaces", "girls", 1, "c1"),
  c("c12", "Earrings", "earrings", "girls", 2, "c1"),
  c("c13", "Bracelets", "bracelets", "girls", 3, "c1"),
  c("c21", "Dresses", "dresses", "girls", 1, "c2"),
  c("c22", "Tops & Cardigans", "tops", "girls", 2, "c2"),
  c("c41", "T-shirts", "boys-tees", "boys", 1, "c4"),
  c("c42", "Caps & Bags", "boys-caps", "boys", 2, "c4"),
];

const p = (id: string, name: string, category_id: string, price: number, extra: Partial<Product> = {}): Product => ({
  id,
  name,
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  description:
    "A cute favourite from the itsmenina collection. Comfy, pretty and made to be shown off!",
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
  sku: `NN-${id.toUpperCase()}0${price % 97}`,
  stock_qty: null,
  details: "Material: Stainless steel, gold plated\nCare: Keep dry, store in the pouch",
  is_new: false,
  best_seller: false,
  sort_order: 0,
  ...extra,
});

export const demoProducts: Product[] = [
  p("p1", "Little Star Necklace", "c11", 2450, { featured: true, best_seller: true, colors: ["Gold", "Silver"], stock_qty: 3 }),
  p("p2", "Candy Hoop Earrings", "c12", 1850, { featured: true, is_new: true, compare_at_price: 2200 }),
  p("p3", "Seed Pearl Bracelet", "c13", 1650, { colors: ["Cream", "Blush"], best_seller: true }),
  p("p4", "Sunny Linen Dress", "c21", 5900, { featured: true, is_new: true, sizes: ["XS", "S", "M", "L"], colors: ["Cream", "Sage"], details: "Fabric: Linen blend\nFit: Relaxed\nOccasion: Everyday, weekend\nModel: 5'5\", wearing S" }),
  p("p5", "Cloud Cardigan", "c22", 4750, { sizes: ["S", "M", "L"], best_seller: true, compare_at_price: 5500, details: "Fabric: Cotton knit\nFit: Oversized" }),
  p("p6", "Sunlit Ribbon Hair Clips", "c3", 950, { featured: true, is_new: true, colors: ["Butter", "Olive", "White"] }),
  p("p7", "Little Wishes Tote Bag", "c3", 2100, { is_new: true, collab_brand: "Paper Moon" }),
  p("p8", "Cool Kid Tee", "c41", 2900, { sizes: ["S", "M", "L", "XL"], colors: ["Olive", "Sand"], is_new: true, best_seller: true, details: "Fabric: 100% cotton\nFit: Regular" }),
  p("p9", "Breeze Cap", "c42", 1950, { in_stock: false }),
  p("p10", "Tiny Sunshine Romper", "c5", 3200, { sizes: ["0-6M", "6-12M", "1-2Y"], is_new: true, details: "Fabric: Organic cotton\nCare: Gentle wash" }),
  p("p11", "Sleepy Bunny Plush", "c5", 2650, { best_seller: true }),
  p("p12", "Wish Jar Charm Bracelet", "c13", 1990, { is_new: true, collab_brand: "Paper Moon", stock_qty: 2 }),
];

export const demoBanners: Banner[] = [
  { id: "b1", title: "Cute styles, happy smiles", subtitle: "Sparkly jewellery and fun outfits for girls, plus cool picks for boys. Loved by the Nina stories fam.", image_url: null, link_url: "/shop", button_text: "Shop now", sort_order: 1, active: true },
  { id: "b2", title: "Fresh drops are here!", subtitle: "New jewellery and outfits landed this week. Grab yours before they sell out!", image_url: null, link_url: "/new-arrivals", button_text: "Shop new in", sort_order: 2, active: true },
  { id: "b3", title: "Sale is ON 🎉", subtitle: "Fan favourites at sweet prices, only while stocks last.", image_url: null, link_url: "/offers", button_text: "Shop offers", sort_order: 3, active: true },
];

export const demoPages: InfoPage[] = [
  { slug: "size-guide", title: "Size guide", body: "Not sure about your size? Message us on WhatsApp with your height and usual size and we will help you choose.\n\n## Clothes (inches)\n| Size | Bust | Waist | Hip |\n|---|---|---|---|\n| XS | 32 | 26 | 34 |\n| S | 34 | 28 | 36 |\n| M | 36 | 30 | 38 |\n| L | 38 | 32 | 40 |\n| XL | 40 | 34 | 42 |\n\n## Rings\nMeasure the inside of a ring that fits you. 16 mm = size 6, 17 mm = size 7, 18 mm = size 8." },
  { slug: "delivery-returns", title: "Delivery & returns", body: "## Delivery\nWe deliver island-wide within 2–5 working days. Cash on delivery is available.\n\n## Exchanges\nIf something is not quite right, message us within 7 days of delivery. Items must be unworn with tags attached. Earrings cannot be exchanged for hygiene reasons." },
  { slug: "faq", title: "FAQ", body: "## How do I order?\nAdd items to your bag and tap \"Send order on WhatsApp\". We confirm everything in the chat.\n\n## How do I pay?\nCash on delivery or bank transfer. We share details in WhatsApp.\n\n## How can I track my order?\nUse the Track Order page with your order number and phone number." },
  { slug: "privacy", title: "Privacy policy", body: "We only use your details to deliver your order and, if you join our list, to send you news. We never sell your information." },
  { slug: "terms", title: "Terms & conditions", body: "Prices and availability can change. An order is confirmed only after we confirm it with you on WhatsApp." },
];
