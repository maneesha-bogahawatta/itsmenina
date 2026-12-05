"use client";

import { useRef } from "react";
import type { Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { ChevronIcon } from "./Icons";

/** Horizontal, swipeable product carousel with arrow buttons on desktop. */
export function ProductRow({ products }: { products: Product[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  if (!products.length) return <p className="py-8 text-center text-base font-medium text-moss/60">New products coming soon.</p>;
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto scroll-smooth px-4 pb-4 sm:gap-6 sm:scroll-px-6 sm:-mx-6 sm:gap-6 sm:px-6">
        {products.map((p) => (
          <div key={p.id} className="w-[64%] shrink-0 snap-start sm:w-[38%] md:w-[31%] lg:w-[calc(25%-1.125rem)]">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
      {products.length > 4 && (
        <>
          <button onClick={() => scroll(-1)} aria-label="Previous" className="absolute -left-5 top-[34%] hidden h-12 w-12 place-items-center rounded-full bg-white text-moss shadow-lg ring-1 ring-linen transition hover:scale-105 lg:grid">
            <ChevronIcon dir="left" className="h-5 w-5" />
          </button>
          <button onClick={() => scroll(1)} aria-label="Next" className="absolute -right-5 top-[34%] hidden h-12 w-12 place-items-center rounded-full bg-white text-moss shadow-lg ring-1 ring-linen transition hover:scale-105 lg:grid">
            <ChevronIcon dir="right" className="h-5 w-5" />
          </button>
        </>
      )}
    </div>
  );
}
