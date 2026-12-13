"use client";

import { Card } from "../ui";
import type { AdminData } from "../page";
import type { Report } from "./types";
import { Empty, SectionTitle, Stat, cash, deviceLabel, fmt, pageLabel, rate, sourceWithIcon } from "./shared";

export function FunnelSection({ r, data }: { r: Report; data: AdminData }) {
  const f = r.funnel;
  const steps: [string, number, string][] = [
    ["Visits", f.visits, "Opened the shop"],
    ["Looked at a product", f.product, "Opened at least one product page"],
    ["Added to bag", f.cart, "Put something in the bag"],
    ["Went to checkout", f.checkout, "Opened the checkout page"],
    ["Ordered", f.ordered, "Placed a website order"],
  ];
  const nr = (k: "new" | "returning") => r.new_returning.find((x) => x.kind === k) ?? { visitors: 0, visits: 0, carts: 0, orders: 0, revenue: 0 };
  const e = r.engagement;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Visits that ordered" value={rate(f.ordered, f.visits)} note={`${fmt(f.ordered)} of ${fmt(f.visits)} visits`} />
        <Stat label="Sales from these visits" value={<span className="text-3xl">{cash(f.revenue, data)}</span>} note={f.ordered ? `${cash(Math.round(f.revenue / f.ordered), data)} per order` : " "} />
        <Stat label="Pages per visit" value={e.pages_per_visit} note={`about ${e.avg_minutes} min when they look around`} />
        <Stat label="Left after one page" value={rate(e.one_page, e.visits)} note={`${fmt(e.one_page)} visits`} />
      </div>

      <Card>
        <SectionTitle title="From visit to order" sub="How many visits reach each step, and how many drop off along the way" />
        {f.visits ? (
          <ol className="mt-5 space-y-3">
            {steps.map(([label, n, hint], i) => {
              const prev = i ? steps[i - 1][1] : n;
              const lost = prev - n;
              return (
                <li key={label}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                    <span className="font-semibold text-bark">{i + 1}. {label} <span className="font-normal text-moss/50">· {hint}</span></span>
                    <span className="tabular-nums text-bark"><b>{fmt(n)}</b> <span className="text-xs text-moss/60">{rate(n, f.visits)} of visits</span></span>
                  </div>
                  <div className="mt-1 h-7 rounded-lg bg-paper">
                    <div className={`h-7 rounded-lg ${i === steps.length - 1 ? "bg-mint" : "bg-olive"}`} style={{ width: `${Math.max(n ? 1.5 : 0, (n / f.visits) * 100)}%` }} />
                  </div>
                  {i > 0 && lost > 0 && (
                    <p className="mt-1 text-xs text-moss/60">↓ {fmt(lost)} stopped here ({rate(lost, prev)} of the step before)</p>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <Empty>No visits in this time yet.</Empty>
        )}
        {f.abandoned > 0 && (
          <p className="mt-4 rounded-2xl bg-lemon p-3 text-sm text-bark">
            🛍️ <b>{fmt(f.abandoned)}</b> {f.abandoned === 1 ? "visit" : "visits"} added something to the bag but didn&apos;t order. See which products in the Products section.
          </p>
        )}
        <p className="mt-3 text-[11px] text-moss/50">
          Orders count when they are placed on the website after the visitor insights update. Orders sent only on WhatsApp, or cancelled, are not counted here.
        </p>
      </Card>

      <Card>
        <SectionTitle title="Which source brings buyers" sub="Where each visit came from, and how far it got" />
        {r.by_source.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-moss/50">
                  <th className="py-2 pr-3 font-semibold">Came from</th>
                  <th className="py-2 pr-3 text-right font-semibold">Visits</th>
                  <th className="py-2 pr-3 text-right font-semibold">Saw a product</th>
                  <th className="py-2 pr-3 text-right font-semibold">Added to bag</th>
                  <th className="py-2 pr-3 text-right font-semibold">Orders</th>
                  <th className="py-2 pr-3 text-right font-semibold">Order rate</th>
                  <th className="py-2 text-right font-semibold">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linen">
                {r.by_source.map((s) => (
                  <tr key={s.source}>
                    <td className="whitespace-nowrap py-2 pr-3 font-semibold text-bark">{sourceWithIcon(s.source)}<span className="block text-[11px] font-normal text-moss/50">{fmt(s.visitors)} people</span></td>
                    <td className="py-2 pr-3 text-right tabular-nums">{fmt(s.visits)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{rate(s.product, s.visits)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{rate(s.carts, s.visits)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums"><b>{fmt(s.orders)}</b></td>
                    <td className="py-2 pr-3 text-right tabular-nums">{rate(s.orders, s.visits)}</td>
                    <td className="whitespace-nowrap py-2 text-right tabular-nums">{s.revenue ? cash(s.revenue, data) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No visits in this time yet.</Empty>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle title="New vs returning visitors" sub="Returning = this browser visited before" />
          <div className="mt-4 grid grid-cols-2 gap-3">
            {(["new", "returning"] as const).map((k) => {
              const x = nr(k);
              return (
                <div key={k} className={`rounded-2xl p-4 ${k === "new" ? "bg-skysoft" : "bg-mintsoft"}`}>
                  <p className="text-xs font-bold uppercase tracking-wider text-moss/70">{k === "new" ? "✨ New" : "🔁 Returning"}</p>
                  <p className="mt-1 font-serif text-3xl text-bark">{fmt(x.visitors)}</p>
                  <p className="text-xs text-moss/60">people · {fmt(x.visits)} visits</p>
                  <dl className="mt-3 space-y-1 text-xs text-moss">
                    <div className="flex justify-between"><dt>Added to bag</dt><dd className="tabular-nums">{rate(x.carts, x.visits)}</dd></div>
                    <div className="flex justify-between"><dt>Ordered</dt><dd className="tabular-nums font-semibold">{rate(x.orders, x.visits)}</dd></div>
                    <div className="flex justify-between"><dt>Sales</dt><dd className="tabular-nums">{cash(x.revenue, data)}</dd></div>
                  </dl>
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <SectionTitle title="Phone or computer" sub="Visits and how often they order, by device" />
          <ul className="mt-4 divide-y divide-linen text-sm">
            {r.by_device.map((d) => (
              <li key={d.device} className="flex items-center justify-between gap-3 py-2.5">
                <span className="font-semibold text-bark">{deviceLabel(d.device)}</span>
                <span className="text-right text-xs text-moss/70 tabular-nums">
                  <b className="text-sm text-bark">{fmt(d.visits)}</b> visits · {rate(d.carts, d.visits)} added to bag · <b className="text-bark">{rate(d.orders, d.visits)}</b> ordered
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <SectionTitle title="First page people land on" sub="Where visits start. A high 'left at once' means that page needs a clearer reason to stay." />
        {r.landing.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-moss/50">
                  <th className="py-2 pr-3 font-semibold">Page</th>
                  <th className="py-2 pr-3 text-right font-semibold">Visits</th>
                  <th className="py-2 pr-3 text-right font-semibold">Left at once</th>
                  <th className="py-2 text-right font-semibold">Ordered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linen">
                {r.landing.map((l) => (
                  <tr key={l.path}>
                    <td className="max-w-[280px] truncate py-2 pr-3 text-bark">{pageLabel(l.path, data)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{fmt(l.visits)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{rate(l.left_at_once, l.visits)}</td>
                    <td className="py-2 text-right tabular-nums">{rate(l.orders, l.visits)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No visits in this time yet.</Empty>
        )}
      </Card>
    </div>
  );
}
