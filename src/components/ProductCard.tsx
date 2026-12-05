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
    <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
      {!product.in_stock && <span className="rounded-full bg-bark/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">Sold out</span>}
      {product.in_stock && product.is_new && <span className="rounded-full bg-mint px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">New</span>}
      {onSale && <span className="rounded-full bg-honey px-2.5 py-1 text-[11px] font-extrabold text-bark shadow-sm">−{off}% OFF</span>}
      {product.collab_brand && <span className="rounded-full bg-olive px-2.5 py-1 text-[10px] font-semibold text-cream">× {product.collab_brand}</span>}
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

  const quickAdd = () => {
    if (!product.in_stock) return;
    if (needsOptions) setQuick(true);
    else addToCart({ product_id: product.id, qty: 1 });
  };

  const price = (
    <p className="mt-1 text-[15px] font-extrabold text-gold">
      {money(product.price, settings.currency ?? "Rs.")}
      {onSale && <span className="ml-2 text-xs font-normal text-moss/45 line-through">{money(product.compare_at_price, settings.currency ?? "Rs.")}</span>}
    </p>
  );

  return (
    <div className="group">
      <div className="relative">
        <Link href={`/product/${product.slug}`} className="block" tabIndex={-1} aria-hidden="true">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[1.6rem] bg-paper shadow-[0_10px_30px_-16px_rgba(61,61,34,0.45)]">
            <div className="h-full w-full transition duration-700 ease-out group-hover:scale-[1.04]">
              <ProductImage src={product.images[0]} alt={product.name} seed={product.id} />
            </div>
            {product.images[1] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.images[1]} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100" />
            )}
            <Badges product={product} />
            {product.sizes.length > 0 && (
              <div className="pointer-events-none absolute bottom-3 left-3 right-14 hidden translate-y-2 flex-wrap gap-1 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100 md:flex">
                {product.sizes.slice(0, 6).map((s) => (
                  <span key={s} className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-moss">{s}</span>
                ))}
              </div>
            )}
          </div>
        </Link>
        <button
          onClick={() => toggle(product.id)}
          aria-label={fav ? "Remove from favourites" : "Save to favourites"}
          className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/85 shadow-sm backdrop-blur transition hover:scale-110 active:scale-95 ${fav ? "text-[#c0605a]" : "text-moss"}`}
        >
          <Heart filled={fav} className="h-[18px] w-[18px]" />
        </button>
        {product.in_stock && (
          <button
            onClick={quickAdd}
            aria-label={`Add ${product.name} to bag`}
            className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-gold text-white shadow-[0_8px_20px_-6px_rgba(255,61,127,0.8)] transition hover:scale-110 hover:bg-[#e8286b] active:scale-95"
          >
            <BagIcon className="h-[18px] w-[18px]" />
            <span className="absolute -right-0.5 -top-0.5 grid h-4 w-4 place-items-center rounded-full bg-honey text-[11px] font-extrabold leading-none text-bark">+</span>
          </button>
        )}
      </div>
      <Link href={`/product/${product.slug}`} className="mt-3 block px-1">
        {cat && <p className="truncate text-[10px] uppercase tracking-[0.18em] text-olive/80">{cat.name}</p>}
        <h3 className="mt-0.5 line-clamp-2 font-serif text-[1.1rem] leading-snug text-bark group-hover:text-gold">{product.name}</h3>
        {price}
      </Link>
      {needsOptions && quick && <QuickAdd product={product} open onClose={() => setQuick(false)} />}
    </div>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[4/5] rounded-[1.6rem] bg-linen" />
          <div className="mt-3 h-3 w-1/3 rounded bg-linen" />
          <div className="mt-2 h-4 w-2/3 rounded bg-linen" />
        </div>
      ))}
    </div>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
