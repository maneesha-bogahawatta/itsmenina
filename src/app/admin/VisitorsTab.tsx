"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { AdminData } from "./page";
import { Btn, Card, timeAgo } from "./ui";
import type { Report } from "./visitors/types";
import { Bars, fmt, pageLabel, sourceIcon, sourceLabel } from "./visitors/shared";
import { Highlights, type Section } from "./visitors/Highlights";
import { WhenSection } from "./visitors/WhenSection";
import { SearchSection } from "./visitors/SearchSection";
import { ProductsSection } from "./visitors/ProductsSection";
import { FunnelSection } from "./visitors/FunnelSection";
import { PeopleSection, VisitorModal } from "./visitors/PeopleSection";

export type Summary = {
  from: string;
  days: number;
  live: number;
  today: { visitors: number; views: number };
  totals: { visitors: number; views: number; visits: number; new_visitors: number; signed_in: number; prev_visitors: number; prev_views: number };
  daily: { day: string; visitors: number; views: number }[];
  pages: { path: string; views: number; visitors: number }[];
  products: { slug: string; views: number; visitors: number }[];
  sources: { source: string; visitors: number; views: number }[];
  referrers: { referrer: string; visitors: number }[];
  campaigns: { campaign: string; visitors: number }[];
  devices: { device: string; visitors: number }[];
  recent: { created_at: string; path: string; source: string; device: string; signed_in: boolean; visitor: string }[];
};

const RANGES: [number, string][] = [
  [1, "Today"],
  [7, "7 days"],
  [30, "30 days"],
  [90, "90 days"],
  [365, "12 months"],
];

const SECTIONS: [Section, string][] = [
  ["summary", "Summary"],
  ["when", "When they visit"],
  ["search", "Searches"],
  ["products", "Products"],
  ["funnel", "Sales funnel"],
  ["people", "Find a visitor"],
];


