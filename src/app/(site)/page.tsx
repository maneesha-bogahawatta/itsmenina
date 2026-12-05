"use client";

import Link from "next/link";
import { DEPARTMENTS, inDepartment, useStore } from "@/lib/store";
import { Sparkle } from "@/components/Sparkle";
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
  { bg: "bg-gold", fg: "text-white", sub: "text-white/85", emoji: "💍" },
  { bg: "bg-honey", fg: "text-bark", sub: "text-bark/70", emoji: "👗" },
  { bg: "bg-olive", fg: "text-white", sub: "text-white/85", emoji: "🎀" },
  { bg: "bg-sky", fg: "text-white", sub: "text-white/85", emoji: "🧢" },
  { bg: "bg-mint", fg: "text-white", sub: "text-white/85", emoji: "🧸" },
  { bg: "bg-peach", fg: "text-white", sub: "text-white/85", emoji: "✨" },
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

      <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <PromiseStrip compact />
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <SectionTitle eyebrow="Shop by category" title="What are you looking for?" />
        <div className="no-scrollbar -mx-4 mt-8 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-5">
          {tops.map((c, i) => {
            const t = TILE[i % TILE.length];
            return (
              <Link key={c.id} href={`/shop?category=${c.slug}`} className={`group relative flex aspect-[4/5] w-[44%] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[1.75rem] p-4 transition hover:-translate-y-1 hover:shadow-xl sm:w-auto sm:p-5 ${t.bg}`}>
                {c.image_url ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.image_url} alt="" className="absolute inset-x-3 top-3 h-[62%] w-[calc(100%-1.5rem)] rounded-[1.2rem] object-cover transition duration-500 group-hover:scale-[1.03]" />
                  </>
                ) : (
                  <span className="grid h-[62%] place-items-center text-6xl transition duration-500 group-hover:scale-110 group-hover:rotate-6 sm:text-7xl">{t.emoji}</span>
                )}
                <div className="relative mt-auto">
                  <h3 className={`font-serif text-xl leading-tight sm:text-2xl ${t.fg}`}>{c.name}</h3>
                  <span className={`mt-1 inline-flex items-center gap-1 text-xs font-bold ${t.sub}`}>Shop now <span className="transition group-hover:translate-x-1">→</span></span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <TabbedRow eyebrow="Fresh this week" title="New arrivals" products={newIn.length ? newIn : products} href="/new-arrivals" />
      {best.length > 0 && <TabbedRow eyebrow="Everyone's buying" title="Best sellers 🔥" products={best} href="/shop?sort=best" />}

      {/* SHOP BY PRICE */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="rounded-[2rem] bg-lemon p-6 sm:p-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#d48a00]">Treat yourself</p>
              <h2 className="mt-1 font-serif text-3xl text-bark sm:text-4xl">Shop by budget</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:flex">
              {PRICE_CHIPS.map((p, i) => (
                <Link key={p} href={`/shop?max=${p}&sort=low`} className={`rounded-2xl px-5 py-4 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-md ${["bg-white", "bg-gold text-white", "bg-olive text-white", "bg-mint text-white"][i]}`}>
                  <span className="block text-[11px] font-bold uppercase opacity-70">Under</span>
                  <span className="block font-serif text-2xl">{(settings.currency ?? "Rs.")} {p.toLocaleString()}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* NINA STORIES BAND */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="relative grid items-center gap-8 overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-olive via-[#9a6bff] to-gold p-8 text-white sm:p-12 md:grid-cols-[1.3fr_1fr]">
          <Sparkle className="floaty absolute right-10 top-8 h-12 w-12 text-honey" />
          <Sparkle className="absolute bottom-6 left-[45%] h-8 w-8 text-white/50" />
          <div className="relative">
            <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-honey">As seen in the Nina stories</p>
            <h2 className="mt-2 font-serif text-4xl leading-tight sm:text-5xl">Wear a little piece of Nina&apos;s world 💖</h2>
            <p className="mt-4 max-w-lg text-white/85">{settings.about_text}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {settings.tiktok_url && (
                <a href={settings.tiktok_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-extrabold text-bark transition hover:-translate-y-0.5">
                  <TikTokIcon className="h-4 w-4" /> Watch on TikTok
                </a>
              )}
              <Link href="/story" className="rounded-full px-6 py-3.5 text-sm font-bold text-white ring-2 ring-white/60 transition hover:bg-white/10">Our story</Link>
            </div>
          </div>
          <div className="relative grid grid-cols-2 gap-3">
            {products.slice(0, 4).map((p, k) => (
              <Link key={p.id} href={`/product/${p.slug}`} className={`overflow-hidden rounded-2xl border-4 border-white/80 shadow-lg transition hover:scale-[1.03] ${k % 2 ? "translate-y-5" : ""}`}>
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
          <section key={d.key} className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
            <div className="flex items-end justify-between gap-4">
              <SectionTitle eyebrow={d.key === "boys" ? "Cool picks" : d.key === "kids" ? "Tiny & cute" : "Pretty picks"} title={d.label} />
              <Link href={`/shop?for=${d.key}`} className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-bold text-gold shadow-sm ring-1 ring-linen transition hover:bg-gold hover:text-white">
                View collection
              </Link>
            </div>
            <div className="mt-8"><ProductRow products={list.slice(0, 10)} /></div>
          </section>
        );
      })}

      {/* BRANDS / COLLABS */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-mintsoft px-6 py-14 text-center sm:px-12">
          <Sparkle className="floaty absolute left-8 top-8 h-14 w-14 text-mint" />
          <Sparkle className="absolute bottom-8 right-10 h-16 w-16 text-honey" />
          <div className="relative">
            <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-mint">Our brands</p>
            <h2 className="mt-3 font-serif text-4xl text-bark sm:text-5xl">{brands.length ? "Collabs we love 🤝" : "Brand collabs coming soon"}</h2>
            {brands.length > 0 ? (
              <div className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-3">
                {brands.map((b) => (
                  <Link key={b} href={`/collabs#${encodeURIComponent(b)}`} className="rounded-2xl bg-white px-6 py-4 font-serif text-2xl text-bark shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                    itsmenina <span className="text-gold">×</span> {b}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mx-auto mt-4 max-w-lg text-moss/80">We are planning gentle collaborations with brands we adore. Are you a brand that fits Nina&apos;s world?</p>
            )}
            <Link href="/collabs" className="mt-8 inline-block rounded-full bg-gold px-7 py-3.5 text-sm font-semibold text-cream hover:bg-[#e8286b]">
              {brands.length ? "See all collabs" : "Collaborate with us"}
            </Link>
          </div>
        </div>
      </section>

      {/* HOW TO ORDER */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <SectionTitle eyebrow="Super easy" title="Order in 3 taps" center />
        <div className="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-6">
          {[
            ["Fill your bag", "Tap the little bag on anything you love. Pick sizes and colours."],
            ["Send it on WhatsApp", "Your order, with an order number, is written for you. Just press send."],
            ["We confirm & deliver", "We confirm delivery and payment in the chat. Cash on delivery is fine."],
          ].map(([t, d], i) => (
            <div key={t} className="rounded-3xl bg-white p-7 text-center shadow-sm ring-1 ring-linen">
              <div className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl font-serif text-2xl text-white ${["bg-gold", "bg-olive", "bg-mint"][i]}`}>{i + 1}</div>
              <h3 className="mt-4 font-serif text-2xl text-bark">{t}</h3>
              <p className="mt-2 text-sm text-moss/75">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <RecentlyViewed />

      {/* NEWSLETTER */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gold px-6 py-12 text-center text-white sm:py-16">
          <Sparkle className="floaty absolute left-8 top-6 h-12 w-12 text-honey" />
          <Sparkle className="absolute bottom-6 right-10 h-14 w-14 text-white/40" />
          <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-honey">Join the club</p>
          <h2 className="mt-2 font-serif text-4xl sm:text-5xl">Get 10% off your first order</h2>
          <p className="mx-auto mt-3 max-w-md text-white/85">Plus first dibs on new drops, restocks and secret sales.</p>
          <div className="mt-7 flex justify-center"><NewsletterForm dark /></div>
        </div>
      </section>
    </>
  );
}
