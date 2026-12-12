"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { saveLead, useStore } from "@/lib/store";
import { plainWhatsappLink } from "@/lib/format";
import { NUDGE_REPLIES, SOON_COPY, countsById, themeFor, type SoonTheme } from "@/lib/comingSoon";
import type { Category, Product } from "@/lib/types";
import { ProductRow } from "./ProductRow";
import { Sparkle } from "./Sparkle";
import { WhatsAppIcon } from "./Icons";

/* =====================================================================
   Coming soon: shown instead of an empty shelf.
   A clothes rail behind a little theatre curtain, hangers you can poke,
   a "what we're doing right now" ticker, a nudge button, a notify-me
   signup, and a fully stocked rail to shop in the meantime.
   ===================================================================== */

type Props = {
  /** Section name as shoppers see it, e.g. "Men & Boys" */
  name: string;
  /** Category or department audience, helps pick the right jokes */
  audience?: string;
  /** The empty category (if it is a category, not a whole department) */
  category?: Category | null;
};

export function ComingSoon({ name, audience, category }: Props) {
  const { categories, products, settings } = useStore();
  const theme = themeFor(name, audience ?? category?.audience);
  const copy = SOON_COPY[theme];
  const [jiggle, setJiggle] = useState(0);

  // Where to send people meanwhile: the stocked part of the same family first, otherwise the busiest category.
  const { fallback, picks, alsoSoon } = useMemo(() => {
    const counts = countsById(categories, products);
    const parent = category?.parent_id ? categories.find((c) => c.id === category.parent_id) : null;
    const tops = categories.filter((c) => !c.parent_id);
    const busiest = [...tops].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0))[0];
    const fb = parent && counts[parent.id] ? parent : busiest && counts[busiest.id] ? busiest : null;
    const fam = fb ? new Set(familyIds(categories, fb.id)) : null;
    const list = (fam ? products.filter((p) => p.category_id && fam.has(p.category_id)) : products).slice();
    list.sort((a, b) => score(b) - score(a));
    // On a whole-department page (e.g. Men), its own categories are the same thing, so leave them out
    const soon = tops.filter((c) => !counts[c.id] && c.id !== category?.id && (category || c.audience !== audience));
    return { fallback: fb, picks: list.slice(0, 10), alsoSoon: soon };
  }, [categories, products, category, audience]);

  return (
    <div className="relative">
      {/* ---------- Stage ---------- */}
      <section className="soon-stage relative mt-5 overflow-hidden rounded-[28px] bg-lemon px-4 pb-8 pt-12 ring-1 ring-honey/40 sm:px-10 sm:pb-12 sm:pt-16">
        <Curtains />
        <Sparkle className="floaty absolute left-[8%] top-[22%] hidden h-6 w-6 text-honey sm:h-8 sm:w-8" />
        <Sparkle className="floaty absolute right-[9%] top-[30%] h-5 w-5 text-olive/40 [animation-delay:-2s] sm:h-7 sm:w-7" />
        <Sparkle className="floaty absolute bottom-[14%] left-[14%] hidden h-6 w-6 text-peach/60 [animation-delay:-3.5s] sm:block" />

        <div className="relative mx-auto max-w-3xl px-2 text-center sm:px-0">
          <span className="soon-badge inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-bark shadow-sm ring-1 ring-honey/50">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="soon-ping absolute inline-flex h-full w-full rounded-full bg-sale opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-sale" />
            </span>
            Coming soon · {name}
          </span>
          <h1 className="mx-auto mt-4 max-w-2xl font-serif text-[2rem] leading-[1.08] text-bark sm:text-5xl">{copy.headline}</h1>
          <p className="mx-auto mt-3 max-w-xl text-[15px] text-moss/80 sm:text-lg">{copy.sub.replace("{name}", name)}</p>
        </div>

        <Rail theme={theme} pokes={copy.pokes} jiggle={jiggle} />

        <div className="relative mx-auto mt-2 max-w-md">
          <StatusTicker lines={copy.status} />
        </div>

        <div className="relative mx-auto mt-7 grid max-w-3xl gap-4 md:grid-cols-[1fr_auto] md:items-stretch">
          <NotifyMe name={name} whatsapp={settings.whatsapp_number ? plainWhatsappLink(settings, `Hi! Please tell me when ${name} opens on ${settings.store_name} 🙌`) : null} />
          <Nudge onNudge={() => setJiggle((n) => n + 1)} />
        </div>
      </section>

      {/* ---------- Meanwhile: keep shopping ---------- */}
      {fallback && picks.length > 0 && (
        <section className="mt-12 sm:mt-16">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b0803a]">While you wait</p>
              <h2 className="mt-2 font-serif text-[1.65rem] leading-tight text-bark sm:text-[2rem]">
                Meanwhile, {fallback.name} is fully dressed <span aria-hidden="true">💃</span>
              </h2>
              <span className="mt-3 block h-1 w-12 rounded-full bg-honey" aria-hidden="true" />
            </div>
            <Link href={`/shop?category=${fallback.slug}`} className="btn-nav group inline-flex items-center justify-center gap-2 self-start rounded-lg px-6 py-3.5 text-sm font-bold uppercase tracking-wide transition sm:self-auto">
              Shop {fallback.name}
              <span className="transition group-hover:translate-x-1" aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="mt-7"><ProductRow products={picks} /></div>
        </section>
      )}

      {alsoSoon.length > 0 && (
        <p className="mt-8 flex flex-wrap items-center justify-center gap-2 text-sm text-moss/70">
          <span className="font-semibold">Also getting ready:</span>
          {alsoSoon.map((c) => (
            <Link key={c.id} href={`/shop?category=${c.slug}`} className="inline-flex items-center gap-1.5 rounded-full border border-linen bg-white px-3.5 py-1.5 font-semibold text-bark transition hover:border-honey">
              {c.name} <SoonPill />
            </Link>
          ))}
        </p>
      )}
    </div>
  );
}

