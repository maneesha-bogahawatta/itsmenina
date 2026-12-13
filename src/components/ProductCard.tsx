"use client";

import Link from "next/link";
import { money } from "@/lib/format";
import { useFavourites, useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";

export function Heart({ filled, className = "h-5 w-5" }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6">
      <path d="M12 20s-7-4.4-9.2-8.6C1.3 8.4 3 5 6.3 5c2 0 3.2 1.1 3.9 2.2.3.5.8.5 1.1 0C12 6.1 13.3 5 15.4 5 18.7 5 20.4 8.4 19 11.4 16.9 15.6 12 20 12 20z" strokeLinejoin="round" />
    </svg>
  );
}

export function Badges({ product }: { product: Product }) {
  const onSale = product.compare_at_price && product.compare_at_price > product.price;
  const off = onSale ? Math.round((1 - product.price / product.compare_at_price!) * 100) : 0;
  return (
    <div className="pointer-events-none absolute left-0 top-3 flex flex-col items-start gap-1.5">
      {!product.in_stock && <span className="bg-bark px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">Sold out</span>}
      {product.in_stock && product.is_new && <span className="bg-gold px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">New</span>}
      {onSale && <span className="bg-sale px-2.5 py-1 text-[11px] font-bold text-white">−{off}%</span>}
      {product.collab_brand && <span className="bg-honey px-2.5 py-1 text-[11px] font-bold text-bark">× {product.collab_brand}</span>}
    </div>
  );
}

/**
 * Browse-first product card. The whole card is one link to the product page
 * (photo, name, price, everything), so shoppers explore the full details,
 * photos and related pieces instead of being pushed into a buy pop-up.
 * Only the wishlist heart sits on top as its own button.
 */
export function ProductCard({ product }: { product: Product }) {
  const { settings, categories } = useStore();
  const { has, toggle } = useFavourites();
  const cat = categories.find((c) => c.id === product.category_id);
  const fav = has(product.id);
  const onSale = product.compare_at_price && product.compare_at_price > product.price;
  const cur = settings.currency ?? "Rs.";
  const href = `/product/${product.slug}`;

  const lowStock = product.in_stock && product.stock_qty != null && product.stock_qty > 0 && product.stock_qty <= 5;
  const optionHint =
    product.colors.length > 1
        ? `${product.colors.length} colours`
        : product.sizes.length > 1
          ? `${product.sizes.length} sizes`
          : "";

  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-linen bg-white shadow-[0_1px_2px_rgba(17,21,34,0.04)] transition-[box-shadow,border-color,transform] duration-300 hover:border-[#dcd6c8] hover:shadow-[0_22px_34px_-20px_rgba(17,21,34,0.42)] active:scale-[0.99] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-bark">
      <div className="relative aspect-[3/4] overflow-hidden bg-paper">
        <ProductImage src={product.images[0]} alt="" seed={product.id} />
        {product.images[1] && (
          // Second photo fades in on hover (no zoom, no movement).
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.images[1]} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        )}
        {lowStock && (
          <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#b45309] shadow-sm">Only {product.stock_qty} left</span>
        )}
        <Badges product={product} />
      </div>
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        {/* Fixed-height rows so name, price and options line up across the row */}
        <p className="h-4 truncate text-[11px] font-medium uppercase leading-4 tracking-[0.1em] text-moss/50">{cat?.name ?? ""}</p>
        <h3 className="mt-1 line-clamp-2 h-[2.6em] text-[15px] font-medium leading-[1.3] text-bark sm:text-base">
          {/* The ::after overlay stretches this link over the whole card. */}
          <Link href={href} className="no-underline outline-none after:absolute after:inset-0 after:z-[1] after:content-['']">
            {product.name}
          </Link>
        </h3>
        <p className={`mt-2 flex h-7 items-baseline gap-x-2 overflow-hidden font-serif text-lg leading-7 ${onSale ? "text-sale" : "text-bark"}`}>
          {money(product.price, cur)}
          {onSale && <span className="truncate font-sans text-xs font-normal tracking-normal text-moss/45 line-through">{money(product.compare_at_price, cur)}</span>}
        </p>
        <div className="mt-auto pt-3">
          <div className="flex items-center justify-between gap-2 border-t border-linen/80 pt-3">
          <span className="truncate text-xs text-moss/60">{!product.in_stock ? "Sold out" : optionHint}</span>
          <span className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-bark">
            <span>View<span className="hidden sm:inline"> details</span></span>
            <svg viewBox="0 0 20 20" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M4 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          </div>
        </div>
      </div>
      <button
        onClick={() => toggle(product.id)}
        aria-label={fav ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={fav}
        className={`absolute right-3 top-3 z-[2] grid h-10 w-10 place-items-center rounded-full bg-white shadow-md transition-colors hover:bg-paper ${fav ? "text-sale" : "text-moss"}`}
      >
        <Heart filled={fav} className="h-5 w-5" />
      </button>
    </div>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[3/4] rounded-xl bg-linen" />
          <div className="mt-3 h-3 w-1/3 rounded bg-linen" />
          <div className="mt-2 h-4 w-2/3 rounded bg-linen" />
        </div>
      ))}
    </div>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
