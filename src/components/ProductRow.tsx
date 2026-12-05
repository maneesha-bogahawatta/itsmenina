"use client";

import { useRef } from "react";
import type { Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { ChevronIcon } from "./Icons";

/** Horizontal, swipeable product carousel with arrow buttons on desktop. */
export function ProductRow({ products }: { products: Product[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  if (!products.length) return <p className="py-8 text-center font-serif text-lg text-gold">New goodies coming soon ✨</p>;
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto scroll-smooth px-4 pb-4 sm:scroll-px-6 sm:-mx-6 sm:gap-6 sm:px-6">
        {products.map((p) => (
          <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23%]">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
      {products.length > 4 && (
        <>
          <button onClick={() => scroll(-1)} aria-label="Previous" className="absolute -left-5 top-[38%] hidden h-11 w-11 place-items-center rounded-full bg-white text-moss shadow-lg ring-1 ring-linen transition hover:scale-105 lg:grid">
            <ChevronIcon dir="left" className="h-5 w-5" />
          </button>
          <button onClick={() => scroll(1)} aria-label="Next" className="absolute -right-5 top-[38%] hidden h-11 w-11 place-items-center rounded-full bg-white text-moss shadow-lg ring-1 ring-linen transition hover:scale-105 lg:grid">
            <ChevronIcon dir="right" className="h-5 w-5" />
          </button>
        </>
      )}
    </div>
  );
}
