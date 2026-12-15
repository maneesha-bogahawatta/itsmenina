"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { DEPARTMENTS, categoryFamily, inDepartment, useStore } from "@/lib/store";
import { money } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ProductGrid, ProductGridSkeleton } from "@/components/ProductCard";
import { Sparkle } from "@/components/Sparkle";
import { Sheet } from "@/components/Sheet";
import { searchProducts, understand, understoodLabel } from "@/lib/search";
import { GIFT_FOR, OCCASIONS, type GiftFor, type Occasion } from "@/lib/gifts";
import { giftFits, occasionsOf } from "@/lib/labels";
import { ComingSoon, SoonPill } from "@/components/ComingSoon";
import { countsById } from "@/lib/comingSoon";

const SORTS = [
  { v: "match", label: "Best match" },
  { v: "new", label: "Newest first" },
  { v: "old", label: "Oldest first" },
  { v: "best", label: "Best sellers" },
  { v: "low", label: "Price: low to high" },
  { v: "high", label: "Price: high to low" },
];

export function ShopView({ preset }: { preset?: "new" | "sale" }) {
  const { categories, products, loading, settings } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const cur = settings.currency ?? "Rs.";

  const get = (k: string) => params.get(k) ?? "";
  const dept = get("for");
  const catSlug = get("category");
  const q = get("q");
  const defaultSort = q ? "match" : "new";
  const sort = get("sort") || defaultSort;
  // Gift collections: /shop?gift=him&occasion=birthday
  const giftWho = GIFT_FOR.find((f) => f.key === get("gift") && f.key !== "anyone")?.key as GiftFor | undefined;
  const occasion = OCCASIONS.find((o) => o.key === get("occasion"))?.key as Occasion | undefined;
  const sale = preset === "sale" || get("sale") === "1";
  const stock = get("stock") === "1";
  const sizes = get("size").split(",").filter(Boolean);
  const colors = get("color").split(",").filter(Boolean);
  const min = Number(get("min")) || 0;
  const max = Number(get("max")) || 0;

  const base = preset === "sale" ? "/offers" : preset === "new" ? "/new-arrivals" : "/shop";
  const setParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const s = next.toString();
    router.replace(s ? `${base}?${s}` : base, { scroll: false });
  };
  const toggleIn = (key: string, list: string[], v: string) =>
    setParams({ [key]: (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).join(",") || null });

  const activeCat = categories.find((c) => c.slug === catSlug);
  const effectiveDept = dept || (activeCat && activeCat.audience !== "everyone" ? activeCat.audience : "");

  // Products before option filters (scope = page context)
  const scoped = useMemo(() => {
    let l = products.slice();
    if (preset === "new") l = l.filter((p) => p.is_new);
    if (sale) l = l.filter((p) => p.compare_at_price && p.compare_at_price > p.price);
    if (activeCat) {
      const fam = new Set(categoryFamily(categories, activeCat.id));
      l = l.filter((p) => p.category_id && fam.has(p.category_id));
    } else if (dept) l = l.filter((p) => inDepartment(categories, p, dept));
    if (giftWho) l = l.filter((p) => giftFits(categories, p, giftWho) > 0).sort((a, b) => giftFits(categories, b, giftWho) - giftFits(categories, a, giftWho));
    if (occasion) l = l.filter((p) => occasionsOf(categories, p).includes(occasion));
    if (q) l = searchProducts(l, q, categories);
    return l;
  }, [products, preset, sale, activeCat, dept, categories, q, giftWho, occasion]);
  const understood = useMemo(() => (q ? understand(q) : null), [q]);
  const understoodText = understood ? understoodLabel(understood) : null;

  // Real product counts per category family: empty ones get a "soon" tag, and an empty
  // category or department shows the coming-soon page until its first product is published.
  const counts = useMemo(() => countsById(categories, products), [categories, products]);
  const sectionTotal = activeCat ? counts[activeCat.id] ?? 0 : dept ? products.filter((p) => inDepartment(categories, p, dept)).length : -1;
  const comingSoon = !loading && !preset && !q && !giftWho && !occasion && sectionTotal === 0;
  const soon = (id: string) => !loading && counts[id] === 0;

  const allSizes = useMemo(() => uniq(scoped.flatMap((p) => p.sizes)), [scoped]);
  const allColors = useMemo(() => uniq(scoped.flatMap((p) => p.colors)), [scoped]);
  const priceCap = Math.max(0, ...scoped.map((p) => p.price));

  const list = useMemo(() => {
    let l = scoped.slice();
    if (stock) l = l.filter((p) => p.in_stock);
    if (sizes.length) l = l.filter((p) => p.sizes.some((s) => sizes.includes(s)));
    if (colors.length) l = l.filter((p) => p.colors.some((c) => colors.includes(c)));
    if (min) l = l.filter((p) => p.price >= min);
    if (max) l = l.filter((p) => p.price <= max);
    const t = (p: Product) => (p.created_at ? Date.parse(p.created_at) : 0);
    if (sort === "low") l.sort((a, b) => a.price - b.price);
    else if (sort === "high") l.sort((a, b) => b.price - a.price);
    else if (sort === "old") l.sort((a, b) => t(a) - t(b));
    else if (sort === "new" && q) l.sort((a, b) => t(b) - t(a));
    else if (sort === "best") l.sort((a, b) => Number(b.best_seller) - Number(a.best_seller));
    return l;
  }, [scoped, stock, sizes, colors, min, max, sort, q]);

  // Count searches (with how many products they found) and category visits for the admin Visitors page.
  const found = scoped.length;
  useEffect(() => {
    if (loading || !q) return;
    trackEvent("search", { term: q, results: found });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, loading]);
  useEffect(() => {
    if (loading || !activeCat) return;
    trackEvent("category", { category: activeCat.slug });
  }, [activeCat, loading]);

  const activeCount = sizes.length + colors.length + (min || max ? 1 : 0) + (stock ? 1 : 0) + (sale && preset !== "sale" ? 1 : 0) + (giftWho ? 1 : 0) + (occasion ? 1 : 0);
  const clearAll = () => setParams({ size: null, color: null, min: null, max: null, stock: null, sale: null, gift: null, occasion: null });

  const deptLabel = DEPARTMENTS.find((d) => d.key === effectiveDept)?.label;
  const occLabel = OCCASIONS.find((o) => o.key === occasion)?.label;
  const whoLabel = GIFT_FOR.find((f) => f.key === giftWho)?.label.replace(/^For /, "for ");
  const giftTitle = giftWho || occasion ? `${occLabel ? `${occLabel} gifts` : "Gifts"}${whoLabel ? ` ${whoLabel}` : ""}` : null;
  const title = preset === "new" ? "New arrivals" : preset === "sale" ? "Offers" : activeCat?.name ?? deptLabel ?? (q ? `“${q}”` : giftTitle ?? "Shop everything");
  // "gift for men" → a line saying what we understood, and a shortcut into the gift box builder
  const giftLinkWho = understood?.who ?? giftWho;
  const giftLinkOcc = understood?.occasion ?? occasion;
  const giftBoxHref = `/gift-box${giftLinkWho || giftLinkOcc ? `?${new URLSearchParams({ ...(giftLinkWho ? { for: giftLinkWho } : {}), ...(giftLinkOcc ? { occasion: giftLinkOcc } : {}) })}` : ""}`;
  const showGiftBar = (understood?.gift && understoodText) || giftTitle;
  const subCats = activeCat
    ? categories.filter((c) => c.parent_id === activeCat.id)
    : categories.filter((c) => !c.parent_id && (!dept || c.audience === dept || c.audience === "everyone"));
  const parent = activeCat?.parent_id ? categories.find((c) => c.id === activeCat.parent_id) : null;

  const filters = (
    <div className="space-y-7">
      {!preset && (
        <FilterBlock title="Department">
          <div className="flex flex-wrap gap-2">
            {[{ key: "", label: "Everyone" }, ...DEPARTMENTS].map((d) => (
              <Pill key={d.key} active={dept === d.key && !catSlug} onClick={() => setParams({ for: d.key || null, category: null })}>{d.label}</Pill>
            ))}
          </div>
        </FilterBlock>
      )}
      <FilterBlock title="Gift ideas">
        <div className="flex flex-wrap gap-2">
          {GIFT_FOR.filter((f) => f.key !== "anyone").map((f) => (
            <Pill key={f.key} active={giftWho === f.key} onClick={() => setParams({ gift: giftWho === f.key ? null : f.key })}>{f.label}</Pill>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {OCCASIONS.map((o) => (
            <Pill key={o.key} active={occasion === o.key} onClick={() => setParams({ occasion: occasion === o.key ? null : o.key })}>{o.label}</Pill>
          ))}
        </div>
      </FilterBlock>
      <FilterBlock title="Category">
        <ul className="space-y-1">
          <li><CatLink active={!catSlug} onClick={() => setParams({ category: null })}>All</CatLink></li>
          {categories.filter((c) => !c.parent_id && (!dept || c.audience === dept || c.audience === "everyone")).map((c) => (
            <li key={c.id}>
              <CatLink active={catSlug === c.slug} onClick={() => setParams({ category: c.slug })}>{c.name}{soon(c.id) && <SoonPill className="ml-1.5 align-[1px]" />}</CatLink>
              {categories.filter((s) => s.parent_id === c.id).length > 0 && (
                <ul className="ml-3 border-l border-linen pl-2">
                  {categories.filter((s) => s.parent_id === c.id).map((s) => (
                    <li key={s.id}><CatLink small active={catSlug === s.slug} onClick={() => setParams({ category: s.slug })}>{s.name}{soon(s.id) && <SoonPill className="ml-1.5 align-[1px]" />}</CatLink></li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </FilterBlock>
      {priceCap > 0 && (
        <FilterBlock title="Price">
          <PriceRange key={`${min}-${max}-${priceCap}`} cap={priceCap} min={min} max={max} cur={cur} onChange={(a, b) => setParams({ min: a ? String(a) : null, max: b && b < priceCap ? String(b) : null })} />
        </FilterBlock>
      )}
      {allSizes.length > 0 && (
        <FilterBlock title="Size">
          <div className="flex flex-wrap gap-2">
            {allSizes.map((s) => <Pill key={s} active={sizes.includes(s)} onClick={() => toggleIn("size", sizes, s)}>{s}</Pill>)}
          </div>
        </FilterBlock>
      )}
      {allColors.length > 0 && (
        <FilterBlock title="Colour">
          <div className="flex flex-wrap gap-2">
            {allColors.map((c) => <Pill key={c} active={colors.includes(c)} onClick={() => toggleIn("color", colors, c)}>{c}</Pill>)}
          </div>
        </FilterBlock>
      )}
      <FilterBlock title="Show">
        <label className="flex cursor-pointer items-center gap-2.5 py-1 text-sm text-moss">
          <input type="checkbox" checked={stock} onChange={(e) => setParams({ stock: e.target.checked ? "1" : null })} className="h-4 w-4 accent-[#6f6d3a]" /> In stock only
        </label>
        {preset !== "sale" && (
          <label className="flex cursor-pointer items-center gap-2.5 py-1 text-sm text-moss">
            <input type="checkbox" checked={sale} onChange={(e) => setParams({ sale: e.target.checked ? "1" : null })} className="h-4 w-4 accent-[#6f6d3a]" /> On offer
          </label>
        )}
      </FilterBlock>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-10 pt-6 sm:px-6">
      <nav className="text-xs text-moss/60">
        <Link href="/" className="hover:text-gold">Home</Link>
        <span className="mx-1.5">/</span>
        <Link href={base} className="hover:text-gold">{preset === "new" ? "New arrivals" : preset === "sale" ? "Offers" : "Shop"}</Link>
        {deptLabel && !preset && <><span className="mx-1.5">/</span><Link href={`/shop?for=${effectiveDept}`} className="hover:text-gold">{deptLabel}</Link></>}
        {parent && <><span className="mx-1.5">/</span><Link href={`/shop?category=${parent.slug}`} className="hover:text-gold">{parent.name}</Link></>}
        {activeCat && <><span className="mx-1.5">/</span><span className="text-moss">{activeCat.name}</span></>}
      </nav>

      {comingSoon ? (
        <ComingSoon
          name={activeCat?.name ?? (deptLabel ? `${deptLabel}${deptLabel.endsWith("s") ? "'" : "'s"} collection` : "This section")}
          audience={activeCat?.audience ?? effectiveDept}
          category={activeCat}
        />
      ) : (<>
      <header className="mt-4 text-center">
        <h1 className="font-serif text-5xl text-bark sm:text-6xl">{title}</h1>
        {activeCat?.description && <p className="mt-2 text-moss/70">{activeCat.description}</p>}
        {preset === "sale" && <p className="mt-2 text-moss/70">Fan favourites at sweet prices, only while stocks last</p>}
        {showGiftBar && !loading && (
          <div className="mx-auto mt-4 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full bg-[#fdecef] px-5 py-2 text-sm ring-1 ring-[#f6c1cf]">
            <span className="font-semibold text-bark">🎁 {q && understoodText ? `Showing ${understoodText.charAt(0).toLowerCase() + understoodText.slice(1)}` : "Picked as gifts"}</span>
            <Link href={giftBoxHref} className="font-bold text-[#b8325a] hover:underline">Build a gift box →</Link>
          </div>
        )}
      </header>

      {subCats.length > 0 && (
        <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 sm:justify-center">
          {subCats.map((c) => (
            <Link key={c.id} href={`/shop?category=${c.slug}`} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm text-moss ring-1 ring-linen transition hover:ring-gold">{c.name}{soon(c.id) && <SoonPill />}</Link>
          ))}
        </div>
      )}

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-moss">Filters</p>
              {activeCount > 0 && <button onClick={clearAll} className="text-xs font-semibold text-gold">Clear all</button>}
            </div>
            {filters}
          </div>
        </aside>

        <div>
          <div className="sticky top-16 z-20 -mx-4 mb-6 flex items-center justify-between gap-3 bg-cream/90 px-4 py-2 backdrop-blur lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:py-0">
            <button onClick={() => setFiltersOpen(true)} className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-moss ring-1 ring-linen lg:hidden">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
              Filters{activeCount > 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-gold text-[10px] text-white">{activeCount}</span>}
            </button>
            <p className="hidden text-sm text-moss/60 lg:block">{loading ? "…" : `${list.length} ${list.length === 1 ? "product" : "products"}`}</p>
            <label className="flex items-center gap-2 text-sm text-moss/70">
              <span className="hidden sm:inline">Sort by</span>
              <select value={sort} onChange={(e) => setParams({ sort: e.target.value === defaultSort ? null : e.target.value })} className="rounded-full bg-white px-4 py-2.5 font-semibold text-moss ring-1 ring-linen outline-none">
                {SORTS.filter((s) => s.v !== "match" || q).map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
              </select>
            </label>
          </div>

          {(giftWho || occasion) && (
            <div className="-mt-2 mb-3 flex flex-wrap gap-2">
              {giftWho && <button onClick={() => setParams({ gift: null })} className="rounded-full bg-gold px-3 py-1 text-xs text-cream">{GIFT_FOR.find((f) => f.key === giftWho)?.label} ✕</button>}
              {occasion && <button onClick={() => setParams({ occasion: null })} className="rounded-full bg-gold px-3 py-1 text-xs text-cream">{occLabel} ✕</button>}
            </div>
          )}
          {(sizes.length > 0 || colors.length > 0) && (
            <div className="-mt-2 mb-5 flex flex-wrap gap-2">
              {[...sizes.map((s) => ["size", s] as const), ...colors.map((c) => ["color", c] as const)].map(([k, v]) => (
                <button key={k + v} onClick={() => toggleIn(k, k === "size" ? sizes : colors, v)} className="rounded-full bg-gold px-3 py-1 text-xs text-cream">{v} ✕</button>
              ))}
            </div>
          )}

          {loading ? (
            <ProductGridSkeleton count={8} />
          ) : list.length ? (
            <ProductGrid products={list} />
          ) : (
            <div className="py-20 text-center">
              <Sparkle className="mx-auto h-20 w-20 text-olive/60" />
              <p className="mt-4 font-serif text-2xl text-moss">No products found. Try another filter.</p>
              {activeCount > 0 ? (
                <button onClick={clearAll} className="mt-4 text-sm font-semibold text-gold">Clear filters →</button>
              ) : (
                <Link href="/shop" className="mt-4 inline-block text-sm font-semibold text-gold">See everything →</Link>
              )}
            </div>
          )}
        </div>
      </div>

      </>)}

      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        footer={
          <div className="flex gap-3">
            <button onClick={clearAll} className="h-12 flex-1 rounded-full bg-white text-sm font-semibold text-moss ring-1 ring-linen">Clear all</button>
            <button onClick={() => setFiltersOpen(false)} className="h-12 flex-[2] rounded-full bg-gold text-sm font-bold text-cream">Show {list.length} {list.length === 1 ? "item" : "items"}</button>
          </div>
        }
      >
        <div className="p-5">{filters}</div>
      </Sheet>
    </div>
  );
}

function uniq(a: string[]) {
  return [...new Set(a)];
}

function FilterBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-3 font-serif text-lg text-bark">{title}</p>
      {children}
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`rounded-full px-3.5 py-1.5 text-sm transition active:scale-95 ${active ? "bg-gold text-cream" : "bg-white text-moss ring-1 ring-linen hover:ring-gold"}`}>
      {children}
    </button>
  );
}

function CatLink({ active, onClick, children, small }: { active: boolean; onClick: () => void; children: React.ReactNode; small?: boolean }) {
  return (
    <button onClick={onClick} className={`w-full rounded-lg px-2 py-1 text-left transition ${small ? "text-[13px]" : "text-sm"} ${active ? "bg-paper font-bold text-bark" : "text-moss/80 hover:text-gold"}`}>
      {children}
    </button>
  );
}

function PriceRange({ cap, min, max, cur, onChange }: { cap: number; min: number; max: number; cur: string; onChange: (a: number, b: number) => void }) {
  const step = cap > 5000 ? 250 : 50;
  const top = Math.ceil(cap / step) * step;
  const [a, setA] = useState(min || 0);
  const [b, setB] = useState(max || top);
  const commit = () => onChange(a, b);
  const pa = (a / top) * 100;
  const pb = (b / top) * 100;
  return (
    <div>
      <div className="relative h-6">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-linen" />
        <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-gold" style={{ left: `${pa}%`, right: `${100 - pb}%` }} />
        <input type="range" min={0} max={top} step={step} value={a} onChange={(e) => setA(Math.min(Number(e.target.value), b - step))} onMouseUp={commit} onTouchEnd={commit} onKeyUp={commit} className="range-thumb absolute inset-0 w-full" aria-label="Minimum price" />
        <input type="range" min={0} max={top} step={step} value={b} onChange={(e) => setB(Math.max(Number(e.target.value), a + step))} onMouseUp={commit} onTouchEnd={commit} onKeyUp={commit} className="range-thumb absolute inset-0 w-full" aria-label="Maximum price" />
      </div>
      <p className="mt-2 text-sm text-moss">{money(a, cur)} – {money(b, cur)}</p>
    </div>
  );
}
