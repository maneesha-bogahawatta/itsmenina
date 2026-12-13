"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { DEPARTMENTS, inDepartment, useFavourites, useStore } from "@/lib/store";
import { firstName, useAuth } from "@/lib/auth";
import { Logo } from "./Dandelion";
import { Heart } from "./ProductCard";
import { BagIcon, ChevronIcon, SearchIcon } from "./Icons";
import { SearchBar, SearchPill, preloadSearch } from "./search/SearchTrigger";
import { BackButton, installTrail } from "./BackButton";
import { MegaPanel, MobileDeptMenu, deptCategories } from "./MegaMenu";
import { SoonPill } from "./ComingSoon";
import { Sheet } from "./Sheet";
import { useCartLines } from "./CartDrawer";

// The search panel is only downloaded when someone starts to search (or hovers the bar), so pages load as fast as before.
const SearchOverlay = dynamic(() => import("./search/SearchOverlay"), { ssr: false });

export function Header() {
  const { settings, categories, products, setCartOpen, loading } = useStore();
  const { user, profile } = useAuth();
  const { favs } = useFavourites();
  const { count } = useCartLines();
  const [menu, setMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchUsed, setSearchUsed] = useState(false);
  const [mega, setMega] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [openDept, setOpenDept] = useState<string | null>("girls");
  const pathname = usePathname();

  useEffect(() => {
    installTrail();
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenu(false);
    setSearchOpen(false);
    setMega(null);
  }, [pathname]);

  // "/" or Ctrl/⌘+K opens search from anywhere
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        openSearch();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!mega) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMega(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mega]);

  function openSearch() {
    setSearchUsed(true);
    setSearchOpen(true);
    setMega(null);
  }

  const isHome = pathname === "/";
  const depts = DEPARTMENTS.filter((d) => deptCategories(categories, d.key).some((c) => c.audience === d.key));
  // Departments with no products yet get a little "soon" tag (it disappears with the first product)
  const emptyDept = (key: string) => !loading && !products.some((p) => inDepartment(categories, p, key));
  const hasOffers = products.some((p) => p.compare_at_price && p.compare_at_price > p.price);

  const navLink = "relative whitespace-nowrap py-3 text-[13.5px] font-bold uppercase tracking-wide text-bark transition hover:text-olive";

  return (
    <>
      <Ticker items={[settings.announcement, "Cash on delivery island-wide", "New drops every week", "Order online or on WhatsApp"].filter(Boolean) as string[]} />
      <header
        className={`sticky top-0 z-50 transition-all ${scrolled ? "bg-white/95 shadow-[0_6px_24px_-16px_rgba(0,0,0,0.35)] backdrop-blur-md" : "bg-white border-b border-linen"}`}
        onMouseLeave={() => setMega(null)}
      >
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-3 sm:px-6 lg:h-[78px]">
          <div className="flex w-[92px] shrink-0 items-center gap-1 lg:hidden">
            <button className="grid h-11 w-11 place-items-center rounded-full text-bark hover:bg-paper" onClick={() => setMenu(true)} aria-label="Open menu">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 7h16M4 12h11M4 17h16" /></svg>
            </button>
            {isHome ? (
              <button onClick={openSearch} onTouchStart={preloadSearch} className="grid h-11 w-11 place-items-center rounded-full text-bark hover:bg-paper active:scale-90" aria-label="Search">
                <SearchIcon className="h-6 w-6" />
              </button>
            ) : (
              <BackButton />
            )}
          </div>

          <BackButton className="mr-3 hidden shrink-0 lg:inline-flex" />
          <Link href="/" className="shrink-0 lg:mr-4" aria-label={`${settings.store_name} home`}>
            <Logo name={settings.store_name} />
          </Link>

          <div className="hidden min-w-0 flex-1 justify-center px-6 lg:flex xl:px-10"><div className="w-full max-w-[640px]"><SearchPill onOpen={openSearch} /></div></div>

          <div className="flex min-w-[92px] shrink-0 items-center justify-end gap-1 sm:gap-2 lg:min-w-0">
            <Link href="/track-order" className="hidden md:block" aria-label="Track order">
              <IconLabel label="Track order">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
              </IconLabel>
            </Link>
            <Link href="/favourites" className="hidden sm:block" aria-label="Wishlist">
              <IconLabel label="Wishlist" count={favs.length}><Heart className="h-6 w-6" /></IconLabel>
            </Link>
            <Link href="/account" aria-label={user ? "My account" : "Sign in"}>
              <IconLabel label={user ? firstName(profile, user).slice(0, 10) || "Account" : "Sign in"}>
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 20.5c1.6-3.6 4.6-5.5 8-5.5s6.4 1.9 8 5.5" /></svg>
                {user && <span className="absolute right-2 top-1 h-2.5 w-2.5 rounded-full bg-[#22c55e] ring-2 ring-white" aria-hidden="true" />}
              </IconLabel>
            </Link>
            <button onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} items`}>
              <IconLabel label="Cart" count={count}><BagIcon className="h-6 w-6" /></IconLabel>
            </button>
          </div>
        </div>


        {/* Desktop: categories get their own row so the search bar above can breathe. Always visible. */}
        <div className="hidden border-t border-linen/80 lg:block">
          <div>
              <nav className="mx-auto flex h-12 max-w-[1320px] items-center justify-center gap-7 px-6 xl:gap-10" aria-label="Main">
                {depts.map((d) => (
                  <Link key={d.key} href={`/shop?for=${d.key}`} onMouseEnter={() => setMega(d.key)} onFocus={() => setMega(d.key)} className={`${navLink} ${mega === d.key ? "text-gold" : ""}`}>
                    {d.label}
                    {emptyDept(d.key) && <SoonPill className="absolute -right-5 top-0.5 scale-90" />}
                    <span className={`absolute inset-x-0 bottom-1.5 h-0.5 origin-left bg-honey transition-transform ${mega === d.key ? "scale-x-100" : "scale-x-0"}`} />
                  </Link>
                ))}
                <Link href="/gift-box" onMouseEnter={() => setMega(null)} className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#fff0f3] px-3.5 py-1.5 text-[13.5px] font-extrabold uppercase tracking-wide text-[#b8325a] ring-1 ring-[#f6c1cf] transition hover:bg-[#b8325a] hover:text-white">
                  🎁 Gift box <span className="rounded-full bg-honey px-1.5 py-px text-[9.5px] text-bark">New</span>
                </Link>
                <Link href="/new-arrivals" onMouseEnter={() => setMega(null)} className={navLink}>New arrivals</Link>
                {hasOffers && <Link href="/offers" onMouseEnter={() => setMega(null)} className="whitespace-nowrap py-3 text-[13.5px] font-extrabold uppercase tracking-wide text-sale transition hover:opacity-80">Offers</Link>}
                <Link href="/collabs" onMouseEnter={() => setMega(null)} className={navLink}>Collabs</Link>
                <Link href="/suggestions" onMouseEnter={() => setMega(null)} className={`${navLink} flex items-center gap-1`}>
                  Suggestions
                  <span className="relative flex h-2 w-2" aria-hidden="true"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-honey opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-honey" /></span>
                </Link>
            
              </nav>
          </div>
        </div>

        {/* Phones and tablets: a full-width search bar that stays visible while scrolling */}
        {!pathname.startsWith("/checkout") && (
          <div className="lg:hidden">
            <div>
              <div className="mx-auto max-w-[1320px] px-3 pb-2.5 sm:px-6">
                <SearchBar onOpen={openSearch} />
              </div>
            </div>
          </div>
        )}

        {/* Mega menu */}
        {mega && (
          <div className="absolute inset-x-0 top-full hidden border-t border-linen bg-cream shadow-[0_30px_50px_-30px_rgba(42,39,22,0.45)] backdrop-blur-md lg:block fade-up">
            <MegaPanel dept={mega} />
          </div>
        )}
      </header>

      {searchUsed && <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />}

      {/* Mobile menu */}
      <Sheet open={menu} onClose={() => setMenu(false)} side="left" title={<Logo name={settings.store_name} size="sm" />}>
        <nav className="px-5 pb-8">
          <Link href="/gift-box" className="mb-2 mt-1 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#fff0f3] to-[#fde1ea] p-3.5 ring-1 ring-[#f6c1cf]">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-2xl shadow-sm">🎁</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-extrabold text-[#b8325a]">Build a gift box</span>
              <span className="block text-xs text-moss/70">Chocolates, jewellery & cute gifts</span>
            </span>
            <span className="rounded-full bg-honey px-2 py-0.5 text-[10px] font-extrabold uppercase text-bark">New</span>
          </Link>
          {depts.map((d) => (
            <div key={d.key} className="border-b border-linen">
              <button onClick={() => setOpenDept(openDept === d.key ? null : d.key)} className="flex w-full items-center justify-between py-4 text-lg font-bold uppercase tracking-wide text-bark">
                <span className="flex items-center gap-2">{d.label}{emptyDept(d.key) && <SoonPill />}</span>
                <ChevronIcon dir={openDept === d.key ? "up" : "down"} className="h-5 w-5 text-moss/60" />
              </button>
              {openDept === d.key && <MobileDeptMenu dept={d.key} />}
            </div>
          ))}
          {[
            ["/new-arrivals", "New arrivals"],
            ...(hasOffers ? [["/offers", "Offers"]] : []),
            ["/collabs", "Brand collabs"],
            ["/suggestions", "Suggestions 💡"],
            ["/story", "Nina's story"],
            ["/favourites", `My favourites${favs.length ? ` (${favs.length})` : ""}`],
            ["/account", user ? "My account" : "Sign in / Create account"],
            ["/track-order", "Track my order"],
            ["/contact", "Contact us"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="block border-b border-linen py-4 text-[15px] font-semibold uppercase tracking-wide text-bark">{label}</Link>
          ))}
          
        </nav>
      </Sheet>
    </>
  );
}

function Ticker({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="overflow-hidden bg-gold py-2.5 text-[12.5px] font-semibold text-white">
      <div className="marquee flex w-max gap-12 whitespace-nowrap">
        {[...row, ...row].map((t, i) => (
          <span key={i} className="flex items-center gap-12">
            {t}
            <span className="text-honey">●</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function IconLabel({ label, count, children }: { label: string; count?: number; children: React.ReactNode }) {
  return (
    <span className="relative flex h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-bark transition hover:bg-paper lg:h-auto lg:min-w-12 lg:px-1.5 lg:py-1">
      {children}
      <span className="hidden text-[10.5px] font-semibold text-moss/70 lg:block">{label}</span>
      {!!count && count > 0 && <Dot n={count} />}
    </span>
  );
}

function Dot({ n }: { n: number }) {
  return (
    <span className="absolute right-1 top-0 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-sale px-1 text-[10px] font-bold text-white ring-2 ring-white">{n}</span>
  );
}
