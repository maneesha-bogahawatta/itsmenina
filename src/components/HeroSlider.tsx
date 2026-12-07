"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";

const THEMES = [
  { bg: "bg-[#f1f2f5]", blob1: "bg-white/70", blob2: "bg-honey/25", sticker: "bg-honey text-bark", accent: "text-olive" },
  { bg: "bg-[#f5efe4]", blob1: "bg-white/70", blob2: "bg-[#e8d9bd]/70", sticker: "bg-gold text-white", accent: "text-olive" },
  { bg: "bg-[#e9eff8]", blob1: "bg-white/70", blob2: "bg-olive/15", sticker: "bg-sale text-white", accent: "text-olive" },
  { bg: "bg-[#eef3ee]", blob1: "bg-white/70", blob2: "bg-mint/15", sticker: "bg-gold text-white", accent: "text-olive" },
];
const STICKERS = ["New season", "Just arrived", "On offer", "Best sellers"];

export function HeroSlider() {
  const { banners, settings, products } = useStore();
  const slides = banners.length
    ? banners
    : [{ id: "hero", title: settings.hero_title, subtitle: settings.hero_subtitle, image_url: settings.hero_image_url, link_url: "/shop", button_text: "Shop now", sort_order: 0, active: true }];
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef<number | null>(null);
  const n = slides.length;
  const idx = n ? i % n : 0;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, paused]);

  const pools: Product[][] = [
    products.filter((p) => p.featured || p.best_seller),
    products.filter((p) => p.is_new),
    products.filter((p) => p.compare_at_price && p.compare_at_price > p.price),
  ].map((l) => (l.length >= 3 ? l : products));

  const s = slides[idx];
  const theme = THEMES[idx % THEMES.length];
  const collage = pools[idx % pools.length].slice(0, 3);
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
      {/* playful background shapes */}
      <div className={`absolute -left-24 -top-24 h-80 w-80 rounded-full blur-2xl ${theme.blob1}`} />
      <div className={`absolute -bottom-32 right-[-6rem] h-[28rem] w-[28rem] rounded-full blur-3xl ${theme.blob2}`} />
      
      <div key={s.id} className="relative mx-auto grid max-w-[1320px] items-center gap-8 px-5 pb-16 pt-10 sm:px-6 md:grid-cols-[1.05fr_1fr] md:pb-20 md:pt-16">
        <div className="fade-up">
          <span className={`inline-block px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] ${theme.sticker}`}>
            {STICKERS[idx % STICKERS.length]}
          </span>
          <h1 className="mt-5 font-serif text-[2.6rem] leading-[1.02] tracking-[-0.03em] text-bark sm:text-6xl lg:text-[4.6rem]">{s.title}</h1>
          {s.subtitle && <p className="mt-5 max-w-md text-base text-moss/75 sm:text-lg">{s.subtitle}</p>}
          <div className="mt-7 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <Link href={s.link_url || "/shop"} className="whitespace-nowrap btn-buy rounded-lg px-3 py-4 text-center text-[13px] sm:px-8 sm:text-sm font-bold uppercase tracking-wide transition">
              {s.button_text || "Shop now"} →
            </Link>
            <Link href="/shop?for=boys" className="whitespace-nowrap btn-nav-outline rounded-lg px-3 py-4 text-center text-[13px] sm:px-7 sm:text-sm font-bold uppercase tracking-wide transition">
              Shop men &amp; boys
            </Link>
          </div>
          <div className="mt-7 flex items-center gap-5 text-xs font-semibold uppercase tracking-wide text-moss/60">
            <span>Island-wide delivery</span>
            <span className="h-1 w-1 rounded-full bg-honey" />
            <span>Cash on delivery</span>
          </div>
        </div>

        {/* visual */}
        <div className="relative mx-auto h-[300px] w-full max-w-[360px] sm:h-[420px] sm:max-w-[480px] md:h-[500px]">
          {s.image_url ? (
            <div className="fade-up absolute inset-0 overflow-hidden rounded-2xl border-[6px] border-white shadow-2xl" style={{ ["--r" as string]: "2deg" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image_url} alt="" className="h-full w-full object-cover" />
            </div>
          ) : (
            collage.map((p, k) => {
              const pos = [
                "left-[4%] top-[6%] w-[46%] z-10 [--r:-3deg]",
                "right-[2%] top-0 w-[44%] z-20 [--r:3deg]",
                "left-[26%] bottom-0 w-[48%] z-30 [--r:0deg]",
              ][k];
              return (
                <Link key={p.id} href={`/product/${p.slug}`} className={`absolute ${pos} transition duration-300 hover:-translate-y-1.5`} style={{ transform: "rotate(var(--r))" }}>
                  <div className="overflow-hidden rounded-lg border-[6px] border-white bg-white shadow-[0_24px_50px_-20px_rgba(17,21,34,0.45)]">
                    <div className="aspect-[4/5]"><ProductImage src={p.images[0]} alt={p.name} seed={p.id} /></div>
                  </div>
                  <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-white px-3 py-1 text-sm font-extrabold text-sale shadow-md">
                    {money(p.price, cur)}
                  </span>
                </Link>
              );
            })
          )}
          {/* Cash-on-delivery badge: a tidy pill that stays inside the picture (z-index is local to this section, so it never covers the header) */}
          <span className="floaty absolute -left-2 bottom-3 z-[35] flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-3.5 text-[12px] font-extrabold text-bark shadow-[0_12px_28px_-12px_rgba(17,21,34,0.5)] ring-2 ring-honey sm:left-auto sm:-right-3 sm:bottom-8 sm:text-[13px]" style={{ ["--r" as string]: "-3deg" }}>
            <span className="grid h-7 w-7 place-items-center rounded-full bg-honey text-bark sm:h-8 sm:w-8">
              <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-[18px] sm:w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></svg>
            </span>
            <span className="leading-tight">Cash on delivery<span className="block text-[10.5px] font-bold text-moss/60 sm:text-[11px]">Pay when it arrives</span></span>
          </span>
        </div>
      </div>

      {n > 1 && (
        <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center gap-2">
          {slides.map((sl, k) => (
            <button key={sl.id} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} className={`h-2.5 rounded-full transition-all ${k === idx ? "w-10 bg-gold" : "w-2.5 bg-bark/20 hover:bg-bark/40"}`} />
          ))}
        </div>
      )}
    </section>
  );
}
