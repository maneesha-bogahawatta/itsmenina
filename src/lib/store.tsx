"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import { trackEvent } from "./analytics";
import { defaultSettings, demoOnlySettings, demoBanners, demoCategories, demoPages, demoProducts } from "./demo";
import type { Banner, CartItem, Category, InfoPage, Product, Settings } from "./types";
import { GIFTS_KEY, GIFT_BOX_SLUG, GIFT_FEE_SLUG, GIFT_WRAP_SLUG, isPackagingCategory, type GiftMeta } from "./gifts";
import type { GiftDelivery } from "./giftDelivery";

export const DEPARTMENTS = [
  { key: "girls", label: "Women" },
  { key: "boys", label: "Men" },
  { key: "kids", label: "Kids" },
] as const;

type Store = {
  settings: Settings;
  categories: Category[];
  products: Product[];
  banners: Banner[];
  pages: InfoPage[];
  loading: boolean;
  reload: () => Promise<void>;
  // bag
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "key">) => void;
  updateQty: (key: string, qty: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  lastAdded: { product: Product; color?: string; at: number } | null;
  /** Every published product, including gift boxes and wrapping (for the cart and checkout). */
  allProducts: Product[];
  /** Gift box builder: the admin's box and wrapping products. */
  giftBoxes: Product[];
  giftWraps: Product[];
  /** The gift packing charge added to each gift box (null = none). */
  giftFee: Product | null;
  gifts: Record<string, GiftMeta>;
  addGiftBox: (meta: GiftMeta, items: Omit<CartItem, "key" | "gift">[]) => void;
  removeGift: (id: string) => void;
};

const StoreContext = createContext<Store | null>(null);
const CART_KEY = "itsmenina:bag";

const num = (v: unknown) => (v == null ? null : Number(v));
/** The first version's default "about" text; swapped for the current one until the owner writes their own. */
const OLD_ABOUT = "itsmenina started with the Nina stories on TikTok, and the fam kept asking";
export const DEFAULT_ABOUT = "It all started with the Nina stories on TikTok. You kept asking where to find the looks, so we opened a shop for them: jewellery, clothing and accessories for women, men and kids, chosen by Nina and delivered island-wide with cash on delivery.";
export function aboutText(s: { about_text: string | null }) {
  return !s.about_text || s.about_text.startsWith(OLD_ABOUT) ? DEFAULT_ABOUT : s.about_text;
}