function familyIds(categories: Category[], id: string): string[] {
  return [id, ...categories.filter((c) => c.parent_id === id).flatMap((c) => familyIds(categories, c.id))];
}
const score = (p: Product) => (p.images.length ? 8 : 0) + (p.in_stock ? 4 : 0) + (p.is_new ? 2 : 0) + (p.best_seller ? 1 : 0);

/* ---------- Little "soon" pill used in menus, chips and tiles ---------- */

export function SoonPill({ className = "" }: { className?: string }) {
  return (
    <span className={`soon-pill inline-flex items-center rounded-full bg-honey px-1.5 py-[1px] text-[9.5px] font-extrabold uppercase leading-[1.5] tracking-wider text-bark ${className}`}>
      Soon
    </span>
  );
}

/* ---------- Curtains ---------- */

function Curtains() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0">
      {/* valance */}
      <div className="soon-valance h-5 w-full sm:h-7" />
      <div className="soon-curtain soon-curtain-l absolute left-0 top-0 h-28 w-5 sm:h-80 sm:w-20" />
      <div className="soon-curtain soon-curtain-r absolute right-0 top-0 h-28 w-5 sm:h-80 sm:w-20" />
    </div>
  );
}

/* ---------- The rail of hangers ---------- */

type Item = "tee" | "shirt" | "cap" | "onesie" | "teddy" | "necklace" | "earrings" | "bag" | "bow" | "dress" | "tag";
const RAILS: Record<SoonTheme, { item: Item; color: string }[]> = {
  men: [{ item: "tee", color: "#2f6fde" }, { item: "cap", color: "#1e2a44" }, { item: "tag", color: "" }, { item: "shirt", color: "#f08a4b" }, { item: "tee", color: "#12a37a" }],
  kids: [{ item: "onesie", color: "#f4b400" }, { item: "teddy", color: "#f08a4b" }, { item: "tag", color: "" }, { item: "onesie", color: "#7cc7f0" }, { item: "teddy", color: "#c8a27a" }],
  jewellery: [{ item: "necklace", color: "#e3a700" }, { item: "earrings", color: "#e3a700" }, { item: "tag", color: "" }, { item: "necklace", color: "#9aa6b8" }, { item: "earrings", color: "#f08a4b" }],
  accessories: [{ item: "bag", color: "#f08a4b" }, { item: "bow", color: "#e45d7d" }, { item: "tag", color: "" }, { item: "bag", color: "#12a37a" }, { item: "cap", color: "#2f6fde" }],
  women: [{ item: "dress", color: "#f08a4b" }, { item: "tee", color: "#2f6fde" }, { item: "tag", color: "" }, { item: "dress", color: "#12a37a" }, { item: "dress", color: "#e45d7d" }],
  general: [{ item: "dress", color: "#f08a4b" }, { item: "tee", color: "#2f6fde" }, { item: "tag", color: "" }, { item: "bag", color: "#12a37a" }, { item: "cap", color: "#1e2a44" }],
};

