"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DEPARTMENTS, useFavourites, useStore } from "@/lib/store";
import { firstName, useAuth } from "@/lib/auth";
import type { Category } from "@/lib/types";
import { Logo } from "./Dandelion";
import { Heart } from "./ProductCard";
import { BagIcon, ChevronIcon, SearchIcon } from "./Icons";
import { SearchBox } from "./SearchBox";
import { ProductImage } from "./ProductImage";
import { Sheet } from "./Sheet";
import { useCartLines } from "./CartDrawer";

function deptCategories(categories: Category[], dept: string) {
  return categories.filter((c) => !c.parent_id && (c.audience === dept || c.audience === "everyone"));
}

export function Header() {
  const { settings, categories, products, setCartOpen } = useStore();
  const { user, profile } = useAuth();
  const { favs } = useFavourites();
  const { count } = useCartLines();
  const [menu, setMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mega, setMega] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [openDept, setOpenDept] = useState<string | null>("girls");
  const pathname = usePathname();

  useEffect(() => {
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

  const depts = DEPARTMENTS.filter((d) => deptCategories(categories, d.key).some((c) => c.audience === d.key));
  const hasOffers = products.some((p) => p.compare_at_price && p.compare_at_price > p.price);

  const navLink = "relative whitespace-nowrap py-6 text-[13.5px] font-bold uppercase tracking-wide text-bark transition hover:text-olive";

  return (
    <>
      <Ticker items={[settings.announcement, "Cash on delivery island-wide", "New drops every week", "Order easily on WhatsApp"].filter(Boolean) as string[]} />
      <header
        className={`sticky top-0 z-40 transition-all ${scrolled ? "bg-white/95 shadow-[0_6px_24px_-16px_rgba(0,0,0,0.35)] backdrop-blur-md" : "bg-white border-b border-linen"}`}
        onMouseLeave={() => setMega(null)}
      >
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-3 sm:px-6 lg:h-[78px]">
          <div className="flex w-[92px] shrink-0 items-center gap-1 lg:hidden">
            <button className="grid h-11 w-11 place-items-center rounded-full text-bark hover:bg-paper" onClick={() => setMenu(true)} aria-label="Open menu">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 7h16M4 12h11M4 17h16" /></svg>
            </button>
            <button onClick={() => setSearchOpen((s) => !s)} className="grid h-11 w-11 place-items-center rounded-full text-bark hover:bg-paper" aria-label="Search">
              <SearchIcon className="h-6 w-6" />
            </button>
          </div>

          <Link href="/" className="lg:mr-4" aria-label={`${settings.store_name} home`}>
            <Logo name={settings.store_name} />
          </Link>

          <nav className="hidden items-center gap-5 lg:flex xl:gap-7">
            {depts.map((d) => (
              <Link key={d.key} href={`/shop?for=${d.key}`} onMouseEnter={() => setMega(d.key)} onFocus={() => setMega(d.key)} className={`${navLink} ${mega === d.key ? "text-gold" : ""}`}>
                {d.label}
                <span className={`absolute inset-x-0 bottom-4 h-0.5 origin-left bg-honey transition-transform ${mega === d.key ? "scale-x-100" : "scale-x-0"}`} />
              </Link>
            ))}
            <Link href="/new-arrivals" onMouseEnter={() => setMega(null)} className={navLink}>New arrivals</Link>
            {hasOffers && <Link href="/offers" onMouseEnter={() => setMega(null)} className="whitespace-nowrap py-6 text-[13.5px] font-extrabold uppercase tracking-wide text-sale transition hover:opacity-80">Offers</Link>}
            <Link href="/collabs" onMouseEnter={() => setMega(null)} className={navLink}>Collabs</Link>
            <Link href="/suggestions" onMouseEnter={() => setMega(null)} className={`${navLink} flex items-center gap-1`}>
              Suggestions
              <span className="relative flex h-2 w-2" aria-hidden="true"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-honey opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-honey" /></span>
            </Link>
            
          </nav>

          <div className="hidden min-w-0 flex-1 justify-center px-4 xl:flex"><div className="w-full max-w-md"><SearchBox /></div></div>

          <div className="flex min-w-[92px] shrink-0 items-center justify-end gap-1 sm:gap-2 lg:min-w-0">
            <button onClick={() => setSearchOpen((s) => !s)} className="hidden lg:block xl:hidden" aria-label="Search">
              <IconLabel label="Search"><SearchIcon className="h-6 w-6" /></IconLabel>
            </button>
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

        {searchOpen && (
          <div className="mx-auto max-w-[1320px] px-3 pb-4 sm:px-6 xl:hidden fade-up">
            <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
          </div>
        )}

        {/* Mega menu */}
        {mega && (
          <div className="absolute inset-x-0 top-full hidden border-t border-linen bg-cream shadow-[0_30px_50px_-30px_rgba(42,39,22,0.45)] backdrop-blur-md lg:block fade-up">
            <MegaPanel dept={mega} />
          </div>
        )}
      </header>

      {/* Mobile menu */}
      <Sheet open={menu} onClose={() => setMenu(false)} side="left" title={<Logo name={settings.store_name} size="sm" />}>
        <nav className="px-5 pb-8">
          {depts.map((d) => (
            <div key={d.key} className="border-b border-linen">
              <button onClick={() => setOpenDept(openDept === d.key ? null : d.key)} className="flex w-full items-center justify-between py-4 text-lg font-bold uppercase tracking-wide text-bark">
                {d.label}
                <ChevronIcon dir={openDept === d.key ? "up" : "down"} className="h-5 w-5 text-moss/60" />
              </button>
              {openDept === d.key && (
                <div className="grid gap-1 pb-4 pl-1">
                  <Link href={`/shop?for=${d.key}`} className="py-1.5 text-sm font-bold text-gold">Shop all {d.label.toLowerCase()} →</Link>
                  {deptCategories(categories, d.key).map((c) => (
                    <div key={c.id}>
                      <Link href={`/shop?category=${c.slug}`} className="block py-1.5 text-[15px] font-semibold text-moss">{c.name}</Link>
                      {categories.filter((s) => s.parent_id === c.id).map((s) => (
                        <Link key={s.id} href={`/shop?category=${s.slug}`} className="block py-1 pl-4 text-sm text-moss/70">{s.name}</Link>
                      ))}
                    </div>
                  ))}
                </div>
              )}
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

function MegaPanel({ dept }: { dept: string }) {
  const { categories, products } = useStore();
  const label = DEPARTMENTS.find((d) => d.key === dept)?.label ?? "";
  const tops = deptCategories(categories, dept);
  const picks = products
    .filter((p) => {
      const c = categories.find((x) => x.id === p.category_id);
      return c && (c.audience === dept || (c.parent_id && categories.find((x) => x.id === c.parent_id)?.audience === dept));
    })
    .sort((a, b) => Number(b.is_new) - Number(a.is_new))
    .slice(0, 2);

  return (
    <div className="mx-auto grid max-w-[1320px] grid-cols-[1fr_auto] gap-10 px-6 py-8">
      <div className="grid grid-cols-3 gap-8">
        {tops.map((c) => (
          <div key={c.id}>
            <Link href={`/shop?category=${c.slug}`} className="font-serif text-xl text-bark hover:text-gold">{c.name}</Link>
            <ul className="mt-2 space-y-1.5">
              {categories.filter((s) => s.parent_id === c.id).map((s) => (
                <li key={s.id}><Link href={`/shop?category=${s.slug}`} className="text-sm text-moss/75 hover:text-gold">{s.name}</Link></li>
              ))}
              <li><Link href={`/shop?category=${c.slug}`} className="text-xs font-semibold text-olive hover:text-gold">Shop all →</Link></li>
            </ul>
          </div>
        ))}
        <div>
          <p className="font-serif text-xl text-bark">Explore</p>
          <ul className="mt-2 space-y-1.5 text-sm text-moss/75">
            <li><Link href={`/shop?for=${dept}`} className="hover:text-gold">All {label.toLowerCase()}</Link></li>
            <li><Link href={`/shop?for=${dept}&sort=new`} className="hover:text-gold">New arrivals</Link></li>
            <li><Link href={`/shop?for=${dept}&sale=1`} className="hover:text-gold">On offer</Link></li>
            <li><Link href="/info/size-guide" className="hover:text-gold">Size guide</Link></li>
          </ul>
        </div>
      </div>
      <div className="flex gap-4">
        {picks.map((p) => (
          <Link key={p.id} href={`/product/${p.slug}`} className="group w-40">
            <div className="aspect-[4/5] overflow-hidden rounded-2xl"><div className="h-full transition duration-500 group-hover:scale-105"><ProductImage src={p.images[0]} alt={p.name} seed={p.id} /></div></div>
            <p className="mt-2 line-clamp-1 font-serif text-base text-bark">{p.name}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
