"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DEPARTMENTS, inDepartment, mixSections, useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { ProductGrid, ProductGridSkeleton } from "./ProductCard";

/**
 * Home page product grid that sits straight under the banner, so shoppers see real items in the first screen.
 * Opens on "All": a mix of every section (one item from each section in turn), so it never fills up with one kind of item.
 * Women / Men / Kids tabs appear only when there is more than one department with new items; they are mixed the same way.
 */
export function NewArrivalsGrid({ products, limit = 8 }: { products: Product[]; limit?: number }) {
  const { categories, loading } = useStore();
  const depts = DEPARTMENTS.filter((d) => products.some((p) => inDepartment(categories, p, d.key)));
  const tabs = depts.length > 1 ? [{ key: "", label: "All" }, ...depts] : [];
  const [picked, setPicked] = useState("");
  const tab = tabs.some((t) => t.key === picked) ? picked : "";
  // a different section leads on each visit (set after load so the server and browser render the same first frame)
  const [lead, setLead] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLead(Math.floor(Math.random() * 1000));
  }, []);
  const list = useMemo(
    () => mixSections(categories, tab ? products.filter((p) => inDepartment(categories, p, tab)) : products, lead),
    [categories, products, tab, lead],
  );
  const viewAll = tab ? `/new-arrivals?for=${tab}` : "/new-arrivals";

  return (
    <section className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-6 sm:pt-9" aria-labelledby="new-arrivals-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="new-arrivals-title" className="flex shrink-0 items-center gap-2.5 font-serif text-[1.3rem] leading-tight text-bark sm:text-[1.85rem]">
          <span aria-hidden className="h-6 w-1 rounded-full bg-honey sm:h-8" />
          New arrivals
        </h2>
        <div className="flex items-center gap-1 sm:gap-2">
          {tabs.length > 1 && (
            <div role="tablist" aria-label="Department" className="hidden items-center gap-1 sm:flex">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setPicked(t.key)}
                  className={`relative px-3 py-2 text-[15px] font-bold transition ${tab === t.key ? "text-bark" : "text-moss/45 hover:text-bark"}`}
                >
                  {t.label}
                  <span className={`absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-bark transition-transform ${tab === t.key ? "scale-x-100" : "scale-x-0"}`} />
                </button>
              ))}
            </div>
          )}
          {tabs.length > 1 && (
            <div role="tablist" aria-label="Department" className="flex items-center gap-1 sm:hidden">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setPicked(t.key)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-bold transition ${tab === t.key ? "bg-bark text-white" : "bg-paper text-moss/70"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          <Link href={viewAll} className={`ml-2 shrink-0 border-b-2 border-bark pb-0.5 text-[13px] font-bold uppercase tracking-wide text-bark transition hover:border-honey sm:ml-4 sm:inline-block sm:text-sm ${tabs.length > 1 ? "hidden" : ""}`}>
            View all
          </Link>
        </div>
      </div>

      <div className="mt-4 sm:mt-6">
        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : list.length ? (
          <ProductGrid products={list.slice(0, limit)} />
        ) : (
          <p className="py-8 text-center text-base font-medium text-moss/60">New products coming soon.</p>
        )}
      </div>

      {(list.length > limit || tabs.length > 1) && (
        <div className={`mt-6 text-center sm:mt-8 ${list.length > limit ? "" : "sm:hidden"}`}>
          <Link href={viewAll} className="btn-nav-outline inline-block w-full rounded-lg px-7 py-3 text-sm font-bold uppercase tracking-wide transition sm:w-auto">
            {list.length > limit ? `See all ${list.length} new arrivals` : "View all new arrivals"}
          </Link>
        </div>
      )}
    </section>
  );
}
