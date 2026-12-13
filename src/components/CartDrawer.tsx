"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deliveryFor, money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Sheet } from "./Sheet";
import { ProductImage } from "./ProductImage";
import { imageFor } from "@/lib/colorImages";
import { Sparkle } from "./Sparkle";
import { BagIcon } from "./Icons";
import { GiftCartGroup, splitGiftLines } from "./gift/GiftCartGroup";

export function useCartLines() {
  const { cart, allProducts } = useStore();
  const lines = cart
    .map((c) => ({ ...c, product: allProducts.find((p) => p.id === c.product_id) }))
    .filter((l): l is typeof l & { product: NonNullable<typeof l.product> } => !!l.product);
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const count = cart.reduce((s, c) => s + c.qty, 0);
  return { lines, subtotal, count };
}

export function FreeDeliveryBar({ subtotal }: { subtotal: number }) {
  const { settings } = useStore();
  const goal = settings.free_delivery_over;
  if (!goal) return null;
  const left = goal - subtotal;
  const pct = Math.min(100, (subtotal / goal) * 100);
  return (
    <div className="rounded-2xl bg-paper p-3.5">
      <p className="text-xs text-moss">
        {left > 0 ? (
          <>Add <b>{money(left, settings.currency ?? "Rs.")}</b> more for <b>free delivery</b> 🌼</>
        ) : (
          <>Yay! Your order has <b>free delivery</b> 🌼</>
        )}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-linen">
        <div className="h-full rounded-full bg-gradient-to-r from-honey to-gold transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { cartOpen, setCartOpen, updateQty, removeFromCart, settings } = useStore();
  const { lines, subtotal, count } = useCartLines();
  const cur = settings.currency ?? "Rs.";
  const fee = deliveryFor(settings, subtotal);

  return (
    <Sheet
      open={cartOpen}
      onClose={() => setCartOpen(false)}
      side="right"
      title={<span>Your cart {count > 0 && <span className="text-base text-moss/60">({count})</span>}</span>}
      footer={
        lines.length > 0 && (
          <div className="space-y-3">
            <div className="flex justify-between text-sm text-moss"><span>Subtotal</span><span className="font-semibold">{money(subtotal, cur)}</span></div>
            <div className="flex justify-between text-sm text-moss"><span>Delivery</span><span>{fee ? money(fee, cur) : "Free"}</span></div>
            <div className="flex justify-between font-serif text-xl text-bark"><span>Total</span><span>{money(subtotal + fee, cur)}</span></div>
            <Link href="/checkout" onClick={() => setCartOpen(false)} className="flex h-12 w-full items-center justify-center btn-buy rounded-full text-sm font-bold transition active:scale-[0.98]">
              Checkout
            </Link>
            <button onClick={() => setCartOpen(false)} className="w-full text-center text-xs font-semibold text-moss/70 hover:text-gold">Keep shopping</button>
          </div>
        )
      }
    >
      {lines.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center p-10 text-center">
          <Sparkle className="h-20 w-20 text-olive/60" />
          <p className="mt-4 font-serif text-2xl text-moss">Your cart is empty</p>
          <p className="mt-1 text-sm text-moss/60">Tap &ldquo;Add to cart&rdquo; on anything you love.</p>
          <Link href="/shop" onClick={() => setCartOpen(false)} className="btn-nav mt-6 rounded-full px-6 py-3 text-sm font-semibold transition">Start shopping</Link>
        </div>
      ) : (
        <div className="space-y-4 p-5">
          <FreeDeliveryBar subtotal={subtotal} />
          {splitGiftLines(lines).boxes.map((b) => <GiftCartGroup key={b.id} id={b.id} lines={b.lines} cur={cur} />)}
          {splitGiftLines(lines).loose.map((l) => (
            <div key={l.key} className="flex gap-3.5">
              <Link href={`/product/${l.product.slug}`} onClick={() => setCartOpen(false)} className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl">
                <ProductImage src={imageFor(l.product, l.color)} alt={l.product.name} seed={l.product.id} />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2">
                  <p className="font-serif text-lg leading-tight text-bark">{l.product.name}</p>
                  <button onClick={() => removeFromCart(l.key)} className="h-6 shrink-0 text-xs text-moss/50 hover:text-[#a6483f]" aria-label="Remove">Remove</button>
                </div>
                <p className="text-xs text-moss/60">{[l.size && `Size ${l.size}`, l.color].filter(Boolean).join(" · ")}</p>
                <div className="mt-2 flex items-center justify-between">
                  <QtyStepper value={l.qty} onChange={(q) => updateQty(l.key, q)} small />
                  <span className="text-sm font-bold text-moss">{money(l.product.price * l.qty, cur)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  );
}

export function QtyStepper({ value, onChange, small }: { value: number; onChange: (v: number) => void; small?: boolean }) {
  const h = small ? "h-8 w-8" : "h-11 w-11";
  return (
    <div className="flex items-center rounded-full bg-white ring-1 ring-linen">
      <button type="button" onClick={() => onChange(value - 1)} className={`${h} text-lg text-moss disabled:opacity-30`} disabled={value <= 1} aria-label="Less">−</button>
      <span className="w-7 text-center text-sm font-bold">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} className={`${h} text-lg text-moss`} aria-label="More">+</button>
    </div>
  );
}

/** Little toast after something is added to the bag. */
export function AddedToast() {
  const { lastAdded, setCartOpen } = useStore();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!lastAdded) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(true);
    const t = setTimeout(() => setShow(false), 3200);
    return () => clearTimeout(t);
  }, [lastAdded]);
  if (!lastAdded) return null;
  return (
    <div className={`fixed inset-x-3 top-3 z-[70] mx-auto max-w-sm transition-all duration-300 sm:right-5 sm:left-auto sm:top-5 ${show ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-4 opacity-0"}`}>
      <div className="flex items-center gap-3 rounded-2xl bg-bark/95 p-3 pr-4 text-cream shadow-2xl backdrop-blur">
        <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg">
          <ProductImage src={imageFor(lastAdded.product, lastAdded.color)} alt="" seed={lastAdded.product.id} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-honey">Added to your cart</p>
          <p className="truncate text-sm font-semibold">{lastAdded.product.name}</p>
        </div>
        <button onClick={() => { setShow(false); setCartOpen(true); }} className="flex shrink-0 items-center gap-1.5 rounded-full bg-cream px-3 py-2 text-xs font-bold text-moss">
          <BagIcon className="h-4 w-4" /> View
        </button>
      </div>
    </div>
  );
}