export function VisitorsTab({ data }: { data: AdminData }) {
  const [days, setDays] = useState(7);
  const [section, setSection] = useState<Section>("summary");
  const [s, setS] = useState<Summary | null>(null);
  const [rep, setRep] = useState<Report | null>(null);
  const [repReady, setRepReady] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(true);
  const [updated, setUpdated] = useState<number>(0);
  const [openCode, setOpenCode] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase!.rpc("analytics_summary", { p_days: days }),
      supabase!.rpc("analytics_report", { p_days: days }),
    ]);
    if (a.error) {
      if (/analytics_summary|function|schema cache/i.test(a.error.message)) setReady(false);
      else setError(a.error.message);
      return;
    }
    setReady(true);
    setError(null);
    setS(a.data as Summary);
    if (b.error) setRepReady(false);
    else {
      setRepReady(true);
      setRep(b.data as Report);
    }
    setUpdated(Date.now());
  }, [days]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // Keep "live now" and recent visits fresh while this tab is open.
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 30000);
    return () => clearInterval(t);
  }, [load]);

  if (!ready) return <SetupCard file="10_analytics.sql" />;

  const go = (x: Section) => {
    setSection(x);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Time range">
          {RANGES.map(([d, label]) => (
            <button
              key={d}
              onClick={() => { setDays(d); setS(null); setRep(null); }}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${days === d ? "bg-gold text-cream" : "bg-white text-moss ring-1 ring-linen hover:ring-gold"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs text-moss/60">
          {updated > 0 && <span>Updated {timeAgo(new Date(updated).toISOString())} · refreshes by itself</span>}
          <Btn variant="ghost" onClick={load}>Refresh</Btn>
        </div>
      </div>

      <nav className="-mx-1 flex gap-1 overflow-x-auto rounded-full bg-paper p-1" aria-label="Visitor sections">
        {SECTIONS.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setSection(k)}
            aria-current={section === k ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${section === k ? "bg-white text-bark shadow-sm ring-1 ring-linen" : "text-moss/70 hover:text-bark"}`}
          >
            {label}
          </button>
        ))}
      </nav>

      {error && <p className="rounded-2xl bg-[#fbeeec] p-4 text-sm text-[#a6483f]">{error}</p>}

      {!s ? (
        <div className="grid h-40 place-items-center text-sm text-moss/60">Loading visitor numbers…</div>
      ) : section !== "summary" && !repReady ? (
        <SetupCard file="15_visitor_insights.sql" more />
      ) : section !== "summary" && !rep ? (
        <div className="grid h-40 place-items-center text-sm text-moss/60">Loading…</div>
      ) : section === "when" ? (
        <WhenSection r={rep!} />
      ) : section === "search" ? (
        <SearchSection r={rep!} data={data} />
      ) : section === "products" ? (
        <ProductsSection r={rep!} data={data} />
      ) : section === "funnel" ? (
        <FunnelSection r={rep!} data={data} />
      ) : section === "people" ? (
        <PeopleSection r={rep!} data={data} onOpen={setOpenCode} />
      ) : (
        <>
          <Tiles s={s} rep={rep} />
          {!repReady && <SetupCard file="15_visitor_insights.sql" more />}
          {s.totals.views === 0 ? (
            <Card className="bg-paper">
              <p className="font-serif text-2xl text-bark">No visits counted yet</p>
              <p className="mt-2 text-sm text-moss/75">
                Visits start counting as soon as people open the shop. Your own visits on this device are never counted, so open the shop on
                a phone where you are not signed in as admin to see it working.
              </p>
            </Card>
          ) : (
            <>
              {rep && <Highlights r={rep} data={data} onGo={go} />}
              {s.days > 1 && <DailyChart s={s} />}
              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <h3 className="font-serif text-2xl text-bark">Where visitors come from</h3>
                  <p className="text-xs text-moss/60">People, by the app or website that brought them</p>
                  <Bars
                    rows={s.sources.map((x) => ({ key: x.source, label: `${sourceIcon(x.source)} ${sourceLabel(x.source)}`, value: x.visitors, note: `${fmt(x.views)} page views` }))}
                    unit="visitors"
                  />
                  {(s.referrers.length > 0 || s.campaigns.length > 0) && (
                    <div className="mt-5 grid gap-4 border-t border-linen pt-4 sm:grid-cols-2">
                      {s.referrers.length > 0 && (
                        <MiniList title="Websites" rows={s.referrers.map((r) => [r.referrer, r.visitors])} />
                      )}
                      {s.campaigns.length > 0 && (
                        <MiniList title="Link tags (utm)" rows={s.campaigns.map((r) => [r.campaign, r.visitors])} />
                      )}
                    </div>
                  )}
                </Card>
                <Card>
                  <h3 className="font-serif text-2xl text-bark">Most viewed products</h3>
                  <p className="text-xs text-moss/60">Product pages opened</p>
                  {s.products.length ? (
                    <ProductList rows={s.products} data={data} />
                  ) : (
                    <p className="mt-4 text-sm text-moss/60">No product pages opened in this time.</p>
                  )}
                </Card>
                <Card>
                  <h3 className="font-serif text-2xl text-bark">Most viewed pages</h3>
                  <p className="text-xs text-moss/60">Other pages, like home, shop and categories</p>
                  <Bars rows={s.pages.map((x) => ({ key: x.path, label: pageLabel(x.path, data), value: x.views, note: `${fmt(x.visitors)} people · ${x.path}` }))} unit="views" />
                </Card>
                <Card>
                  <h3 className="font-serif text-2xl text-bark">Phone or computer</h3>
                  <p className="text-xs text-moss/60">People, by device</p>
                  <Bars
                    rows={s.devices.map((x) => ({ key: x.device, label: x.device === "mobile" ? "📱 Phone" : x.device === "tablet" ? "📲 Tablet" : "💻 Computer", value: x.visitors }))}
                    unit="visitors"
                    showShare
                  />
                </Card>
              </div>
            </>
          )}
          {!rep && <RecentVisits s={s} data={data} />}
          <LinkTips />
        </>
      )}
      <VisitorModal code={openCode} data={data} onClose={() => setOpenCode(null)} />
    </div>
  );
}

function Change({ now, before, days }: { now: number; before: number; days: number }) {
  const label = days === 1 ? "yesterday" : `the ${days} days before`;
  if (!before) return <span className="text-xs text-moss/50">{now ? `none ${label}` : " "}</span>;
  const pct = Math.round(((now - before) / before) * 100);
  const up = pct >= 0;
  return (
    <span className="text-xs text-moss/60">
      <span className={`font-semibold ${up ? "text-mint" : "text-sale"}`}>{up ? "▲" : "▼"} {Math.abs(pct)}%</span> vs {label}
    </span>
  );
}

function Tiles({ s, rep }: { s: Summary; rep: Report | null }) {
  const t = s.totals;
  // With the insights update: people who came back for another visit in this time (not only those first seen before it).
  const back = rep?.new_returning.find((x) => x.kind === "returning")?.visitors ?? Math.max(0, t.visitors - t.new_visitors);
  const perVisit = t.visits ? (t.views / t.visits).toFixed(1) : "0";
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-linen">
        <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-moss/60">
          <span className={`inline-block h-2.5 w-2.5 rounded-full ${s.live ? "animate-pulse bg-mint" : "bg-linen"}`} aria-hidden /> On the site now
        </p>
        <p className="mt-1 font-serif text-4xl text-bark">{fmt(s.live)}</p>
        <p className="text-xs text-moss/50">active in the last 5 minutes</p>
      </div>
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-linen">
        <p className="text-xs uppercase tracking-wider text-moss/60">Visitors</p>
        <p className="mt-1 font-serif text-4xl text-bark">{fmt(t.visitors)}</p>
        <Change now={t.visitors} before={t.prev_visitors} days={s.days} />
      </div>
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-linen">
        <p className="text-xs uppercase tracking-wider text-moss/60">Page views</p>
        <p className="mt-1 font-serif text-4xl text-bark">{fmt(t.views)}</p>
        <Change now={t.views} before={t.prev_views} days={s.days} />
      </div>
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-linen">
        <p className="text-xs uppercase tracking-wider text-moss/60">New visitors</p>
        <p className="mt-1 font-serif text-4xl text-bark">{fmt(t.new_visitors)}</p>
        <p className="text-xs text-moss/50">
          {fmt(back)} came back · {perVisit} pages a visit
          {t.signed_in > 0 && ` · ${fmt(t.signed_in)} signed in`}
        </p>
      </div>
    </div>
  );
}

function DailyChart({ s }: { s: Summary }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...s.daily.map((d) => d.visitors));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const n = s.daily.length;
  const labelEvery = n <= 10 ? 1 : n <= 31 ? 5 : 14;
  const dayName = (d: string, long = false) =>
    new Date(d + "T00:00:00").toLocaleDateString(undefined, long ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" });
  const h = hover != null ? s.daily[hover] : null;

  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-serif text-2xl text-bark">Visitors each day</h3>
          <p className="text-xs text-moss/60">Sri Lanka time · hover or tap a day for page views</p>
        </div>
        <p className="h-5 text-sm text-moss" aria-live="polite">
          {h ? <><b>{dayName(h.day, true)}</b>: {fmt(h.visitors)} visitors · {fmt(h.views)} page views</> : null}
        </p>
      </div>
      <div className="mt-4 flex gap-2">
        <div className="relative w-8 shrink-0 text-right text-[11px] text-moss/50" style={{ height: 180 }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0" style={{ bottom: `${(t / top) * 100}%`, transform: "translateY(50%)" }}>{t}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative" style={{ height: 180 }} onMouseLeave={() => setHover(null)}>
            {ticks.map((t) => (
              <div key={t} className={`absolute inset-x-0 border-t ${t === 0 ? "border-moss/30" : "border-linen"}`} style={{ bottom: `${(t / top) * 100}%` }} />
            ))}
            <div className="absolute inset-0 flex items-end" style={{ gap: n > 40 ? 1 : 2 }}>
              {s.daily.map((d, i) => (
                <button
                  key={d.day}
                  type="button"
                  className="group relative flex h-full flex-1 items-end justify-center outline-none"
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onClick={() => setHover(i)}
                  aria-label={`${dayName(d.day, true)}: ${d.visitors} visitors, ${d.views} page views`}
                >
                  {hover === i && <span className="absolute inset-0 rounded-md bg-paper" aria-hidden />}
                  <span
                    className={`relative w-full max-w-[36px] rounded-t-[4px] transition-colors ${hover === i ? "bg-gold" : "bg-olive"}`}
                    style={{ height: d.visitors ? `${Math.max(2, (d.visitors / top) * 100)}%` : 0 }}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="mt-1.5 flex text-[11px] text-moss/50" style={{ gap: n > 40 ? 1 : 2 }}>
            {s.daily.map((d, i) => (
              <span key={d.day} className="flex-1 overflow-visible whitespace-nowrap text-center">
                {(n - 1 - i) % labelEvery === 0 ? dayName(d.day) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function niceStep(max: number) {
  const raw = max / 4;
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  const m = raw / pow;
  return Math.max(1, (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * pow);
}

function MiniList({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-moss/60">{title}</p>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map(([k, v]) => (
          <li key={k} className="flex justify-between gap-3">
            <span className="min-w-0 truncate text-moss">{k}</span>
            <span className="tabular-nums text-bark">{fmt(v)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProductList({ rows, data }: { rows: Summary["products"]; data: AdminData }) {
  const max = Math.max(1, ...rows.map((r) => r.views));
  return (
    <ol className="mt-4 space-y-3">
      {rows.map((r, i) => {
        const p = data.products.find((x) => x.slug === r.slug);
        return (
          <li key={r.slug} className="flex items-center gap-3">
            <span className="w-5 shrink-0 text-right text-xs text-moss/50">{i + 1}</span>
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-paper ring-1 ring-linen">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p?.images?.[0] && <img src={p.images[0]} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <a href={`/product/${r.slug}`} target="_blank" className="min-w-0 truncate text-moss hover:text-gold hover:underline">
                  {p ? p.name : r.slug}
                </a>
                <span className="shrink-0 tabular-nums text-bark"><b>{fmt(r.views)}</b> <span className="text-xs text-moss/60">views<span className="hidden sm:inline"> · {fmt(r.visitors)} people</span></span></span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-paper">
                <div className="h-2 rounded-full bg-olive" style={{ width: `${Math.max(2, (r.views / max) * 100)}%` }} />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function RecentVisits({ s, data }: { s: Summary; data: AdminData }) {
  if (!s.recent.length) return null;
  return (
    <Card>
      <h3 className="font-serif text-2xl text-bark">Latest page views</h3>
      <p className="text-xs text-moss/60">The same 4-letter tag means the same visitor (a random number, not who they are)</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-moss/50">
              <th className="py-2 pr-3 font-semibold">When</th>
              <th className="py-2 pr-3 font-semibold">Page</th>
              <th className="py-2 pr-3 font-semibold">Came from</th>
              <th className="py-2 pr-3 font-semibold">Device</th>
              <th className="py-2 font-semibold">Visitor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linen">
            {s.recent.map((r, i) => (
              <tr key={i}>
                <td className="whitespace-nowrap py-2 pr-3 text-moss/60">{timeAgo(r.created_at)}</td>
                <td className="max-w-[260px] truncate py-2 pr-3 text-moss">{pageLabel(r.path, data)}</td>
                <td className="whitespace-nowrap py-2 pr-3 text-moss">{sourceIcon(r.source)} {sourceLabel(r.source)}</td>
                <td className="whitespace-nowrap py-2 pr-3 text-moss">{r.device === "mobile" ? "📱 Phone" : r.device === "tablet" ? "📲 Tablet" : "💻 Computer"}</td>
                <td className="whitespace-nowrap py-2 font-mono text-xs text-moss/70">
                  #{r.visitor}
                  {r.signed_in && <span className="ml-1.5 rounded-full bg-skysoft px-1.5 py-0.5 font-sans text-[10px] text-olive">signed in</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function LinkTips() {
  const [copied, setCopied] = useState("");
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrigin(window.location.origin);
  }, []);
  const links: [string, string][] = [
    ["TikTok bio", "tiktok"],
    ["Instagram bio", "instagram"],
    ["WhatsApp status / messages", "whatsapp"],
    ["Facebook page", "facebook"],
  ];
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(""), 1500);
    } catch { /* ignore */ }
  };
  return (
    <Card className="bg-paper">
      <h3 className="font-serif text-2xl text-bark">Tip: use a tagged link in each app</h3>
      <p className="mt-1 text-sm text-moss/75">
        TikTok, Instagram and Facebook are usually spotted on their own. WhatsApp often isn&apos;t, so its visits can show as &quot;Direct&quot;. Using these links makes every
        source show up correctly. They open the same shop.
      </p>
      <ul className="mt-3 space-y-2">
        {links.map(([label, src]) => {
          const url = `${origin}/?utm_source=${src}`;
          return (
            <li key={src} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="w-full shrink-0 font-semibold text-moss sm:w-52">{label}</span>
              <code className="min-w-0 flex-1 truncate rounded-lg bg-white px-2.5 py-1.5 text-xs ring-1 ring-linen">{url}</code>
              <Btn variant="ghost" className="py-1.5 text-xs" onClick={() => copy(url)}>{copied === url ? "Copied ✓" : "Copy"}</Btn>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function SetupCard({ file, more }: { file: string; more?: boolean }) {
  return (
    <Card className={more ? "bg-lemon/60" : "max-w-2xl"}>
      <p className="font-serif text-2xl text-bark">{more ? "One quick step to unlock the full visitor insights" : "One quick step to turn on visitor numbers"}</p>
      {more && (
        <p className="mt-1 text-sm text-moss/80">
          Busiest times, searches, add-to-bag, the sales funnel and visitor codes need a small database update.
        </p>
      )}
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-moss/80">
        <li>Open your Supabase project → <b>SQL Editor</b> → <b>New query</b>.</li>
        <li>
          Open{" "}
          <a className="font-semibold text-gold underline" href={`https://github.com/maneesha-bogahawatta/itsmenina/blob/main/supabase/updates/${file}`} target="_blank">
            supabase/updates/{file}
          </a>{" "}
          on GitHub, copy everything, paste it in and click <b>Run</b>.
        </li>
        <li>Come back here and refresh. {more ? "New details are collected from that moment on." : "Visits are counted from that moment on."}</li>
      </ol>
    </Card>
  );
}
