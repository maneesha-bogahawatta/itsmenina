"use client";

import Link from "next/link";
import { useState } from "react";
import { DEPARTMENTS, inDepartment, useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { ProductRow } from "./ProductRow";
import { SectionTitle } from "./SectionTitle";
import { ProductGridSkeleton } from "./ProductCard";

/** Product carousel with All / For her / For him / Kids tabs. */
export function TabbedRow({ eyebrow, title, products, href }: { eyebrow?: string; title: string; products: Product[]; href: string }) {
  const { categories, loading } = useStore();
  const [tab, setTab] = useState<string>("");
  const tabs = [{ key: "", label: "All" }, ...DEPARTMENTS.filter((d) => products.some((p) => inDepartment(categories, p, d.key)))];
  const list = tab ? products.filter((p) => inDepartment(categories, p, tab)) : products;

  return (
    <section className="mx-auto max-w-[1320px] px-4 pt-12 sm:px-6 sm:pt-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionTitle eyebrow={eyebrow} title={title} />
        <div className="flex items-center gap-1">
          {tabs.length > 2 &&
            tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`relative px-3 py-2 text-[15px] font-bold transition ${tab === t.key ? "text-bark" : "text-moss/45 hover:text-bark"}`}
              >
                {t.label}
                <span className={`absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-bark transition-transform ${tab === t.key ? "scale-x-100" : "scale-x-0"}`} />
              </button>
            ))}
          <Link href={href} className="ml-3 shrink-0 border-b-2 border-bark pb-0.5 text-sm font-bold uppercase tracking-wide text-bark hover:border-honey">View all</Link>
        </div>
      </div>
      <div className="mt-8">{loading ? <ProductGridSkeleton /> : <ProductRow products={list.slice(0, 12)} />}</div>
    </section>
  );
}
