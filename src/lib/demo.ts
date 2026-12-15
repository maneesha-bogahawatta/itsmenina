import type { Banner, Category, InfoPage, Product, Settings } from "./types";

// Shown only until Supabase is connected, so the site never looks empty.
export const defaultSettings: Settings = {
  store_name: "itsmenina",
  tagline: "Jewellery, clothing & accessories",
  whatsapp_number: "94704884193",
  currency: "Rs.",
  hero_title: "New season styles",
  hero_subtitle: "Jewellery, clothing and accessories for women, men and kids. Delivered island-wide with cash on delivery.",
  hero_image_url: null,
  announcement: "Free island-wide delivery over Rs. 7,500",
  tiktok_url: "https://www.tiktok.com/@nina_0_0_",
  instagram_url: null,
  about_text:
    "It all started with the Nina stories on TikTok. You kept asking where to find the looks, so we opened a shop for them: jewellery, clothing and accessories for women, men and kids, chosen by Nina and delivered island-wide with cash on delivery.",
  messenger_url: null,
  contact_phone: null,
  contact_email: null,
  address: null,
  opening_hours: "Every day · 9.00 AM to 8.00 PM (WhatsApp)",
  delivery_fee: 400,
  free_delivery_over: 7500,
  // Off until the database says otherwise, so no offer flashes up while the page loads.
  popup_enabled: false,
  popup_title: null,
  popup_text: null,
  discount_code: null,
};

const c = (id: string, name: string, slug: string, audience: Category["audience"], sort: number, parent: string | null = null, description: string | null = null): Category => ({
  id, name, slug, audience, parent_id: parent, description, image_url: null, sort_order: sort,
});

export const demoCategories: Category[] = [
  c("c1", "Jewellery", "jewellery", "girls", 1, null, "Dainty pieces that catch the light"),
  c("c2", "Women's Clothing", "girls-clothes", "girls", 2, null, "Dresses, tops and everyday outfits"),
  c("c3", "Accessories", "accessories", "everyone", 3, null, "Clips, bags and little extras"),
  c("c4", "Men & Boys", "boys-corner", "boys", 4, null, "Tees, caps and everyday picks"),
  c("c5", "Little Ones", "little-ones", "kids", 5, null, "Tiny outfits and soft toys"),
  c("c6", "Chocolates", "chocolates", "everyone", 6, null, "Sweet little treats for every occasion"),
  c("c7", "Cute Gifts", "cute-gifts", "everyone", 7, null, "Soft toys, keepsakes and little surprises"),
  c("c8", "Gift boxes", "gift-boxes", "everyone", 98, null, "Boxes for the gift box builder (hidden from the shop)"),
  c("c9", "Gift wrapping", "gift-wrapping", "everyone", 99, null, "Wrapping for the gift box builder (hidden from the shop)"),
  c("c10", "Gift packing", "gift-packing", "everyone", 100, null, "The gift packing charge for the gift box builder (hidden from the shop)"),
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
    "A favourite from the itsmenina collection. Comfortable, good quality and easy to style.",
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
  size_guide: null,
  ...extra,
});

