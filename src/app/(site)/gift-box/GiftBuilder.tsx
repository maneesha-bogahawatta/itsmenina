"use client";

import Link from "next/link";
import { giftFits } from "@/lib/labels";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { money } from "@/lib/format";
import type { Product } from "@/lib/types";
import {
  BUILTIN_BOXES,
  BUILTIN_WRAPS,
  GIFT_FOR,
  OCCASIONS,
  giftEmoji,
  giftShelves,
  toPackOption,
  type GiftFor,
  type Occasion,
  type PackOption,
} from "@/lib/gifts";
import { GiftBoxArt, Bow } from "@/components/gift/GiftBoxArt";
import { ProductImage } from "@/components/ProductImage";
import { WhatsAppIcon } from "@/components/Icons";
import { specialRequestLink } from "@/lib/giftDelivery";
import { colorThumbs, galleryFor, imageFor } from "@/lib/colorImages";

const MAX_ITEMS = 8;
const MSG_MAX = 180;

type Pick = { product_id: string; qty: number; size?: string; color?: string };
const STEPS = ["Who & why", "Fill it", "Box & wrap", "Your card"];

const MOODS = [
  { at: 0, text: "An empty box. Let's fill it with love." },
  { at: 1, text: "A sweet start! Add one or two more?" },
  { at: 2, text: "Looking lovely. One more makes it special." },
  { at: 3, text: "This is a dream box 💖" },
  { at: 5, text: "Wow. Someone is very lucky 🥹" },
];

