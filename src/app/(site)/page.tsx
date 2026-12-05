"use client";

import Link from "next/link";
import { DEPARTMENTS, inDepartment, useStore } from "@/lib/store";
import { DandelionMark } from "@/components/Dandelion";
import { NewsletterForm } from "@/components/NewsletterForm";
import { TikTokIcon } from "@/components/Icons";
import { SectionTitle } from "@/components/SectionTitle";
import { HeroSlider } from "@/components/HeroSlider";
import { TabbedRow } from "@/components/TabbedRow";
import { ProductRow } from "@/components/ProductRow";
import { PromiseStrip } from "@/components/Footer";
import { RecentlyViewed } from "@/components/RecentlyViewed";

const TILE = ["from-[#efe2c0] to-[#cdb57a]", "from-[#efe7d6] to-[#d7bfa8]", "from-[#e8e6cf] to-[#a9a97a]", "from-[#e5e6d6] to-[#8f9a74]", "from-[#f1e6d8] to-[#c9a88c]"];

export default function Home() {
  const { settings, categories, products } = useStore();
  const tops = categories.filter((c) => !c.parent_id);
  const newIn = products.filter((p) => p.is_new);
  const best = products.filter((p) => p.best_seller);
  const brands = [...new Set(products.map((p) => p.collab_brand).filter(Boolean))] as string[];

  return (
    <>
      <HeroSlider />

      <section className="mx-auto -mt-8 max-w-6xl px-4 sm:px-6 relative z-10">
        <div className="rounded-[1.75rem] bg-cream/95 p-2 shadow-[0_20px_50px_-30px_rgba(42,39,22,0.5)] backdrop-blur">
          <PromiseStrip compact />
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <SectionTitle eyebrow="Wander around" title="Pick a little meadow" />
        <div className="no-scrollbar -mx-4 mt-8 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-5">
          {tops.map((c, i) => (
            <Link key={c.id} href={`/shop?category=${c.slug}`} className="group relative flex aspect-[4/5] w-[58%] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-[1.75rem] bg-paper p-5 sm:w-auto">
              {c.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image_url} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              ) : (
                <div className={`absolute inset-0 bg-gradient-to-br ${TILE[i % TILE.length]}`}>
                  <DandelionMark className="absolute -right-6 -top-4 h-44 w-44 text-white/50 transition duration-700 group-hover:rotate-6" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-bark/65 via-transparent" />
              <div className="relative">
                <h3 className="font-serif text-2xl leading-tight text-cream">{c.name}</h3>
                {c.description && <p className="mt-1 line-clamp-2 text-xs text-cream/85">{c.description}</p>}
                <span className="mt-3 inline-block text-xs font-bold text-honey transition group-hover:translate-x-1">Shop now →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <TabbedRow eyebrow="Just floated in" title="New arrivals" products={newIn.length ? newIn : products} href="/new-arrivals" />
      {best.length > 0 && <TabbedRow eyebrow="Most wished for" title="Best sellers" products={best} href="/shop?sort=best" />}

      {/* STORY BAND */}
      <section className="relative mt-24 overflow-hidden bg-paper">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 md:grid-cols-2">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-[2.5rem] shadow-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/hero-dandelion.jpg" alt="A white dandelion glowing in golden light" className="h-full w-full object-cover" />
          </div>
          <div>
            <SectionTitle eyebrow="From the Nina stories" title="A calm little corner of the internet" />
            <p className="mt-5 leading-relaxed text-moss/80">{settings.about_text}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/story" className="rounded-full bg-moss px-6 py-3 text-sm font-semibold text-cream hover:bg-bark">Read our story</Link>
              {settings.tiktok_url && (
                <a href={settings.tiktok_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-moss ring-1 ring-moss/30 hover:bg-white">
                  <TikTokIcon className="h-4 w-4" /> Watch on TikTok
                </a>
              )}
            </div>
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
              <SectionTitle eyebrow="The collection" title={d.label} />
              <Link href={`/shop?for=${d.key}`} className="shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-olive ring-1 ring-olive/30 transition hover:bg-olive hover:text-cream">
                View collection
              </Link>
            </div>
            <div className="mt-8"><ProductRow products={list.slice(0, 10)} /></div>
          </section>
        );
      })}

      {/* BRANDS / COLLABS */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#e9dcb6] via-[#efe6cf] to-[#d8d2ad] px-6 py-14 text-center sm:px-12">
          <DandelionMark className="absolute -left-10 -top-10 h-56 w-56 text-white/60" />
          <DandelionMark className="absolute -bottom-16 -right-8 h-64 w-64 text-white/50" />
          <div className="relative">
            <p className="text-xs uppercase tracking-[0.3em] text-olive">Our brands</p>
            <h2 className="mt-3 font-serif text-4xl text-bark sm:text-5xl">{brands.length ? "Made together, with friends" : "Something lovely is blooming"}</h2>
            {brands.length > 0 ? (
              <div className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-3">
                {brands.map((b) => (
                  <Link key={b} href={`/collabs#${encodeURIComponent(b)}`} className="rounded-2xl bg-white/80 px-6 py-4 font-serif text-2xl text-moss shadow-sm ring-1 ring-white transition hover:-translate-y-0.5 hover:shadow-md">
                    itsmenina <span className="text-gold">×</span> {b}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mx-auto mt-4 max-w-lg text-moss/80">We are planning gentle collaborations with brands we adore. Are you a brand that fits Nina&apos;s world?</p>
            )}
            <Link href="/collabs" className="mt-8 inline-block rounded-full bg-moss px-7 py-3.5 text-sm font-semibold text-cream hover:bg-bark">
              {brands.length ? "See all collabs" : "Collaborate with us"}
            </Link>
          </div>
        </div>
      </section>

      {/* HOW TO ORDER */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <SectionTitle eyebrow="Easy as a wish" title="How ordering works" center />
        <div className="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-6">
          {[
            ["Fill your bag", "Tap the little bag on anything you love. Pick sizes and colours."],
            ["Send it on WhatsApp", "Your order, with an order number, is written for you. Just press send."],
            ["We confirm & deliver", "We confirm delivery and payment in the chat. Cash on delivery is fine."],
          ].map(([t, d], i) => (
            <div key={t} className="rounded-3xl bg-white/70 p-7 text-center ring-1 ring-linen">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-paper font-serif text-2xl text-gold">{i + 1}</div>
              <h3 className="mt-4 font-serif text-2xl text-bark">{t}</h3>
              <p className="mt-2 text-sm text-moss/75">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <RecentlyViewed />

      {/* NEWSLETTER */}
      <section className="mx-auto max-w-3xl px-6 pt-20 text-center">
        <DandelionMark className="mx-auto h-16 w-16 text-olive sway" />
        <h2 className="mt-4 font-serif text-4xl text-bark">Make a wish with us</h2>
        <p className="mt-3 text-moss/75">Be the first to hear about new drops, restocks and Nina&apos;s new stories.</p>
        <div className="mt-6 flex justify-center"><NewsletterForm /></div>
      </section>
    </>
  );
}