export const demoProducts: Product[] = [
  p("p1", "Little Star Necklace", "c11", 2450, { featured: true, best_seller: true, colors: ["Gold", "Silver"], stock_qty: 3 }),
  p("p2", "Candy Hoop Earrings", "c12", 1850, { featured: true, is_new: true, compare_at_price: 2200 }),
  p("p3", "Seed Pearl Bracelet", "c13", 1650, { colors: ["Cream", "Blush"], best_seller: true }),
  p("p4", "Sunny Linen Dress", "c21", 5900, { featured: true, is_new: true, sizes: ["XS", "S", "M", "L"], colors: ["Cream", "Sage"], size_guide: "size-guide-women", details: "Fabric: Linen blend\nFit: Relaxed\nOccasion: Everyday, weekend\nModel: 5'5\", wearing S" }),
  p("p5", "Cloud Cardigan", "c22", 4750, { sizes: ["S", "M", "L"], size_guide: "size-guide-women", best_seller: true, compare_at_price: 5500, details: "Fabric: Cotton knit\nFit: Oversized" }),
  p("p6", "Sunlit Ribbon Hair Clips", "c3", 950, { featured: true, is_new: true, colors: ["Butter", "Olive", "White"] }),
  p("p7", "Little Wishes Tote Bag", "c3", 2100, { gift_for: ["her"], tags: ["everyday"], is_new: true, collab_brand: "Paper Moon" }),
  p("p8", "Cool Kid Tee", "c41", 2900, { tags: ["casual", "cotton"], sizes: ["S", "M", "L", "XL"], colors: ["Olive", "Sand"], size_guide: "size-guide-men-shirts", is_new: true, best_seller: true, details: "Fabric: 100% cotton\nFit: Regular" }),
  p("p9", "Breeze Cap", "c42", 1950, { tags: ["summer"], in_stock: false }),
  p("p10", "Tiny Sunshine Romper", "c5", 3200, { sizes: ["0-6M", "6-12M", "1-2Y"], is_new: true, details: "Fabric: Organic cotton\nCare: Gentle wash" }),
  p("p11", "Sleepy Bunny Plush", "c5", 2650, { best_seller: true }),
  p("p12", "Wish Jar Charm Bracelet", "c13", 1990, { is_new: true, collab_brand: "Paper Moon", stock_qty: 2 }),
  p("p13", "Milk Chocolate Truffle Box", "c6", 1450, { tags: ["sweet", "treat"], is_new: true, best_seller: true, details: "Pieces: 9 truffles\nKeep: Cool and dry" }),
  p("p14", "Dark Chocolate Hearts", "c6", 990, { tags: ["sweet", "love"], occasions: ["anniversary", "just-because"], is_new: true }),
  p("p15", "Strawberry Bonbon Jar", "c6", 1250),
  p("p16", "Mini Teddy Keyring", "c7", 850, { is_new: true }),
  p("p17", "Little Wishes Candle", "c7", 1350, { tags: ["home", "cosy"] }),
  p("p18", "Dried Flower Posy", "c7", 1150, { best_seller: true }),
  p("g1", "Blush Keepsake Box", "c8", 650, { description: "Soft pink box with a magnetic lid. Keeps forever." }),
  p("g2", "Kraft Classic Box", "c8", 450, { description: "Natural kraft box with tissue paper." }),
  p("g3", "Satin Ribbon Bow", "c9", 250, { description: "A big berry satin bow on top." }),
  p("g4", "Gold Ribbon & Dried Flower", "c9", 350, { description: "Golden ribbon with a little dried flower." }),
  p("g5", "Gift packing & message card", "c10", 200, { description: "Packed by hand with tissue paper, and your message written on a card." }),
];

export const demoBanners: Banner[] = [
  { id: "b1", title: "New season styles", subtitle: "Jewellery, clothing and accessories for women, men and kids. Delivered island-wide with cash on delivery.", image_url: null, link_url: "/shop", button_text: "Shop now", sort_order: 1, active: true },
  { id: "b2", title: "Fresh arrivals", subtitle: "New jewellery and clothing added every week.", image_url: null, link_url: "/new-arrivals", button_text: "Shop new in", sort_order: 2, active: true },
  { id: "b3", title: "Offers are on", subtitle: "Selected favourites at special prices, while stocks last.", image_url: null, link_url: "/offers", button_text: "Shop offers", sort_order: 3, active: true },
];

