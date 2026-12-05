"use client";

import { useState } from "react";
import type { AdminData, TabKey } from "./page";
import { Card, timeAgo } from "./ui";

export function DashboardTab({ data, go }: { data: AdminData; go: (t: TabKey) => void }) {
  const [weekAgo] = useState(() => Date.now() - 7 * 86400 * 1000);
  const clicksWeek = data.clicks.filter((c) => new Date(c.created_at).getTime() > weekAgo).length;
  const leadsWeek = data.leads.filter((c) => new Date(c.created_at).getTime() > weekAgo).length;
  const stats: [string, number | string, string, TabKey][] = [
    ["Products", data.products.length, `${data.products.filter((p) => !p.in_stock).length} sold out`, "products"],
    ["WhatsApp order taps", clicksWeek, "last 7 days", "orders"],
    ["New leads", leadsWeek, "last 7 days", "leads"],
    ["Newsletter list", data.leads.filter((l) => l.kind === "newsletter").length, "people in total", "leads"],
  ];
  const recent = [
    ...data.leads.slice(0, 6).map((l) => ({ t: l.created_at, text: `${l.kind === "newsletter" ? "📬 Newsletter signup" : l.kind === "collab" ? "🤝 Collab request" : "💌 Message"}: ${l.name || l.email || l.phone || ""}` })),
    ...data.clicks.slice(0, 6).map((c) => ({ t: c.created_at, text: `🛍️ WhatsApp order tap: ${c.product_name}${c.options ? ` (${c.options})` : ""}` })),
  ].sort((a, b) => b.t.localeCompare(a.t)).slice(0, 8);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value, sub, tab]) => (
          <button key={label} onClick={() => go(tab)} className="rounded-3xl bg-white p-5 text-left shadow-sm ring-1 ring-linen transition hover:ring-gold">
            <p className="text-xs uppercase tracking-wider text-moss/60">{label}</p>
            <p className="mt-1 font-serif text-4xl text-bark">{value}</p>
            <p className="text-xs text-moss/50">{sub}</p>
          </button>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-[1.3fr_1fr]">
        <Card>
          <h3 className="font-serif text-2xl text-bark">Latest activity</h3>
          {recent.length ? (
            <ul className="mt-3 divide-y divide-linen">
              {recent.map((r, i) => (
                <li key={i} className="flex justify-between gap-3 py-2.5 text-sm">
                  <span className="text-moss">{r.text}</span>
                  <span className="shrink-0 text-xs text-moss/50">{timeAgo(r.t)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-moss/60">Nothing yet. Share your shop link on TikTok and the seeds will start flying in.</p>
          )}
        </Card>
        <Card className="bg-paper">
          <h3 className="font-serif text-2xl text-bark">Quick start</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-moss/80">
            <li><button className="underline" onClick={() => go("settings")}>Set your WhatsApp number</button> so orders reach you.</li>
            <li><button className="underline" onClick={() => go("categories")}>Check your categories</button>.</li>
            <li><button className="underline" onClick={() => go("products")}>Add your first products</button> with photos.</li>
            <li>Put your shop link in your TikTok bio 🌼</li>
          </ol>
        </Card>
      </div>
    </div>
  );
}
