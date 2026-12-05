"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { logOrderClick, useFavourites, useStore } from "@/lib/store";
import { money, whatsappLink } from "@/lib/format";
import { ProductImage } from "@/components/ProductImage";
import { Heart, ProductCard } from "@/components/ProductCard";
import { WhatsAppIcon } from "@/components/Icons";
import { DandelionMark } from "@/components/Dandelion";

export function ProductView() {
  const { slug } = useParams<{ slug: string }>();
  const { products, categories, settings, loading } = useStore();
  const { has, toggle } = useFavourites();
  const product = products.find((p) => p.slug === decodeURIComponent(slug));
  const [img, setImg] = useState(0);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [needOption, setNeedOption] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (product) document.title = `${product.name} · ${settings.store_name}`;
  }, [product, settings.store_name]);

  if (loading) return <div className="mx-auto h-[70vh] max-w-6xl animate-pulse px-4 py-10"><div className="h-full rounded-3xl bg-linen" /></div>;
  if (!product)
    return (
      <div className="py-24 text-center">
        <DandelionMark className="mx-auto h-20 w-20 text-olive/60" />
        <p className="mt-4 font-serif text-3xl text-moss">This little seed has floated away.</p>
        <Link href="/shop" className="mt-4 inline-block font-semibold text-gold">Back to the shop →</Link>
      </div>
    );

  const cat = categories.find((c) => c.id === product.category_id);
  const images = product.images.length ? product.images : [null];
  const related = products.filter((p) => p.id !== product.id && p.category_id === product.category_id).slice(0, 4);
  const onSale = product.compare_at_price && product.compare_at_price > product.price;
  const currency = settings.currency ?? "Rs.";

  const order = () => {
    if ((product.sizes.length && !size) || (product.colors.length && !color)) {
      setNeedOption(true);
      return;
    }
    const opts = [size && `Size ${size}`, color && `Colour ${color}`, qty > 1 && `Qty ${qty}`].filter(Boolean).join(", ");
    logOrderClick(product, opts);
    const url = whatsappLink(settings, product, { size, color, qty, pageUrl: window.location.href });
    window.open(url, "_blank", "noopener");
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

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:pb-10">
      <nav className="mb-5 text-xs text-moss/60">
        <Link href="/shop" className="hover:text-gold">Shop</Link>
        {cat && <> / <Link href={`/shop?category=${cat.slug}`} className="hover:text-gold">{cat.name}</Link></>}
      </nav>

      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        {/* Gallery */}
        <div>
          <div
            className="no-scrollbar flex aspect-[4/5] snap-x snap-mandatory overflow-x-auto rounded-[2rem] bg-paper shadow-[0_12px_40px_-18px_rgba(61,61,34,0.45)]"
            onScroll={(e) => {
              const el = e.currentTarget;
              setImg(Math.round(el.scrollLeft / el.clientWidth));
            }}
            id="gallery"
          >
            {images.map((src, i) => (
              <div key={i} className="h-full w-full shrink-0 snap-center">
                <ProductImage src={src} alt={product.name} seed={product.id} />
              </div>
            ))}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {images.map((src, i) => (
                <button
                  key={i}
                  onClick={() => {
                    const g = document.getElementById("gallery");
                    g?.scrollTo({ left: g.clientWidth * i, behavior: "smooth" });
                  }}
                  className={`h-16 w-14 overflow-hidden rounded-xl ring-2 transition ${img === i ? "ring-gold" : "ring-transparent opacity-70"}`}
                >
                  <ProductImage src={src} alt="" seed={product.id} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="md:pt-4">
          {product.collab_brand && <p className="text-xs uppercase tracking-[0.25em] text-olive">itsmenina × {product.collab_brand}</p>}
          <h1 className="mt-1 font-serif text-4xl leading-tight text-bark sm:text-5xl">{product.name}</h1>
          <p className="mt-3 text-2xl font-semibold text-moss">
            {money(product.price, currency)}
            {onSale && <span className="ml-3 text-lg font-normal text-moss/50 line-through">{money(product.compare_at_price, currency)}</span>}
          </p>
          {!product.in_stock && <p className="mt-2 inline-block rounded-full bg-paper px-3 py-1 text-xs font-semibold text-moss">Sold out, ask us about a restock</p>}

          {product.description && <p className="mt-6 whitespace-pre-line leading-relaxed text-moss/80">{product.description}</p>}

          {product.sizes.length > 0 && (
            <OptionGroup label="Size" options={product.sizes} value={size} onChange={(v) => { setSize(v); setNeedOption(false); }} />
          )}
          {product.colors.length > 0 && (
            <OptionGroup label="Colour" options={product.colors} value={color} onChange={(v) => { setColor(v); setNeedOption(false); }} />
          )}

          <div className="mt-6 flex items-center gap-3">
            <span className="text-sm font-semibold text-moss">Quantity</span>
            <div className="flex items-center rounded-full bg-white ring-1 ring-linen">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-10 w-10 text-lg text-moss" aria-label="Less">−</button>
              <span className="w-8 text-center font-semibold">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(20, q + 1))} className="h-10 w-10 text-lg text-moss" aria-label="More">+</button>
            </div>
          </div>

          {needOption && <p className="mt-4 text-sm font-semibold text-[#b0584f]">Please choose a {product.sizes.length && !size ? "size" : "colour"} first 🌼</p>}

          <div className="mt-7 hidden gap-3 md:flex">
            <OrderButton onClick={order} soldOut={!product.in_stock} />
            <IconBtn onClick={() => toggle(product.id)} label="Save" active={has(product.id)}><Heart filled={has(product.id)} /></IconBtn>
            <IconBtn onClick={share} label={copied ? "Link copied" : "Share"}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M12 15V3m0 0L8 7m4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
            </IconBtn>
          </div>
          {copied && <p className="mt-2 text-xs text-olive">Link copied!</p>}

          <div className="mt-8 rounded-3xl bg-paper p-5 text-sm text-moss/80">
            <p className="font-serif text-lg text-bark">How ordering works</p>
            <p className="mt-1">Tap the button and WhatsApp opens with this item already written for you. We confirm delivery and payment with you right there in the chat.</p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="font-serif text-3xl text-bark">You might also love</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Sticky mobile order bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-linen bg-cream/95 p-3 pr-20 backdrop-blur md:hidden">
        <button onClick={() => toggle(product.id)} className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ring-1 ring-linen ${has(product.id) ? "text-[#c0605a]" : "text-moss"}`} aria-label="Save">
          <Heart filled={has(product.id)} />
        </button>
        <OrderButton onClick={order} soldOut={!product.in_stock} />
      </div>
    </div>
  );
}

function OrderButton({ onClick, soldOut }: { onClick: () => void; soldOut: boolean }) {
  return (
    <button
      onClick={onClick}
      className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 text-sm font-bold text-white shadow-lg shadow-[#25D366]/30 transition hover:brightness-95 active:scale-[0.98]"
    >
      <WhatsAppIcon />
      {soldOut ? "Ask about restock" : "Order on WhatsApp"}
    </button>
  );
}

function IconBtn({ onClick, label, active, children }: { onClick: () => void; label: string; active?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={label} aria-label={label} className={`grid h-12 w-12 place-items-center rounded-full bg-white ring-1 ring-linen transition hover:ring-gold ${active ? "text-[#c0605a]" : "text-moss"}`}>
      {children}
    </button>
  );
}

function OptionGroup({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="mt-6">
      <p className="text-sm font-semibold text-moss">
        {label}{value && <span className="font-normal text-moss/60">: {value}</span>}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={`min-w-12 rounded-full px-4 py-2 text-sm transition ${value === o ? "bg-moss text-cream" : "bg-white text-moss ring-1 ring-linen hover:ring-gold"}`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
