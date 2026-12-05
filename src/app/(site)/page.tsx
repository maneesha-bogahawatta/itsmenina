"use client";

import Link from "next/link";
import { DEPARTMENTS, aboutText, inDepartment, useStore } from "@/lib/store";
import { NewsletterForm } from "@/components/NewsletterForm";
import { TikTokIcon } from "@/components/Icons";
import { SectionTitle } from "@/components/SectionTitle";
import { HeroSlider } from "@/components/HeroSlider";
import { TabbedRow } from "@/components/TabbedRow";
import { ProductRow } from "@/components/ProductRow";
import { PromiseStrip } from "@/components/Footer";
import { ProductImage } from "@/components/ProductImage";
import { RecentlyViewed } from "@/components/RecentlyViewed";

const TILE = [
  { bg: "bg-[#f6f1e7]", emoji: "💍" },
  { bg: "bg-[#f1f2f5]", emoji: "👗" },
  { bg: "bg-[#eef3ee]", emoji: "👜" },
  { bg: "bg-[#e9eff8]", emoji: "🧢" },
  { bg: "bg-[#fbf3dc]", emoji: "🧸" },
  { bg: "bg-[#f3eef6]", emoji: "✨" },
];
const PRICE_CHIPS = [1000, 2000, 3000, 5000];

