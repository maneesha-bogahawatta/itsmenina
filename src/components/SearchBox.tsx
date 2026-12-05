"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { ProductImage } from "./ProductImage";
import { SearchIcon } from "./Icons";

export function searchProducts<T extends { name: string; description: string | null; collab_brand: string | null; colors: string[]; sku: string | null }>(list: T[], q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list.filter((p) => {
    const hay = [p.name, p.description, p.collab_brand, p.sku, ...p.colors].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export function SearchBox({ autoFocus, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const { products, categories, settings } = useStore();
  const [q, setQ] = useState("");
  const router = useRouter();
  const results = useMemo(() => (q.trim().length >= 2 ? searchProducts(products, q).slice(0, 6) : []), [products, q]);
  const catHits = useMemo(
    () => (q.trim().length >= 2 ? categories.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).slice(0, 4) : []),
    [categories, q],
  );

  const go = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!q.trim()) return;
    router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
    setQ("");
    onDone?.();
  };

  return (
    <div className="relative">
      <form onSubmit={go} className="relative">
        <SearchIcon className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-moss/50" />
        <input
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search for products, categories and more…"
          className="w-full rounded-lg border border-linen bg-paper py-3 pl-11 pr-4 text-sm outline-none transition focus:border-gold focus:bg-white"
          aria-label="Search products"
        />
      </form>
      {(results.length > 0 || catHits.length > 0 || q.trim().length >= 2) && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-linen fade-up">
          {catHits.length > 0 && (
            <div className="flex flex-wrap gap-2 border-b border-linen p-3">
              {catHits.map((c) => (
                <Link key={c.id} href={`/shop?category=${c.slug}`} onClick={() => { setQ(""); onDone?.(); }} className="rounded-full bg-paper px-3 py-1.5 text-xs font-semibold text-moss hover:bg-linen">
                  {c.name}
                </Link>
              ))}
            </div>
          )}
          {results.map((p) => (
            <Link key={p.id} href={`/product/${p.slug}`} onClick={() => { setQ(""); onDone?.(); }} className="flex items-center gap-3 px-3 py-2.5 hover:bg-cream">
              <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg"><ProductImage src={p.images[0]} alt="" seed={p.id} /></div>
              <span className="flex-1 text-sm text-bark">{p.name}</span>
              <span className="text-sm font-semibold text-moss">{money(p.price, settings.currency ?? "Rs.")}</span>
            </Link>
          ))}
          {results.length === 0 && catHits.length === 0 && <p className="p-4 text-sm text-moss/60">No matches yet. Try another little word.</p>}
          {results.length > 0 && (
            <button onClick={() => go()} className="w-full border-t border-linen p-3 text-center text-sm font-semibold text-gold hover:bg-cream">
              See all results for “{q}” →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