export function normaliseProduct(x: Product): Product {
  return {
    ...x,
    price: Number(x.price),
    compare_at_price: num(x.compare_at_price),
    images: x.images ?? [],
    sizes: x.sizes ?? [],
    colors: x.colors ?? [],
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(supabase ? defaultSettings : { ...defaultSettings, ...demoOnlySettings });
  const [allCategories, setCategories] = useState<Category[]>(supabase ? [] : demoCategories);
  const [allProducts, setProducts] = useState<Product[]>(supabase ? [] : demoProducts);
  const [gifts, setGifts] = useState<Record<string, GiftMeta>>({});
  // Gift box & wrapping products live in hidden categories: never shown in the shop, menus or search.
  const { categories, products, giftBoxes, giftWraps, giftFee } = useMemo(() => {
    const pack = new Map(allCategories.filter(isPackagingCategory).map((c) => [c.id, c.slug]));
    return {
      categories: allCategories.filter((c) => !pack.has(c.id) && !(c.parent_id && pack.has(c.parent_id))),
      products: allProducts.filter((p) => !p.category_id || !pack.has(p.category_id)),
      giftBoxes: allProducts.filter((p) => p.category_id && pack.get(p.category_id) === GIFT_BOX_SLUG && p.in_stock),
      giftWraps: allProducts.filter((p) => p.category_id && pack.get(p.category_id) === GIFT_WRAP_SLUG && p.in_stock),
      giftFee: allProducts.find((p) => p.category_id && pack.get(p.category_id) === GIFT_FEE_SLUG && p.in_stock && p.price > 0) ?? null,
    };
  }, [allCategories, allProducts]);
  const [banners, setBanners] = useState<Banner[]>(supabase ? [] : demoBanners);
  const [pages, setPages] = useState<InfoPage[]>(demoPages);
  const [loading, setLoading] = useState<boolean>(!!supabase);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<Store["lastAdded"]>(null);

  const reload = useCallback(async () => {
    if (!supabase) return;
    const [s, c, p, b, pg] = await Promise.all([
      supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("categories").select("*").order("sort_order"),
      supabase.from("products").select("*").eq("is_published", true).order("sort_order").order("created_at", { ascending: false }),
      supabase.from("banners").select("*").eq("active", true).order("sort_order"),
      supabase.from("pages").select("slug,title,body"),
    ]);
    if (s.data) setSettings({ ...defaultSettings, ...s.data, delivery_fee: num(s.data.delivery_fee), free_delivery_over: num(s.data.free_delivery_over) });
    if (c.data) setCategories(c.data as Category[]);
    if (p.data) setProducts((p.data as Product[]).map(normaliseProduct));
    if (b.data) setBanners(b.data as Banner[]);
    if (pg.data?.length) setPages(pg.data as InfoPage[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
    try {
      setCart(JSON.parse(localStorage.getItem(CART_KEY) ?? "[]"));
      setGifts(JSON.parse(localStorage.getItem(GIFTS_KEY) ?? "{}"));
    } catch {
      /* ignore */
    }
  }, [reload]);

  const persist = (next: CartItem[]) => {
    setCart(next);
    localStorage.setItem(CART_KEY, JSON.stringify(next));
  };
  const persistGifts = (next: Record<string, GiftMeta>) => {
    setGifts(next);
    localStorage.setItem(GIFTS_KEY, JSON.stringify(next));
  };

  const value = useMemo<Store>(
    () => ({
      settings,
      categories,
      products,
      banners,
      pages,
      loading,
      reload,
      cart,
      cartOpen,
      setCartOpen,
      lastAdded,
      allProducts,
      giftBoxes,
      giftWraps,
      giftFee,
      gifts,
      addGiftBox: (meta, items) => {
        const lines: CartItem[] = items.map((i) => ({ ...i, gift: meta.id, key: [i.product_id, i.size ?? "", i.color ?? "", meta.id].join("|") }));
        persist([...cart, ...lines]);
        persistGifts({ ...gifts, [meta.id]: meta });
        trackEvent("add_to_cart", { qty: lines.length, category: "gift-box" });
      },
      removeGift: (id) => {
        persist(cart.filter((c) => c.gift !== id));
        const next = { ...gifts };
        delete next[id];
        persistGifts(next);
      },
      addToCart: (item) => {
        const key = [item.product_id, item.size ?? "", item.color ?? ""].join("|");
        const existing = cart.find((c) => c.key === key && !c.gift);
        persist(
          existing
            ? cart.map((c) => (c.key === key ? { ...c, qty: Math.min(50, c.qty + item.qty) } : c))
            : [...cart, { ...item, key }],
        );
        trackEvent("add_to_cart", { productId: item.product_id, qty: item.qty });
        const product = products.find((p) => p.id === item.product_id);
        if (product) setLastAdded({ product, color: item.color, at: Date.now() });
      },
      updateQty: (key, qty) => persist(cart.map((c) => (c.key === key ? { ...c, qty: Math.max(1, Math.min(50, qty)) } : c))),
      removeFromCart: (key) => persist(cart.filter((c) => c.key !== key)),
      clearCart: () => {
        persist([]);
        persistGifts({});
      },
    }),
    [settings, categories, products, allProducts, giftBoxes, giftWraps, giftFee, gifts, banners, pages, loading, reload, cart, cartOpen, lastAdded],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

/** Category plus all of its sub-categories. */
export function categoryFamily(categories: Category[], id: string): string[] {
  const out = [id];
  for (const c of categories) if (c.parent_id === id) out.push(...categoryFamily(categories, c.id));
  return out;
}

/** Products for a department (girls / boys / kids). "everyone" categories show in every department. */
export function inDepartment(categories: Category[], product: Product, dept: string) {
  const cat = categories.find((c) => c.id === product.category_id);
  return !!cat && (cat.audience === dept || cat.audience === "everyone");
}

/** The top-level category (section) a product belongs to, e.g. Clothing, Jewellery, Chocolates. */
export function topSectionId(categories: Category[], product: Product): string {
  let cat = categories.find((c) => c.id === product.category_id);
  for (let guard = 0; cat?.parent_id && guard < 10; guard++) {
    const parent = categories.find((c) => c.id === cat!.parent_id);
    if (!parent) break;
    cat = parent;
  }
  return cat?.id ?? "other";
}

/**
 * A mix of every section: takes one item from each top-level category in turn (round robin), so a row never fills up
 * with a single section. Items keep their own order inside each section. `start` rotates which section leads.
 */
export function mixSections(categories: Category[], products: Product[], start = 0): Product[] {
  const groups = new Map<string, Product[]>();
  for (const p of products) {
    const key = topSectionId(categories, p);
    const list = groups.get(key);
    if (list) list.push(p);
    else groups.set(key, [p]);
  }
  const lists = [...groups.values()];
  if (lists.length < 2) return products;
  const shift = ((start % lists.length) + lists.length) % lists.length;
  const ordered = [...lists.slice(shift), ...lists.slice(0, shift)];
  const out: Product[] = [];
  for (let row = 0; out.length < products.length; row++) for (const l of ordered) if (row < l.length) out.push(l[row]);
  return out;
}

/* ---------- Favourites & recently viewed (saved in the visitor's browser) ---------- */
function useLocalList(key: string, event: string) {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    const read = () => {
      try {
        setList(JSON.parse(localStorage.getItem(key) ?? "[]"));
      } catch {
        setList([]);
      }
    };
    read();
    window.addEventListener(event, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(event, read);
      window.removeEventListener("storage", read);
    };
  }, [key, event]);
  const write = (next: string[]) => {
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event(event));
  };
  return [list, write] as const;
}

export function useFavourites() {
  const [favs, write] = useLocalList("itsmenina:favourites", "favs-changed");
  const toggle = (id: string) => {
    if (!favs.includes(id)) trackEvent("favourite", { productId: id });
    write(favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]);
  };
  return { favs, toggle, has: (id: string) => favs.includes(id) };
}

export function useRecentlyViewed() {
  const [ids, write] = useLocalList("itsmenina:recent", "recent-changed");
  const push = useCallback(
    (id: string) => {
      try {
        const cur: string[] = JSON.parse(localStorage.getItem("itsmenina:recent") ?? "[]");
        if (cur[0] === id) return;
        write([id, ...cur.filter((x) => x !== id)].slice(0, 12));
      } catch {
        /* ignore */
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  return { ids, push };
}

/* ---------- Server calls ---------- */
export async function logOrderClick(product: Pick<Product, "id" | "name" | "price">, options: string) {
  if (!supabase) return;
  try {
    await supabase.from("order_clicks").insert({
      product_id: product.id.length === 36 ? product.id : null,
      product_name: product.name,
      price: product.price,
      options,
      page: typeof window !== "undefined" ? window.location.pathname : null,
    });
  } catch {
    /* never block the order */
  }
}

export async function saveLead(lead: { kind: "newsletter" | "contact" | "collab"; name?: string; email?: string; phone?: string; message?: string }) {
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 500));
    return { error: null };
  }
  const { error } = await supabase.from("leads").insert({
    ...lead,
    page: typeof window !== "undefined" ? window.location.pathname : null,
  });
  return { error };
}

export const EXPRESS_KEY = "itsmenina:quick-order";

export type PlacedOrder = { order_no: string; total: number; delivery_fee: number; discount: number };

export async function placeOrder(input: {
  name: string;
  phone: string;
  address: string;
  city: string;
  notes: string;
  items: CartItem[];
  coupons?: string[];
  /** Only sent once the payments update (08 SQL) is installed. */
  payment?: "cod" | "bank" | null;
  slip?: string | null;
  /** Only sent once the order emails update (12 SQL) is installed. */
  email?: string | null;
}): Promise<{ data: PlacedOrder | null; error: string | null }> {
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 600));
    return { data: { order_no: `NN-DEMO${Math.floor(Math.random() * 900 + 100)}`, total: 0, delivery_fee: 0, discount: 0 }, error: null };
  }
  const { data, error } = await supabase.rpc("place_order", {
    p_name: input.name,
    p_phone: input.phone,
    p_address: input.address,
    p_city: input.city,
    p_notes: input.notes,
    p_items: input.items.map((i) => ({ product_id: i.product_id, qty: i.qty, size: i.size ?? null, color: i.color ?? null })),
    // Only sent when a code is used, so ordering keeps working even before the coupon SQL is installed.
    // One code goes the old way (works with any version); several need the 14 update.
    ...(input.coupons?.length === 1 ? { p_coupon: input.coupons[0] } : input.coupons && input.coupons.length > 1 ? { p_coupons: input.coupons } : {}),
    ...(input.payment ? { p_payment: input.payment, p_slip: input.slip ?? null } : {}),
    ...(input.email ? { p_email: input.email } : {}),
  });
  if (error) return { data: null, error: error.message };
  const row = Array.isArray(data) ? data[0] : data;
  return {
    data: { order_no: row.order_no, total: Number(row.total), delivery_fee: Number(row.delivery_fee), discount: Number(row.discount ?? 0) },
    error: null,
  };
}

