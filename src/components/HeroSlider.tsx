"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { DandelionMark, FloatingSeeds } from "./Dandelion";

const ART = [
  "from-[#3d3d22] via-[#5d5a2e] to-[#a88a46]",
  "from-[#4a3f24] via-[#7a6236] to-[#d0ab62]",
  "from-[#34361f] via-[#55603a] to-[#a6a46d]",
];

export function HeroSlider() {
  const { banners, settings } = useStore();
  const slides = banners.length
    ? banners
    : [{ id: "hero", title: settings.hero_title, subtitle: settings.hero_subtitle, image_url: null, link_url: "/shop", button_text: "Explore the shop", sort_order: 0, active: true }];
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef<number | null>(null);
  const n = slides.length;
  const idx = n ? i % n : 0;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6500);
    return () => clearInterval(t);
  }, [n, paused]);

  return (
    <section
      className="relative isolate overflow-hidden bg-bark"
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
      <div className="relative min-h-[74vh] sm:min-h-[82vh]">
        {slides.map((s, k) => {
          const img = s.image_url || (k === 0 ? settings.hero_image_url || "/img/hero-dandelion.jpg" : null);
          return (
            <div key={s.id} className={`absolute inset-0 transition-opacity duration-1000 ${k === idx ? "opacity-100" : "pointer-events-none opacity-0"}`} aria-hidden={k !== idx}>
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt="" className={`absolute inset-0 h-full w-full object-cover object-[50%_30%] transition-transform duration-[8000ms] ease-out ${k === idx ? "scale-105" : "scale-100"}`} />
              ) : (
                <div className={`absolute inset-0 bg-gradient-to-br ${ART[k % ART.length]}`}>
                  <DandelionMark className="absolute -right-16 top-6 h-[85%] w-auto text-white/25 sway sm:right-[8%]" />
                  <DandelionMark className="absolute bottom-[-10%] left-[-8%] h-1/2 w-auto text-white/10" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-bark/25 via-bark/10 to-bark/80" />
              <div className="relative mx-auto flex h-full min-h-[74vh] max-w-6xl flex-col justify-end px-6 pb-24 pt-28 sm:min-h-[82vh]">
                {k === idx && (
                  <>
                    <p className="fade-up text-[11px] uppercase tracking-[0.35em] text-honey">{settings.tagline}</p>
                    <h1 className="fade-up mt-3 max-w-2xl font-serif text-5xl font-medium leading-[1.03] text-cream sm:text-7xl" style={{ animationDelay: "0.1s" }}>
                      {s.title}
                    </h1>
                    {s.subtitle && <p className="fade-up mt-4 max-w-md text-base text-cream/85 sm:text-lg" style={{ animationDelay: "0.2s" }}>{s.subtitle}</p>}
                    <div className="fade-up mt-8 flex flex-wrap gap-3" style={{ animationDelay: "0.3s" }}>
                      <Link href={s.link_url || "/shop"} className="rounded-full bg-cream px-7 py-3.5 text-sm font-bold text-moss shadow-lg transition hover:bg-white active:scale-[0.98]">
                        {s.button_text || "Shop now"}
                      </Link>
                      {k === 0 && (
                        <Link href="/story" className="rounded-full px-7 py-3.5 text-sm font-semibold text-cream ring-1 ring-cream/50 backdrop-blur transition hover:bg-white/10">
                          Nina&apos;s story
                        </Link>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <FloatingSeeds />
      {n > 1 && (
        <div className="absolute inset-x-0 bottom-14 z-10 mx-auto flex max-w-6xl gap-2 px-6">
          {slides.map((s, k) => (
            <button key={s.id} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} className="h-1.5 overflow-hidden rounded-full bg-white/30 transition-all" style={{ width: k === idx ? 44 : 14 }}>
              {k === idx && <span key={`${i}-${paused}`} className="block h-full bg-honey" style={{ animation: paused ? "none" : "grow 6.5s linear forwards" }} />}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
