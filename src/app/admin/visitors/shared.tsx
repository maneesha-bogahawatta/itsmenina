"use client";

import { money } from "@/lib/format";
import { timeAgo } from "../ui";
import type { AdminData } from "../page";

export const fmt = (n: number) => Math.round(n).toLocaleString();
export const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
/** "2.4%" for small rates, "24%" for bigger ones. */
export const rate = (part: number, whole: number) => {
  if (!whole) return "–";
  const r = (part / whole) * 100;
  return r > 0 && r < 10 ? `${r.toFixed(1)}%` : `${Math.round(r)}%`;
};
export const cash = (n: number, data: AdminData) => money(Number(n) || 0, data.settings?.currency ?? "Rs.");

const SOURCE_LABEL: Record<string, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  google: "Google",
  youtube: "YouTube",
  search: "Other search engines",
  direct: "Direct / typed link",
  other: "Other websites",
};
const SOURCE_ICON: Record<string, string> = {
  tiktok: "🎵", instagram: "📸", facebook: "👍", whatsapp: "💬", google: "🔎", youtube: "▶️", search: "🔎", direct: "🔗", other: "🌐",
};
export const sourceLabel = (s: string | null | undefined) => (s ? SOURCE_LABEL[s] ?? s.charAt(0).toUpperCase() + s.slice(1) : "Unknown");
export const sourceIcon = (s: string | null | undefined) => (s ? SOURCE_ICON[s] ?? "🌐" : "🌐");
export const sourceWithIcon = (s: string | null | undefined) => `${sourceIcon(s)} ${sourceLabel(s)}`;
export const deviceLabel = (d: string) => (d === "mobile" ? "📱 Phone" : d === "tablet" ? "📲 Tablet" : "💻 Computer");

const PAGE_LABEL: Record<string, string> = {
  "/": "Home page",
  "/shop": "Shop (all products)",
  "/new-arrivals": "New arrivals",
  "/offers": "Offers",
  "/checkout": "Checkout",
  "/favourites": "Favourites",
  "/account": "My account",
  "/track-order": "Track order",
  "/how-to-order": "How to order",
  "/contact": "Contact",
  "/collabs": "Collabs",
  "/story": "Our story",
  "/suggestions": "Suggestions",
};
export function pageLabel(path: string, data: AdminData) {
  if (PAGE_LABEL[path]) return PAGE_LABEL[path];
  if (path.startsWith("/product/")) {
    const p = data.products.find((x) => x.slug === path.slice(9));
    return p ? p.name : path.slice(9);
  }
  if (path.startsWith("/info/")) {
    const pg = data.pages.find((x) => x.slug === path.slice(6));
    return pg ? pg.title : path;
  }
  return path;
}

export const productById = (data: AdminData, id: string | null | undefined) => (id ? data.products.find((p) => p.id === id) : undefined);
export const productBySlug = (data: AdminData, slug: string) => data.products.find((p) => p.slug === slug);
export const categoryName = (data: AdminData, slug: string | null | undefined) =>
  (slug && data.categories.find((c) => c.slug === slug)?.name) || slug || "";

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const DAYS_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export function hourLabel(h: number) {
  const x = h % 12 === 0 ? 12 : h % 12;
  return `${x}${h < 12 ? "am" : "pm"}`;
}
export const hourRange = (h: number) => `${hourLabel(h)}–${hourLabel((h + 1) % 24)}`;

export function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div>
      <h3 className="font-serif text-2xl text-bark">{title}</h3>
      {sub && <p className="text-xs text-moss/60">{sub}</p>}
    </div>
  );
}

export function Bars({ rows, unit, showShare }: { rows: { key: string; label: string; value: number; note?: string }[]; unit: string; showShare?: boolean }) {
  if (!rows.length) return <p className="mt-4 text-sm text-moss/60">Nothing yet.</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((a, r) => a + r.value, 0) || 1;
  return (
    <ul className="mt-4 space-y-3">
      {rows.map((r) => (
        <li key={r.key} title={r.note ? `${r.label}: ${r.value} ${unit} · ${r.note}` : `${r.label}: ${r.value} ${unit}`}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-moss">{r.label}</span>
            <span className="shrink-0 tabular-nums text-bark">
              <b>{fmt(r.value)}</b>
              {showShare && <span className="ml-1.5 text-xs text-moss/60">{Math.round((r.value / total) * 100)}%</span>}
            </span>
          </div>
          {r.note && <p className="truncate text-[11px] text-moss/50">{r.note}</p>}
          <div className="mt-1 h-2 rounded-full bg-paper">
            <div className="h-2 rounded-full bg-olive" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Thumb({ src }: { src?: string }) {
  return (
    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-paper ring-1 ring-linen">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" className="h-full w-full object-cover" />}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 rounded-2xl bg-paper p-4 text-sm text-moss/70">{children}</p>;
}

export function Stat({ label, value, note }: { label: string; value: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-linen">
      <p className="text-xs uppercase tracking-wider text-moss/60">{label}</p>
      <p className="mt-1 font-serif text-4xl text-bark">{value}</p>
      {note && <p className="text-xs text-moss/55">{note}</p>}
    </div>
  );
}

/* ---------- Dates and times, always in Sri Lanka time ---------- */
const TZ = "Asia/Colombo";
/** "Sun 13 Dec, 8:42 pm" (the year is added when it isn't this year). */
export function slDateTime(iso: string) {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleString("en-GB", {
    timeZone: TZ, weekday: "short", day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }),
    hour: "numeric", minute: "2-digit", hour12: true,
  }).replace(/ (am|pm)$/i, (m) => m.toLowerCase());
}
/** "8:42 pm" */
export const slTime = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
/** "13 Dec 2026" */
export const slDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });

/** Exact date and time (Sri Lanka), with "16 min ago" underneath. */
export function When({ iso }: { iso: string }) {
  return (
    <span className="whitespace-nowrap">
      <span className="text-bark">{slDateTime(iso)}</span>
      <span className="block text-[11px] text-moss/50">{timeAgo(iso)}</span>
    </span>
  );
}