export default function Home() {
  const { settings, categories, products } = useStore();
  const tops = categories.filter((c) => !c.parent_id);
  const newIn = products.filter((p) => p.is_new);
  const best = products.filter((p) => p.best_seller);
  const brands = [...new Set(products.map((p) => p.collab_brand).filter(Boolean))] as string[];

  return (
    <>
      <HeroSlider />

      <section className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-6">
        <PromiseStrip compact />
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-[1320px] px-4 pt-10 sm:px-6 sm:pt-16">
        <SectionTitle title="Shop by category" />
        <div className="no-scrollbar -mx-4 mt-8 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:px-0 lg:grid-cols-5">
          {tops.map((c, i) => {
            const t = TILE[i % TILE.length];
            return (
              <Link key={c.id} href={`/shop?category=${c.slug}`} className="group w-[46%] shrink-0 snap-start sm:w-auto">
                <div className={`relative grid aspect-square place-items-center overflow-hidden rounded-xl ${t.bg} transition group-hover:shadow-[0_18px_40px_-22px_rgba(17,21,34,0.45)]`}>
                  {c.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image_url} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  ) : (
                    <span className="text-[5.5rem] leading-none transition duration-500 group-hover:scale-110 sm:text-8xl">{t.emoji}</span>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 px-0.5">
                  <h3 className="text-[13px] font-semibold uppercase leading-snug tracking-[0.04em] text-bark sm:text-[15px]">{c.name}</h3>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper text-bark transition group-hover:bg-gold group-hover:text-white">→</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <TabbedRow title="New arrivals" products={newIn.length ? newIn : products} href="/new-arrivals" />
      {best.length > 0 && <TabbedRow title="Best sellers" products={best} href="/shop?sort=best" />}

      {/* SHOP BY PRICE */}
      <section className="mx-auto max-w-[1320px] px-4 pt-12 sm:px-6 sm:pt-20">
        <div className="rounded-2xl border border-linen bg-paper p-6 sm:p-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <SectionTitle title="Shop by budget" />
              <p className="mt-2 text-sm text-moss/60">Great finds at every price.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:flex sm:shrink-0">
              {PRICE_CHIPS.map((p) => (
                <Link key={p} href={`/shop?max=${p}&sort=low`} className="group whitespace-nowrap rounded-xl border border-linen bg-white px-4 py-4 text-center sm:px-6 sm:py-5 transition hover:border-gold hover:bg-gold hover:text-white">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-moss/50 group-hover:text-white/70">Under</span>
                  <span className="mt-0.5 block font-serif text-xl text-bark group-hover:text-white sm:text-2xl">{(settings.currency ?? "Rs.")} {p.toLocaleString()}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* NINA STORIES BAND */}
      <section className="mx-auto max-w-[1320px] px-4 pt-12 sm:px-6 sm:pt-20">
        <div className="relative grid items-center gap-8 overflow-hidden rounded-2xl bg-gold p-8 text-white sm:p-12 md:grid-cols-[1.3fr_1fr]">
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-honey">As seen in the Nina stories</p>
            <h2 className="mt-3 max-w-xl font-serif text-[2rem] leading-[1.1] sm:text-5xl">From the Nina stories to your wardrobe</h2>
            <p className="mt-4 max-w-lg text-white/85">{aboutText(settings)}</p>
            <div className="mt-7 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
              {settings.tiktok_url && (
                <a href={settings.tiktok_url} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-honey px-3 py-3.5 text-[13px] sm:px-5 sm:text-sm font-bold uppercase tracking-wide text-bark transition hover:brightness-95">
                  <TikTokIcon className="h-4 w-4" /> Watch on TikTok
                </a>
              )}
              <Link href="/story" className="whitespace-nowrap rounded-lg px-3 py-3.5 text-center text-[13px] sm:px-5 sm:text-sm font-bold uppercase tracking-wide text-white ring-2 ring-white/40 transition hover:bg-honey hover:text-bark hover:ring-honey">Our story</Link>
            </div>
          </div>
          <div className="relative grid grid-cols-2 gap-3">
            {products.slice(0, 4).map((p, k) => (
              <Link key={p.id} href={`/product/${p.slug}`} className={`overflow-hidden rounded-lg border-4 border-white/90 shadow-lg transition hover:scale-[1.03] ${k % 2 ? "translate-y-5" : ""}`}>
                <div className="aspect-square"><ProductImage src={p.images[0]} alt={p.name} seed={p.id} /></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* DEPARTMENT ROWS */}
      {DEPARTMENTS.map((d) => {
        const list = products.filter((p) => inDepartment(categories, p, d.key) && categories.find((c) => c.id === p.category_id)?.audience === d.key);
        if (!list.length) return null;
        return (
          <section key={d.key} className="mx-auto max-w-[1320px] px-4 pt-12 sm:px-6 sm:pt-20">
            <div className="flex items-end justify-between gap-4">
              <SectionTitle title={d.label} />
              <Link href={`/shop?for=${d.key}`} className="shrink-0 border-b-2 border-bark pb-0.5 text-sm font-bold uppercase tracking-wide text-bark transition hover:border-honey">
                View collection
              </Link>
            </div>
            <div className="mt-8"><ProductRow products={list.slice(0, 10)} /></div>
          </section>
        );
      })}

      {/* BRANDS / COLLABS */}
      <section className="mx-auto max-w-[1320px] px-4 pt-12 sm:px-6 sm:pt-20">
        <div className="relative overflow-hidden rounded-2xl border border-linen bg-paper px-6 py-14 text-center sm:px-12">
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b0803a]">Our brands</p>
            <h2 className="mt-3 font-serif text-[1.75rem] leading-tight text-bark sm:text-4xl">{brands.length ? "Brand collaborations" : "Brand collaborations coming soon"}</h2>
            {brands.length > 0 ? (
              <div className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-3">
                {brands.map((b) => (
                  <Link key={b} href={`/collabs#${encodeURIComponent(b)}`} className="rounded-xl border border-linen bg-white px-8 py-5 font-serif text-2xl text-bark transition hover:border-gold">
                    itsmenina <span className="text-honey">×</span> {b}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mx-auto mt-4 max-w-lg text-moss/80">We are planning gentle collaborations with brands we adore. Are you a brand that fits Nina&apos;s world?</p>
            )}
            <Link href="/collabs" className="btn-nav mt-8 inline-block rounded-lg px-7 py-3.5 text-sm font-bold uppercase tracking-wide transition">
              {brands.length ? "See all collabs" : "Collaborate with us"}
            </Link>
          </div>
        </div>
      </section>

      {/* HOW TO ORDER */}
      <section className="mx-auto max-w-[1320px] px-4 pt-12 sm:px-6 sm:pt-20">
        <SectionTitle title="How to order" center />
        <div className="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-6">
          {[
            ["Fill your bag", "Tap the little bag on anything you love. Pick sizes and colours."],
            ["Send it on WhatsApp", "Your order, with an order number, is written for you. Just press send."],
            ["We confirm & deliver", "We confirm delivery and payment in the chat. Cash on delivery is fine."],
          ].map(([t, d], i) => (
            <div key={t} className="rounded-3xl bg-white p-7 text-center shadow-sm ring-1 ring-linen">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-honey font-serif text-2xl text-bark">{i + 1}</div>
              <h3 className="mt-4 font-serif text-lg text-bark">{t}</h3>
              <p className="mt-2 text-sm text-moss/75">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <RecentlyViewed />

      {/* NEWSLETTER */}
      <section className="mx-auto max-w-[1320px] px-4 pt-12 sm:px-6 sm:pt-20">
        <div className="relative overflow-hidden rounded-2xl bg-lemon px-5 py-10 text-center text-bark ring-1 ring-honey/40 sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-bark/60">Newsletter</p>
          <h2 className="mt-2 font-serif text-[2rem] leading-tight sm:text-5xl">Sign up &amp; get 10% off</h2>
          <p className="mx-auto mt-3 max-w-md text-bark/70">Be the first to know about new arrivals, restocks and offers.</p>
          <div className="mt-7 flex justify-center"><NewsletterForm /></div>
        </div>
      </section>
    </>
  );
}