/**
 * Saves the gift delivery details on a just-placed order (20 SQL). The same details are already in
 * the order note, so if the update isn't installed yet nothing is lost.
 */
export async function saveGiftDelivery(order_no: string, phone: string, details: GiftDelivery) {
  if (!supabase) return;
  try {
    await supabase.rpc("save_gift_delivery", { p_order_no: order_no, p_phone: phone, p_details: details });
  } catch { /* not installed yet */ }
}

/** Emails the admins (and the customer) about a new order. Fire and forget. */
export function notifyOrder(order_no: string, phone: string) {
  if (!supabase) return;
  fetch("/api/orders/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order_no, phone }),
    keepalive: true,
  }).catch(() => {});
}

export const SLIP_BUCKET = "payment-slips";
const SLIP_TYPES: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif", "application/pdf": "pdf",
};
const SLIP_MAX = 5 * 1024 * 1024;

/** Phone photos are often 3-8 MB: shrink big JPG/PNG/WebP photos before upload (keeps slips readable). */
async function shrinkPhoto(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 1.5 * 1024 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob && blob.size < file.size ? new File([blob], "slip.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

/** Uploads a payment slip to private storage. Returns its path (only admins can open it). */
export async function uploadSlip(original: File): Promise<{ path: string | null; error: string | null }> {
  // Some phones leave the type empty for HEIC photos.
  const type = original.type || (/\.hei[cf]$/i.test(original.name) ? "image/heic" : "");
  if (!SLIP_TYPES[type]) return { path: null, error: "Please upload a photo (JPG, PNG, HEIC) or a PDF of your slip." };
  const file = type === original.type ? await shrinkPhoto(original) : original;
  if (file.size > SLIP_MAX) return { path: null, error: "This file is too big. Please upload a file under 5 MB, or a screenshot." };
  const ext = SLIP_TYPES[file.type || type];
  const path = `slips/${crypto.randomUUID()}.${ext}`;
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 700));
    return { path, error: null };
  }
  const { error } = await supabase.storage.from(SLIP_BUCKET).upload(path, file, { upsert: false, contentType: file.type || type, cacheControl: "3600" });
  if (error) return { path: null, error: /bucket not found/i.test(error.message) ? "Slip upload is not switched on yet. Please contact us on WhatsApp." : "Upload failed. Please check your connection and try again." };
  return { path, error: null };
}

