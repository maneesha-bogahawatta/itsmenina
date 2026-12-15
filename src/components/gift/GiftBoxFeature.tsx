"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { GIFT_FOR, OCCASIONS, giftEmoji, giftShelves, type GiftFor, type Occasion } from "@/lib/gifts";
import { GiftBoxArt, type ArtItem } from "./GiftBoxArt";

/**
 * Homepage feature for the gift box builder. A bright, moving box that fills itself,
 * with two quick picks (who it's for, and the occasion) so the first step is already done.
 * No popup: it sits in the page like any other section.
 */
export function GiftBoxFeature() {
  const { products, categories } = useStore();

  // A real chocolate, piece of jewellery and cute gift for the drawing (emoji if there are no photos yet)
  const sample = useMemo<ArtItem[]>(() => {
    const shelves = giftShelves(categories);
    const out: ArtItem[] = [];
    for (const key of ["chocolates", "jewellery", "cute", "accessories"]) {
      const ids = shelves.find((s) => s.key === key)?.categoryIds ?? [];
      const p = products.find((x) => x.in_stock && x.category_id && ids.includes(x.category_id) && !out.some((o) => o.key === x.id));
      if (p) out.push({ key: p.id, image: p.images[0], emoji: giftEmoji(categories, p), label: p.name });
    }
    const fill: ArtItem[] = [
      { key: "e1", emoji: "🍫" },
      { key: "e2", emoji: "💍" },
      { key: "e3", emoji: "🧸" },
    ];
    return [...out, ...fill].slice(0, 3);
  }, [products, categories]);

  // The box fills itself: one, two, three treats, lid on, start again
  const [step, setStep] = useState(3);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStep(0);
    const t = setInterval(() => setStep((s) => (s + 1) % 6), 1100);
    return () => clearInterval(t);
  }, []);
  const count = Math.min(3, step);
  const closed = step === 4;

  // Two picks (who it's for, and the occasion), then Start takes them into the builder with both chosen
  const router = useRouter();
  const [forWho, setForWho] = useState<GiftFor | null>(null);
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  // How many times Start was pressed too early: shows what's missing, and replays the wiggle each time
  const [missing, setMissing] = useState(0);
  const ready = !!forWho && !!occasion;
  const start = () => {
    if (!ready) {
      setMissing((n) => n + 1);
      // Bring the missing pick into view (the box drawing sits above them on phones)
      document.getElementById(forWho ? "gift-occasion-label" : "gift-for-label")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    router.push(`/gift-box?for=${forWho}&occasion=${occasion}`);
  };

  return (
    <section aria-labelledby="gift-feature" className="mx-auto max-w-[1320px] px-4 pt-12 sm:px-6 sm:pt-20">
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#fff3f6] via-[#ffe6ee] to-[#fbd3df] ring-1 ring-[#f6c1cf]">
        {/* confetti dots */}
        <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(#f4b400_1.2px,transparent_1.6px),radial-gradient(#b8325a_1.2px,transparent_1.6px)] [background-position:0_0,22px_30px] [background-size:44px_44px,60px_60px]" />
        <div className="relative grid items-center gap-2 px-5 pb-8 pt-8 sm:px-10 sm:py-12 md:grid-cols-[1.15fr_1fr] lg:px-14">
          <div className="order-2 md:order-1">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#b8325a] ring-1 ring-[#f6c1cf]">
              <span className="gift-twinkle">✨</span> New · Gift box studio
            </p>
            <h2 id="gift-feature" className="mt-4 max-w-xl font-serif text-[2rem] leading-[1.05] text-bark sm:text-5xl">
              Build a gift box <span className="text-[#b8325a]">they&apos;ll never forget</span>
            </h2>
            <p className="mt-4 max-w-lg text-[15px] text-moss/80 sm:text-base">
              Chocolates, jewellery and cute little surprises. You choose what goes in, the box, the wrapping and the message. We pack it by hand and deliver it island-wide.
            </p>

            <p id="gift-for-label" className={`mt-6 text-xs font-bold uppercase tracking-wider transition ${missing && !forWho ? "text-[#b8325a]" : "text-moss/60"}`}>
              1. Who&apos;s it for?{missing && !forWho ? " · pick one" : ""}
            </p>
            <div key={`for-${missing}`} role="radiogroup" aria-labelledby="gift-for-label" className={`mt-2 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap ${missing && !forWho ? "gift-wiggle" : ""}`}>
              {GIFT_FOR.filter((f) => f.key !== "anyone").map((f) => {
                const on = forWho === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setForWho(f.key)}
                    className={`flex flex-col items-center gap-1 rounded-2xl px-3 py-3 text-center text-[13px] font-bold shadow-sm transition hover:-translate-y-0.5 active:scale-95 sm:flex-row sm:gap-2 sm:rounded-full sm:px-5 sm:py-2.5 sm:text-sm ${
                      on ? "bg-[#b8325a] text-white ring-2 ring-[#b8325a]" : "bg-white text-bark ring-1 ring-[#f6c1cf] hover:ring-2 hover:ring-[#b8325a]"
                    }`}
                  >
                    <span className="text-xl leading-none sm:text-base">{f.emoji}</span> {f.key === "kid" ? "For kids" : f.label}
                    {on && <span aria-hidden="true" className="hidden sm:inline">✓</span>}
                  </button>
                );
              })}
            </div>

            <p id="gift-occasion-label" className={`mt-4 text-xs font-bold uppercase tracking-wider transition ${missing && !occasion ? "text-[#b8325a]" : "text-moss/60"}`}>
              2. What&apos;s the occasion?{missing && !occasion ? " · pick one" : ""}
            </p>
            <div key={`occ-${missing}`} role="radiogroup" aria-labelledby="gift-occasion-label" className={`mt-2 flex flex-wrap gap-1.5 ${missing && !occasion ? "gift-wiggle" : ""}`}>
              {OCCASIONS.slice(0, 4).map((o) => {
                const on = occasion === o.key;
                return (
                  <button
                    key={o.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setOccasion(o.key)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                      on ? "bg-[#b8325a] text-white ring-1 ring-[#b8325a]" : "bg-white/60 text-moss ring-1 ring-[#f6c1cf] hover:bg-white hover:text-[#b8325a]"
                    }`}
                  >
                    {o.emoji} {o.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={start}
                aria-disabled={!ready}
                className={`inline-flex h-14 items-center justify-center gap-2 rounded-full px-8 text-[15px] font-extrabold text-white transition active:scale-[0.98] ${
                  ready ? "gift-shine bg-[#b8325a] shadow-[0_12px_24px_-10px_rgba(184,50,90,.7)] hover:bg-[#9e2549]" : "bg-[#b8325a]/45"
                }`}
              >
                🎁 Start my gift box <span aria-hidden="true">→</span>
              </button>
              <span aria-live="polite" className={`text-center text-xs font-semibold sm:text-left ${missing && !ready ? "text-[#b8325a]" : "text-moss/60"}`}>
                {ready
                  ? "Takes about 2 minutes · you see the price as you go"
                  : missing
                    ? `Pick ${!forWho && !occasion ? "who it's for and the occasion" : !forWho ? "who it's for" : "the occasion"} to start`
                    : "Pick who it's for and the occasion to start"}
              </span>
            </div>

            <ul className="mt-6 grid grid-cols-3 gap-2 text-[11.5px] font-semibold text-moss/75 sm:max-w-md sm:text-xs">
              {[
                ["💌", "Your message on a card"],
                ["🎀", "Packed by hand"],
                ["🚚", "Cash on delivery"],
              ].map(([e, t]) => (
                <li key={t} className="flex flex-col items-center gap-1 rounded-xl bg-white/55 px-2 py-2.5 text-center sm:flex-row sm:gap-1.5 sm:text-left">
                  <span className="text-base leading-none">{e}</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <button type="button" onClick={start} aria-label="Start building a gift box" className="order-1 block mx-auto w-[min(62vw,250px)] md:order-2 md:w-full md:max-w-[440px]">
            <div className="relative">
              <span className="gift-twinkle absolute left-[6%] top-[18%] text-2xl">✦</span>
              <span className="gift-twinkle absolute right-[8%] top-[30%] text-xl text-honey [animation-delay:.8s]">✦</span>
              <span className="gift-twinkle absolute bottom-[22%] left-[2%] text-lg text-[#b8325a] [animation-delay:1.4s]">✦</span>
              <GiftBoxArt items={sample.slice(0, count)} closed={closed} />
              <span className="absolute bottom-[3%] right-[4%] rotate-[-6deg] rounded-full bg-white px-3 py-1.5 font-hand text-lg text-[#b8325a] shadow ring-1 ring-[#f6c1cf] sm:text-xl">tap to start ✍️</span>
            </div>
          </button>
        </div>
      </div>

      {/* New shelves, right under the gift box */}
      <ShelfLinks />
    </section>
  );
}

function ShelfLinks() {
  const { categories, products, loading } = useStore();
  const shelves = giftShelves(categories).filter((s) => s.key !== "accessories");
  const tops = categories.filter((c) => !c.parent_id);
  const links = shelves
    .map((s) => {
      const cat = tops.find((c) => s.categoryIds.includes(c.id));
      if (!cat) return null;
      const n = products.filter((p) => p.category_id && s.categoryIds.includes(p.category_id)).length;
      return { ...s, slug: cat.slug, name: cat.name, n };
    })
    .filter(Boolean) as (ReturnType<typeof giftShelves>[number] & { slug: string; name: string; n: number })[];
  if (!links.length) return null;
  return (
    <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
      {links.map((l) => (
        <Link key={l.key} href={`/shop?category=${l.slug}`} className="group flex flex-col items-center gap-1 rounded-2xl border border-linen bg-white px-2 py-3.5 text-center transition hover:border-[#b8325a] sm:flex-row sm:gap-3 sm:px-5 sm:py-4 sm:text-left">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#fff0f3] text-2xl transition group-hover:scale-110">{l.emoji}</span>
          <span className="min-w-0">
            <span className="block text-[13px] font-extrabold text-bark sm:text-[15px]">{l.name}</span>
            <span className="block text-[11px] font-semibold text-moss/55 sm:text-xs">{loading ? "" : l.n ? `${l.n} to choose from` : "Arriving soon"}</span>
          </span>
          <span className="ml-auto hidden text-moss/40 transition group-hover:translate-x-1 group-hover:text-[#b8325a] sm:block">→</span>
        </Link>
      ))}
    </div>
  );
}