export const demoPages: InfoPage[] = [
  { slug: "size-guide", title: "Size guide", body: "Not sure about your size? Message us on WhatsApp with your height and usual size and we will help you choose.\n\n## Clothes (inches)\n| Size | Bust | Waist | Hip |\n|---|---|---|---|\n| XS | 32 | 26 | 34 |\n| S | 34 | 28 | 36 |\n| M | 36 | 30 | 38 |\n| L | 38 | 32 | 40 |\n| XL | 40 | 34 | 42 |\n\n## Rings\nMeasure the inside of a ring that fits you. 16 mm = size 6, 17 mm = size 7, 18 mm = size 8." },
  { slug: "size-guide-men-shirts", title: "Size guide · Men's shirts", body: "Standard Sri Lankan men's shirt sizes. Measure a shirt that fits you well and compare.\n\n| Size | Collar | Chest | Length | Shoulder | Sleeve (long) |\n|---|---|---|---|---|---|\n| S | 14.5 | 38 | 28 | 17 | 24 |\n| M | 15 | 40 | 29 | 17.5 | 24.5 |\n| L | 15.5 | 42 | 30 | 18 | 25 |\n| XL | 16 | 44 | 31 | 18.5 | 25.5 |\n| XXL | 16.5 | 46 | 32 | 19 | 26 |\n| 3XL | 17 | 48 | 32.5 | 19.5 | 26 |\n\nAll measurements in inches.\n\n- **Collar:** around the base of the neck, with one finger of room.\n- **Chest:** across the chest from armpit to armpit, then double it.\n- **Length:** from the top of the shoulder to the bottom hem.\n\nBetween two sizes? Pick the bigger one, or message us on WhatsApp and we will help." },
  { slug: "size-guide-women", title: "Size guide · Women's clothing", body: "Not sure about your size? Message us on WhatsApp with your height and usual size and we will help you choose.\n\n| Size | Bust | Waist | Hip |\n|---|---|---|---|\n| XS | 32 | 26 | 34 |\n| S | 34 | 28 | 36 |\n| M | 36 | 30 | 38 |\n| L | 38 | 32 | 40 |\n| XL | 40 | 34 | 42 |\n\nAll measurements in inches." },
  { slug: "size-guide-rings", title: "Size guide · Rings", body: "Measure the inside of a ring that fits you well.\n\n| Size | Inside diameter |\n|---|---|\n| 5 | 15.7 mm |\n| 6 | 16.5 mm |\n| 7 | 17.3 mm |\n| 8 | 18.1 mm |\n| 9 | 18.9 mm |\n\nNo ring to measure? Wrap a strip of paper around your finger, mark where it meets, measure the length in mm and send it to us on WhatsApp." },
  { slug: "delivery-returns", title: "Delivery & returns", body: "## Delivery\nWe deliver island-wide within 2–5 working days. Cash on delivery is available.\n\n## Exchanges\nIf something is not quite right, message us within 7 days of delivery. Items must be unworn with tags attached. Earrings cannot be exchanged for hygiene reasons." },
  { slug: "faq", title: "FAQ", body: "## How do I order?\nAdd items to your cart and tap \"Send order on WhatsApp\". We confirm everything in the chat.\n\n## How do I pay?\nCash on delivery or bank transfer. We share details in WhatsApp.\n\n## How can I track my order?\nUse the Track Order page with your order number and phone number." },
  { slug: "privacy", title: "Privacy policy", body: "**Version 1.1 · Last updated 6 December 2026**\n\nThis policy explains what personal information itsmenina collects, why we collect it, how we keep it safe and what you can ask us to do with it. We follow Sri Lanka's Personal Data Protection Act, No. 9 of 2022 (as amended).\n\n## Who we are\nitsmenina is an online shop owned by S. Peiris, Malabe, Western Province, Sri Lanka. We decide how your information is used (the \"controller\" under the Act).\n\n- **Privacy contact:** contactnina00@gmail.com\n- **Website:** https://itsmenina.vercel.app\n\n## What we collect\nWe only collect what we need to sell and deliver to you.\n\n| When | What we collect |\n|---|---|\n| You place an order | Name, phone or WhatsApp number, delivery address, city, order notes, the items you buy |\n| You create an account | Email, password (stored scrambled, we can't see it), name; and if you add them: phone, address, city |\n| You sign in with Google | Your name, email and profile picture from Google |\n| You join our list or send a message | Email and/or phone, your message |\n| You pay by bank deposit | A photo or PDF of your payment slip. Only our admins can see it |\n| You send a suggestion | Your note, any photos you add, and your name and contact only if you give them |\n| You use a coupon | The code, and a short form of your phone number to stop the same person reusing it |\n| You browse | Which product order buttons are pressed (no name, phone or device ID). Your cart, wishlist and saved details stay on your own device |\n\nWe do not use advertising trackers or analytics cookies. We do not knowingly collect information about children under 16. Kids' items are bought by parents or guardians.\n\n## Why we use it\n- **To take, deliver and support your order.** We need this to complete the sale you ask for.\n- **To run your account,** show your orders and fill in checkout for you.\n- **To send news about new stock and offers,** only if you said yes. You can stop at any time.\n- **To answer your messages** and collaboration requests.\n- **To keep the shop safe,** prevent coupon misuse and keep the records the law requires (for example tax records).\n\nWe never sell your information.\n\n## Who we share it with\nOnly with services that help us run the shop, and only what they need:\n\n- **Supabase** (database and sign-in), servers in **Singapore**\n- **Vercel** (website hosting), servers around the world\n- **WhatsApp / Meta**, when you send your order to us on WhatsApp\n- **Google**, only if you choose \"Continue with Google\"\n- **Delivery and courier services**, your name, phone and address to deliver your parcel\n\nSome of these services store data outside Sri Lanka. We choose well-known providers that protect data with encryption and strict access controls, as the Act requires.\n\n## How long we keep it\n- **Orders:** 6 years, for accounting and tax. After that we remove your name, phone and address.\n- **Messages and newsletter sign-ups:** up to 2 years after your last contact, or until you ask us to delete them.\n- **Payment slips:** 1 year after the order, then deleted.\n- **Suggestions and their photos:** 1 year, then deleted.\n- **Accounts:** until you delete your account.\n- **Order-button counts (no personal data):** 12 months.\n\n## How we protect it\nYour information is stored in a secured database that only approved admins can open, using encrypted connections (HTTPS). Customers can only see their own details. If a data breach ever puts your information at risk, we will tell you and the Data Protection Authority as the law requires.\n\n## Your rights\nUnder the Act you can:\n\n- **See** the information we hold about you\n- **Correct** anything that is wrong\n- **Delete** your information. You can delete your account yourself in My account\n- **Withdraw consent** for news and offers at any time\n- **Object** to how we use your information\n- **Complain** to the Data Protection Authority of Sri Lanka (www.dpa.gov.lk)\n\nTo ask, email **contactnina00@gmail.com** or message us on WhatsApp. If you are signed in, you can also download or delete your data in **My account**. We reply within one month.\n\n## Changes to this policy\nIf we change this policy we will update the date and version above and ask you to agree again when you next create an account or open My account." },
  { slug: "terms", title: "Terms & conditions", body: "Prices and availability can change. An order is confirmed only after we confirm it with you on WhatsApp." },
];

/** Extra settings used only in demo mode (no database). Never merged into real settings,
 * so features stay hidden until their database update is installed. */
export const demoOnlySettings: Partial<Settings> = {
  privacy_version: "1.1",
  cod_enabled: true,
  bank_enabled: true,
  bank_name: "Commercial Bank",
  bank_branch: "Malabe",
  bank_account_name: "S. Peiris",
  bank_account_no: "8000 1234 5678",
  popup_enabled: true,
  popup_title: "New here? Get 10% off",
  popup_text: "Use the code at checkout on your first order. No account needed.",
  discount_code: "WISH10",
};
