"use client";

import { useMemo, useState } from "react";
import { Btn, Card, downloadCsv } from "../ui";
import type { AdminData } from "../page";
import type { ProductRow, Report } from "./types";
import { Empty, SectionTitle, Thumb, cash, fmt, productById, rate } from "./shared";

type Sort = "views" | "carts" | "qty" | "revenue";
const SORTS: [Sort, string][] = [
  ["views", "Most viewed"],
  ["carts", "Most added to bag"],
  ["qty", "Most ordered"],
  ["revenue", "Most sales"],
];

/** Products people look at a lot but rarely order: worth checking price, photos, sizes or stock. */
export function lookNotBuy(rows: ProductRow[]) {
  const viewed = rows.filter((p) => p.views > 0);
  if (!viewed.length) return [];
  const avg = viewed.reduce((a, p) => a + p.views, 0) / viewed.length;
  const visits = viewed.reduce((a, p) => a + p.visits, 0);
  const shopRate = visits ? viewed.reduce((a, p) => a + p.orders, 0) / visits : 0;
  // Many views, and orders at less than half the shop's usual rate (or none at all).
  return viewed
    .filter((p) => p.views >= Math.max(8, avg * 1.5) && (p.orders === 0 || (p.visits && p.orders / p.visits < shopRate / 2)))
    .sort((a, b) => b.views - a.views);
}

export function ProductsSection({ r, data }: { r: Report; data: AdminData }) {
  const [sort, setSort] = useState<Sort>("views");
  const rows = useMemo(() => {
    const all = new Map<string, ProductRow>();
    [...r.products, ...r.products_sold].forEach((p) => all.set(p.product_id, p));
    return [...all.values()].sort((a, b) => Number(b[sort]) - Number(a[sort]) || b.views - a.views).slice(0, 40);
  }, [r, sort]);
  const flagged = useMemo(() => new Set(lookNotBuy(r.products).map((p) => p.product_id)), [r.products]);
  const gems = useMemo(() => {
    const viewed = r.products.filter((p) => p.views > 0);
    const avg = viewed.length ? viewed.reduce((a, p) => a + p.views, 0) / viewed.length : 0;
    return new Set(r.products_sold.filter((p) => p.views <= avg * 0.6 && p.orders >= 2).map((p) => p.product_id));
  }, [r]);

  const csv = () =>
    downloadCsv("products-views-vs-orders.csv", rows.map((p) => ({
      product: productById(data, p.product_id)?.name ?? p.product_id,
      views: p.views, people: p.viewers, added_to_bag: p.carts, favourites: p.favs, orders: p.orders, items_sold: p.qty, sales: p.revenue,
      view_to_order: p.visits ? ((p.orders / p.visits) * 100).toFixed(1) + "%" : "",
    })));

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionTitle title="Viewed vs added to bag vs ordered" sub="Each product side by side. Orders are website orders in this time." />
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1 rounded-full bg-paper p-1" role="group" aria-label="Sort by">
              {SORTS.map(([k, label]) => (
                <button key={k} onClick={() => setSort(k)} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${sort === k ? "bg-white text-bark shadow-sm" : "text-moss/70 hover:text-bark"}`}>
                  {label}
                </button>
              ))}
            </div>
            {rows.length > 0 && <Btn variant="ghost" className="py-1.5 text-xs" onClick={csv}>Download</Btn>}
          </div>
        </div>
        {rows.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-moss/50">
                  <th className="py-2 pr-3 font-semibold">Product</th>
                  <th className="py-2 pr-3 text-right font-semibold">Views</th>
                  <th className="py-2 pr-3 text-right font-semibold">Added to bag</th>
                  <th className="py-2 pr-3 text-right font-semibold">♡</th>
                  <th className="py-2 pr-3 text-right font-semibold">Ordered</th>
                  <th className="py-2 pr-3 text-right font-semibold">Sales</th>
                  <th className="py-2 text-right font-semibold" title="Orders with this product for every 100 visits that opened it">Order rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linen">
                {rows.map((p) => {
                  const prod = productById(data, p.product_id);
                  return (
                    <tr key={p.product_id}>
                      <td className="py-2 pr-3">
                        <div className="flex items-center gap-3">
                          <Thumb src={prod?.images?.[0]} />
                          <div className="min-w-0">
                            {prod ? (
                              <a href={`/product/${prod.slug}`} target="_blank" className="block max-w-[260px] truncate font-semibold text-bark hover:text-gold hover:underline">{prod.name}</a>
                            ) : (
                              <span className="text-moss/60">Removed product</span>
                            )}
                            {flagged.has(p.product_id) && <span className="mt-0.5 inline-block rounded-full bg-lemon px-2 py-0.5 text-[10px] font-bold text-bark">👀 Looked at a lot, rarely ordered</span>}
                            {gems.has(p.product_id) && <span className="mt-0.5 inline-block rounded-full bg-mintsoft px-2 py-0.5 text-[10px] font-bold text-mint">💎 Sells well, few views: show it more</span>}
                          </div>
                        </div>
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums"><b>{fmt(p.views)}</b><span className="block text-[11px] text-moss/50">{fmt(p.viewers)} people</span></td>
                      <td className="py-2 pr-3 text-right tabular-nums">{fmt(p.carts)}<span className="block text-[11px] text-moss/50">{p.visits ? rate(p.carts, p.visits) : ""}</span></td>
                      <td className="py-2 pr-3 text-right tabular-nums text-moss/70">{fmt(p.favs)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums"><b>{fmt(p.qty)}</b><span className="block text-[11px] text-moss/50">{fmt(p.orders)} {p.orders === 1 ? "order" : "orders"}</span></td>
                      <td className="whitespace-nowrap py-2 pr-3 text-right tabular-nums">{p.revenue ? cash(p.revenue, data) : "–"}</td>
                      <td className="py-2 text-right tabular-nums">{p.visits ? rate(Math.min(p.orders, p.visits), p.visits) : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No product views or orders in this time yet.</Empty>
        )}
      </Card>

      <Card>
        <SectionTitle title="Added to bag, but not ordered" sub="Visits where this went into the bag and no order followed. A follow-up offer or clearer delivery info can help." />
        {r.abandoned_products.length ? (
          <ul className="mt-3 space-y-2 text-sm">
            {r.abandoned_products.map((a) => {
              const p = productById(data, a.product_id);
              return (
                <li key={a.product_id} className="flex items-center gap-3">
                  <Thumb src={p?.images?.[0]} />
                  <span className="min-w-0 flex-1 truncate text-bark">{p?.name ?? "Removed product"}</span>
                  <span className="shrink-0 tabular-nums text-moss/70"><b className="text-bark">{fmt(a.visits)}</b> {a.visits === 1 ? "visit" : "visits"}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>Nothing left in a bag in this time.</Empty>
        )}
      </Card>
    </div>
  );
}
