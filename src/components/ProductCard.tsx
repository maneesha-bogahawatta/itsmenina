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

export function ProductCard({ product }: { product: Product }) {
  const { settings, categories } = useStore();
  const { has, toggle } = useFavourites();
  const cat = categories.find((c) => c.id === product.category_id);
  const fav = has(product.id);
  const onSale = product.compare_at_price && product.compare_at_price > product.price;

  return (
    <div className="group relative fade-up">
      <Link href={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-paper shadow-[0_8px_30px_-12px_rgba(61,61,34,0.35)]">
          <div className="h-full w-full transition duration-700 group-hover:scale-105">
            <ProductImage src={product.images[0]} alt={product.name} seed={product.id} />
          </div>
          {product.images[1] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.images[1]}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100"
            />
          )}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {!product.in_stock && (
              <span className="rounded-full bg-bark/80 px-2.5 py-1 text-[11px] font-semibold text-cream">Sold out</span>
            )}
            {onSale && (
              <span className="rounded-full bg-gold px-2.5 py-1 text-[11px] font-semibold text-white">Sale</span>
            )}
            {product.collab_brand && (
              <span className="rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-olive">× {product.collab_brand}</span>
            )}
          </div>
        </div>
        <div className="mt-3 px-1">
          {cat && <p className="text-[11px] uppercase tracking-[0.18em] text-olive/80">{cat.name}</p>}
          <h3 className="mt-0.5 font-serif text-lg leading-snug text-bark">{product.name}</h3>
          <p className="mt-1 text-sm font-semibold text-moss">
            {money(product.price, settings.currency ?? "Rs.")}
            {onSale && (
              <span className="ml-2 font-normal text-moss/50 line-through">
                {money(product.compare_at_price, settings.currency ?? "Rs.")}
              </span>
            )}
          </p>
        </div>
      </Link>
      <button
        onClick={() => toggle(product.id)}
        aria-label={fav ? "Remove from favourites" : "Save to favourites"}
        className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/85 shadow backdrop-blur transition hover:scale-110 ${fav ? "text-[#c0605a]" : "text-moss"}`}
      >
        <Heart filled={fav} />
      </button>
    </div>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[4/5] rounded-3xl bg-linen" />
          <div className="mt-3 h-3 w-1/3 rounded bg-linen" />
          <div className="mt-2 h-4 w-2/3 rounded bg-linen" />
        </div>
      ))}
    </div>
  );
}
