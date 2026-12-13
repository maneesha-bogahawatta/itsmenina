"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { logOrderClick, useFavourites, useRecentlyViewed, useStore } from "@/lib/store";
import { money, whatsappLink } from "@/lib/format";
import { ProductImage } from "@/components/ProductImage";
import { Badges, Heart } from "@/components/ProductCard";
import { BagIcon, CashIcon, ChatIcon, SwapIcon, TruckIcon, WhatsAppIcon } from "@/components/Icons";
import { Sparkle } from "@/components/Sparkle";
import { OptionGroup } from "@/components/OptionGroup";
import { colorPhotos, colorThumbs, galleryFor } from "@/lib/colorImages";
import { QtyStepper } from "@/components/CartDrawer";
import { ProductRow } from "@/components/ProductRow";
import { SectionTitle } from "@/components/SectionTitle";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { Sheet } from "@/components/Sheet";
import { Markdown } from "@/components/Markdown";
import { EXPRESS_KEY } from "@/lib/store";

export function ProductView() {
  const { slug } = useParams<{ slug: string }>();
  const { products, categories, settings, pages, loading, addToCart } = useStore();
  const router = useRouter();
  const { has, toggle } = useFavourites();
  const { push } = useRecentlyViewed();
  const product = products.find((p) => p.slug === decodeURIComponent(slug));
  const [img, setImg] = useState(0);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [needOption, setNeedOption] = useState(false);
  const [copied, setCopied] = useState(false);
  const [guide, setGuide] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [today] = useState(() => new Date());
  const [openTab, setOpenTab] = useState<string | null>("about");

  useEffect(() => {
    if (!product) return;
    document.title = `${product.name} · ${settings.store_name}`;
    push(product.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (product.colors.length === 1) setColor(product.colors[0]);
  }, [product, settings.store_name, push]);

  const related = useMemo(() => {
    if (!product) return [];
    const cat = categories.find((c) => c.id === product.category_id);
    const siblings = new Set(categories.filter((c) => c.id === product.category_id || (cat?.parent_id && c.parent_id === cat.parent_id) || c.id === cat?.parent_id).map((c) => c.id));
    const same = products.filter((p) => p.id !== product.id && p.category_id && siblings.has(p.category_id));
    const more = products.filter((p) => p.id !== product.id && !same.includes(p) && categories.find((c) => c.id === p.category_id)?.audience === cat?.audience);
    return [...same, ...more].slice(0, 10);
  }, [product, products, categories]);

  if (loading) return <div className="mx-auto grid max-w-[1320px] animate-pulse gap-8 px-4 py-10 md:grid-cols-2"><div className="aspect-[4/5] rounded-2xl bg-linen" /><div className="space-y-4"><div className="h-10 w-2/3 rounded bg-linen" /><div className="h-6 w-1/4 rounded bg-linen" /></div></div>;
  if (!product)
    return (
      <div className="py-24 text-center">
        <Sparkle className="mx-auto h-20 w-20 text-olive/60" />
        <p className="mt-4 font-serif text-3xl text-moss">Sorry, this item is no longer available</p>
        <Link href="/shop" className="mt-4 inline-block font-semibold text-gold">Back to the shop →</Link>
      </div>
    );

  const cat = categories.find((c) => c.id === product.category_id);
  const parent = cat?.parent_id ? categories.find((c) => c.id === cat.parent_id) : null;
  const gallery = galleryFor(product, color);
  const images = gallery.length ? gallery : [null];
  const onSale = product.compare_at_price && product.compare_at_price > product.price;
  const cur = settings.currency ?? "Rs.";
  const lowStock = product.in_stock && product.stock_qty != null && product.stock_qty > 0 && product.stock_qty <= 5;
  const details = (product.details ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf(":");
    return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ["", l];
  });
  // Size guide chosen per product in admin. Before the size-guide update is run (field missing), fall back to the general guide for sized items.
  const guideSlug = product.size_guide === undefined ? (product.sizes.length ? "size-guide" : null) : product.size_guide;
  const sizeGuide = guideSlug ? pages.find((p) => p.slug === guideSlug) : undefined;
  const guideBtn = sizeGuide && <button onClick={() => setGuide(true)} className="text-xs font-semibold text-gold underline underline-offset-4">Size guide</button>;

  const ready = () => {
    if ((product.sizes.length && !size) || (product.colors.length && !color)) {
      setNeedOption(true);
      return false;
    }
    return true;
  };
  const addBag = () => ready() && addToCart({ product_id: product.id, qty, size: size || undefined, color: color || undefined });
  const askWhatsapp = () => {
    if (!ready()) return;
    window.open(whatsappLink(settings, product, { size, color, qty }), "_blank", "noopener");
  };
  const orderNow = () => {
    if (!product.in_stock) {
      window.open(whatsappLink(settings, product, { size, color, qty }), "_blank", "noopener");
      return;
    }
    if (!ready()) return;
    const opts = [size && `Size ${size}`, color && `Colour ${color}`, qty > 1 && `Qty ${qty}`].filter(Boolean).join(", ");
    logOrderClick(product, opts);
    // Quick order: just this item goes through checkout (details + coupon); the bag is left untouched.
    sessionStorage.setItem(
      EXPRESS_KEY,
      JSON.stringify({ key: `express-${product.id}`, product_id: product.id, qty, size: size || undefined, color: color || undefined }),
    );
    router.push("/checkout?quick=1");
  };
  const share = async () => {
    const data = { title: product.name, url: window.location.href };
    if (navigator.share) {
      try { await navigator.share(data); } catch { /* cancelled */ }
    } else {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };
  const pickColor = (v: string) => {
    setColor(v);
    setNeedOption(false);
    if (colorPhotos(product, v).length || colorPhotos(product, color).length) {
      // Show that colour's photo straight away.
      setImg(0);
      document.getElementById("gallery")?.scrollTo({ left: 0 });
    }
  };
  const goTo = (i: number) => {
    const g = document.getElementById("gallery");
    g?.scrollTo({ left: g.clientWidth * i, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-28 pt-5 sm:px-6 md:pb-10">
      <nav className="mb-5 text-xs text-moss/60">
        <Link href="/" className="hover:text-gold">Home</Link><span className="mx-1.5">/</span>
        <Link href="/shop" className="hover:text-gold">Shop</Link>
        {parent && <><span className="mx-1.5">/</span><Link href={`/shop?category=${parent.slug}`} className="hover:text-gold">{parent.name}</Link></>}
        {cat && <><span className="mx-1.5">/</span><Link href={`/shop?category=${cat.slug}`} className="hover:text-gold">{cat.name}</Link></>}
      </nav>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-2 md:gap-12">
        {/* Gallery */}
        <div className="md:sticky md:top-24 md:self-start">
          <div className="flex gap-3">
            {images.length > 1 && (
              <div className="hidden w-16 shrink-0 flex-col gap-2 md:flex">
                {images.map((src, i) => (
                  <button key={i} onClick={() => goTo(i)} className={`aspect-[4/5] overflow-hidden rounded-xl ring-2 transition ${img === i ? "ring-gold" : "ring-transparent opacity-60 hover:opacity-100"}`}>
                    <ProductImage src={src} alt="" seed={product.id} />
                  </button>
                ))}
              </div>
            )}
            <div className="relative min-w-0 flex-1">
              <div
                id="gallery"
                className="no-scrollbar flex aspect-[4/5] snap-x snap-mandatory overflow-x-auto rounded-2xl bg-paper shadow-[0_14px_44px_-20px_rgba(61,61,34,0.5)]"
                onScroll={(e) => setImg(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
              >
                {images.map((src, i) => (
                  <button key={i} onClick={() => src && setZoom(true)} className={`h-full w-full shrink-0 snap-center ${src ? "cursor-zoom-in" : "cursor-default"}`}>
                    <ProductImage src={src} alt={product.name} seed={product.id} />
                  </button>
                ))}
              </div>
              <Badges product={product} />
              {images.length > 1 && (
                <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 md:hidden">
                  {images.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${img === i ? "w-5 bg-white" : "w-1.5 bg-white/60"}`} />)}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="md:pt-1">
          {/* Title block */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a8742c]">
                {product.collab_brand ? `itsmenina × ${product.collab_brand}` : [parent?.name, cat?.name].filter(Boolean).join(" · ")}
              </p>
              <h1 className="mt-2 font-serif text-[1.9rem] leading-[1.15] text-bark sm:text-[2.4rem]">{product.name}</h1>
            </div>
            <div className="flex shrink-0 gap-2">
              <IconBtn label={has(product.id) ? "Remove from wishlist" : "Add to wishlist"} onClick={() => toggle(product.id)} active={has(product.id)}>
                <Heart filled={has(product.id)} />
              </IconBtn>
              <IconBtn label="Share" onClick={share}>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="18" cy="5" r="2.5" />
                  <circle cx="6" cy="12" r="2.5" />
                  <circle cx="18" cy="19" r="2.5" />
                  <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
                </svg>
              </IconBtn>
            </div>
          </div>

          {/* Price block */}
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className={`font-serif text-[2rem] leading-none ${onSale ? "text-sale" : "text-bark"}`}>{money(product.price, cur)}</span>
            {onSale && (
              <>
                <span className="text-lg text-moss/45 line-through">{money(product.compare_at_price, cur)}</span>
                <span className="rounded-md bg-sale px-2 py-1 text-xs font-bold text-white">
                  Save {money(product.compare_at_price! - product.price, cur)} ({Math.round((1 - product.price / product.compare_at_price!) * 100)}%)
                </span>
              </>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className={`inline-flex items-center gap-1.5 font-semibold ${product.in_stock ? (lowStock ? "text-[#c2410c]" : "text-mint") : "text-sale"}`}>
              <span className={`h-2 w-2 rounded-full ${product.in_stock ? (lowStock ? "bg-[#ff6b35]" : "bg-mint") : "bg-sale"}`} />
              {product.in_stock ? (lowStock ? `Only ${product.stock_qty} left` : "In stock, ready to ship") : "Sold out"}
            </span>
            {product.sku && <span className="text-moss/55">Code: {product.sku}</span>}
          </div>

          <hr className="my-6 border-linen" />

          {/* Options */}
          <div className="space-y-1 [&>div:first-child]:mt-0">
            {product.colors.length > 0 && <OptionGroup label="Colour" options={product.colors} thumbs={colorThumbs(product)} value={color} onChange={pickColor} />}
            {product.sizes.length > 0 && (
              <OptionGroup
                label="Size"
                options={product.sizes}
                value={size}
                onChange={(v) => { setSize(v); setNeedOption(false); }}
                extra={guideBtn}
              />
            )}
            {product.sizes.length === 0 && guideBtn && <div className="pt-2">{guideBtn}</div>}
          </div>

          <div className={`${product.colors.length || product.sizes.length ? "mt-6" : ""} flex items-center gap-4`}>
            <span className="text-sm font-semibold text-bark">Quantity</span>
            <QtyStepper value={qty} onChange={(q) => setQty(Math.max(1, Math.min(product.stock_qty || 20, q)))} />
            {qty > 1 && <span className="text-sm text-moss/60">= {money(product.price * qty, cur)}</span>}
          </div>

          {needOption && (
            <p role="alert" className="mt-4 rounded-lg bg-[#fff1eb] px-3 py-2 text-sm font-semibold text-[#c2410c]">
              Please choose a {product.colors.length && !color ? "colour" : "size"} first.
            </p>
          )}

          {/* Actions: same width, same height */}
          <div className="mt-6 hidden gap-3 md:grid">
            <button onClick={addBag} disabled={!product.in_stock} className="btn-buy flex h-14 w-full items-center justify-center gap-2.5 rounded-xl text-[15px] font-bold transition active:scale-[0.99]">
              <BagIcon /> {product.in_stock ? "Add to cart" : "Sold out"}
            </button>
            {product.in_stock ? (
              <>
                <button onClick={orderNow} className="btn-nav flex h-14 w-full items-center justify-center gap-2.5 rounded-xl text-[15px] font-bold transition active:scale-[0.99]">
                  <CashIcon className="h-5 w-5" /> Buy now
                </button>
                <button onClick={askWhatsapp} className="mx-auto inline-flex items-center gap-1.5 text-sm font-semibold text-[#1d9b50] hover:underline">
                  <WhatsAppIcon className="h-4 w-4" /> Prefer to chat? Order on WhatsApp
                </button>
              </>
            ) : (
              <button onClick={orderNow} className="btn-wa flex h-14 w-full items-center justify-center gap-2.5 rounded-xl text-[15px] font-bold transition active:scale-[0.99]">
                <WhatsAppIcon /> Ask about a restock
              </button>
            )}
            {copied && <p className="text-center text-xs text-olive">Link copied!</p>}
          </div>

          {/* Delivery estimate + promises */}
          <div className="mt-6 overflow-hidden rounded-xl ring-1 ring-linen">
            <div className="flex items-center gap-3 bg-paper px-4 py-3.5">
              <TruckIcon className="h-6 w-6 shrink-0 text-bark" />
              <p className="text-sm text-moss">
                Order today, delivered <b className="text-bark">{deliveryWindow(today)}</b>
                {settings.free_delivery_over ? <span className="text-moss/60"> · Free delivery over {money(settings.free_delivery_over, cur)}</span> : null}
              </p>
            </div>
            <ul className="grid grid-cols-3 divide-x divide-linen bg-white text-center text-xs text-moss">
              <li className="flex flex-col items-center gap-1.5 px-2 py-3"><CashIcon className="h-6 w-6 text-bark" />Cash on delivery</li>
              <li className="flex flex-col items-center gap-1.5 px-2 py-3"><SwapIcon className="h-6 w-6 text-bark" />7-day exchange</li>
              <li className="flex flex-col items-center gap-1.5 px-2 py-3"><ChatIcon className="h-6 w-6 text-bark" />Help on WhatsApp</li>
            </ul>
          </div>

          {/* Information */}
          <div className="mt-6 divide-y divide-linen border-y border-linen">
            {product.description && (
              <Acc id="about" title="Description" open={openTab} setOpen={setOpenTab}>
                <p className="whitespace-pre-line leading-relaxed text-moss/85">{product.description}</p>
              </Acc>
            )}
            {details.length > 0 && (
              <Acc id="details" title="Details" open={openTab} setOpen={setOpenTab}>
                <dl className="grid gap-y-2 text-sm">
                  {details.map(([k, v], i) => (
                    <div key={i} className="flex gap-4">
                      {k && <dt className="w-28 shrink-0 font-semibold text-bark">{k}</dt>}
                      <dd className="text-moss/85">{v}</dd>
                    </div>
                  ))}
                </dl>
              </Acc>
            )}
            <Acc id="delivery" title="Delivery & exchange" open={openTab} setOpen={setOpenTab}>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-moss/85">
                <li>Island-wide delivery in 2–5 working days{settings.delivery_fee ? `, ${money(settings.delivery_fee, cur)}` : ""}{settings.free_delivery_over ? ` (free over ${money(settings.free_delivery_over, cur)})` : ""}.</li>
                <li>Order right here and pay cash on delivery or by bank deposit. We contact you to confirm, or chat with us on WhatsApp if you prefer.</li>
                <li>Exchanges within 7 days for unused items with tags.</li>
              </ul>
              <Link href="/info/delivery-returns" className="mt-2 inline-block text-sm font-semibold text-gold underline underline-offset-4">Full delivery & returns policy</Link>
            </Acc>
            <Acc id="care" title="Care" open={openTab} setOpen={setOpenTab}>
              <p className="text-sm text-moss/85">{careText(cat?.name, parent?.name)}</p>
              <p className="mt-2 text-xs text-moss/50">Colours may look a little different on your screen because of lighting and display settings.</p>
            </Acc>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <div className="flex items-end justify-between gap-4">
            <SectionTitle eyebrow="Picked for you" title="You may also like" />
            {cat && (
              <Link href={`/shop?category=${(parent ?? cat).slug}`} className="mb-1 shrink-0 text-sm font-semibold text-bark underline-offset-4 hover:underline">
                See all {(parent ?? cat).name.toLowerCase()} →
              </Link>
            )}
          </div>
          <div className="mt-8"><ProductRow products={related} /></div>
        </section>
      )}
      <div className="-mx-4 sm:-mx-6"><RecentlyViewed exclude={product.id} /></div>

      {/* Sticky mobile bar: two equal buttons */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-linen bg-white/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
        <div className="grid grid-cols-2 gap-2">
          {product.in_stock ? (
            <button onClick={orderNow} className="btn-nav flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-bold active:scale-[0.98]">
              <CashIcon className="h-5 w-5" /> Buy now
            </button>
          ) : (
            <button onClick={orderNow} className="btn-wa flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-bold active:scale-[0.98]">
              <WhatsAppIcon className="h-5 w-5" /> Ask us
            </button>
          )}
          <button onClick={addBag} disabled={!product.in_stock} className="btn-buy flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-bold active:scale-[0.98]">
            <BagIcon className="h-5 w-5" /> {product.in_stock ? "Add to cart" : "Sold out"}
          </button>
        </div>
      </div>

      {sizeGuide && (
        <Sheet open={guide} onClose={() => setGuide(false)} title={sizeGuide.title}>
          <div className="p-5"><Markdown text={sizeGuide.body} /></div>
        </Sheet>
      )}

      {zoom && images[img] && (
        <div className="fixed inset-0 z-[90] bg-bark/95" onClick={() => setZoom(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[img]!} alt={product.name} className="h-full w-full object-contain" />
          <button className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-moss" aria-label="Close">✕</button>
        </div>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, active, children }: { label: string; onClick: () => void; active?: boolean; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-linen transition hover:ring-bark ${active ? "text-sale" : "text-bark"}`}
    >
      {children}
    </button>
  );
}

function Acc({ id, title, open, setOpen, children }: { id: string; title: string; open: string | null; setOpen: (v: string | null) => void; children: React.ReactNode }) {
  const isOpen = open === id;
  return (
    <div>
      <button onClick={() => setOpen(isOpen ? null : id)} aria-expanded={isOpen} className="flex w-full items-center justify-between py-4 text-left">
        <span className="font-serif text-lg text-bark">{title}</span>
        <span className={`grid h-7 w-7 place-items-center rounded-full bg-paper text-bark transition ${isOpen ? "rotate-45" : ""}`} aria-hidden="true">+</span>
      </button>
      {isOpen && <div className="pb-5">{children}</div>}
    </div>
  );
}

/** "Tue 9 Dec – Fri 12 Dec": 2 to 5 working days from today. */
function deliveryWindow(from: Date) {
  const add = (n: number) => {
    const d = new Date(from);
    let left = n;
    while (left > 0) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0) left--; // skip Sundays
    }
    return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  };
  return `${add(2)} – ${add(5)}`;
}

function careText(cat?: string, parent?: string) {
  const c = `${parent ?? ""} ${cat ?? ""}`.toLowerCase();
  if (/jewel|ring|necklace|earring|bracelet|anklet/.test(c))
    return "Keep away from water, perfume and lotions. Wipe gently with a soft dry cloth and store in a pouch or box so pieces don't scratch.";
  if (/cloth|dress|top|tee|shirt|kids|little|romper|cardigan|men/.test(c))
    return "Machine wash cold on a gentle cycle with similar colours, or hand wash. Dry in the shade and iron on low heat.";
  return "Store in a cool, dry place and clean gently by hand. Ask us on WhatsApp if you're unsure how to care for it.";
}