export function GiftBuilder() {
  const { products, categories, giftBoxes, giftWraps, giftFee, settings, loading, addGiftBox, setCartOpen, cart, allProducts } = useStore();
  const cur = settings.currency ?? "Rs.";

  const [step, setStep] = useState(0);
  const [forWho, setForWho] = useState<GiftFor>("her");
  const [occasion, setOccasion] = useState<Occasion>("birthday");
  const [picks, setPicks] = useState<Pick[]>([]);
  const [boxId, setBoxId] = useState<string | null>(null);
  const [wrapId, setWrapId] = useState<string | null>(null);
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [message, setMessage] = useState("");
  const [hidePrices, setHidePrices] = useState(true);
  const [shelf, setShelf] = useState("picks");
  // A product opened inside the builder (big photos and details), like going into the product page
  const [viewing, setViewing] = useState<string | null>(null);
  const shelfY = useRef(0);
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const id = (e.state as { giftItem?: string } | null)?.giftItem ?? null;
      setViewing(id);
      // Back on the shelf where they left it
      if (!id) requestAnimationFrame(() => window.scrollTo({ top: shelfY.current }));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const openItem = (id: string) => {
    shelfY.current = window.scrollY;
    window.history.pushState({ ...(window.history.state ?? {}), giftItem: id }, "");
    setViewing(id);
    // Bring the product's photo into view, just under the sticky header
    setTimeout(() => {
      const el = document.getElementById("gift-item");
      if (!el) return;
      const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - header - 12 });
    }, 30);
  };
  const closeItem = () => {
    if ((window.history.state as { giftItem?: string } | null)?.giftItem) window.history.back();
    else {
      setViewing(null);
      requestAnimationFrame(() => window.scrollTo({ top: shelfY.current }));
    }
  };
  const [added, setAdded] = useState(false);
  const [nudge, setNudge] = useState("");
  const top = useRef<HTMLDivElement>(null);

  // One-tap starts from the homepage: the first step is already done for them
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const f = q.get("for") as GiftFor | null;
    const o = q.get("occasion") as Occasion | null;
    /* eslint-disable react-hooks/set-state-in-effect */
    if (f && GIFT_FOR.some((x) => x.key === f)) setForWho(f);
    if (o && OCCASIONS.some((x) => x.key === o)) setOccasion(o);
    // Both chosen on the homepage: the first step is done, go straight to filling the box
    if (f && o && GIFT_FOR.some((x) => x.key === f) && OCCASIONS.some((x) => x.key === o)) setStep(1);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const boxes: PackOption[] = giftBoxes.length ? giftBoxes.map((p) => toPackOption(p, "box")) : BUILTIN_BOXES;
  const wraps: PackOption[] = giftWraps.length ? giftWraps.map((p) => toPackOption(p, "wrap")) : BUILTIN_WRAPS;
  const box = boxes.find((b) => b.id === boxId) ?? boxes[0];
  const wrap = wraps.find((w) => w.id === wrapId) ?? wraps[0];

  // What can go in the box, for the person it's for
  // Uses the product's "Good gift for" labels (or its category's audience until they're set)
  const giftable = useMemo(() => products.filter((p) => p.in_stock && p.price > 0), [products]);
  const forThem = giftable.filter((p) => giftFits(categories, p, forWho) > 0);
  const shelves = giftShelves(categories);
  const shelfItems = (key: string): Product[] => {
    if (key === "all") return forThem;
    if (key === "picks") {
      const giftIds = new Set(shelves.filter((s) => s.key !== "accessories").flatMap((s) => s.categoryIds));
      const score = (p: Product) => (giftIds.has(p.category_id ?? "") ? 4 : 0) + (p.best_seller ? 2 : 0) + (p.is_new ? 1 : 0) - (p.sizes.length ? 3 : 0);
      return [...forThem].sort((a, b) => score(b) - score(a)).slice(0, 12);
    }
    const ids = shelves.find((s) => s.key === key)?.categoryIds ?? [];
    return giftable.filter((p) => p.category_id && ids.includes(p.category_id));
  };
  const tabs = [
    { key: "picks", label: "Nina's picks", emoji: "✨" },
    ...shelves.map((s) => ({ key: s.key, label: s.label, emoji: s.emoji })).filter((s) => s.key !== "accessories" || shelfItems("accessories").length),
    { key: "all", label: "Everything", emoji: "🛍️" },
  ];
  const visible = shelfItems(shelf);
  const viewingProduct = viewing ? products.find((p) => p.id === viewing) : undefined;

  // Picked items with their product
  const lines = picks.map((p) => ({ ...p, product: products.find((x) => x.id === p.product_id)! })).filter((l) => l.product);
  const itemCount = lines.reduce((s, l) => s + l.qty, 0);
  const itemsTotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const feePrice = giftFee?.price ?? 0;
  const feeName = giftFee?.name ?? "Gift packing & message card";
  const total = itemsTotal + box.price + wrap.price + feePrice;
  const mood = [...MOODS].reverse().find((m) => itemCount >= m.at)!;
  const artItems = lines.flatMap((l) => Array.from({ length: l.qty }, (_, i) => ({ key: `${l.product_id}-${l.size}-${l.color}-${i}`, image: imageFor(l.product, l.color), emoji: giftEmoji(categories, l.product), label: l.product.name })));

  // Free delivery nudge, counting what is already in the cart
  const cartTotal = cart.reduce((s, c) => s + (allProducts.find((p) => p.id === c.product_id)?.price ?? 0) * c.qty, 0);
  const freeLeft = settings.free_delivery_over ? settings.free_delivery_over - cartTotal - total : 0;

  const keyOf = (p: Pick) => `${p.product_id}|${p.size ?? ""}|${p.color ?? ""}`;
  const add = (p: Pick) => {
    if (itemCount >= MAX_ITEMS) return flash(`A box fits up to ${MAX_ITEMS} treats`);
    setPicks((list) => {
      const k = keyOf(p);
      return list.some((x) => keyOf(x) === k) ? list.map((x) => (keyOf(x) === k ? { ...x, qty: x.qty + 1 } : x)) : [...list, p];
    });
  };
  const change = (k: string, d: number) => setPicks((list) => list.map((x) => (keyOf(x) === k ? { ...x, qty: x.qty + d } : x)).filter((x) => x.qty > 0));
  const flash = (t: string) => {
    setNudge(t);
    setTimeout(() => setNudge(""), 2200);
  };

  const go = (n: number) => {
    if (n >= 2 && !itemCount) {
      setStep(1);
      return flash("Add at least one treat to your box first");
    }
    setStep(n);
    setViewing(null);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const finish = () => {
    if (!itemCount) return go(1);
    const id = `g${crypto.randomUUID().slice(0, 8)}`;
    addGiftBox(
      {
        id,
        for: forWho,
        occasion,
        to: to.trim(),
        from: from.trim(),
        message: message.trim(),
        hidePrices,
        boxName: box.name,
        wrapName: wrap.name,
        boxId: box.real ? box.id : null,
        wrapId: wrap.real ? wrap.id : null,
        feeId: giftFee?.id ?? null,
      },
      [
        ...picks.map((p) => ({ product_id: p.product_id, qty: p.qty, size: p.size, color: p.color })),
        ...(box.real ? [{ product_id: box.id, qty: 1 }] : []),
        ...(wrap.real ? [{ product_id: wrap.id, qty: 1 }] : []),
        ...(giftFee ? [{ product_id: giftFee.id, qty: 1 }] : []),
      ],
    );
    setAdded(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const restart = () => {
    setPicks([]);
    setTo("");
    setFrom("");
    setMessage("");
    setAdded(false);
    setStep(0);
  };

  const occ = OCCASIONS.find((o) => o.key === occasion)!;
  const who = GIFT_FOR.find((f) => f.key === forWho)!;

  if (added)
    return (
      <div className="mx-auto max-w-xl px-5 pb-16 pt-10 text-center">
        <div className="mx-auto w-[min(56vw,240px)]">
          <GiftBoxArt colour={box.colour} ribbon={wrap.colour} items={artItems} closed />
        </div>
        <p className="mt-2 text-xs font-extrabold uppercase tracking-[0.2em] text-[#b8325a]">All wrapped up</p>
        <h1 className="mt-2 font-serif text-4xl text-bark">Your gift box is in the cart 🎉</h1>
        <p className="mt-3 text-moss/75">
          {occ.emoji} {occ.label} box{to ? ` for ${to}` : ""} with {itemCount} treat{itemCount > 1 ? "s" : ""}. At checkout, pick the day it should arrive and add their address. We&apos;ll send it straight to them.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/checkout" className="btn-buy inline-flex h-13 items-center justify-center rounded-full px-8 py-4 text-sm font-extrabold">Checkout · {money(total, cur)}</Link>
          <button onClick={() => setCartOpen(true)} className="btn-nav-outline rounded-full px-6 py-4 text-sm font-bold">View cart</button>
        </div>
        <button onClick={restart} className="mt-5 text-sm font-bold text-[#b8325a] underline underline-offset-4">Build another box for someone else</button>
      </div>
    );

  return (
    <div ref={top} className="scroll-mt-28 bg-gradient-to-b from-[#fff3f6] to-white to-[420px]">
      <div className="mx-auto max-w-[1320px] px-4 pb-32 pt-6 sm:px-6 sm:pt-10 lg:pb-16">
        {/* Heading + steps */}
        <div className="text-center">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#b8325a]">Gift box studio</p>
          <h1 className="mt-1 font-serif text-[1.9rem] leading-tight text-bark sm:text-5xl">Build a box of happy</h1>
        </div>
        <ol className="mx-auto mt-5 flex max-w-2xl items-center justify-between gap-1 sm:mt-7">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-1 last:flex-none">
              <button
                type="button"
                onClick={() => go(i)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-2 text-[11px] font-bold transition sm:pr-3 sm:text-[13px] ${i === step ? "bg-white text-bark shadow ring-1 ring-[#f6c1cf]" : i < step ? "text-[#b8325a]" : "text-moss/45"}`}
                aria-current={i === step ? "step" : undefined}
              >
                <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] ${i < step ? "bg-[#b8325a] text-white" : i === step ? "bg-honey text-bark" : "bg-linen text-moss/60"}`}>{i < step ? "✓" : i + 1}</span>
                <span className={i === step ? "" : "hidden sm:inline"}>{s}</span>
              </button>
              {i < STEPS.length - 1 && <span className={`h-0.5 flex-1 rounded-full ${i < step ? "bg-[#b8325a]" : "bg-linen"}`} />}
            </li>
          ))}
        </ol>

        <div className="mt-6 grid gap-6 lg:mt-10 lg:grid-cols-[1fr_380px] lg:gap-10">
          {/* ---------- Mobile: the box, small, always in view ---------- */}
          <div className="flex items-center gap-3 rounded-2xl bg-white p-2.5 pr-4 shadow-sm ring-1 ring-[#f6c1cf] lg:hidden">
            <div className="w-24 shrink-0"><GiftBoxArt colour={box.colour} ribbon={wrap.colour} items={artItems} max={4} /></div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug text-bark">{mood.text}</p>
              <Meter n={itemCount} />
              <p className="mt-1.5 text-xs text-moss/65">{itemCount ? <>{itemCount} treat{itemCount === 1 ? "" : "s"} · <b className="text-bark">{money(total, cur)}</b></> : "You'll see the price as you go"}</p>
            </div>
          </div>

          {/* ---------- Step content ---------- */}
          <div className="min-w-0">
            {step === 0 && (
              <section className="fade-up">
                <h2 className="font-serif text-2xl text-bark sm:text-3xl">Who&apos;s the lucky one?</h2>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {GIFT_FOR.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setForWho(f.key)}
                      aria-pressed={forWho === f.key}
                      className={`flex flex-col items-center gap-2 rounded-2xl bg-white px-3 py-5 text-sm font-bold transition active:scale-95 ${forWho === f.key ? "text-[#b8325a] ring-2 ring-[#b8325a] shadow-md" : "text-bark ring-1 ring-linen hover:ring-[#f6c1cf]"}`}
                    >
                      <span className="text-4xl leading-none">{f.emoji}</span>
                      {f.label}
                    </button>
                  ))}
                </div>
                <h2 className="mt-9 font-serif text-2xl text-bark sm:text-3xl">What are we celebrating?</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {OCCASIONS.map((o) => (
                    <button
                      key={o.key}
                      type="button"
                      onClick={() => setOccasion(o.key)}
                      aria-pressed={occasion === o.key}
                      className={`rounded-full px-4 py-2.5 text-sm font-bold transition active:scale-95 ${occasion === o.key ? "bg-[#b8325a] text-white shadow" : "bg-white text-bark ring-1 ring-linen hover:ring-[#f6c1cf]"}`}
                    >
                      {o.emoji} {o.label}
                    </button>
                  ))}
                </div>
                <NextButton onClick={() => go(1)}>Start filling the box</NextButton>
              </section>
            )}

            {step === 1 && (
              <section className="fade-up">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <h2 className="font-serif text-2xl text-bark sm:text-3xl">Fill it with treats</h2>
                  <button type="button" onClick={() => go(0)} className="text-xs font-bold text-moss/60 hover:text-[#b8325a]">
                    {who.emoji} {who.label} · {occ.emoji} {occ.label} <span className="underline">change</span>
                  </button>
                </div>
                {viewingProduct ? (
                  <ItemView
                    key={viewingProduct.id}
                    product={viewingProduct}
                    cur={cur}
                    emoji={giftEmoji(categories, viewingProduct)}
                    inBox={picks.filter((x) => x.product_id === viewingProduct.id).reduce((s, x) => s + x.qty, 0)}
                    onAdd={(pk) => {
                      add(pk);
                      flash(`Added to the box 🎁`);
                      closeItem();
                    }}
                    onBack={closeItem}
                  />
                ) : (
                <>
                <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
                  {tabs.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setShelf(t.key)}
                      aria-pressed={shelf === t.key}
                      className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${shelf === t.key ? "bg-[#fff0f3] text-[#b8325a] ring-2 ring-[#b8325a]" : "bg-white text-bark ring-1 ring-linen hover:ring-[#f6c1cf]"}`}
                    >
                      {t.emoji} {t.label}
                    </button>
                  ))}
                </div>
                {visible.length === 0 ? (
                  <div className="mt-6 rounded-2xl border-2 border-dashed border-[#f6c1cf] bg-white p-8 text-center">
                    <p className="text-4xl">{tabs.find((t) => t.key === shelf)?.emoji}</p>
                    <p className="mt-2 font-serif text-xl text-bark">{loading ? "Loading…" : "Nina is picking the sweetest ones"}</p>
                    {!loading && <p className="mt-1 text-sm text-moss/65">This shelf is arriving soon. Try Nina&apos;s picks for now.</p>}
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                    {visible.map((p) => (
                      <PickCard key={p.id} product={p} cur={cur} inBox={picks.filter((x) => x.product_id === p.id).reduce((s, x) => s + x.qty, 0)} onAdd={add} onOpen={() => openItem(p.id)} emoji={giftEmoji(categories, p)} />
                    ))}
                  </div>
                )}
                </>
                )}
                <NextButton onClick={() => go(2)} disabled={!itemCount}>{itemCount ? "Choose the box & wrapping" : "Add a treat to continue"}</NextButton>
              </section>
            )}

            {step === 2 && (
              <section className="fade-up">
                <h2 className="font-serif text-2xl text-bark sm:text-3xl">Pick the box</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {boxes.map((b, i) => (
                    <PackCard key={b.id} option={b} selected={box.id === b.id} onClick={() => setBoxId(b.id)} cur={cur} badge={i === 0 ? "Nina's pick" : undefined}>
                      <div className="w-full"><GiftBoxArt colour={b.colour} ribbon={wrap.colour} items={[]} closed /></div>
                    </PackCard>
                  ))}
                </div>
                <h2 className="mt-9 font-serif text-2xl text-bark sm:text-3xl">And the wrapping</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {wraps.map((w) => (
                    <PackCard key={w.id} option={w} selected={wrap.id === w.id} onClick={() => setWrapId(w.id)} cur={cur}>
                      <div className="grid h-full w-full place-items-center rounded-xl" style={{ background: box.colour }}>
                        <Bow colour={w.colour} className="w-3/4" />
                      </div>
                    </PackCard>
                  ))}
                </div>
                <PackingNote name={feeName} price={feePrice} text={giftFee?.description} cur={cur} />
                <NextButton onClick={() => go(3)}>Write the card</NextButton>
              </section>
            )}

            {step === 3 && (
              <section className="fade-up">
                <h2 className="font-serif text-2xl text-bark sm:text-3xl">Say something sweet</h2>
                <div className="mt-4 grid gap-5 md:grid-cols-2">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-sm font-semibold text-moss">
                        To
                        <input value={to} onChange={(e) => setTo(e.target.value.slice(0, 40))} placeholder="Amaya" className="mt-1 w-full rounded-xl border border-linen bg-white px-3.5 py-3 text-base outline-none focus:border-[#b8325a]" />
                      </label>
                      <label className="block text-sm font-semibold text-moss">
                        From
                        <input value={from} onChange={(e) => setFrom(e.target.value.slice(0, 40))} placeholder="Your name" className="mt-1 w-full rounded-xl border border-linen bg-white px-3.5 py-3 text-base outline-none focus:border-[#b8325a]" />
                      </label>
                    </div>
                    <label className="block text-sm font-semibold text-moss">
                      Message
                      <textarea value={message} onChange={(e) => setMessage(e.target.value.slice(0, MSG_MAX))} rows={4} placeholder="Write it from the heart…" className="mt-1 w-full resize-none rounded-xl border border-linen bg-white px-3.5 py-3 text-base outline-none focus:border-[#b8325a]" />
                      <span className="mt-0.5 block text-right text-[11px] font-normal text-moss/50">{message.length}/{MSG_MAX}</span>
                    </label>
                    <div>
                      <p className="text-xs font-bold text-moss/60">Lost for words? Tap one:</p>
                      <div className="mt-2 flex flex-col gap-1.5">
                        {occ.notes.map((n) => (
                          <button key={n} type="button" onClick={() => setMessage(n)} className="rounded-xl bg-[#fff3f6] px-3 py-2 text-left text-sm text-bark ring-1 ring-[#f6c1cf] transition hover:bg-white">
                            “{n}”
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="flex items-center gap-2.5 text-sm text-moss">
                      <input type="checkbox" checked={hidePrices} onChange={(e) => setHidePrices(e.target.checked)} className="h-5 w-5 accent-[#b8325a]" />
                      Keep prices out of the parcel (it&apos;s a gift!)
                    </label>
                  </div>
                  {/* Live card */}
                  <div className="flex items-start justify-center md:pt-6">
                    <div className="relative w-full max-w-sm rotate-[-2deg] rounded-2xl bg-[#fffdf7] p-6 pt-8 shadow-[0_18px_40px_-20px_rgba(0,0,0,.4)] ring-1 ring-[#efe4cf]">
                      <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-white px-3 py-1 text-xl shadow ring-1 ring-[#efe4cf]">{occ.emoji}</span>
                      <p className="font-hand text-2xl text-[#b8325a]">Dear {to || "…"},</p>
                      <p className="mt-2 min-h-24 font-hand text-[1.6rem] leading-snug text-bark">{message || "Your message will appear here, just like this."}</p>
                      <p className="mt-3 text-right font-hand text-2xl text-[#b8325a]">With love, {from || "…"}</p>
                    </div>
                  </div>
                </div>
                <Breakdown items={itemsTotal} pack={box.price + wrap.price} fee={feePrice} feeName={feeName} total={total} cur={cur} />
                <button type="button" onClick={finish} className="gift-shine btn-buy mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-full text-[15px] font-extrabold transition active:scale-[0.98] sm:w-auto sm:px-10">
                  🎁 Add gift box to cart · {money(total, cur)}
                </button>
                <p className="mt-2 text-xs text-moss/60">At checkout you pick the day it should arrive and add their address. Cash on delivery is fine.</p>
                {settings.whatsapp_number && (
                  <a
                    href={specialRequestLink(settings, null)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-[#f6c1cf] transition hover:ring-[#1d9b50]"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#25d366] text-white"><WhatsAppIcon /></span>
                    <span className="min-w-0 text-sm">
                      <b className="text-bark">Want something special?</b>
                      <span className="block text-xs text-moss/65">Flowers, a cake, a name on it, a midnight surprise… chat with us on WhatsApp and we&apos;ll make it happen.</span>
                    </span>
                  </a>
                )}
              </section>
            )}
          </div>

          {/* ---------- Desktop: the box and the bill ---------- */}
          <aside className="hidden lg:block">
            <div className="sticky top-32 rounded-3xl bg-white p-6 shadow-[0_20px_50px_-30px_rgba(184,50,90,.55)] ring-1 ring-[#f6c1cf]">
              <div className="mx-auto w-52"><GiftBoxArt colour={box.colour} ribbon={wrap.colour} items={artItems} /></div>
              <p className="mt-1 text-center text-sm font-bold text-bark">{mood.text}</p>
              <div className="mx-auto mt-2 max-w-[240px]"><Meter n={itemCount} /></div>
              <Summary lines={lines} box={box} wrap={wrap} fee={{ name: feeName, price: feePrice }} cur={cur} total={total} onChange={change} keyOf={keyOf} />
              {freeLeft > 0 && itemCount > 0 && (
                <p className="mt-3 rounded-xl bg-lemon px-3 py-2 text-xs text-moss">Add <b>{money(freeLeft, cur)}</b> more for <b>free delivery</b> 🌼</p>
              )}
              {step < 3 ? (
                <button type="button" onClick={() => go(step + 1)} disabled={step >= 1 && !itemCount} className="mt-4 h-12 w-full rounded-full bg-[#b8325a] text-sm font-extrabold text-white transition hover:bg-[#9e2549] disabled:opacity-40">
                  Next: {STEPS[step + 1]} →
                </button>
              ) : (
                <button type="button" onClick={finish} className="btn-buy mt-4 h-12 w-full rounded-full text-sm font-extrabold">🎁 Add gift box to cart</button>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#f6c1cf] bg-white/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        {nudge && <p className="mb-2 rounded-lg bg-bark px-3 py-2 text-center text-xs font-semibold text-white">{nudge}</p>}
        <div className="flex items-center gap-3">
          {step > 0 && (
            <button type="button" onClick={() => go(step - 1)} className="h-12 rounded-full px-4 text-sm font-bold text-moss ring-1 ring-linen">Back</button>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-moss/60">{itemCount} treat{itemCount === 1 ? "" : "s"} in the box</p>
            <p className="font-serif text-lg leading-tight text-bark">{itemCount ? money(total, cur) : "Empty box"}</p>
          </div>
          {step < 3 ? (
            <button type="button" onClick={() => go(step + 1)} className="h-12 rounded-full bg-[#b8325a] px-5 text-sm font-extrabold text-white disabled:opacity-40" disabled={step >= 1 && !itemCount}>
              Next →
            </button>
          ) : (
            <button type="button" onClick={finish} className="btn-buy h-12 rounded-full px-5 text-sm font-extrabold">Add to cart 🎁</button>
          )}
        </div>
      </div>
      {nudge && <p className="fixed left-1/2 top-24 z-50 hidden -translate-x-1/2 rounded-full bg-bark px-5 py-2.5 text-sm font-semibold text-white shadow-xl lg:block">{nudge}</p>}
    </div>
  );
}

function Meter({ n }: { n: number }) {
  return (
    <div className="mt-1.5 flex gap-1" aria-label={`${n} of ${MAX_ITEMS} spots filled`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < n ? "bg-[#b8325a]" : "bg-[#f6d6df]"}`} />
      ))}
    </div>
  );
}

function NextButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="mt-8 hidden h-13 items-center gap-2 rounded-full bg-[#b8325a] px-8 py-4 text-sm font-extrabold text-white transition hover:bg-[#9e2549] disabled:opacity-40 lg:inline-flex">
      {children} <span aria-hidden="true">→</span>
    </button>
  );
}

/** A product on the shelf. The whole card opens it (big photos, details); quick add only when there is nothing to choose. */
function PickCard({ product, cur, inBox, onAdd, onOpen, emoji }: { product: Product; cur: string; inBox: number; onAdd: (p: Pick) => void; onOpen: () => void; emoji: string }) {
  const choose = product.sizes.length > 0 || product.colors.length > 1;
  const thumbs = colorThumbs(product);
  const [pop, setPop] = useState(0);
  return (
    <div className={`group relative flex flex-col overflow-hidden rounded-2xl bg-white transition hover:shadow-md ${inBox ? "ring-2 ring-[#b8325a]" : "ring-1 ring-linen"}`}>
      <button type="button" onClick={onOpen} className="text-left" aria-label={`See ${product.name}`}>
        <div className="relative aspect-[4/5] overflow-hidden">
          {product.images[0] ? (
            <ProductImage src={product.images[0]} alt={product.name} seed={product.id} className="transition duration-500 group-hover:scale-[1.04]" />
          ) : (
            <div className="grid h-full w-full place-items-center bg-gradient-to-br from-[#fff7f9] to-[#fde8ee] text-6xl">{emoji}</div>
          )}
          {inBox > 0 && (
            <span key={pop} className="gift-pop absolute right-2 top-2 grid h-8 min-w-8 place-items-center rounded-full bg-[#b8325a] px-2 text-xs font-extrabold text-white shadow">
              {inBox} in box
            </span>
          )}
          <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-bark shadow-sm opacity-0 transition group-hover:opacity-100 [@media(hover:none)]:opacity-100">
            🔍 See details
          </span>
        </div>
        <div className="px-3 pt-3">
          <p className="line-clamp-2 text-[13px] font-bold leading-snug text-bark sm:text-sm">{product.name}</p>
          <p className="mt-0.5 text-sm font-extrabold text-moss">{money(product.price, cur)}</p>
          {product.colors.length > 1 && (
            <div className="mt-1.5 flex items-center gap-1" aria-label={`${product.colors.length} colours`}>
              {product.colors.slice(0, 4).map((c) =>
                thumbs?.[c] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={c} src={thumbs[c]} alt="" title={c} className="h-5 w-5 rounded-full object-cover ring-1 ring-linen" />
                ) : (
                  <span key={c} title={c} className="h-5 w-5 rounded-full bg-paper ring-1 ring-linen" />
                ),
              )}
              <span className="ml-0.5 text-[11px] font-semibold text-moss/60">{product.colors.length} colours</span>
            </div>
          )}
        </div>
      </button>
      <div className="mt-auto p-3 pt-2.5">
        <button
          type="button"
          onClick={() => {
            if (choose) return onOpen();
            onAdd({ product_id: product.id, qty: 1, color: product.colors[0] || undefined });
            setPop((n) => n + 1);
          }}
          className={`flex h-10 w-full items-center justify-center gap-1 rounded-full text-[13px] font-extrabold transition active:scale-95 ${inBox ? "bg-[#fff0f3] text-[#b8325a]" : "bg-white text-[#b8325a] ring-2 ring-[#f3b6c6] hover:bg-[#b8325a] hover:text-white hover:ring-[#b8325a]"}`}
        >
          {choose ? (inBox ? "+ Add another" : "Choose & add") : inBox ? "+ Add another" : "+ Add to box"}
        </button>
      </div>
    </div>
  );
}

