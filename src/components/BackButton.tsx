"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DEPARTMENTS, useStore } from "@/lib/store";

/* ---------------------------------------------------------------------------
   A small in-tab trail of the pages visited on this site, so the back button
   knows (a) whether going back stays inside the shop and (b) where it leads.
   It follows the browser's own history: pushState adds, replaceState swaps
   the last entry (filters on /shop use replace), popstate moves back/forward.
--------------------------------------------------------------------------- */
const KEY = "itsmenina:trail";
const EVENT = "itsmenina:trail";
const here = () => location.pathname + location.search;
const read = (): string[] => {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const write = (t: string[]) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(t.slice(-40)));
  } catch {
    /* ignore */
  }
  queueMicrotask(() => window.dispatchEvent(new Event(EVENT)));
};

let installed = false;
export function installTrail() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  const kept = read();
  // A fresh visit (typed URL, link from Google/Instagram…) starts a new trail; a reload or browser back/forward keeps it.
  write(nav && nav.type !== "navigate" && kept[kept.length - 1] === here() ? kept : [here()]);

  const { pushState, replaceState } = history;
  history.pushState = function (...args: Parameters<History["pushState"]>) {
    const before = here();
    pushState.apply(this, args);
    if (here() !== before) {
      write([...read(), here()]);
      // A new page (link, menu, search) always opens at the top so its heading is in view.
      // Filters use replaceState and the browser's back/forward use popstate, so those keep their place.
      if (!location.hash) {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
      }
    }
  };
  history.replaceState = function (...args: Parameters<History["replaceState"]>) {
    replaceState.apply(this, args);
    const t = read();
    if (t.length) t[t.length - 1] = here();
    else t.push(here());
    write(t);
  };
  window.addEventListener("popstate", () => {
    const t = read();
    if (t.length >= 2 && t[t.length - 2] === here()) t.pop();
    else if (t[t.length - 1] !== here()) t.push(here());
    write(t);
  });
}

function useTrail() {
  const [trail, setTrail] = useState<string[]>([]);
  useEffect(() => {
    installTrail();
    const sync = () => setTrail(read());
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return trail;
}

const STATIC: Record<string, string> = {
  "/": "Home",
  "/new-arrivals": "New arrivals",
  "/offers": "Offers",
  "/collabs": "Collabs",
  "/suggestions": "Suggestions",
  "/story": "Nina's story",
  "/favourites": "Wishlist",
  "/account": "My account",
  "/track-order": "Track order",
  "/checkout": "Checkout",
  "/contact": "Contact",
  "/how-to-order": "How to order",
  "/shop": "Shop",
};

function useLabels() {
  const { products, categories, pages } = useStore();
  const label = (url: string) => {
    const [path, qs = ""] = url.split("?");
    const p = new URLSearchParams(qs);
    if (path === "/shop") {
      if (p.get("q")) return `“${p.get("q")}”`;
      const cat = categories.find((c) => c.slug === p.get("category"));
      if (cat) return cat.name;
      const dept = DEPARTMENTS.find((d) => d.key === p.get("for"));
      if (dept) return dept.label;
    }
    if (path.startsWith("/product/")) {
      const pr = products.find((x) => x.slug === decodeURIComponent(path.slice(9)));
      if (pr) return pr.name;
    }
    if (path.startsWith("/info/")) {
      const pg = pages.find((x) => x.slug === path.slice(6));
      if (pg) return pg.title;
    }
    return STATIC[path] ?? "previous page";
  };
  /** Where "back" should go when there is no earlier page on this site. */
  const parent = (url: string) => {
    const [path, qs = ""] = url.split("?");
    if (path.startsWith("/product/")) {
      const pr = products.find((x) => x.slug === decodeURIComponent(path.slice(9)));
      const cat = categories.find((c) => c.id === pr?.category_id);
      return cat ? `/shop?category=${cat.slug}` : "/shop";
    }
    if (path === "/shop") {
      const cat = categories.find((c) => c.slug === new URLSearchParams(qs).get("category"));
      if (cat && cat.audience !== "everyone") return `/shop?for=${cat.audience}`;
    }
    return "/";
  };
  return { label, parent };
}

function ArrowIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5.5" />
      <path d="M11 6l-6 6 6 6" />
    </svg>
  );
}

/** Round back button. Hidden on the home page. Uses the browser's back when the last page was on this site, otherwise goes to the nearest sensible page. */
export function BackButton({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const trail = useTrail();
  const { label, parent } = useLabels();
  const [fly, setFly] = useState(0);
  const [tip, setTip] = useState(false);
  const tipTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // hide a long-press bubble left over from the previous page
  useEffect(() => {
    if (pathname === "/") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTip(false);
    clearTimeout(tipTimer.current);
  }, [pathname]);

  if (pathname === "/") return null;

  const current = trail[trail.length - 1] ?? pathname;
  const prev = trail.length >= 2 ? trail[trail.length - 2] : null;
  const target = prev ?? parent(current);
  const name = label(target);

  const onClick = () => {
    setFly((n) => n + 1);
    if (prev) router.back();
    else router.push(target);
  };
  const longPress = () => {
    clearTimeout(tipTimer.current);
    setTip(true);
    tipTimer.current = setTimeout(() => setTip(false), 1800);
  };

  return (
    <span className={`group/back relative ${className || "inline-flex"}`}>
      <button
        key={pathname}
        type="button"
        onClick={onClick}
        onContextMenu={(e) => {
          e.preventDefault();
          longPress();
        }}
        aria-label={`Back to ${name}`}
        title={`Back to ${name}`}
        className="back-pop relative grid h-11 w-11 place-items-center rounded-full bg-white text-bark ring-1 ring-linen transition-[background-color,box-shadow,transform] duration-200 hover:bg-lemon hover:shadow-[0_8px_20px_-10px_rgba(244,180,0,0.9)] hover:ring-2 hover:ring-honey focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold active:scale-90 lg:h-10 lg:w-10"
      >
        {fly > 0 && <span key={fly} aria-hidden="true" className="back-ring" />}
        <span key={`a${fly}`} className={`relative block ${fly ? "back-whoosh" : ""}`}>
          <ArrowIcon className="back-arrow h-[22px] w-[22px] lg:h-5 lg:w-5" />
        </span>
      </button>
      {/* "Back to …" bubble: hover on desktop, long-press on phones */}
      <span
        role="presentation"
        className={`pointer-events-none absolute left-0 top-full z-50 mt-2 flex max-w-[220px] items-center gap-1.5 whitespace-nowrap rounded-full bg-gold py-1.5 pl-2.5 pr-3.5 text-[12px] font-bold text-white shadow-lg transition duration-200 ${tip ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0 lg:group-hover/back:translate-y-0 lg:group-hover/back:opacity-100"}`}
      >
        <ArrowIcon className="h-3.5 w-3.5 shrink-0 text-honey" />
        <span className="truncate">Back to {name}</span>
      </span>
    </span>
  );
}
