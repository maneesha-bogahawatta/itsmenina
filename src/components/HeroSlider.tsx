"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { Sparkle } from "./Sparkle";

const THEMES = [
  { bg: "bg-[#ffe1ec]", blob1: "bg-gold/25", blob2: "bg-honey/50", sticker: "bg-honey text-bark", accent: "text-gold" },
  { bg: "bg-[#fff1bf]", blob1: "bg-peach/40", blob2: "bg-gold/20", sticker: "bg-gold text-white", accent: "text-[#e8286b]" },
  { bg: "bg-[#d9f5ee]", blob1: "bg-mint/30", blob2: "bg-sky/25", sticker: "bg-olive text-white", accent: "text-olive" },
  { bg: "bg-[#ece5ff]", blob1: "bg-olive/25", blob2: "bg-gold/25", sticker: "bg-mint text-white", accent: "text-olive" },
];
const STICKERS = ["New drop ✨", "Just in!", "Up to 30% off", "Fan favourite"];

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
      className={`relative overflow-hidden transition-colors duration-700 ${theme.bg}`}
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
      <Sparkle className="floaty absolute left-[46%] top-10 hidden h-10 w-10 text-white lg:block" />
      <Sparkle className="floaty absolute bottom-16 left-6 h-8 w-8 text-white/90" />

      <div key={s.id} className="relative mx-auto grid max-w-6xl items-center gap-8 px-5 pb-16 pt-10 sm:px-6 md:grid-cols-[1.05fr_1fr] md:pb-20 md:pt-14">
        <div className="fade-up">
          <span className={`inline-block -rotate-2 rounded-full px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider shadow-sm ${theme.sticker}`}>
            {STICKERS[idx % STICKERS.length]}
          </span>
          <h1 className="mt-4 font-serif text-[2.75rem] font-extrabold leading-[1.02] text-bark sm:text-6xl lg:text-7xl">{s.title}</h1>
          {s.subtitle && <p className="mt-4 max-w-md text-base text-moss/80 sm:text-lg">{s.subtitle}</p>}
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={s.link_url || "/shop"} className="rounded-full bg-gold px-8 py-4 text-sm font-extrabold text-white shadow-[0_12px_30px_-10px_rgba(255,61,127,0.9)] transition hover:-translate-y-0.5 hover:bg-[#e8286b] active:translate-y-0">
              {s.button_text || "Shop now"} →
            </Link>
            <Link href="/shop?for=boys" className="rounded-full bg-white px-7 py-4 text-sm font-bold text-bark shadow-sm transition hover:-translate-y-0.5">
              Shop for boys
            </Link>
          </div>
          <div className="mt-7 flex items-center gap-4 text-xs font-semibold text-moss/70">
            <span>🚚 Island-wide delivery</span>
            <span>💵 Cash on delivery</span>
          </div>
        </div>

        {/* visual */}
        <div className="relative mx-auto h-[270px] w-full max-w-[340px] sm:h-[380px] sm:max-w-[440px] md:h-[440px]">
          {s.image_url ? (
            <div className="fade-up absolute inset-0 overflow-hidden rounded-[2.5rem] border-[6px] border-white shadow-2xl" style={{ ["--r" as string]: "2deg" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image_url} alt="" className="h-full w-full object-cover" />
            </div>
          ) : (
            collage.map((p, k) => {
              const pos = [
                "left-[4%] top-[6%] w-[46%] z-10 [--r:-6deg]",
                "right-[2%] top-0 w-[44%] z-20 [--r:5deg]",
                "left-[26%] bottom-0 w-[48%] z-30 [--r:-2deg]",
              ][k];
              return (
                <Link key={p.id} href={`/product/${p.slug}`} className={`floaty absolute ${pos}`} style={{ animationDelay: `${k * 0.6}s` }}>
                  <div className="overflow-hidden rounded-[1.6rem] border-[5px] border-white bg-white shadow-xl">
                    <div className="aspect-[4/5]"><ProductImage src={p.images[0]} alt={p.name} seed={p.id} /></div>
                  </div>
                  <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-3 py-1 text-xs font-extrabold text-gold shadow-md">
                    {money(p.price, cur)}
                  </span>
                </Link>
              );
            })
          )}
          <span className="wiggle absolute -left-3 bottom-2 z-40 sm:left-auto sm:-right-2 sm:bottom-6 grid h-20 w-20 place-items-center rounded-full bg-honey text-center text-[11px] font-extrabold leading-tight text-bark shadow-lg sm:h-24 sm:w-24 sm:text-xs">
            COD<br />available
          </span>
        </div>
      </div>

      {n > 1 && (
        <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center gap-2">
          {slides.map((sl, k) => (
            <button key={sl.id} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} className={`h-2.5 rounded-full transition-all ${k === idx ? "w-8 bg-gold" : "w-2.5 bg-bark/20 hover:bg-bark/40"}`} />
          ))}
        </div>
      )}
    </section>
  );
}
