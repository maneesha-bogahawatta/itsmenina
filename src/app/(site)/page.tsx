"use client";

import Link from "next/link";
import { DEPARTMENTS, aboutText, categoryFamily, inDepartment, useStore } from "@/lib/store";
import { PhotoCategoryTile } from "@/components/CategoryTile";
import { NewArrivalsGrid } from "@/components/NewArrivalsGrid";
import { MembersClub } from "@/components/MembersClub";
import { OfferStrip } from "@/components/OfferStrip";
import { tiktokLink } from "@/lib/format";
import { TikTokIcon } from "@/components/Icons";
import { SectionTitle } from "@/components/SectionTitle";
import { HeroSlider } from "@/components/HeroSlider";
import { TabbedRow } from "@/components/TabbedRow";
import { ProductRow } from "@/components/ProductRow";
import { ProductImage } from "@/components/ProductImage";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { SoonPill } from "@/components/ComingSoon";
import { GiftBoxFeature } from "@/components/gift/GiftBoxFeature";

const TINTS = ["bg-[#f6f1e7]", "bg-[#f1f2f5]", "bg-[#eef3ee]", "bg-[#e9eff8]", "bg-[#f3eef6]"];
const PRICE_CHIPS = [1000, 2000, 3000, 5000];

export default function Home() {
  const { settings, categories, products, loading } = useStore();
  const tops = categories.filter((c) => !c.parent_id);
  const newIn = products.filter((p) => p.is_new);
  const best = products.filter((p) => p.best_seller);
  // Women's tiles: women's clothing (or the busiest women's range) leads, then its sub-categories and the other women's ranges (max 5 tiles)
  const isWomen = (c: { audience: string }) => c.audience === "girls" || c.audience === "everyone";
  const famCount = (id: string) => {
    const fam = categoryFamily(categories, id);
    return products.filter((p) => p.category_id && fam.includes(p.category_id));
  };
  const womenTops = tops.filter(isWomen).sort((a, b) => famCount(b.id).length - famCount(a.id).length);
  const leadCat =
    womenTops.find((c) => c.audience === "girls" && /cloth|wear|dress|fashion/i.test(c.name)) ??
    womenTops.find((c) => c.audience === "girls") ??
    womenTops[0];
  const tileCats = leadCat
    ? [leadCat, ...categories.filter((c) => c.parent_id === leadCat.id), ...womenTops.filter((c) => c.id !== leadCat.id)].slice(0, 5)
    : [];
  const womenTiles = tileCats.map((c) => {
    const items = famCount(c.id);
    return { id: c.id, name: c.name, slug: c.slug, count: items.length, image: c.image_url || items.find((p) => p.images[0])?.images[0] || null };
  });
  const otherTops = tops.filter((c) => !isWomen(c)).map((c) => ({ ...c, soon: !loading && famCount(c.id).length === 0 }));
  const allOtherSoon = otherTops.length > 0 && otherTops.every((c) => c.soon);
  const brands = [...new Set(products.map((p) => p.collab_brand).filter(Boolean))] as string[];

  return (
    <>
      <HeroSlider />

      {/* 10% off offer: a visible strip, not a popup */}
      <OfferStrip />

      {/* Products straight after the banner, so they show in the first screen */}
      <NewArrivalsGrid products={newIn.length ? newIn : products} />

      {/* GIFT BOX STUDIO: the highlighted way into the shop (no popup) */}
      <GiftBoxFeature />

      {/* SHOP WOMEN: our main range, as photo tiles */}
      {womenTiles.length > 0 && (
        <section className="mx-auto max-w-[1320px] px-4 pt-12 sm:px-6 sm:pt-20">
          <div className="flex items-end justify-between gap-4">
            <SectionTitle eyebrow="Shop by category" title="Shop women" />
            <Link href="/shop?for=girls" className="shrink-0 border-b-2 border-bark pb-0.5 text-[13px] font-bold uppercase tracking-wide text-bark transition hover:border-honey sm:text-sm">
              View all
            </Link>
          </div>
          <div className={`mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-5 ${womenTiles.length > 3 ? "lg:grid-cols-4 lg:grid-rows-2" : "lg:grid-cols-[2fr_1fr_1fr]"}`}>
            {womenTiles.map((t, i) => (
              <PhotoCategoryTile
                key={t.id}
                href={`/shop?category=${t.slug}`}
                name={t.name}
                imageUrl={t.image}
                count={t.count}
                lead={i === 0}
                soon={!loading && t.count === 0}
                tint={TINTS[i % TINTS.length]}
                className={
                  i === 0
                    ? `col-span-2 aspect-[16/10] sm:aspect-[2/1] lg:aspect-auto ${womenTiles.length > 3 ? "lg:col-span-2 lg:row-span-2" : "lg:col-span-1"} lg:min-h-[420px]`
                    : `aspect-square sm:aspect-[4/5] lg:aspect-auto ${womenTiles.length > 3 ? "lg:min-h-[200px]" : "lg:min-h-[420px]"}`
                }
              />
            ))}
          </div>
          {otherTops.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2 text-sm sm:mt-6">
              <span className="mr-1 font-semibold text-moss/60">{allOtherSoon ? "Getting ready:" : "Also shop:"}</span>
              {otherTops.map((c) => (
                <Link
                  key={c.id}
                  href={`/shop?category=${c.slug}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-semibold text-bark transition ${c.soon ? "border-dashed border-honey bg-lemon hover:border-solid" : "border-linen bg-white hover:border-bark"}`}
                >
                  {c.name} {c.soon ? <SoonPill /> : "→"}
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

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
                              <a href={tiktokLink(settings)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-honey px-3 py-3.5 text-[13px] sm:px-5 sm:text-sm font-bold uppercase tracking-wide text-bark transition hover:brightness-95">
                  <TikTokIcon className="h-4 w-4" /> Watch on TikTok
                </a>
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
            ["Fill your cart", "Tap Add to cart on anything you love. Pick sizes and colours."],
            ["Place your order", "Check out right here in a minute. Or send it to us on WhatsApp if you like to chat."],
            ["We confirm & deliver", "We contact you to confirm and send it on its way. Cash on delivery is fine."],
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

      {/* MEMBERS CLUB */}
      <section className="mx-auto max-w-[1320px] px-4 pt-12 sm:px-6 sm:pt-20">
        <div className="relative overflow-hidden rounded-2xl bg-lemon px-5 py-10 text-bark ring-1 ring-honey/40 sm:px-10 sm:py-14 lg:px-16">
          <MembersClub />
        </div>
      </section>
    </>
  );
}
