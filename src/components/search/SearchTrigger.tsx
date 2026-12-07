"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { popularTerms } from "@/lib/search";
import { SearchIcon } from "../Icons";

const FALLBACK = ["dresses", "earrings", "handbags", "kids' frocks", "gift ideas"];

/** Short, real hints taken from the shop's own busiest categories. */
export function useSearchHints() {
  const { products, categories } = useStore();
  return useMemo(() => {
    const t = popularTerms(products, categories, 6).map((x) => x.toLowerCase());
    return t.length >= 3 ? t : FALLBACK;
  }, [products, categories]);
}

/** "Search for “earrings”" where the word in quotes slides up and changes every few seconds. */
export function RotatingHint({ prefix = "Search", className = "", paused = false }: { prefix?: string; className?: string; paused?: boolean }) {
  const hints = useSearchHints();
  const [i, setI] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (still || paused) return;
    const t = setInterval(() => setI((n) => n + 1), 2800);
    return () => clearInterval(t);
  }, [still, paused]);

  const word = hints[i % hints.length];
  return (
    <span className={`flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap ${className}`} aria-hidden="true">
      <span className="shrink-0">{prefix}</span>
      <span className="relative min-w-0 overflow-hidden">
        <span key={word + i} className="hint-in block truncate font-semibold text-bark">“{word}”</span>
      </span>
    </span>
  );
}

/** Warm the overlay's code the moment someone shows interest, so it opens instantly. */
export const preloadSearch = () => {
  void import("./SearchOverlay");
};

/** Desktop pill in the header. */
export function SearchPill({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      onPointerEnter={preloadSearch}
      onFocus={preloadSearch}
      aria-label="Search the shop"
      aria-haspopup="dialog"
      className="search-pill group relative flex h-[50px] w-full min-w-0 items-center gap-3 rounded-full bg-paper pl-5 pr-1.5 text-left text-[14.5px] text-moss/60 ring-1 ring-linen transition-[background-color,box-shadow] duration-200 hover:bg-white hover:shadow-[0_12px_30px_-16px_rgba(30,42,68,0.6)] hover:ring-2 hover:ring-honey focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold active:scale-[0.99]"
    >
      <SearchIcon className="h-5 w-5 shrink-0 text-moss/45 transition-colors group-hover:text-gold" />
      <RotatingHint className="flex-1" prefix="Search for" />
      <kbd className="hidden shrink-0 rounded-md bg-white px-2 py-0.5 font-sans text-[11px] font-bold text-moss/45 ring-1 ring-linen xl:block" title="Press / to search">/</kbd>
      <span className="fab-shine flex h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-gold px-4 text-[13px] font-bold text-white shadow-[0_6px_14px_-6px_rgba(30,42,68,0.8)] transition-colors duration-200 group-hover:bg-honey group-hover:text-bark" style={{ "--sd": "3s" } as React.CSSProperties}>
        <SearchIcon className="search-glass relative z-[2] h-[17px] w-[17px]" />
        <span className="relative z-[2]">Search</span>
      </span>
    </button>
  );
}

/** Full-width bar under the header on phones and tablets. */
export function SearchBar({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      onTouchStart={preloadSearch}
      onPointerEnter={preloadSearch}
      aria-label="Search the shop"
      aria-haspopup="dialog"
      className="search-pill group flex h-11 w-full items-center gap-2.5 rounded-full bg-paper pl-1 pr-4 text-left text-[14px] text-moss/70 ring-1 ring-linen transition active:scale-[0.985] active:bg-white active:ring-2 active:ring-honey"
    >
      <span className="fab-shine grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold text-white" style={{ "--sd": "2s" } as React.CSSProperties}>
        <SearchIcon className="search-glass relative z-[2] h-[18px] w-[18px]" />
      </span>
      <RotatingHint className="flex-1" />
    </button>
  );
}
