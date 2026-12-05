"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { logOrderClick, useFavourites, useRecentlyViewed, useStore } from "@/lib/store";
import { money, whatsappLink } from "@/lib/format";
import { ProductImage } from "@/components/ProductImage";
import { Badges, Heart } from "@/components/ProductCard";
import { BagIcon, WhatsAppIcon } from "@/components/Icons";
import { Sparkle } from "@/components/Sparkle";
import { OptionGroup } from "@/components/OptionGroup";
import { QtyStepper } from "@/components/CartDrawer";
import { ProductRow } from "@/components/ProductRow";
import { SectionTitle } from "@/components/SectionTitle";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { Sheet } from "@/components/Sheet";
import { Markdown } from "@/components/Markdown";
import { PromiseStrip } from "@/components/Footer";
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
  const images = product.images.length ? product.images : [null];
  const onSale = product.compare_at_price && product.compare_at_price > product.price;
  const cur = settings.currency ?? "Rs.";
  const lowStock = product.in_stock && product.stock_qty != null && product.stock_qty > 0 && product.stock_qty <= 5;
  const details = (product.details ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf(":");
    return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ["", l];
  });
  const sizeGuide = pages.find((p) => p.slug === "size-guide");

  const ready = () => {
    if ((product.sizes.length && !size) || (product.colors.length && !color)) {
      setNeedOption(true);
      return false;
    }
    return true;
  };
  const addBag = () => ready() && addToCart({ product_id: product.id, qty, size: size || undefined, color: color || undefined });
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
        <div className="md:pt-2">
          {product.collab_brand && <p className="text-xs uppercase tracking-[0.25em] text-olive">itsmenina × {product.collab_brand}</p>}
          <h1 className="mt-1 font-serif text-4xl leading-tight text-bark sm:text-5xl">{product.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-moss/60">
            {product.sku && <span>Product code: {product.sku}</span>}
            <span className={`inline-flex items-center gap-1.5 font-semibold ${product.in_stock ? "text-mint" : "text-[#b0584f]"}`}>
              <span className={`h-2 w-2 rounded-full ${product.in_stock ? "bg-mint" : "bg-[#b0584f]"}`} />
              {product.in_stock ? (lowStock ? `Only ${product.stock_qty} left` : "In stock") : "Sold out"}
            </span>
          </div>
          <p className="mt-4 text-3xl font-extrabold text-gold">
            {money(product.price, cur)}
            {onSale && <span className="ml-3 text-lg font-normal text-moss/45 line-through">{money(product.compare_at_price, cur)}</span>}
            {onSale && <span className="ml-3 rounded-full bg-gold/15 px-2.5 py-1 align-middle text-xs font-bold text-gold">Save {money(product.compare_at_price! - product.price, cur)}</span>}
          </p>

          {product.colors.length > 0 && <OptionGroup label="Colour" options={product.colors} value={color} onChange={(v) => { setColor(v); setNeedOption(false); }} />}
          {product.sizes.length > 0 && (
            <OptionGroup
              label="Size"
              options={product.sizes}
              value={size}
              onChange={(v) => { setSize(v); setNeedOption(false); }}
              extra={sizeGuide && <button onClick={() => setGuide(true)} className="text-xs font-semibold text-gold underline underline-offset-4">Size guide</button>}
            />
          )}

          <div className="mt-6 flex items-center gap-3">
            <span className="text-sm font-semibold text-moss">Quantity</span>
            <QtyStepper value={qty} onChange={(q) => setQty(Math.max(1, Math.min(product.stock_qty || 20, q)))} />
          </div>

          {needOption && <p className="mt-4 text-sm font-semibold text-[#b0584f]">Please choose a {product.colors.length && !color ? "colour" : "size"} first 🌼</p>}

          <div className="mt-7 hidden flex-col gap-3 md:flex">
            <div className="flex gap-3">
              <button onClick={addBag} disabled={!product.in_stock} className="flex h-13 flex-1 items-center justify-center gap-2 rounded-full bg-gold py-3.5 text-sm font-bold text-cream transition hover:bg-[#0f172e] active:scale-[0.98] disabled:opacity-40">
                <BagIcon /> Add to bag
              </button>
              <button onClick={() => toggle(product.id)} aria-label="Save to favourites" className={`grid h-[52px] w-[52px] place-items-center rounded-full bg-white ring-1 ring-linen transition hover:ring-gold ${has(product.id) ? "text-[#c0605a]" : "text-moss"}`}>
                <Heart filled={has(product.id)} />
              </button>
              <button onClick={share} aria-label="Share" className="grid h-[52px] w-[52px] place-items-center rounded-full bg-white text-moss ring-1 ring-linen transition hover:ring-gold">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M12 15V3m0 0L8 7m4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
              </button>
            </div>
            <button onClick={orderNow} className="flex items-center justify-center gap-2 rounded-full bg-[#25D366] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#25D366]/25 transition hover:brightness-95 active:scale-[0.98]">
              <WhatsAppIcon /> {product.in_stock ? "Order just this on WhatsApp" : "Ask about a restock"}
            </button>
            {copied && <p className="text-xs text-olive">Link copied!</p>}
          </div>

          {product.description && (
            <div className="mt-8">
              <p className="font-serif text-xl text-bark">About this piece</p>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-moss/80">{product.description}</p>
            </div>
          )}

          {details.length > 0 && (
            <dl className="mt-6 divide-y divide-linen overflow-hidden rounded-2xl bg-white ring-1 ring-linen">
              {details.map(([k, v], i) => (
                <div key={i} className="flex gap-4 px-4 py-2.5 text-sm">
                  {k && <dt className="w-28 shrink-0 font-semibold text-moss">{k}</dt>}
                  <dd className="text-moss/80">{v}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-6"><PromiseStrip compact /></div>
          <p className="mt-4 text-xs text-moss/50">Colours may look a little different on your screen because of lighting and display settings.</p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <SectionTitle eyebrow="Picked for you" title="You may also like" />
          <div className="mt-8"><ProductRow products={related} /></div>
        </section>
      )}
      <div className="-mx-4 sm:-mx-6"><RecentlyViewed exclude={product.id} /></div>

      {/* Sticky mobile bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-linen bg-cream/95 p-3 backdrop-blur md:hidden">
        <div className="flex gap-2">
          <button onClick={orderNow} aria-label="Order on WhatsApp" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#25D366] text-white"><WhatsAppIcon /></button>
          <button onClick={addBag} disabled={!product.in_stock} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-gold text-sm font-bold text-cream active:scale-[0.98] disabled:opacity-40">
            <BagIcon /> {product.in_stock ? `Add to bag · ${money(product.price * qty, cur)}` : "Sold out"}
          </button>
        </div>
      </div>

      {sizeGuide && (
        <Sheet open={guide} onClose={() => setGuide(false)} title={sizeGuide.title}>
          <div className="p-5"><Markdown text={sizeGuide.body} /></div>
        </Sheet>
      )}

      {zoom && product.images[img] && (
        <div className="fixed inset-0 z-[90] bg-bark/95" onClick={() => setZoom(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.images[img]} alt={product.name} className="h-full w-full object-contain" />
          <button className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-moss" aria-label="Close">✕</button>
        </div>
      )}
    </div>
  );
}
