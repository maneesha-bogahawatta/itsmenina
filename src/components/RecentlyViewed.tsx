"use client";

import { useRecentlyViewed, useStore } from "@/lib/store";
import { ProductRow } from "./ProductRow";
import { SectionTitle } from "./SectionTitle";

export function RecentlyViewed({ exclude }: { exclude?: string }) {
  const { products } = useStore();
  const { ids } = useRecentlyViewed();
  const list = ids.filter((id) => id !== exclude).map((id) => products.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
  if (list.length < 2) return null;
  return (
    <section className="mx-auto max-w-[1320px] px-4 pt-12 sm:px-6 sm:pt-20">
      <SectionTitle eyebrow="Your little trail" title="Recently viewed" />
      <div className="mt-8"><ProductRow products={list} /></div>
    </section>
  );
}