/** Admin: removes slip files waiting in the clean-up list (files can only be deleted through Storage). */
export async function emptySlipTrash() {
  if (!supabase) return;
  const { data } = await supabase.from("slip_trash").select("path").limit(100);
  const paths = (data ?? []).map((r: { path: string }) => r.path);
  if (!paths.length) return;
  const { error } = await supabase.storage.from(SLIP_BUCKET).remove(paths);
  if (!error) await supabase.from("slip_trash").delete().in("path", paths);
}

export const SUGGEST_BUCKET = "suggestion-photos";
export type SuggestionTopic = "find" | "idea" | "question" | "feedback";

/** Uploads a photo for a suggestion to private storage (only admins can open it). */
export async function uploadSuggestionPhoto(original: File): Promise<{ path: string | null; error: string | null }> {
  const type = original.type || (/\.hei[cf]$/i.test(original.name) ? "image/heic" : "");
  const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" } as Record<string, string>)[type];
  if (!ext) return { path: null, error: "Please add a photo (JPG, PNG or HEIC)." };
  const file = type === original.type ? await shrinkPhoto(original) : original;
  if (file.size > SLIP_MAX) return { path: null, error: "This photo is too big. Please use one under 5 MB, or a screenshot." };
  const path = `s/${crypto.randomUUID()}.${file.type === "image/jpeg" ? "jpg" : ext}`;
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 500));
    return { path, error: null };
  }
  const { error } = await supabase.storage.from(SUGGEST_BUCKET).upload(path, file, { upsert: false, contentType: file.type || type, cacheControl: "3600" });
  if (error) return { path: null, error: /bucket not found/i.test(error.message) ? "Photo upload isn't switched on yet. You can still send your note." : "Upload failed. Please try again." };
  return { path, error: null };
}

export async function submitSuggestion(input: { topic: SuggestionTopic; message: string; name: string; contact: string; photos: string[] }): Promise<{ error: string | null }> {
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 700));
    return { error: null };
  }
  const { error } = await supabase.rpc("submit_suggestion", {
    p_topic: input.topic,
    p_message: input.message,
    p_name: input.name || null,
    p_contact: input.contact || null,
    p_photos: input.photos,
  });
  if (error) return { error: /could not find the function|schema cache/i.test(error.message) ? "Suggestions are not switched on yet. Please message us on WhatsApp." : error.message };
  return { error: null };
}

