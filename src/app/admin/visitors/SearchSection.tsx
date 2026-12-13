"use client";

import { Btn, Card, downloadCsv } from "../ui";
import type { AdminData } from "../page";
import type { Report } from "./types";
import { Bars, Empty, SectionTitle, Stat, Thumb, categoryName, fmt, productById, rate, slDateTime } from "./shared";

export function SearchSection({ r, data }: { r: Report; data: AdminData }) {
  const s = r.searches;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Searches" value={fmt(s.total)} note={`by ${fmt(s.people)} people`} />
        <Stat label="Visits with a search" value={rate(r.engagement.searched, r.engagement.visits)} note={`${fmt(r.engagement.searched)} of ${fmt(r.engagement.visits)} visits`} />
        <Stat label="Found nothing" value={fmt(s.none)} note={s.total ? `${rate(s.none, s.total)} of searches` : " "} />
        <Stat label="Result clicked" value={rate(s.top.reduce((a, t) => a + t.clicks, 0), s.total)} note="searches where they opened a product" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <SectionTitle title="What people search for" sub="Words typed in the shop's search, most searched first" />
            {s.top.length > 0 && (
              <Btn variant="ghost" className="shrink-0 py-1.5 text-xs" onClick={() => downloadCsv("searches.csv", s.top.map((t) => ({ search: t.term, times: t.searches, people: t.people, products_found: t.results ?? "", opened_a_product: t.clicks })))}>
                Download
              </Btn>
            )}
          </div>
          {s.top.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-moss/50">
                    <th className="py-2 pr-3 font-semibold">Search</th>
                    <th className="py-2 pr-3 text-right font-semibold">Times</th>
                    <th className="py-2 pr-3 text-right font-semibold">People</th>
                    <th className="py-2 pr-3 text-right font-semibold">Found</th>
                    <th className="py-2 text-right font-semibold">Opened</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-linen">
                  {s.top.map((t) => (
                    <tr key={t.term}>
                      <td className="max-w-[200px] truncate py-2 pr-3 font-semibold text-bark">{t.term}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{fmt(t.searches)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums text-moss/70">{fmt(t.people)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {t.results === 0 ? <span className="rounded-full bg-[#fdecef] px-2 py-0.5 text-xs font-semibold text-sale">none</span> : t.results ?? "–"}
                      </td>
                      <td className="py-2 text-right tabular-nums text-moss/70">{fmt(t.clicks)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No searches in this time yet. Searches are counted from the day the visitor insights update was installed.</Empty>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="ring-[#f6c7d1]">
            <SectionTitle title="Searched, but we had nothing" sub="Ideas for new stock, or words to add to product names and descriptions" />
            {s.zero.length ? (
              <ul className="mt-3 divide-y divide-linen text-sm">
                {s.zero.map((z) => (
                  <li key={z.term} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0 truncate font-semibold text-bark">“{z.term}”</span>
                    <span className="shrink-0 text-xs text-moss/60">
                      <b className="text-bark">{fmt(z.searches)}×</b> · {fmt(z.people)} {z.people === 1 ? "person" : "people"} · last {slDateTime(z.last_at)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Every search found something. 🎉</Empty>
            )}
          </Card>

          <Card>
            <SectionTitle title="Search → product they opened" sub="What people chose after searching" />
            {s.clicked.length ? (
              <ul className="mt-3 space-y-2 text-sm">
                {s.clicked.map((c) => {
                  const p = productById(data, c.product_id);
                  return (
                    <li key={c.term + c.product_id} className="flex items-center gap-3">
                      <Thumb src={p?.images?.[0]} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-moss">“{c.term}” → <b className="text-bark">{p?.name ?? "Removed product"}</b></p>
                      </div>
                      <span className="shrink-0 tabular-nums text-bark"><b>{fmt(c.clicks)}</b></span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>No search results opened yet.</Empty>
            )}
          </Card>
        </div>
      </div>

      <Card>
        <SectionTitle title="Categories people open" sub="From the menu, category tiles and links" />
        <Bars rows={r.categories.map((c) => ({ key: c.slug, label: categoryName(data, c.slug), value: c.views, note: `${fmt(c.people)} people` }))} unit="times opened" />
      </Card>
    </div>
  );
}