function Rail({ theme, pokes, jiggle }: { theme: SoonTheme; pokes: string[]; jiggle: number }) {
  const items = RAILS[theme];
  const [poked, setPoked] = useState<{ i: number; n: number } | null>(null);
  const [said, setSaid] = useState(0);

  useEffect(() => {
    if (!poked) return;
    const t = setTimeout(() => setPoked(null), 1900);
    return () => clearTimeout(t);
  }, [poked]);

  const poke = (i: number) => {
    setPoked({ i, n: said + 1 });
    setSaid(said + 1);
  };

  return (
    <div className="relative mx-auto mt-8 w-full max-w-[560px] sm:mt-10">
      {/* rail bar with two end caps */}
      <div aria-hidden="true" className="relative mx-2 h-2.5 rounded-full bg-gradient-to-b from-[#c9ced8] to-[#8e95a3] shadow-[0_2px_0_rgba(0,0,0,0.08)]">
        <span className="absolute -left-1.5 -top-1 h-4.5 w-4.5 rounded-full bg-[#8e95a3]" />
        <span className="absolute -right-1.5 -top-1 h-4.5 w-4.5 rounded-full bg-[#8e95a3]" />
      </div>
      <div className="-mt-1.5 grid grid-cols-5 px-1 sm:px-4">
        {items.map((it, i) => {
          const isPoked = poked?.i === i;
          return (
            <div key={i} className="relative flex justify-center">
              {isPoked && (
                <span role="status" className="soon-bubble absolute -top-11 left-1/2 z-10 w-max max-w-[150px] -translate-x-1/2 rounded-2xl bg-bark px-3 py-1.5 text-center text-[12px] font-bold leading-snug text-white shadow-lg sm:text-[13px]">
                  {pokes[(said - 1) % pokes.length]}
                  <span className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-bark" />
                </span>
              )}
              <button
                type="button"
                onClick={() => poke(i)}
                aria-label={it.item === "tag" ? "Coming soon tag. Poke it" : `Poke the ${it.item}`}
                className="soon-sway group relative w-full max-w-[104px] cursor-pointer outline-none [-webkit-tap-highlight-color:transparent] focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-olive"
                style={{ "--d": `${2.8 + (i % 3) * 0.55}s`, "--delay": `${-i * 0.7}s` } as React.CSSProperties}
              >
                <span key={`${isPoked ? poked!.n : 0}-${jiggle}`} className={`block origin-top ${isPoked ? "soon-boing" : jiggle ? "soon-jiggle" : ""}`} style={{ animationDelay: isPoked ? "0s" : `${i * 70}ms` }}>
                  <Garment item={it.item} color={it.color} />
                </span>
              </button>
            </div>
          );
        })}
      </div>
      <p className="mt-1 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-moss/45">psst… tap a hanger</p>
    </div>
  );
}

const HANGER = (
  <>
    <path d="M50 2 a5 5 0 1 1 5 6 q-5 1-5 6" fill="none" stroke="#8e95a3" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M50 14 L16 34 L84 34 Z" fill="none" stroke="#8e95a3" strokeWidth="2.6" strokeLinejoin="round" />
  </>
);
const STRING = (
  <>
    <path d="M50 2 a5 5 0 1 1 5 6 q-5 1-5 6" fill="none" stroke="#8e95a3" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M50 14 V40" stroke="#8e95a3" strokeWidth="1.6" strokeDasharray="2 2.5" />
  </>
);

