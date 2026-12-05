"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { defaultSettings, demoCategories, demoProducts } from "./demo";
import type { Category, Product, Settings } from "./types";

type Store = {
  settings: Settings;
  categories: Category[];
  products: Product[];
  loading: boolean;
  reload: () => Promise<void>;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [categories, setCategories] = useState<Category[]>(supabase ? [] : demoCategories);
  const [products, setProducts] = useState<Product[]>(supabase ? [] : demoProducts);
  const [loading, setLoading] = useState<boolean>(!!supabase);

  const reload = useCallback(async () => {
    if (!supabase) return;
    const [s, c, p] = await Promise.all([
      supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("categories").select("*").order("sort_order"),
      supabase
        .from("products")
        .select("*")
        .eq("is_published", true)
        .order("sort_order")
        .order("created_at", { ascending: false }),
    ]);
    if (s.data) setSettings({ ...defaultSettings, ...s.data });
    if (c.data) setCategories(c.data as Category[]);
    if (p.data)
      setProducts(
        (p.data as Product[]).map((x) => ({
          ...x,
          price: Number(x.price),
          compare_at_price: x.compare_at_price == null ? null : Number(x.compare_at_price),
        })),
      );
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
  }, [reload]);

  return (
    <StoreContext.Provider value={{ settings, categories, products, loading, reload }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

/* ---------- Favourites (saved in the visitor's browser) ---------- */
const FAV_KEY = "itsmenina:favourites";

export function useFavourites() {
  const [favs, setFavs] = useState<string[]>([]);
  useEffect(() => {
    const read = () => {
      try {
        setFavs(JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]"));
      } catch {
        setFavs([]);
      }
    };
    read();
    window.addEventListener("favs-changed", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("favs-changed", read);
      window.removeEventListener("storage", read);
    };
  }, []);
  const toggle = (id: string) => {
    const next = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id];
    localStorage.setItem(FAV_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("favs-changed"));
  };
  return { favs, toggle, has: (id: string) => favs.includes(id) };
}

/* ---------- Tracking ---------- */
export async function logOrderClick(product: Product, options: string) {
  if (!supabase) return;
  try {
    await supabase.from("order_clicks").insert({
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      options,
      page: typeof window !== "undefined" ? window.location.pathname : null,
    });
  } catch {
    /* never block the order */
  }
}

export async function saveLead(lead: {
  kind: "newsletter" | "contact" | "collab";
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}) {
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
