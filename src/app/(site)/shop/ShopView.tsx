"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { ProductCard, ProductGridSkeleton } from "@/components/ProductCard";
import { DandelionMark } from "@/components/Dandelion";
import { SearchIcon } from "@/components/Icons";

const SORTS = [
  { v: "new", label: "Newest" },
  { v: "low", label: "Price: low to high" },
  { v: "high", label: "Price: high to low" },
];

export function ShopView() {
  const { categories, products, loading } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const audience = params.get("for") ?? "";
  const categorySlug = params.get("category") ?? "";
  const q = params.get("q") ?? "";
  const sort = params.get("sort") ?? "new";
  const [search, setSearch] = useState(q);
  const [inStockOnly, setInStockOnly] = useState(false);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === "for") next.delete("category");
    router.replace(`/shop?${next.toString()}`, { scroll: false });
  };

  const visibleCats = categories.filter(
    (c) => !audience || c.audience === audience || c.audience === "everyone",
  );
  const activeCat = categories.find((c) => c.slug === categorySlug);

  const list = useMemo(() => {
    let l = products.slice();
    if (activeCat) l = l.filter((p) => p.category_id === activeCat.id);
    else if (audience) {
      const ids = new Set(visibleCats.map((c) => c.id));
      l = l.filter((p) => p.category_id && ids.has(p.category_id));
    }
    if (q) {
      const s = q.toLowerCase();
      l = l.filter((p) =>
        [p.name, p.description, p.collab_brand, ...p.colors].some((t) => t?.toLowerCase().includes(s)),
      );
    }
    if (inStockOnly) l = l.filter((p) => p.in_stock);
    if (sort === "low") l.sort((a, b) => a.price - b.price);
    if (sort === "high") l.sort((a, b) => b.price - a.price);
    return l;
  }, [products, activeCat, audience, visibleCats, q, inStockOnly, sort]);

  const title = activeCat?.name ?? (audience === "girls" ? "For her" : audience === "boys" ? "For him" : "The whole meadow");

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6">
      <div className="text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Shop</p>
        <h1 className="mt-2 font-serif text-5xl text-bark">{title}</h1>
        {activeCat?.description && <p className="mt-2 text-moss/70">{activeCat.description}</p>}
      </div>

      {/* Audience toggle */}
      <div className="mt-8 flex justify-center">
        <div className="inline-flex rounded-full bg-paper p-1 text-sm">
          {[
            ["", "Everyone"],
            ["girls", "For her"],
            ["boys", "For him"],
          ].map(([v, label]) => (
            <button
              key={v}
              onClick={() => setParam("for", v)}
              className={`rounded-full px-5 py-2 transition ${audience === v ? "bg-moss text-cream shadow" : "text-moss/70 hover:text-moss"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Category chips */}
      <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 sm:justify-center">
        <Chip active={!categorySlug} onClick={() => setParam("category", "")}>All</Chip>
        {visibleCats.map((c) => (
          <Chip key={c.id} active={categorySlug === c.slug} onClick={() => setParam("category", c.slug)}>
            {c.name}
          </Chip>
        ))}
      </div>

      {/* Search + sort */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => { e.preventDefault(); setParam("q", search.trim()); }}
          className="relative w-full sm:max-w-xs"
        >
          <SearchIcon className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-moss/50" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onBlur={() => setParam("q", search.trim())}
            placeholder="Search the shop"
            className="w-full rounded-full bg-white py-2.5 pl-10 pr-4 text-sm ring-1 ring-linen outline-none focus:ring-gold"
          />
        </form>
        <div className="flex items-center gap-3 text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-moss/80">
            <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="accent-[#6f6d3a]" />
            In stock
          </label>
          <select
            value={sort}
            onChange={(e) => setParam("sort", e.target.value === "new" ? "" : e.target.value)}
            className="rounded-full bg-white px-4 py-2.5 ring-1 ring-linen outline-none"
          >
            {SORTS.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-10">
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : list.length ? (
          <>
            <p className="mb-4 text-xs text-moss/60">{list.length} {list.length === 1 ? "treasure" : "treasures"}</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {list.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </>
        ) : (
          <div className="py-20 text-center">
            <DandelionMark className="mx-auto h-20 w-20 text-olive/60 sway" />
            <p className="mt-4 font-serif text-2xl text-moss">Nothing here yet, the seeds are still floating in.</p>
            <Link href="/shop" className="mt-4 inline-block text-sm font-semibold text-gold">See everything →</Link>
          </div>
        )}
      </div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${active ? "bg-gold text-white shadow" : "bg-white text-moss ring-1 ring-linen hover:ring-gold"}`}
    >
      {children}
    </button>
  );
}
