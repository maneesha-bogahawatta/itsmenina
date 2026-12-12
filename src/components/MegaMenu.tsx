"use client";

import Link from "next/link";
import { useMemo } from "react";
import { DEPARTMENTS, categoryFamily, useStore } from "@/lib/store";
import { cleanPhone, money } from "@/lib/format";
import type { Category, Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { WhatsAppIcon } from "./Icons";
import { NotifyMe, SoonPill } from "./ComingSoon";
import { SOON_COPY, themeFor } from "@/lib/comingSoon";

/** Top-level categories shown for a department: its own first, then the shared ("everyone") ones. */
export function deptCategories(categories: Category[], dept: string) {
  const own = categories.filter((c) => !c.parent_id && c.audience === dept);
  const shared = categories.filter((c) => !c.parent_id && c.audience === "everyone");
  return [...own, ...shared];
}

const onSale = (p: Product) => !!p.compare_at_price && p.compare_at_price > p.price;

/** Size guide that fits the department, falling back to the general one. */
const GUIDE_FOR: Record<string, string[]> = {
  girls: ["size-guide-women", "size-guide"],
  boys: ["size-guide-men-shirts", "size-guide-men", "size-guide"],
  kids: ["size-guide-kids", "size-guide"],
};

/** Everything a department's menu needs, worked out once from data already loaded (no extra requests). */
export function useDeptMenu(dept: string) {
  const { categories, products, pages, settings, loading } = useStore();
  return useMemo(() => {
    const label = DEPARTMENTS.find((d) => d.key === dept)?.label ?? "";
    const tops = deptCategories(categories, dept);

    // Products in each category family (category + its sub-categories)
    const countIn = (id: string) => {
      const fam = new Set(categoryFamily(categories, id));
      return products.filter((p) => p.category_id && fam.has(p.category_id)).length;
    };
    const groups = tops.map((c) => ({
      cat: c,
      count: countIn(c.id),
      subs: categories
        .filter((s) => s.parent_id === c.id)
        .map((s) => ({ cat: s, count: countIn(s.id) }))
        .filter((s) => s.count > 0),
    }));
    // Stocked categories first, empty ("soon") ones after
    groups.sort((a, b) => Number(b.count > 0) - Number(a.count > 0));

    // Department products: the category's own audience (sub-categories always share their parent's).
    // Shared "everyone" items count toward the shop-all total but are never featured as a
    // Women/Men/Kids pick, so a men's item can't be shown as a women's highlight.
    const audienceOf = (p: Product) => categories.find((c) => c.id === p.category_id)?.audience;
    const own = products.filter((p) => audienceOf(p) === dept);
    const all = products.filter((p) => {
      const a = audienceOf(p);
      return a === dept || a === "everyone";
    });

    const score = (p: Product) =>
      (p.images.length ? 16 : 0) + (p.in_stock ? 8 : 0) + (p.featured ? 4 : 0) + (p.best_seller ? 3 : 0) + (p.is_new ? 2 : 0) + (onSale(p) ? 1 : 0);
    const picks = own
      .map((p, i) => ({ p, s: score(p), i }))
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .map((x) => x.p)
      .slice(0, 4);

    const guide = (GUIDE_FOR[dept] ?? ["size-guide"]).find((slug) => pages.some((pg) => pg.slug === slug)) ?? "size-guide";
    const phone = cleanPhone(settings.whatsapp_number);

    return {
      label,
      groups,
      picks,
      total: all.length,
      newCount: all.filter((p) => p.is_new).length,
      saleCount: all.filter(onSale).length,
      bestCount: all.filter((p) => p.best_seller).length,
      guideHref: `/info/${guide}`,
      whatsapp: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(`Hi! I need help choosing from the ${label.toLowerCase()} collection.`)}` : null,
      currency: settings.currency ?? "Rs.",
      loading,
    };
  }, [categories, products, pages, settings.whatsapp_number, settings.currency, dept, loading]);
}

type Menu = ReturnType<typeof useDeptMenu>;

function quickLinks(dept: string, m: Menu) {
  return [
    { href: `/new-arrivals?for=${dept}`, label: "New arrivals", count: m.newCount, icon: <SparkIcon />, show: m.newCount > 0 },
    { href: `/offers?for=${dept}`, label: "On offer", count: m.saleCount, icon: <TagIcon />, show: m.saleCount > 0, sale: true },
    { href: `/shop?for=${dept}&sort=best`, label: "Best sellers", count: m.bestCount, icon: <StarIcon />, show: m.bestCount > 0 },
    { href: m.guideHref, label: "Size guide", icon: <RulerIcon />, show: true },
  ].filter((l) => l.show);
}

/* ---------------- Desktop mega panel ---------------- */

/** The busiest department (usually Women) and its best picks: where an empty department sends people. */
function useStockedDept(skip: string) {
  const { categories, products } = useStore();
  return useMemo(() => {
    const audienceOf = (p: Product) => categories.find((c) => c.id === p.category_id)?.audience;
    const best = DEPARTMENTS.filter((d) => d.key !== skip)
      .map((d) => ({ ...d, list: products.filter((p) => audienceOf(p) === d.key) }))
      .sort((a, b) => b.list.length - a.list.length)[0];
    if (!best || !best.list.length) return null;
    const picks = best.list.filter((p) => p.images.length).concat(best.list.filter((p) => !p.images.length)).slice(0, 4);
    return { key: best.key, label: best.label, picks };
  }, [categories, products, skip]);
}

/** Desktop: an empty department's mega panel. */
function MegaSoon({ dept, m }: { dept: string; m: Menu }) {
  const other = useStockedDept(dept);
  const copy = SOON_COPY[themeFor(m.label, dept)];
  const name = `${m.label}${m.label.endsWith("s") ? "'" : "'s"} collection`;
  return (
    <div className="mx-auto grid max-w-[1320px] grid-cols-[1.1fr_1fr_auto] items-center gap-8 px-6 py-7 xl:gap-10">
      <div className="relative overflow-hidden rounded-2xl bg-lemon p-6 ring-1 ring-honey/40">
        <span className="soon-valance absolute inset-x-0 top-0 block h-3" aria-hidden="true" />
        <p className="mt-1 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-moss/60">{m.label} <SoonPill /></p>
        <p className="mt-2 font-serif text-2xl leading-tight text-bark">{copy.headline}</p>
        <p className="mt-2 text-sm text-moss/75">{copy.status[0]}</p>
        <Link href={`/shop?for=${dept}`} className="mt-4 inline-block text-[13px] font-bold text-olive hover:text-gold">Take a sneak peek →</Link>
      </div>
      <NotifyMe name={name} compact />
      {other && (
        <div className="w-[min(30vw,420px)]">
          <div className="flex items-baseline justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-moss/55">Meanwhile in {other.label}</p>
            <Link href={`/shop?for=${other.key}`} className="text-xs font-bold text-olive hover:text-gold">Shop {other.label.toLowerCase()} →</Link>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {other.picks.slice(0, 3).map((p) => <PickCard key={p.id} p={p} currency={m.currency} />)}
          </div>
        </div>
      )}
    </div>
  );
}

/** Phones: an empty department inside the side drawer. */
function MobileSoon({ dept, m }: { dept: string; m: Menu }) {
  const other = useStockedDept(dept);
  const copy = SOON_COPY[themeFor(m.label, dept)];
  return (
    <div className="pb-5">
      <Link href={`/shop?for=${dept}`} className="relative block overflow-hidden rounded-xl bg-lemon px-4 pb-4 pt-5 ring-1 ring-honey/40">
        <span className="soon-valance absolute inset-x-0 top-0 block h-2.5" aria-hidden="true" />
        <span className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-moss/60">Doors open soon</span>
        <span className="mt-1 block font-serif text-lg leading-snug text-bark">{copy.headline}</span>
        <span className="mt-2 inline-block text-[13.5px] font-bold text-olive">🔔 Tell me when it opens →</span>
      </Link>
      {other && (
        <Link href={`/shop?for=${other.key}`} className="mt-3 flex items-center justify-between rounded-xl bg-gold px-4 py-3 text-[15px] font-bold text-white">
          <span>Meanwhile, shop {other.label.toLowerCase()}</span>
          <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}

export function MegaPanel({ dept }: { dept: string }) {
  const m = useDeptMenu(dept);
  const links = quickLinks(dept, m);
  if (!m.loading && m.total === 0) return <MegaSoon dept={dept} m={m} />;

  return (
    <div className="mx-auto grid max-w-[1320px] grid-cols-[230px_1fr_auto] gap-8 px-6 py-7 xl:gap-10">
      {/* Quick start: for people in a hurry */}
      <div className="flex flex-col rounded-2xl bg-paper p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-moss/55">Shop {m.label}</p>
        <Link href={`/shop?for=${dept}`} className="group mt-2 flex items-center justify-between rounded-xl bg-gold px-4 py-3 text-sm font-bold text-white transition hover:bg-bark">
          <span>All {m.label.toLowerCase()}{m.total ? ` (${m.total})` : ""}</span>
          <span className="transition group-hover:translate-x-0.5" aria-hidden="true">→</span>
        </Link>
        <ul className="mt-3 space-y-0.5">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={`flex items-center gap-2.5 rounded-lg px-2 py-2 text-[14px] font-semibold transition hover:bg-white ${l.sale ? "text-sale" : "text-bark"}`}>
                <span className={`grid h-7 w-7 place-items-center rounded-full bg-white ${l.sale ? "text-sale" : "text-olive"}`}>{l.icon}</span>
                <span className="flex-1">{l.label}</span>
                {l.count ? <span className="text-xs font-semibold text-moss/50">{l.count}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
        {m.whatsapp && (
          <a href={m.whatsapp} target="_blank" rel="noreferrer" className="mt-auto flex items-center gap-2 border-t border-linen pt-4 text-[13px] font-semibold text-[#1d9b50] hover:underline">
            <WhatsAppIcon className="h-4 w-4" /> Not sure? Ask us on WhatsApp
          </a>
        )}
      </div>

      {/* Browse by category: for first-time visitors */}
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-moss/55">Browse by category</p>
        <div className="mt-3 grid grid-cols-2 gap-x-8 gap-y-6 xl:grid-cols-3">
          {m.groups.map(({ cat, count, subs }) => (
            <div key={cat.id}>
              <Link href={`/shop?category=${cat.slug}`} className="group flex items-baseline gap-2 font-serif text-lg text-bark hover:text-olive">
                {cat.name}
                {count ? <span className="font-sans text-xs font-semibold text-moss/45">{count}</span> : <SoonPill className="self-center" />}
              </Link>
              {cat.description && <p className="mt-0.5 line-clamp-1 text-xs text-moss/55">{cat.description}</p>}
              <ul className="mt-2 space-y-1">
                {subs.map(({ cat: s, count: n }) => (
                  <li key={s.id}>
                    <Link href={`/shop?category=${s.slug}`} className="flex items-center justify-between gap-3 py-0.5 text-[14px] text-moss/80 hover:text-olive">
                      {s.name}
                      <span className="text-xs text-moss/40">{n}</span>
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href={`/shop?category=${cat.slug}`} className="inline-block pt-1 text-[13px] font-bold text-olive hover:text-gold">
                    Shop all →
                  </Link>
                </li>
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Featured picks from this department only */}
      {m.picks.length > 0 && (
        <div className="w-[min(30vw,420px)]">
          <div className="flex items-baseline justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-moss/55">Popular in {m.label}</p>
            <Link href={`/shop?for=${dept}&sort=best`} className="text-xs font-bold text-olive hover:text-gold">See all →</Link>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {m.picks.slice(0, 3).map((p) => (
              <PickCard key={p.id} p={p} currency={m.currency} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PickCard({ p, currency, small = false }: { p: Product; currency: string; small?: boolean }) {
  const pct = onSale(p) ? Math.round((1 - p.price / p.compare_at_price!) * 100) : 0;
  return (
    <Link href={`/product/${p.slug}`} className={`group block ${small ? "w-32 shrink-0" : ""}`}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-paper">
        <div className="h-full transition duration-500 group-hover:scale-105">
          <ProductImage src={p.images[0]} alt={p.name} seed={p.id} />
        </div>
        {pct > 0 ? (
          <span className="absolute left-1.5 top-1.5 rounded-md bg-sale px-1.5 py-0.5 text-[10px] font-bold text-white">-{pct}%</span>
        ) : p.is_new ? (
          <span className="absolute left-1.5 top-1.5 rounded-md bg-gold px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">New</span>
        ) : null}
        {!p.in_stock && <span className="absolute inset-x-0 bottom-0 bg-white/85 py-1 text-center text-[10px] font-bold uppercase text-moss">Sold out</span>}
      </div>
      <p className="mt-1.5 line-clamp-1 text-[13px] font-semibold text-bark group-hover:text-olive">{p.name}</p>
      <p className="text-[13px]">
        <span className={`font-bold ${pct ? "text-sale" : "text-bark"}`}>{money(p.price, currency)}</span>
        {pct > 0 && <span className="ml-1.5 text-[11px] text-moss/45 line-through">{money(p.compare_at_price, currency)}</span>}
      </p>
    </Link>
  );
}

/* ---------------- Mobile: the same menu inside the side drawer ---------------- */

export function MobileDeptMenu({ dept }: { dept: string }) {
  const m = useDeptMenu(dept);
  const links = quickLinks(dept, m);
  if (!m.loading && m.total === 0) return <MobileSoon dept={dept} m={m} />;

  return (
    <div className="pb-5">
      <Link href={`/shop?for=${dept}`} className="flex items-center justify-between rounded-xl bg-gold px-4 py-3 text-[15px] font-bold text-white">
        <span>Shop all {m.label.toLowerCase()}{m.total ? ` (${m.total})` : ""}</span>
        <span aria-hidden="true">→</span>
      </Link>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className={`flex items-center gap-2 rounded-xl border border-linen px-3 py-2.5 text-[13.5px] font-semibold ${l.sale ? "text-sale" : "text-bark"}`}>
            <span className={l.sale ? "text-sale" : "text-olive"}>{l.icon}</span>
            {l.label}
          </Link>
        ))}
      </div>

      <div className="mt-4 divide-y divide-linen">
        {m.groups.map(({ cat, count, subs }) => (
          <div key={cat.id} className="py-2.5">
            <Link href={`/shop?category=${cat.slug}`} className="flex items-center justify-between py-1 text-[15px] font-bold text-bark">
              {cat.name}
              {count ? <span className="text-xs font-semibold text-moss/45">{count}</span> : <SoonPill />}
            </Link>
            {subs.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {subs.map(({ cat: s }) => (
                  <Link key={s.id} href={`/shop?category=${s.slug}`} className="rounded-full bg-paper px-3 py-1.5 text-[13px] text-moss">{s.name}</Link>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {m.picks.length > 0 && (
        <div className="mt-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-moss/55">Popular in {m.label}</p>
          <div className="-mx-1 mt-2 flex gap-3 overflow-x-auto px-1 pb-1">
            {m.picks.map((p) => (
              <PickCard key={p.id} p={p} currency={m.currency} small />
            ))}
          </div>
        </div>
      )}

      {m.whatsapp && (
        <a href={m.whatsapp} target="_blank" rel="noreferrer" className="mt-4 flex items-center gap-2 text-[13.5px] font-semibold text-[#1d9b50]">
          <WhatsAppIcon className="h-4 w-4" /> Not sure? Ask us on WhatsApp
        </a>
      )}
    </div>
  );
}

/* ---------------- Small icons ---------------- */

const ico = { viewBox: "0 0 24 24", className: "h-4 w-4", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
function SparkIcon() {
  return <svg {...ico}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></svg>;
}
function TagIcon() {
  return <svg {...ico}><path d="M3 12V4h8l10 10-8 8L3 12z" /><circle cx="7.5" cy="8.5" r="1.3" /></svg>;
}
function StarIcon() {
  return <svg {...ico}><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.8 6.6 19.6l1.1-6L3.2 9.4l6.1-.8L12 3z" /></svg>;
}
function RulerIcon() {
  return <svg {...ico}><path d="M3 16 16 3l5 5L8 21l-5-5z" /><path d="m7 12 2 2M10 9l2 2M13 6l2 2" /></svg>;
}
