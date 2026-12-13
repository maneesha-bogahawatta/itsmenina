"use client";

import type { AdminData } from "../page";
import { Card } from "../ui";
import type { Report } from "./types";
import { busiest } from "./WhenSection";
import { lookNotBuy } from "./ProductsSection";
import { DAYS_LONG, fmt, hourLabel, hourRange, pct, productById, rate, sourceLabel } from "./shared";

export type Section = "summary" | "when" | "search" | "products" | "funnel" | "people";

type Tip = { icon: string; title: string; text: string; go: Section };

/** Plain-language takeaways, worked out from the numbers. */
export function Highlights({ r, data, onGo }: { r: Report; data: AdminData; onGo: (s: Section) => void }) {
  const tips: Tip[] = [];

  const b = busiest(r);
  if (b && b.total >= 5) {
    tips.push({
      icon: "⏰",
      title: `Busiest: ${DAYS_LONG[b.top.dow - 1]} ${hourRange(b.top.hour)}`,
      text: `${b.windowShare}% of visits come between ${hourLabel(b.windowStart)} and ${hourLabel((b.windowStart + 3) % 24)}. ${DAYS_LONG[b.day]} is the busiest day. Post new items just before.`,
      go: "when",
    });
  }

  const src = r.by_source.filter((s) => s.visits > 0);
  if (src.length) {
    const top = src[0];
    const totalVisits = src.reduce((a, s) => a + s.visits, 0);
    const eligible = src.filter((s) => s.visits >= 10 && s.orders > 0);
    const best = eligible.sort((a, c) => c.orders / c.visits - a.orders / a.visits)[0];
    tips.push({
      icon: "📣",
      title: `${sourceLabel(top.source)} brings the most visits (${pct(top.visits, totalVisits)}%)`,
      text: best && best.source !== top.source
        ? `But ${sourceLabel(best.source)} visitors order most often: ${rate(best.orders, best.visits)} of visits, vs ${rate(top.orders, top.visits)} from ${sourceLabel(top.source)}.`
        : best
          ? `It also has the best order rate: ${rate(best.orders, best.visits)} of visits end in an order.`
          : "Once orders come in, you'll see here which source brings buyers, not only visitors.",
      go: "funnel",
    });
  }

  if (r.searches.zero.length) {
    const z = r.searches.zero.slice(0, 3);
    tips.push({
      icon: "🔍",
      title: `${fmt(r.searches.none)} ${r.searches.none === 1 ? "search" : "searches"} found nothing`,
      text: `Most wanted: ${z.map((x) => `“${x.term}”${x.searches > 1 ? ` (${x.searches})` : ""}`).join(", ")}. Stock it, or add these words to similar products.`,
      go: "search",
    });
  } else if (r.searches.top.length) {
    tips.push({
      icon: "🔍",
      title: `Top search: “${r.searches.top[0].term}”`,
      text: `${fmt(r.searches.total)} searches by ${fmt(r.searches.people)} people, and every one found something.`,
      go: "search",
    });
  }

  const lnb = lookNotBuy(r.products)[0];
  if (lnb) {
    const p = productById(data, lnb.product_id);
    tips.push({
      icon: "👀",
      title: `${p?.name ?? "A product"}: ${fmt(lnb.views)} views, ${lnb.orders ? `only ${fmt(lnb.orders)} ${lnb.orders === 1 ? "order" : "orders"}` : "no orders"}`,
      text: `People love looking at it but rarely buy (${fmt(lnb.carts)} added it to the bag). Check its price, photos, sizes and stock.`,
      go: "products",
    });
  }

  if (r.funnel.cart > 0) {
    tips.push({
      icon: "🛍️",
      title: `${rate(r.funnel.ordered, r.funnel.cart)} of bags became orders`,
      text: `${fmt(r.funnel.abandoned)} ${r.funnel.abandoned === 1 ? "visit" : "visits"} added to the bag and left. Overall ${rate(r.funnel.ordered, r.funnel.visits)} of visits order.`,
      go: "funnel",
    });
  }

  const nw = r.new_returning.find((x) => x.kind === "new");
  const rt = r.new_returning.find((x) => x.kind === "returning");
  if (nw && rt && rt.visitors > 0) {
    const all = r.engagement.visitors || nw.visitors + rt.visitors;
    const rNew = nw.visits ? nw.orders / nw.visits : 0;
    const rRet = rt.visits ? rt.orders / rt.visits : 0;
    tips.push({
      icon: "🔁",
      title: `${pct(rt.visitors, all)}% of visitors came back`,
      text: rRet > rNew && rNew > 0
        ? `Returning visitors order ${(rRet / rNew).toFixed(1)}× as often as new ones. Keep them coming with new arrivals and stories.`
        : `${fmt(rt.visits)} visits from people who had been here before.`,
      go: "people",
    });
  }

  if (!tips.length) return null;
  return (
    <Card>
      <h3 className="font-serif text-2xl text-bark">What stands out</h3>
      <p className="text-xs text-moss/60">Worked out from this time range. Tap one to see the details.</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {tips.map((t) => (
          <li key={t.title}>
            <button onClick={() => onGo(t.go)} className="h-full w-full rounded-2xl bg-paper p-4 text-left ring-1 ring-transparent transition hover:bg-lemon/60 hover:ring-honey">
              <p className="font-semibold text-bark"><span aria-hidden>{t.icon}</span> {t.title}</p>
              <p className="mt-1 text-sm text-moss/75">{t.text}</p>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
