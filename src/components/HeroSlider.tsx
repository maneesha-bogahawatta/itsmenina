"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { money } from "@/lib/format";
import { mixSections, useStore } from "@/lib/store";
import { ProductImage } from "./ProductImage";

const THEMES = [
  { bg: "bg-[#f1f2f5]", blob1: "bg-white/70", blob2: "bg-honey/25", sticker: "bg-honey text-bark", accent: "text-olive" },
  { bg: "bg-[#f5efe4]", blob1: "bg-white/70", blob2: "bg-[#e8d9bd]/70", sticker: "bg-gold text-white", accent: "text-olive" },
  { bg: "bg-[#e9eff8]", blob1: "bg-white/70", blob2: "bg-olive/15", sticker: "bg-sale text-white", accent: "text-olive" },
  { bg: "bg-[#eef3ee]", blob1: "bg-white/70", blob2: "bg-mint/15", sticker: "bg-gold text-white", accent: "text-olive" },
];
const STICKERS = ["New season", "Just arrived", "On offer", "Best sellers"];
/** How often the three products in the banner change (ms). */
const PICKS_EVERY = 4500;

export function HeroSlider() {
  const { banners, settings, products, categories } = useStore();
  const slides = banners.length
    ? banners
    : [{ id: "hero", title: settings.hero_title, subtitle: settings.hero_subtitle, image_url: settings.hero_image_url, link_url: "/shop", button_text: "Shop now", sort_order: 0, active: true }];
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef<number | null>(null);
  const n = slides.length;
  const idx = n ? i % n : 0;
  // The three products in the banner: a mix of every section, changing every few seconds
  const [step, setStep] = useState(0);
  const [lead, setLead] = useState(0);
  useEffect(() => {
    // a different section leads on each visit (set after load so the server and browser render the same first frame)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLead(Math.floor(Math.random() * 1000));
  }, []);
  const mixed = useMemo(() => {
    const inStock = products.filter((p) => p.in_stock !== false);
    const withPhoto = inStock.filter((p) => p.images[0]);
    return mixSections(categories, withPhoto.length >= 3 ? withPhoto : inStock.length >= 3 ? inStock : products, lead);
  }, [products, categories, lead]);
  const canCycle = mixed.length > 3;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, paused]);

  useEffect(() => {
    if (!canCycle || paused) return;
    const t = setInterval(() => setStep((x) => x + 1), PICKS_EVERY);
    return () => clearInterval(t);
  }, [canCycle, paused]);

  const s = slides[idx];
  // with one banner, the background colour changes along with the products so the banner feels alive
  const theme = THEMES[(n > 1 ? idx : step) % THEMES.length];
  const collage = mixed.length ? [0, 1, 2].map((k) => mixed[(step * 3 + k) % mixed.length]).filter((p, k, a) => a.indexOf(p) === k) : [];
  const cur = settings.currency ?? "Rs.";

  return (
    <section
      className={`relative isolate overflow-hidden transition-colors duration-700 ${theme.bg}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 40) setI((x) => (x + (dx < 0 ? 1 : n - 1)) % n);
        touch.current = null;
      }}
      aria-roledescription="carousel"
    >
      {/* soft background shapes */}
      <div className={`absolute -left-24 -top-24 h-64 w-64 rounded-full blur-2xl ${theme.blob1}`} />
      <div className={`absolute -bottom-40 right-[-6rem] h-[22rem] w-[22rem] rounded-full blur-3xl ${theme.blob2}`} />

      {/* Compact banner: short on purpose so the product grid below shows in the first screen */}
      <div key={s.id} className="relative mx-auto grid max-w-[1320px] items-center gap-6 px-5 pb-8 pt-5 sm:px-6 md:grid-cols-[1fr_auto] md:gap-10 md:py-9 lg:py-10">
        <div className="fade-up">
          <span className={`inline-block px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.18em] sm:text-[11px] ${theme.sticker}`}>
            {STICKERS[idx % STICKERS.length]}
          </span>
          <h1 className="mt-2.5 font-serif text-[1.85rem] leading-[1.05] tracking-[-0.03em] text-bark sm:text-5xl lg:text-[3.4rem]">{s.title}</h1>
          {s.subtitle && <p className="mt-2.5 hidden max-w-lg line-clamp-2 sm:block sm:[display:-webkit-box] text-[14px] text-moss/70 sm:mt-3 sm:text-base">{s.subtitle}</p>}
          <div className="mt-4 flex gap-3 sm:mt-6">
            <Link href={s.link_url || "/shop"} className="btn-buy flex-1 whitespace-nowrap rounded-lg px-4 py-3 text-center text-[13px] font-bold uppercase tracking-wide transition sm:flex-none sm:px-7 sm:py-3.5 sm:text-sm">
              {s.button_text || "Shop now"} →
            </Link>
            <Link href="/shop?for=girls" className="btn-nav-outline flex-1 whitespace-nowrap rounded-lg px-4 py-3 text-center text-[13px] font-bold uppercase tracking-wide transition sm:flex-none sm:px-6 sm:py-3.5 sm:text-sm">
              Shop women
            </Link>
          </div>
        </div>

        {/* visual: a short fan of three products (desktop / tablet only; on phones the product grid follows straight away) */}
        <div className="relative hidden h-[250px] w-[440px] md:block lg:h-[270px] lg:w-[500px]">
          {s.image_url ? (
            <div className="fade-up absolute inset-0 overflow-hidden rounded-2xl border-[5px] border-white shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image_url} alt="" className="h-full w-full object-cover" />
            </div>
          ) : (
            <div key={step} className="fade-up absolute inset-0">
            {collage.map((p, k) => {
              const pos = [
                "left-0 top-5 w-[31%] z-10 [--r:-4deg]",
                "left-1/2 top-0 w-[34%] -translate-x-1/2 z-30 [--r:0deg]",
                "right-0 top-5 w-[31%] z-20 [--r:4deg]",
              ][k];
              return (
                <Link key={p.id} href={`/product/${p.slug}`} className={`absolute ${pos} transition duration-300 hover:-translate-y-1.5`} style={{ rotate: "var(--r)" }}>
                  <div className="overflow-hidden rounded-lg border-[5px] border-white bg-white shadow-[0_20px_40px_-20px_rgba(17,21,34,0.45)]">
                    <div className="aspect-[4/5]"><ProductImage src={p.images[0]} alt={p.name} seed={p.id} /></div>
                  </div>
                  <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-white px-2.5 py-0.5 text-[13px] font-extrabold text-sale shadow-md">
                    {money(p.price, cur)}
                  </span>
                </Link>
              );
            })}
            </div>
          )}
        </div>
      </div>

      {n > 1 && (
        <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-2">
          {slides.map((sl, k) => (
            <button key={sl.id} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} className={`h-2 rounded-full transition-all ${k === idx ? "w-8 bg-gold" : "w-2 bg-bark/20 hover:bg-bark/40"}`} />
          ))}
        </div>
      )}
    </section>
  );
}
