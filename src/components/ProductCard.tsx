"use client";

import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/format";
import { useFavourites, useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { BagIcon } from "./Icons";
import { QuickAdd } from "./QuickAdd";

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

export function ProductCard({ product }: { product: Product }) {
  const { settings, categories, addToCart } = useStore();
  const { has, toggle } = useFavourites();
  const [quick, setQuick] = useState(false);
  const cat = categories.find((c) => c.id === product.category_id);
  const fav = has(product.id);
  const onSale = product.compare_at_price && product.compare_at_price > product.price;
  const needsOptions = product.sizes.length > 0 || product.colors.length > 0;
  const cur = settings.currency ?? "Rs.";

  const quickAdd = () => {
    if (!product.in_stock) return;
    if (needsOptions) setQuick(true);
    else addToCart({ product_id: product.id, qty: 1 });
  };

  const lowStock = product.in_stock && product.stock_qty != null && product.stock_qty > 0 && product.stock_qty <= 5;

  return (
    <div className="group flex h-full flex-col overflow-hidden rounded-xl border border-linen bg-white shadow-[0_1px_2px_rgba(17,21,34,0.04)] transition-[box-shadow,border-color] duration-300 hover:border-[#dcd6c8] hover:shadow-[0_22px_34px_-20px_rgba(17,21,34,0.42)]">
      <div className="relative">
        <Link href={`/product/${product.slug}`} className="block" tabIndex={-1} aria-hidden="true">
          <div className="relative aspect-[3/4] overflow-hidden bg-paper">
            <ProductImage src={product.images[0]} alt={product.name} seed={product.id} />
            {product.images[1] && (
              // Second photo fades in on hover (no zoom, no movement).
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.images[1]} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            )}
            {lowStock && (
              <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#b45309] shadow-sm">Only {product.stock_qty} left</span>
            )}
          </div>
        </Link>
        <Badges product={product} />
        <button
          onClick={() => toggle(product.id)}
          aria-label={fav ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white shadow-md transition-colors hover:bg-paper ${fav ? "text-sale" : "text-moss"}`}
        >
          <Heart filled={fav} className="h-5 w-5" />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <Link href={`/product/${product.slug}`} className="block rounded-md no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bark">
          {/* Fixed-height rows so name, price, options and button line up across the row */}
          <p className="h-4 truncate text-[11px] font-medium uppercase leading-4 tracking-[0.1em] text-moss/50">{cat?.name ?? ""}</p>
          <h3 className="mt-1 line-clamp-2 h-[2.6em] text-[15px] font-medium leading-[1.3] text-bark sm:text-base">{product.name}</h3>
          <p className={`mt-2 flex h-7 items-baseline gap-x-2 overflow-hidden font-serif text-lg leading-7 ${onSale ? "text-sale" : "text-bark"}`}>
            {money(product.price, cur)}
            {onSale && <span className="truncate font-sans text-xs font-normal tracking-normal text-moss/45 line-through">{money(product.compare_at_price, cur)}</span>}
          </p>
        </Link>
        <div className="mt-1.5 flex h-6 items-center gap-1 overflow-hidden">
          {product.sizes.length > 0 ? (
            <>
              {product.sizes.slice(0, 5).map((s) => (
                <span key={s} className="min-w-7 rounded border border-linen px-1.5 py-0.5 text-center text-[11px] leading-4 text-moss/70">{s}</span>
              ))}
              {product.sizes.length > 5 && <span className="text-[11px] text-moss/50">+{product.sizes.length - 5}</span>}
            </>
          ) : product.colors.length > 1 ? (
            <span className="text-xs text-moss/60">{product.colors.length} colours</span>
          ) : null}
        </div>
        <div className="mt-auto pt-3">
          <button
            onClick={quickAdd}
            disabled={!product.in_stock}
            className="btn-buy-outline flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold transition-colors"
          >
            <BagIcon className="h-[18px] w-[18px]" />
            {!product.in_stock ? "Sold out" : needsOptions ? "Select options" : "Add to cart"}
          </button>
        </div>
      </div>
      {needsOptions && quick && <QuickAdd product={product} open onClose={() => setQuick(false)} />}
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
