"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { ProductRow } from "./ProductRow";
import { SectionTitle } from "./SectionTitle";

/**
 * Under the order confirmation: invites the customer to keep shopping.
 * "You may also like" comes from the same categories as what they just bought;
 * "Just in" shows the newest pieces they haven't seen in the first row.
 */
export function KeepShopping({ bought }: { bought: string[] }) {
  const { products, categories } = useStore();

  const { liked, fresh } = useMemo(() => {
    const got = new Set(bought);
    const avail = products.filter((p) => !got.has(p.id) && p.in_stock !== false);
    const boughtCats = new Set(products.filter((p) => got.has(p.id)).map((p) => p.category_id).filter(Boolean) as string[]);
    // Same category, sister categories (same parent) and the parent itself.
    const family = new Set<string>();
    for (const id of boughtCats) {
      const c = categories.find((x) => x.id === id);
      family.add(id);
      if (c?.parent_id) family.add(c.parent_id);
      categories.filter((x) => (c?.parent_id && x.parent_id === c.parent_id) || x.parent_id === id).forEach((x) => family.add(x.id));
    }
    const audiences = new Set(categories.filter((c) => boughtCats.has(c.id)).map((c) => c.audience));
    const rank = (p: Product) => (p.best_seller ? 2 : 0) + (p.featured ? 1 : 0);
    const same = avail.filter((p) => p.category_id && family.has(p.category_id)).sort((a, b) => rank(b) - rank(a));
    const near = avail.filter((p) => !same.includes(p) && audiences.has(categories.find((c) => c.id === p.category_id)?.audience as never)).sort((a, b) => rank(b) - rank(a));
    const best = avail.filter((p) => !same.includes(p) && !near.includes(p)).sort((a, b) => rank(b) - rank(a));
    // Keep the first row to close matches (8 at most) so "Just in" still has pieces to show.
    const close = [...same, ...near].slice(0, 8);
    const liked = close.length >= 4 ? close : [...close, ...best].slice(0, 4);
    const shown = new Set(liked.map((p) => p.id));
    const fresh = avail
      .filter((p) => !shown.has(p.id))
      .sort((a, b) => Number(b.is_new) - Number(a.is_new) || String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")))
      .slice(0, 8);
    return { liked, fresh };
  }, [bought, products, categories]);

  if (!liked.length && !fresh.length) return null;
  return (
    <div className="mx-auto mt-16 max-w-[1320px] px-4 sm:px-6">
      <div className="mx-auto mb-10 h-px max-w-xl bg-linen" />
      {liked.length > 0 && (
        <section>
          <div className="flex items-end justify-between gap-4">
            <SectionTitle eyebrow="While you wait for your parcel" title="You may also like" />
            <Link href="/shop" className="mb-1 shrink-0 text-sm font-semibold text-bark underline-offset-4 hover:underline">Shop all →</Link>
          </div>
          <div className="mt-8"><ProductRow products={liked} /></div>
        </section>
      )}
      {fresh.length > 0 && (
        <section className="mt-14">
          <div className="flex items-end justify-between gap-4">
            <SectionTitle eyebrow="Fresh drops" title="Just in" />
            <Link href="/new-arrivals" className="mb-1 shrink-0 text-sm font-semibold text-bark underline-offset-4 hover:underline">See new arrivals →</Link>
          </div>
          <div className="mt-8"><ProductRow products={fresh} /></div>
        </section>
      )}
      <div className="mt-10 text-center">
        <Link href="/shop" className="btn-nav inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm font-bold transition">Keep shopping</Link>
      </div>
    </div>
  );
}
