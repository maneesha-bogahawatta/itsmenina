"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { RECENT_EVENT, addRecent, clearRecent, getRecent, highlight, popularTerms, removeRecent, searchProducts, stem, understand, understoodLabel } from "@/lib/search";
import type { Product } from "@/lib/types";
import { ProductImage } from "../ProductImage";
import { ChevronIcon, SearchIcon } from "../Icons";
import { RotatingHint } from "./SearchTrigger";
import { trackEvent } from "@/lib/analytics";

type Item = { kind: "term" | "cat" | "product"; key: string; label: string; href: string };

function Marked({ text, q }: { text: string; q: string }) {
  return (
    <>
      {highlight(text, q).map((p, i) =>
        p.hit ? (
          <mark key={i} className="rounded-sm bg-honey/35 text-bark">{p.t}</mark>
        ) : (
          <span key={i}>{p.t}</span>
        ),
      )}
    </>
  );
}

function ClockIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}
function TrendIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </svg>
  );
}

export default function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { products, categories, settings } = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [shown, setShown] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const cur = settings.currency ?? "Rs.";

  // open / close animation, scroll lock, focus
  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShown(false);
      return;
    }
    const back = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => setShown(true));
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    const sw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (sw > 0) document.body.style.paddingRight = `${sw}px`;
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
      back?.focus?.({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    const load = () => setRecent(getRecent());
    load();
    window.addEventListener(RECENT_EVENT, load);
    return () => window.removeEventListener(RECENT_EVENT, load);
  }, []);

  const live = useMemo(() => products.filter((p) => p.is_published !== false), [products]);
  const popular = useMemo(() => popularTerms(live, categories, 8), [live, categories]);
  const trending = useMemo(() => {
    const pick = live.filter((p) => p.best_seller || p.featured);
    return (pick.length >= 4 ? pick : [...pick, ...live.filter((p) => !pick.includes(p))]).slice(0, 6);
  }, [live]);

  const term = dq.trim();
  const typing = term.length >= 2;
  const all = useMemo(() => {
    if (!typing) return [] as Product[];
    return searchProducts(live, term, categories);
  }, [live, term, typing, categories]);
  // "gift for men" → "Gifts for him", with a shortcut into the gift box builder
  const giftHint = useMemo(() => {
    if (!typing) return null;
    const u = understand(term);
    const label = understoodLabel(u);
    if (!label) return null;
    const p = new URLSearchParams();
    if (u.who) p.set("for", u.who);
    if (u.occasion) p.set("occasion", u.occasion);
    return { label, gift: u.gift, href: `/gift-box${p.size ? `?${p}` : ""}`, who: u.who };
  }, [term, typing]);
  const hits = all.slice(0, 8);
  const catHits = useMemo(
    () => {
      if (!typing) return [];
      // whole words, so "men" finds "Men & Boys" and not "Women's Clothing"
      const want = term.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem);
      return categories
        .filter((c) => {
          const have = c.name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem);
          return want.every((w) => have.some((h) => h.startsWith(w)));
        })
        .slice(0, 4);
    },
    [categories, term, typing],
  );
  // word completions ("ear" → earrings, pearl) from the words the shop actually uses
  const terms = useMemo(() => {
    if (!typing) return [];
    const words = term.toLowerCase().split(/\s+/).filter(Boolean);
    const last = words[words.length - 1];
    const head = words.slice(0, -1).join(" ");
    const vocab = new Map<string, number>();
    for (const p of live)
      for (const w of [p.name, p.collab_brand ?? "", ...p.colors, ...(p.tags ?? [])].join(" ").toLowerCase().split(/[^a-z0-9'&-]+/))
        if (w.length >= 3) vocab.set(w, (vocab.get(w) ?? 0) + 1);
    return [...vocab.entries()]
      .filter(([w]) => w.includes(last) && w !== last)
      .sort((a, b) => Number(b[0].startsWith(last)) - Number(a[0].startsWith(last)) || b[1] - a[1])
      .slice(0, 4)
      .map(([w]) => (head ? `${head} ${w}` : w))
      .filter((t) => searchProducts(live, t, categories).length > 0);
  }, [live, term, typing, categories]);

  // one list for ↑ ↓ Enter
  const items: Item[] = useMemo(() => {
    if (!typing) return [];
    return [
      ...terms.map((t) => ({ kind: "term" as const, key: `t-${t}`, label: t, href: `/shop?q=${encodeURIComponent(t)}` })),
      ...catHits.map((c) => ({ kind: "cat" as const, key: `c-${c.id}`, label: c.name, href: `/shop?category=${c.slug}` })),
      ...hits.map((p) => ({ kind: "product" as const, key: `p-${p.id}`, label: p.name, href: `/product/${p.slug}` })),
    ];
  }, [typing, terms, catHits, hits]);
  const idx = (key: string) => items.findIndex((x) => x.key === key);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActive(-1);
  }, [term]);

  // What people search for (and whether we had it) is counted once they finish: on closing or picking a result.
  const flush = () => {
    const t = q.trim();
    if (t.length >= 2) trackEvent("search", { term: t, results: searchProducts(live, t, categories).length });
  };
  const close = () => {
    flush();
    onClose();
    setTimeout(() => setQ(""), 300);
  };
  const go = (href: string, remember?: string) => {
    if (remember) addRecent(remember);
    router.push(href);
    close();
  };
  const submit = (text = q) => {
    const t = text.trim();
    if (!t) return;
    go(`/shop?q=${encodeURIComponent(t)}`, t);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      if (q) {
        flush();
        setQ("");
      } else close();
    } else if (e.key === "ArrowDown" && items.length) {
      e.preventDefault();
      setActive((a) => (a + 1) % items.length);
    } else if (e.key === "ArrowUp" && items.length) {
      e.preventDefault();
      setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const it = items[active];
      if (it?.kind === "product") trackEvent("search_click", { term: q, productId: it.key.slice(2) });
      if (it) go(it.href, it.kind === "product" ? q.trim() : it.label);
      else submit();
    }
  };

  const activeId = active >= 0 && items[active] ? `sr-${items[active].key}` : undefined;
  const pop = (i: number) => ({ "--i": i }) as React.CSSProperties;

  const chip =
    "search-pop group inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[13.5px] font-semibold text-bark ring-1 ring-linen transition duration-200 hover:-translate-y-0.5 hover:bg-lemon hover:ring-honey hover:shadow-[0_8px_18px_-12px_rgba(244,180,0,0.9)] active:translate-y-0 active:scale-95";

  const productCard = (p: Product, i: number, mark = "") => {
    const k = `p-${p.id}`;
    const on = items[active]?.key === k;
    const sale = p.compare_at_price && p.compare_at_price > p.price;
    return (
      <Link
        key={p.id}
        id={`sr-${k}`}
        role={mark ? "option" : undefined}
        aria-selected={mark ? on : undefined}
        href={`/product/${p.slug}`}
        onClick={() => {
          if (mark) {
            addRecent(mark);
            trackEvent("search_click", { term: mark, productId: p.id });
          }
          close();
        }}
        onMouseEnter={() => mark && setActive(idx(k))}
        style={pop(i)}
        className={`search-pop group flex gap-3 rounded-2xl p-2 transition duration-200 sm:flex-col sm:gap-2 ${on ? "bg-lemon ring-2 ring-honey" : "hover:bg-paper"}`}
      >
        <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-paper sm:aspect-[4/5] sm:h-auto sm:w-full lg:aspect-square">
          <div className="h-full w-full transition-transform duration-500 group-hover:scale-105">
            <ProductImage src={p.images[0]} alt={p.name} seed={p.id} className="[&_span]:hidden [&_svg]:h-8 [&_svg]:w-8" />
          </div>
          {sale ? (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-sale px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">Sale</span>
          ) : p.is_new ? (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-honey px-2 py-0.5 text-[10px] font-extrabold uppercase text-bark">New</span>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center sm:justify-start">
          <span className="line-clamp-2 text-[14px] font-semibold leading-snug text-bark">{mark ? <Marked text={p.name} q={mark} /> : p.name}</span>
          <span className="mt-1 flex items-baseline gap-1.5 text-[13.5px]">
            <span className={`font-bold ${sale ? "text-sale" : "text-moss"}`}>{money(p.price, cur)}</span>
            {sale && <s className="text-xs text-moss/45">{money(p.compare_at_price!, cur)}</s>}
          </span>
        </div>
      </Link>
    );
  };

  const heading = "mb-3 flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.12em] text-moss/55";

  return (
    <div className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none invisible"}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-bark/45 backdrop-blur-[3px] transition-opacity duration-300 ${shown ? "opacity-100" : "opacity-0"}`} onClick={close} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className={`absolute inset-x-0 top-0 flex h-[100dvh] flex-col bg-cream shadow-2xl transition-[transform,opacity] duration-300 ease-out lg:h-auto lg:max-h-[86vh] lg:rounded-b-[28px] ${shown ? "translate-y-0 opacity-100" : "-translate-y-6 opacity-0"}`}
      >
        {/* input row */}
        <div className="border-b border-linen">
          <div className="mx-auto flex max-w-[1100px] items-center gap-2 px-3 py-3 sm:px-6 lg:gap-4 lg:py-5">
            <button onClick={close} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-bark transition hover:bg-paper active:scale-90 lg:hidden" aria-label="Close search">
              <ChevronIcon dir="left" className="h-6 w-6" />
            </button>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
              className="relative flex-1"
            >
              <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gold lg:left-5 lg:h-6 lg:w-6" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKey}
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                spellCheck={false}
                role="combobox"
                aria-expanded={typing}
                aria-controls="search-results"
                aria-activedescendant={activeId}
                aria-label="Search for products, categories and brands"
                className="h-12 w-full rounded-full bg-paper pl-12 pr-12 text-[16px] font-semibold text-bark outline-none ring-2 ring-transparent transition focus:bg-white focus:ring-honey lg:h-16 lg:pl-14 lg:text-[19px] [&::-webkit-search-cancel-button]:hidden"
              />
              {!q && (
                <span className="pointer-events-none absolute inset-y-0 left-12 right-12 flex items-center text-[16px] text-moss/50 lg:left-14 lg:text-[19px]">
                  <RotatingHint prefix="Try" />
                </span>
              )}
              {q && (
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    inputRef.current?.focus();
                  }}
                  className="absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-linen/70 text-moss transition hover:rotate-90 hover:bg-linen active:scale-90 lg:right-4"
                  aria-label="Clear search"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              )}
            </form>
            <button onClick={close} className="hidden shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold text-moss transition hover:bg-paper active:scale-95 lg:flex" aria-label="Close search">
              <kbd className="rounded-md bg-paper px-1.5 py-0.5 text-[11px] text-moss/60 ring-1 ring-linen">Esc</kbd>
              Close
            </button>
          </div>
        </div>

        {/* results */}
        <div id="search-results" role="listbox" aria-label="Search suggestions" className="flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-[1100px] px-4 py-5 sm:px-6 lg:py-7">
            {!typing ? (
              <div className="grid gap-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:gap-x-10">
                <div className="space-y-7">
                  {recent.length > 0 && (
                    <section>
                      <div className="flex items-center justify-between">
                        <h3 className={heading}><ClockIcon /> Recent searches</h3>
                        <button onClick={clearRecent} className="mb-3 text-xs font-bold text-olive hover:underline">Clear all</button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {recent.map((r, i) => (
                          <span key={r} style={pop(i)} className={`${chip} pr-1.5`}>
                            <button onClick={() => go(`/shop?q=${encodeURIComponent(r)}`, r)} className="flex items-center gap-1.5">
                              <ClockIcon className="h-3.5 w-3.5 text-moss/45" />
                              {r}
                            </button>
                            <button onClick={() => removeRecent(r)} aria-label={`Remove ${r}`} className="grid h-6 w-6 place-items-center rounded-full text-moss/40 transition hover:bg-white hover:text-sale">
                              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                            </button>
                          </span>
                        ))}
                      </div>
                    </section>
                  )}
                  {popular.length > 0 && (
                    <section>
                      <h3 className={heading}><TrendIcon className="h-4 w-4 text-sale" /> Popular searches</h3>
                      <div className="flex flex-wrap gap-2">
                        {popular.map((t, i) => (
                          <button key={t} onClick={() => go(`/shop?q=${encodeURIComponent(t)}`, t)} style={pop(i + 2)} className={chip}>
                            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-paper px-1 text-[10.5px] font-extrabold text-moss/60 transition group-hover:bg-honey group-hover:text-bark">{i + 1}</span>
                            {t}
                          </button>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
                {trending.length > 0 && (
                  <section className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
                    <h3 className={heading}><span className="text-base">🔥</span> Trending right now</h3>
                    <div className="grid gap-1 sm:grid-cols-3 sm:gap-2">{trending.map((p, i) => productCard(p, i + 3))}</div>
                  </section>
                )}
                <section className="self-start rounded-2xl bg-lemon/70 p-4 ring-1 ring-honey/40">
                  <p className="text-[14px] font-semibold text-bark">Looking for something special? 💭</p>
                  <p className="mt-1 text-[13px] text-moss/75">Tell Nina what you want and we&apos;ll try to find it for you.</p>
                  <Link href="/suggestions" onClick={close} className="mt-3 inline-flex items-center gap-1 rounded-full bg-honey px-4 py-2 text-[13px] font-bold text-bark transition hover:-translate-y-0.5 hover:shadow-md active:scale-95">
                    Ask us to find it <ChevronIcon dir="right" className="h-4 w-4" />
                  </Link>
                </section>
              </div>
            ) : items.length > 0 ? (
              <div className="grid gap-7 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-10">
                <div className="space-y-6">
                  {terms.length > 0 && (
                    <section>
                      <h3 className={heading}>Suggestions</h3>
                      <ul>
                        {terms.map((t, i) => {
                          const k = `t-${t}`;
                          const on = items[active]?.key === k;
                          return (
                            <li key={k} style={pop(i)} className="search-pop">
                              <button
                                id={`sr-${k}`}
                                role="option"
                                aria-selected={on}
                                onMouseEnter={() => setActive(idx(k))}
                                onClick={() => go(`/shop?q=${encodeURIComponent(t)}`, t)}
                                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] text-moss transition ${on ? "bg-lemon" : "hover:bg-paper"}`}
                              >
                                <SearchIcon className="h-4 w-4 shrink-0 text-moss/40" />
                                <span className="min-w-0 flex-1 truncate"><Marked text={t} q={term} /></span>
                                <ChevronIcon dir="right" className={`h-4 w-4 shrink-0 text-moss/40 transition ${on ? "translate-x-0.5 text-bark" : ""}`} />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  )}
                  {catHits.length > 0 && (
                    <section>
                      <h3 className={heading}>Categories</h3>
                      <div className="flex flex-wrap gap-2">
                        {catHits.map((c, i) => {
                          const k = `c-${c.id}`;
                          const on = items[active]?.key === k;
                          return (
                            <Link
                              key={c.id}
                              id={`sr-${k}`}
                              role="option"
                              aria-selected={on}
                              href={`/shop?category=${c.slug}`}
                              onMouseEnter={() => setActive(idx(k))}
                              onClick={() => {
                                addRecent(c.name);
                                close();
                              }}
                              style={pop(i + terms.length)}
                              className={`${chip} ${on ? "bg-lemon ring-honey" : ""}`}
                            >
                              <span><Marked text={c.name} q={term} /></span>
                            </Link>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>
                {hits.length > 0 && (
                  <section>
                    <h3 className={heading}>Products <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] tracking-normal text-moss/70">{all.length}</span></h3>
                    {giftHint && (
                      <div className="search-pop mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fdecef] px-4 py-2.5 ring-1 ring-[#f6c1cf]">
                        <p className="text-[13.5px] font-semibold text-bark">🎁 Showing {giftHint.label.charAt(0).toLowerCase() + giftHint.label.slice(1)}</p>
                        {giftHint.gift && (
                          <Link href={giftHint.href} onClick={() => { addRecent(term); close(); }} className="inline-flex items-center gap-1 text-[13px] font-bold text-[#b8325a] hover:underline">
                            Build a gift box{giftHint.who && giftHint.who !== "anyone" ? ` for ${giftHint.who === "kid" ? "a little one" : giftHint.who}` : ""} <ChevronIcon dir="right" className="h-4 w-4" />
                          </Link>
                        )}
                      </div>
                    )}
                    <div className="grid gap-1 sm:grid-cols-3 sm:gap-2 lg:grid-cols-4">{hits.map((p, i) => productCard(p, i, term))}</div>
                    <button onClick={() => submit(term)} className="btn-nav mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[14px] font-bold transition active:scale-[0.98]">
                      See all {all.length} result{all.length === 1 ? "" : "s"} for “{term}”
                      <ChevronIcon dir="right" className="h-4 w-4" />
                    </button>
                  </section>
                )}
              </div>
            ) : (
              <div className="search-pop mx-auto max-w-md py-8 text-center">
                <div className="text-5xl">🌼</div>
                <p className="mt-3 text-lg font-bold text-bark">No matches for “{term}” yet</p>
                <p className="mt-1 text-[14px] text-moss/70">Check the spelling, try a simpler word, or let us hunt it down for you.</p>
                {popular.length > 0 && (
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {popular.slice(0, 5).map((t, i) => (
                      <button key={t} onClick={() => go(`/shop?q=${encodeURIComponent(t)}`, t)} style={pop(i)} className={chip}>{t}</button>
                    ))}
                  </div>
                )}
                <Link href="/suggestions" onClick={close} className="mt-6 inline-flex items-center gap-1 rounded-full bg-honey px-5 py-2.5 text-[14px] font-bold text-bark transition hover:-translate-y-0.5 hover:shadow-md active:scale-95">
                  Ask Nina to find it <ChevronIcon dir="right" className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="hidden border-t border-linen py-2.5 text-center text-[11.5px] text-moss/50 lg:block">
          <kbd className="rounded bg-paper px-1 ring-1 ring-linen">↑</kbd> <kbd className="rounded bg-paper px-1 ring-1 ring-linen">↓</kbd> to move · <kbd className="rounded bg-paper px-1 ring-1 ring-linen">Enter</kbd> to open · <kbd className="rounded bg-paper px-1 ring-1 ring-linen">Esc</kbd> to close
        </div>
      </div>
    </div>
  );
}