function Garment({ item, color }: { item: Item; color: string }) {
  const shade = "rgba(0,0,0,.12)";
  return (
    <svg viewBox="0 0 100 140" className="h-auto w-full drop-shadow-[0_6px_6px_rgba(17,21,34,0.12)]" aria-hidden="true">
      {item === "tee" && (<>{HANGER}<path d="M30 33 L12 44 L19 61 L30 56 L30 116 L70 116 L70 56 L81 61 L88 44 L70 33 Q60 42 50 42 Q40 42 30 33Z" fill={color} /><path d="M40 35 Q50 44 60 35" fill="none" stroke={shade} strokeWidth="3" /></>)}
      {item === "shirt" && (<>{HANGER}<path d="M30 33 L12 46 L17 92 L28 92 L30 60 L30 118 L70 118 L70 60 L72 92 L83 92 L88 46 L70 33 L50 50 Z" fill={color} /><path d="M50 50 V118" stroke={shade} strokeWidth="2" /><path d="M36 33 L50 50 L44 38 M64 33 L50 50 L56 38" fill="#fff" stroke={shade} strokeWidth="1.5" />{[64, 80, 96].map((y) => <circle key={y} cx="54" cy={y} r="1.8" fill="#fff" />)}</>)}
      {item === "dress" && (<>{HANGER}<path d="M37 33 L34 62 L18 122 Q50 130 82 122 L66 62 L63 33 Q50 45 37 33Z" fill={color} /><path d="M34 62 Q50 68 66 62" fill="none" stroke={shade} strokeWidth="4" /><path d="M30 100 Q50 106 70 100" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="2" /></>)}
      {item === "onesie" && (<>{HANGER}<path d="M32 33 L16 46 L23 59 L32 54 L32 98 L40 114 L50 106 L60 114 L68 98 L68 54 L77 59 L84 46 L68 33 Q50 47 32 33Z" fill={color} />{[58, 70, 82].map((y) => <circle key={y} cx="50" cy={y} r="2" fill="#fff" />)}</>)}
      {item === "teddy" && (<>{STRING}<circle cx="36" cy="48" r="7" fill={color} /><circle cx="64" cy="48" r="7" fill={color} /><circle cx="50" cy="58" r="16" fill={color} /><ellipse cx="50" cy="96" rx="20" ry="23" fill={color} /><ellipse cx="50" cy="63" rx="6" ry="4.5" fill="#fff" opacity=".7" /><circle cx="44" cy="54" r="2" fill="#111522" /><circle cx="56" cy="54" r="2" fill="#111522" /><circle cx="50" cy="61" r="1.8" fill="#111522" /><ellipse cx="50" cy="98" rx="10" ry="12" fill="#fff" opacity=".35" /></>)}
      {item === "cap" && (<>{STRING}<path d="M24 74 Q24 44 50 44 Q76 44 76 74 Z" fill={color} /><path d="M70 72 Q86 72 94 80 L70 80 Z" fill={color} /><path d="M24 74 H76" stroke={shade} strokeWidth="3" /><circle cx="50" cy="44" r="3" fill={shade} /><path d="M50 46 V72" stroke="rgba(255,255,255,.25)" strokeWidth="2" /></>)}
      {item === "necklace" && (<>{STRING}<path d="M26 40 Q50 98 74 40" fill="none" stroke={color} strokeWidth="2.4" strokeDasharray="1 3.4" strokeLinecap="round" /><path d="M50 74 l7 9 -7 11 -7 -11 z" fill={color} /><path d="M50 74 l3 9 -3 11" fill="rgba(255,255,255,.45)" /></>)}
      {item === "earrings" && (<>{STRING}<path d="M30 40 H70" stroke="#8e95a3" strokeWidth="2" strokeLinecap="round" />{[38, 62].map((x) => (<g key={x}><path d={`M${x} 40 q-4 6 0 10`} fill="none" stroke={color} strokeWidth="2" /><circle cx={x} cy="62" r="9" fill="none" stroke={color} strokeWidth="3.2" /><circle cx={x} cy="76" r="3.6" fill={color} /></g>))}</>)}
      {item === "bag" && (<>{STRING}<path d="M36 64 Q36 42 50 42 Q64 42 64 64" fill="none" stroke={color} strokeWidth="4" /><rect x="22" y="60" width="56" height="52" rx="9" fill={color} /><rect x="22" y="60" width="56" height="14" rx="6" fill={shade} /><circle cx="50" cy="74" r="3.4" fill="#f4b400" /></>)}
      {item === "bow" && (<>{STRING}<path d="M50 62 L24 46 Q16 62 24 78 Z M50 62 L76 46 Q84 62 76 78 Z" fill={color} /><circle cx="50" cy="62" r="7" fill={color} stroke={shade} strokeWidth="2" /><path d="M46 68 L40 92 M54 68 L60 92" stroke={color} strokeWidth="5" strokeLinecap="round" /></>)}
      {item === "tag" && (<>{STRING}<g transform="rotate(-6 50 80)"><path d="M28 48 H72 Q76 48 76 52 V112 Q76 116 72 116 H28 Q24 116 24 112 V52 Q24 48 28 48Z" fill="#111522" /><circle cx="50" cy="56" r="3" fill="#fff6d9" /><text x="50" y="84" textAnchor="middle" fontSize="15" fontWeight="900" fill="#f4b400" letterSpacing="1.5" fontFamily="system-ui, sans-serif">SOON</text><text x="50" y="102" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff" letterSpacing=".6" fontFamily="system-ui, sans-serif">promise 💛</text></g></>)}
    </svg>
  );
}

/* ---------- "What we're doing right now" ticker ---------- */

function StatusTicker({ lines }: { lines: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % lines.length), 2800);
    return () => clearInterval(t);
  }, [lines.length]);
  return (
    <div className="rounded-2xl bg-white/80 px-4 py-3 shadow-sm ring-1 ring-honey/30 backdrop-blur">
      <div className="flex items-center justify-between gap-3 text-[11px] font-extrabold uppercase tracking-[0.16em] text-moss/55">
        <span>Getting ready</span>
        <span className="soon-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-linen">
        <div className="soon-bar h-full rounded-full" />
      </div>
      {/* decorative: changes every few seconds, so screen readers are not interrupted */}
      <p aria-hidden="true" key={i} className="soon-line mt-2 min-h-[1.4em] text-[13.5px] font-semibold text-bark">{lines[i]}</p>
    </div>
  );
}

