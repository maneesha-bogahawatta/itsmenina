"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFavourites, useStore } from "@/lib/store";
import { DandelionMark } from "./Dandelion";
import { Heart } from "./ProductCard";
import { SearchIcon } from "./Icons";

const NAV = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop?for=girls", label: "For her" },
  { href: "/shop?for=boys", label: "For him" },
  { href: "/collabs", label: "Collabs" },
  { href: "/story", label: "Nina's story" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const { settings } = useStore();
  const { favs } = useFavourites();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setOpen(false); setSearchOpen(false); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
    setSearchOpen(false);
  };

  return (
    <>
      {settings.announcement && (
        <div className="bg-moss px-4 py-2 text-center text-xs tracking-wide text-cream/90">{settings.announcement}</div>
      )}
      <header
        className={`sticky top-0 z-40 transition-all ${scrolled ? "bg-cream/90 shadow-[0_6px_20px_-14px_rgba(0,0,0,0.4)] backdrop-blur-md" : "bg-cream"}`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            className="grid h-10 w-10 place-items-center rounded-full text-moss hover:bg-paper md:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <path d="M4 7h16M4 12h11M4 17h16" />
            </svg>
          </button>

          <Link href="/" className="flex items-center gap-1.5 text-moss">
            <DandelionMark className="h-9 w-9 text-olive" />
            <span className="font-serif text-2xl font-semibold tracking-wide">{settings.store_name}</span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="text-sm text-moss/80 transition hover:text-gold">
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <button onClick={() => setSearchOpen((s) => !s)} className="grid h-10 w-10 place-items-center rounded-full text-moss hover:bg-paper" aria-label="Search">
              <SearchIcon />
            </button>
            <Link href="/favourites" className="relative grid h-10 w-10 place-items-center rounded-full text-moss hover:bg-paper" aria-label="Favourites">
              <Heart />
              {favs.length > 0 && (
                <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-white">
                  {favs.length}
                </span>
              )}
            </Link>
          </div>
        </div>
        {searchOpen && (
          <form onSubmit={submit} className="mx-auto max-w-6xl px-4 pb-4 sm:px-6 fade-up">
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search necklaces, dresses, clips…"
              className="w-full rounded-full border border-linen bg-white px-5 py-3 text-sm outline-none focus:border-gold"
            />
          </form>
        )}
      </header>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-50 md:hidden ${open ? "" : "pointer-events-none"}`}>
        <div className={`absolute inset-0 bg-bark/40 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
        <aside
          className={`absolute left-0 top-0 flex h-full w-[82%] max-w-xs flex-col bg-cream p-6 shadow-2xl transition-transform duration-300 ${open ? "translate-x-0" : "-translate-x-full"}`}
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-serif text-2xl font-semibold text-moss">
              <DandelionMark className="h-8 w-8 text-olive" /> {settings.store_name}
            </span>
            <button onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-paper" aria-label="Close menu">
              ✕
            </button>
          </div>
          <nav className="mt-8 flex flex-col">
            {[{ href: "/", label: "Home" }, ...NAV, { href: "/favourites", label: "My favourites" }].map((n) => (
              <Link key={n.href} href={n.href} className="border-b border-linen py-4 font-serif text-xl text-moss">
                {n.label}
              </Link>
            ))}
          </nav>
          <p className="mt-auto font-serif text-sm italic text-olive">{settings.tagline}</p>
        </aside>
      </div>
    </>
  );
}
