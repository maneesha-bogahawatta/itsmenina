"use client";

import type { AdminData } from "./page";
import { money } from "@/lib/format";
import { Btn, Card, downloadCsv, timeAgo } from "./ui";

export function OrdersTab({ data }: { data: AdminData; reload: () => Promise<void> }) {
  const currency = data.settings?.currency ?? "Rs.";
  const counts = new Map<string, number>();
  data.clicks.forEach((c) => counts.set(c.product_name ?? "?", (counts.get(c.product_name ?? "?") ?? 0) + 1));
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = top[0]?.[1] ?? 1;

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1.4fr]">
      <Card>
        <h3 className="font-serif text-2xl text-bark">Most wanted</h3>
        <p className="text-xs text-moss/60">Products people tapped “Order on WhatsApp” for</p>
        <div className="mt-4 space-y-3">
          {top.map(([name, n]) => (
            <div key={name}>
              <div className="flex justify-between text-sm"><span className="truncate pr-2 text-moss">{name}</span><span className="font-semibold">{n}</span></div>
              <div className="mt-1 h-2 rounded-full bg-paper"><div className="h-2 rounded-full bg-gold" style={{ width: `${(n / max) * 100}%` }} /></div>
            </div>
          ))}
          {!top.length && <p className="text-sm text-moss/60">No order taps yet.</p>}
        </div>
      </Card>
      <Card>
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-2xl text-bark">Recent order taps</h3>
          <Btn variant="ghost" onClick={() => downloadCsv("itsmenina-whatsapp-orders.csv", data.clicks as unknown as Record<string, unknown>[])}>CSV</Btn>
        </div>
        <p className="text-xs text-moss/60">The chat itself happens in your WhatsApp. This list shows what people were about to order.</p>
        <ul className="mt-3 divide-y divide-linen">
          {data.clicks.slice(0, 100).map((c) => (
            <li key={c.id} className="flex justify-between gap-3 py-2.5 text-sm">
              <span>
                <span className="font-semibold text-bark">{c.product_name}</span>
                {c.options && <span className="text-moss/60"> · {c.options}</span>}
                <span className="block text-xs text-moss/60">{money(c.price, currency)}</span>
              </span>
              <span className="shrink-0 text-xs text-moss/50">{timeAgo(c.created_at)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