/* ---------- Nudge the team ---------- */

function Nudge({ onNudge }: { onNudge: () => void }) {
  const [n, setN] = useState(0);
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/80 p-3 text-left shadow-sm ring-1 ring-honey/30 md:w-56 md:flex-col md:justify-center md:gap-2 md:p-4 md:text-center">
      <button
        type="button"
        onClick={() => { setN((x) => x + 1); onNudge(); }}
        className="soon-nudge btn-nav-outline inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-extrabold transition active:scale-95 md:px-5"
      >
        <span key={n} className={n ? "soon-wave inline-block" : "inline-block"} aria-hidden="true">👋</span> Hurry them up
      </button>
      <p role="status" className="min-h-[2.6em] flex-1 content-center text-[12.5px] leading-snug text-moss/70 md:flex-none">
        {n ? NUDGE_REPLIES[(n - 1) % NUDGE_REPLIES.length] : "Can't wait? Give the team a nudge."}
      </p>
    </div>
  );
}

/* ---------- Notify me ---------- */

export function NotifyMe({ name, whatsapp, compact = false }: { name: string; whatsapp?: string | null; compact?: boolean }) {
  const [value, setValue] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = value.trim();
    if (!v) return;
    const isEmail = v.includes("@");
    if (!isEmail && v.replace(/[^0-9]/g, "").length < 9) {
      setState("error");
      return;
    }
    setState("sending");
    const { error } = await saveLead({
      kind: "newsletter",
      ...(isEmail ? { email: v } : { phone: v }),
      message: `🔔 Notify me when "${name}" opens`,
    });
    setState(error ? "error" : "done");
  };

  if (state === "done")
    return (
      <div className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-white p-5 text-center ring-1 ring-honey/50 ${compact ? "" : "min-h-[150px]"}`}>
        <Confetti />
        <p className="font-serif text-xl text-bark">You&apos;re on the list! <span aria-hidden="true">🎉</span></p>
        <p className="mt-1 text-sm text-moss/75">We&apos;ll give you a shout the moment {name} opens.</p>
      </div>
    );

  return (
    <form onSubmit={submit} className={`rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-honey/40 ${compact ? "" : "sm:p-5"}`}>
      <p className="font-serif text-lg leading-tight text-bark">Be first through the door</p>
      <p className="mt-0.5 text-[13px] text-moss/70">Leave your email or WhatsApp number. One message when {name} opens, that&apos;s it.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor={`notify-${name}`}>Email or WhatsApp number</label>
        <input
          id={`notify-${name}`}
          value={value}
          onChange={(e) => { setValue(e.target.value); if (state === "error") setState("idle"); }}
          placeholder="Email or 07X XXX XXXX"
          inputMode="email"
          autoComplete="email"
          className="min-w-0 flex-1 rounded-full bg-paper px-4 py-3 text-[15px] outline-none ring-1 ring-linen focus:bg-white focus:ring-2 focus:ring-olive"
        />
        <button disabled={state === "sending"} className="btn-signup whitespace-nowrap rounded-full px-5 py-3 text-sm font-extrabold transition hover:-translate-y-0.5 disabled:opacity-60">
          {state === "sending" ? "Saving…" : "🔔 Tell me first"}
        </button>
      </div>
      {state === "error" && <p className="mt-1.5 text-xs font-semibold text-sale">Hmm, that doesn&apos;t look like an email or phone number. Try again?</p>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-moss/55">
        <span>We only use it for this. <Link href="/info/privacy" className="underline">Privacy policy</Link></span>
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-[#1d9b50] hover:underline">
            <WhatsAppIcon className="h-3.5 w-3.5" /> or ask us on WhatsApp
          </a>
        )}
      </div>
    </form>
  );
}

function Confetti() {
  const bits = ["#f4b400", "#2f6fde", "#f08a4b", "#12a37a", "#e45d7d", "#1e2a44"];
  return (
    <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2">
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const r = 70 + (i % 3) * 25;
        return (
          <i
            key={i}
            className="soon-confetti absolute block h-2 w-1.5 rounded-sm"
            style={{ background: bits[i % bits.length], "--x": `${Math.cos(a) * r}px`, "--y": `${Math.sin(a) * r}px`, "--r": `${i * 47}deg` } as React.CSSProperties}
          />
        );
      })}
    </span>
  );
}