/** Admin: removes files waiting in the general clean-up list (suggestion photos). */
export async function emptyFileTrash() {
  if (!supabase) return;
  const { data } = await supabase.from("file_trash").select("bucket,path").limit(200);
  const rows = (data ?? []) as { bucket: string; path: string }[];
  for (const bucket of [...new Set(rows.map((r) => r.bucket))]) {
    const paths = rows.filter((r) => r.bucket === bucket).map((r) => r.path);
    const { error } = await supabase.storage.from(bucket).remove(paths);
    if (!error) await supabase.from("file_trash").delete().eq("bucket", bucket).in("path", paths);
  }
}

export type CouponPreview = { code: string; discount: number; label: string; combinable: boolean; first_order_only: boolean };

const DEMO_COUPONS: Record<string, { pct: number; first: boolean; combinable: boolean }> = {
  WISH10: { pct: 10, first: true, combinable: true },
  NINA10: { pct: 10, first: true, combinable: true },
  SEASON15: { pct: 15, first: false, combinable: true },
  SALE20: { pct: 20, first: false, combinable: false },
};

/**
 * Checks the codes together against the bag (up to 3; more than one only if every code can be combined).
 * Discounts are added together, each worked out on the item total. The real check happens again when the order is placed.
 */
export async function checkCoupons(
  codes: string[],
  items: CartItem[],
  phone: string,
  email: string,
  subtotal: number,
): Promise<{ data: CouponPreview[] | null; error: string | null }> {
  const clean = [...new Set(codes.map((c) => c.replace(/\s/g, "").toUpperCase()).filter(Boolean))];
  if (!clean.length) return { data: null, error: "Enter a code" };
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 400));
    let left = subtotal;
    const out: CouponPreview[] = [];
    for (const code of clean) {
      const c = DEMO_COUPONS[code];
      if (!c) return { data: null, error: `The code ${code} is not valid` };
      if (clean.length > 1 && !c.combinable) return { data: null, error: `The code ${code} can't be used with other codes` };
      const d = Math.min(left, Math.round((subtotal * c.pct) / 100));
      left -= d;
      out.push({ code, discount: d, label: `${c.pct}% off${c.first ? " · first order" : ""}`, combinable: c.combinable, first_order_only: c.first });
    }
    return { data: out, error: null };
  }
  const p_items = items.map((i) => ({ product_id: i.product_id, qty: i.qty }));
  const { data, error } = await supabase.rpc("check_coupons", { p_codes: clean, p_items, p_phone: phone || null, p_email: email.trim() || null });
  if (error && /could not find the function|schema cache/i.test(error.message)) {
    // Shop hasn't run the 14 update yet: one code at a time, the old way.
    if (clean.length > 1) return { data: null, error: "Only one code per order for now" };
    const old = await supabase.rpc("check_coupon", { p_code: clean[0], p_items, p_phone: phone || null });
    if (old.error) {
      if (/could not find the function|schema cache/i.test(old.error.message)) return { data: null, error: "Coupons are not switched on yet" };
      // Before the 14 update every code still needs sign-in, including the first-order one.
      if (/sign in/i.test(old.error.message)) return { data: null, error: "Please sign in to use a coupon for now (the no-account first-order discount isn't switched on yet)" };
      return { data: null, error: old.error.message };
    }
    const row = Array.isArray(old.data) ? old.data[0] : old.data;
    if (!row) return { data: null, error: "This code is not valid" };
    return { data: [{ code: row.code, discount: Number(row.discount), label: row.label, combinable: false, first_order_only: false }], error: null };
  }
  if (error) return { data: null, error: error.message };
  const rows = (Array.isArray(data) ? data : [data]).filter(Boolean) as { code: string; discount: number; label: string; combinable: boolean; first_order_only: boolean }[];
  if (!rows.length) return { data: null, error: "This code is not valid" };
  return { data: rows.map((r) => ({ code: r.code, discount: Number(r.discount), label: r.label, combinable: !!r.combinable, first_order_only: !!r.first_order_only })), error: null };
}

export async function trackOrder(orderNo: string, phone: string) {
  if (!supabase) return { data: null, error: "Order tracking works once the shop's database is connected." };
  const { data, error } = await supabase.rpc("track_order", { p_order_no: orderNo, p_phone: phone });
  if (error) return { data: null, error: error.message };
  const row = Array.isArray(data) ? data[0] : data;
  return { data: row ?? null, error: row ? null : "We couldn't find that order. Please check the number and phone." };
}