/** "Going inside" a product without leaving the builder: big photos, colours, sizes and details. */
function ItemView({ product, cur, emoji, inBox, onAdd, onBack }: { product: Product; cur: string; emoji: string; inBox: number; onAdd: (p: Pick) => void; onBack: () => void }) {
  const [color, setColor] = useState(product.colors[0] ?? "");
  const [size, setSize] = useState(product.sizes.length === 1 ? product.sizes[0] : "");
  const [shot, setShot] = useState(0);
  const [needSize, setNeedSize] = useState(false);
  const gallery = galleryFor(product, color);
  const photo = gallery[Math.min(shot, gallery.length - 1)];
  const thumbs = colorThumbs(product);
  const details = (product.details ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf(":");
      return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ["", l];
    });
  const put = () => {
    if (product.sizes.length && !size) return setNeedSize(true);
    onAdd({ product_id: product.id, qty: 1, size: size || undefined, color: color || undefined });
  };
  const chip = (on: boolean) => `flex items-center gap-1.5 rounded-full text-sm font-semibold transition active:scale-95 ${on ? "bg-[#fff0f3] text-[#b8325a] ring-2 ring-[#b8325a]" : "bg-white text-moss ring-1 ring-linen hover:ring-[#f3b6c6]"}`;

  return (
    <div id="gift-item" className="fade-up mt-4">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-bark ring-1 ring-linen hover:ring-[#f3b6c6]">
        ← Back to all treats
      </button>
      <div className="mt-4 grid gap-5 md:grid-cols-[1.05fr_1fr] md:gap-8">
        <div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-white ring-1 ring-linen">
            {photo ? (
              <ProductImage key={photo} src={photo} alt={color ? `${product.name}, ${color}` : product.name} seed={product.id} className="fade-in" />
            ) : (
              <div className="grid h-full w-full place-items-center bg-gradient-to-br from-[#fff7f9] to-[#fde8ee] text-8xl">{emoji}</div>
            )}
            {inBox > 0 && <span className="absolute right-3 top-3 rounded-full bg-[#b8325a] px-3 py-1.5 text-xs font-extrabold text-white shadow">{inBox} already in the box</span>}
          </div>
          {gallery.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {gallery.map((u, i) => (
                <button key={u} type="button" onClick={() => setShot(i)} className={`h-20 w-16 shrink-0 overflow-hidden rounded-xl transition ${i === shot ? "ring-2 ring-[#b8325a]" : "opacity-70 ring-1 ring-linen hover:opacity-100"}`} aria-label={`Photo ${i + 1}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="font-serif text-2xl leading-tight text-bark sm:text-3xl">{product.name}</h3>
          <p className="mt-2 text-xl font-extrabold text-bark">{money(product.price, cur)}</p>

          {product.colors.length > 0 && (
            <div className="mt-5">
              <p className="text-sm font-semibold text-moss">Colour: <span className="font-normal text-moss/70">{color}</span></p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button key={c} type="button" onClick={() => { setColor(c); setShot(0); }} aria-pressed={color === c} className={`${chip(color === c)} ${thumbs?.[c] ? "py-1 pl-1 pr-3.5" : "px-4 py-2"}`}>
                    {thumbs?.[c] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumbs[c]} alt="" className="h-8 w-8 rounded-full object-cover" />
                    )}
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.sizes.length > 0 && (
            <div className="mt-5">
              <p className={`text-sm font-semibold ${needSize && !size ? "text-sale" : "text-moss"}`}>{needSize && !size ? "Please pick a size" : "Size"}{size && <span className="font-normal text-moss/70">: {size}</span>}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button key={s} type="button" onClick={() => setSize(s)} aria-pressed={size === s} className={`${chip(size === s)} min-w-12 justify-center px-4 py-2`}>{s}</button>
                ))}
              </div>
            </div>
          )}

          <button type="button" onClick={put} className="mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#b8325a] py-4 text-[15px] font-extrabold text-white shadow-[0_10px_22px_-12px_rgba(184,50,90,.8)] transition hover:bg-[#9e2549] active:scale-[0.98]">
            🎁 {inBox ? "Add another to the box" : "Put it in the box"}
          </button>
          <a href={`/product/${product.slug}`} target="_blank" rel="noopener" className="mt-3 block text-center text-xs font-semibold text-moss/60 underline underline-offset-4 hover:text-[#b8325a]">
            Open the full product page ↗
          </a>

          {product.description && <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-moss/80">{product.description}</p>}
          {details.length > 0 && (
            <dl className="mt-4 divide-y divide-linen rounded-2xl bg-white text-sm ring-1 ring-linen">
              {details.map(([k, v], i) => (
                <div key={i} className="flex gap-3 px-4 py-2.5">
                  {k && <dt className="w-28 shrink-0 font-semibold text-bark">{k}</dt>}
                  <dd className="text-moss/80">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}

function PackCard({ option, selected, onClick, cur, badge, children }: { option: PackOption; selected: boolean; onClick: () => void; cur: string; badge?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`relative flex items-center gap-4 rounded-2xl bg-white p-3 text-left transition active:scale-[0.98] ${selected ? "ring-2 ring-[#b8325a] shadow-md" : "ring-1 ring-linen hover:ring-[#f6c1cf]"}`}
    >
      <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#fff7f9]">
        {option.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={option.image} alt="" className="h-full w-full object-cover" />
        ) : (
          children
        )}
      </div>
      <div className="min-w-0 flex-1">
        {badge && <span className="mb-1 inline-block rounded-full bg-honey px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-bark">{badge}</span>}
        <p className="font-bold leading-tight text-bark">{option.name}</p>
        {option.description && <p className="mt-0.5 line-clamp-2 text-xs text-moss/65">{option.description}</p>}
        <p className="mt-1 text-sm font-extrabold text-[#b8325a]">{option.price ? `+ ${money(option.price, cur)}` : "Included"}</p>
      </div>
      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs ${selected ? "bg-[#b8325a] text-white" : "ring-2 ring-linen"}`}>{selected ? "✓" : ""}</span>
    </button>
  );
}

function Summary({
  lines,
  box,
  wrap,
  fee,
  cur,
  total,
  onChange,
  keyOf,
}: {
  fee: { name: string; price: number };
  lines: (Pick & { product: Product })[];
  box: PackOption;
  wrap: PackOption;
  cur: string;
  total: number;
  onChange: (k: string, d: number) => void;
  keyOf: (p: Pick) => string;
}) {
  return (
    <div className="mt-5 border-t border-dashed border-[#f6c1cf] pt-4 text-sm">
      {lines.length === 0 && <p className="text-center text-xs text-moss/55">Nothing inside yet</p>}
      <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
        {lines.map((l) => (
          <li key={keyOf(l)} className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-moss">
              {l.product.name}
              {(l.size || (l.product.colors.length > 1 && l.color)) && <span className="text-moss/50"> · {[l.size, l.product.colors.length > 1 ? l.color : ""].filter(Boolean).join(", ")}</span>}
            </span>
            <span className="flex items-center rounded-full ring-1 ring-linen">
              <button type="button" onClick={() => onChange(keyOf(l), -1)} className="h-7 w-7 text-moss" aria-label={`One less ${l.product.name}`}>−</button>
              <span className="w-4 text-center text-xs font-bold">{l.qty}</span>
              <button type="button" onClick={() => onChange(keyOf(l), 1)} className="h-7 w-7 text-moss" aria-label={`One more ${l.product.name}`}>+</button>
            </span>
            <span className="w-20 text-right font-semibold text-bark">{money(l.product.price * l.qty, cur)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 space-y-1 text-moss/75">
        <p className="flex justify-between"><span>{box.name}</span><span>{box.price ? money(box.price, cur) : "Included"}</span></p>
        <p className="flex justify-between"><span>{wrap.name}</span><span>{wrap.price ? money(wrap.price, cur) : "Included"}</span></p>
        <p className="flex justify-between"><span>{fee.price ? fee.name : "Packing & message card"}</span><span>{fee.price ? money(fee.price, cur) : "On us 💛"}</span></p>
      </div>
      <p className="mt-3 flex justify-between border-t border-linen pt-3 font-serif text-xl text-bark"><span>Total</span><span>{money(total, cur)}</span></p>
    </div>
  );
}

/** The gift packing charge, said kindly: what they get for it, not just a fee. */
function PackingNote({ name, price, text, cur }: { name: string; price: number; text?: string | null; cur: string }) {
  return (
    <div className="mt-8 flex items-start gap-3 rounded-2xl bg-[#fff3f6] p-4 ring-1 ring-[#f6c1cf]">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-2xl shadow-sm">💝</span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-bark">
          {price ? name : "Packed with love, on us"}
          {price > 0 && <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-[#b8325a] ring-1 ring-[#f6c1cf]">{money(price, cur)}</span>}
        </p>
        <p className="mt-0.5 text-sm text-moss/75">{text || "We pack every box by hand with tissue paper and a ribbon, and write your message on a card, so it's ready to give the moment it arrives."}</p>
      </div>
    </div>
  );
}

function Breakdown({ items, pack, fee, feeName, total, cur }: { items: number; pack: number; fee: number; feeName: string; total: number; cur: string }) {
  const row = "flex justify-between gap-3";
  return (
    <div className="mt-8 max-w-md space-y-1.5 rounded-2xl bg-white p-4 text-sm text-moss ring-1 ring-linen">
      <p className={row}><span>Your treats</span><span>{money(items, cur)}</span></p>
      <p className={row}><span>Box & wrapping</span><span>{pack ? money(pack, cur) : "Included"}</span></p>
      <p className={row}><span>{fee ? feeName : "Packing & message card"}</span><span>{fee ? money(fee, cur) : "On us 💛"}</span></p>
      <p className={`${row} border-t border-linen pt-2 font-serif text-lg text-bark`}><span>Gift box total</span><span>{money(total, cur)}</span></p>
    </div>
  );
}
