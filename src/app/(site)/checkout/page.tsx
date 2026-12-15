"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { linkOrderVisit } from "@/lib/analytics";
import { EXPRESS_KEY, checkCoupons, notifyOrder, placeOrder, saveGiftDelivery, useStore, type CouponPreview } from "@/lib/store";
import type { CartItem } from "@/lib/types";
import { cleanPhone, deliveryFor, money, orderWhatsappText } from "@/lib/format";
import { FreeDeliveryBar, QtyStepper, useCartLines } from "@/components/CartDrawer";
import { ProductImage } from "@/components/ProductImage";
import { imageFor } from "@/lib/colorImages";
import { Sparkle } from "@/components/Sparkle";
import { BagIcon, WhatsAppIcon } from "@/components/Icons";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { PaymentPicker, paymentMethods, type Slip } from "@/components/PaymentPicker";
import type { PaymentMethod } from "@/lib/types";
import { OrderSlip, type SlipData } from "@/components/OrderSlip";
import { KeepShopping } from "@/components/KeepShopping";
import { GiftCartGroup, splitGiftLines } from "@/components/gift/GiftCartGroup";
import { giftNotes } from "@/lib/gifts";
import { GiftDeliveryForm } from "@/components/gift/GiftDeliveryForm";
import { checkGiftDelivery, cleanGiftDelivery, emptyGiftDelivery, giftDeliveryNote, specialRequestLink, whenLabel, type GiftDelivery } from "@/lib/giftDelivery";

const supabaseConnected = !!supabase;

const SAVED = "itsmenina:customer";

export default function CheckoutPage() {
  const { settings, products, allProducts, cart, gifts, updateQty, removeFromCart, clearCart, loading } = useStore();
  const bag = useCartLines();
  // "Order just this" from a product page: one item, the bag is left alone.
  const [quick, setQuick] = useState<CartItem | null>(null);
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("quick")) return;
    try {
      const item = JSON.parse(sessionStorage.getItem(EXPRESS_KEY) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (item?.product_id) setQuick(item);
    } catch { /* ignore */ }
  }, []);
  const quickProduct = quick ? products.find((p) => p.id === quick.product_id) : undefined;
  const lines = quick ? (quickProduct ? [{ ...quick, product: quickProduct }] : []) : bag.lines;
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const changeQty = (key: string, q: number) => (quick ? setQuick({ ...quick, qty: Math.max(1, q) }) : updateQty(key, q));
  const removeLine = (key: string) => {
    if (quick) {
      sessionStorage.removeItem(EXPRESS_KEY);
      setQuick(null);
      window.history.replaceState(null, "", "/checkout");
    } else removeFromCart(key);
  };
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", city: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [remember, setRemember] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ order_no: string; link: string; email: string; method: PaymentMethod | null; total: number; slip: SlipData; bought: string[]; gift: GiftDelivery | null } | null>(null);
  // Gift orders: who receives it, the day it should arrive, anything special (agreed on WhatsApp).
  const hasGiftBox = !quick && lines.some((l) => l.gift);
  const [giftTicked, setGiftTicked] = useState(false);
  const isGift = hasGiftBox || giftTicked;
  const [giftDel, setGiftDel] = useState<GiftDelivery>(emptyGiftDelivery);
  // The name on the gift card is usually the receiver.
  const cardTo = hasGiftBox ? Object.values(gifts).find((g) => lines.some((l) => l.gift === g.id) && g.to)?.to ?? "" : "";
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (cardTo) setGiftDel((g) => (g.receiver_name ? g : { ...g, receiver_name: cardTo }));
  }, [cardTo]);
  const [code, setCode] = useState("");
  const [coupons, setCoupons] = useState<CouponPreview[]>([]);
  const [couponErr, setCouponErr] = useState("");
  const [checking, setChecking] = useState(false);
  const cur = settings.currency ?? "Rs.";
  const fee = deliveryFor(settings, subtotal);
  // Codes that work together are added up (each worked out on the item total), never more than the items.
  const discount = Math.min(subtotal, coupons.reduce((s, c) => s + c.discount, 0));
  const total = subtotal - discount + fee;

  // Payment: methods come from the admin settings. One method = chosen for them.
  const methods = paymentMethods(settings);
  const paymentsOn = settings.cod_enabled !== undefined;
  const [pickedMethod, setPickedMethod] = useState<PaymentMethod | null>(null);
  const method: PaymentMethod | null = methods.length === 1 ? methods[0] : pickedMethod && methods.includes(pickedMethod) ? pickedMethod : null;
  const [slip, setSlip] = useState<Slip | null>(null);
  const payBlock = !paymentsOn ? "" : !methods.length ? "paused" : !method ? "Choose how you want to pay" : method === "bank" && !slip ? "Upload your payment slip to continue" : "";

  // Check the applied codes again when the bag, phone or email changes, so the discount stays right
  // (first-order codes are checked against the phone and email).
  const bagKey = lines.map((l) => `${l.key}:${l.qty}`).join("|");
  const [contactKey, setContactKey] = useState("");
  const recheck = (list: CouponPreview[]) => {
    if (!list.length) return () => {};
    let alive = true;
    checkCoupons(list.map((c) => c.code), lines, form.phone, form.email, subtotal).then(({ data, error }) => {
      if (!alive) return;
      if (error || !data) {
        setCoupons([]);
        setCouponErr(`${error ?? "These codes no longer apply"}. We removed the code${list.length > 1 ? "s" : ""}.`);
      } else setCoupons(data);
    });
    return () => {
      alive = false;
    };
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => recheck(coupons), [bagKey, contactKey]);
  const contactDone = () => setContactKey(`${cleanPhone(form.phone)}|${form.email.trim().toLowerCase()}`);

  const applyCode = async (raw = code) => {
    setCouponErr("");
    setChecking(true);
    const { data, error } = await checkCoupons([...coupons.map((c) => c.code), raw], lines, form.phone, form.email, subtotal);
    setChecking(false);
    if (error || !data) return setCouponErr(error ?? "This code is not valid");
    setCoupons(data);
    setCode("");
  };
  const removeCode = (c: string) => {
    setCouponErr("");
    setCoupons((list) => list.filter((x) => x.code !== c));
  };
  const firstCode = (settings.discount_code ?? "").replace(/\s/g, "").toUpperCase();
  const canAddMore = coupons.length === 0 || (coupons.length < 3 && coupons.every((c) => c.combinable));

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SAVED) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (s) { setForm((f) => ({ ...f, ...s, notes: "" })); setRemember(true); }
    } catch { /* ignore */ }
  }, []);

  // Signed in: fill empty fields from the customer's saved details.
  const { user, profile } = useAuth();
  useEffect(() => {
    if (!profile) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm((f) => ({
      ...f,
      name: f.name || profile.full_name || "",
      phone: f.phone || profile.phone || "",
      address: f.address || profile.address || "",
      city: f.city || profile.city || "",
    }));
  }, [profile]);
  // Signed in with Google/email: use that address unless they typed another one.
  useEffect(() => {
    const e = profile?.email || user?.email;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (e) setForm((f) => (f.email ? f : { ...f, email: e }));
  }, [profile?.email, user?.email]);
  // The order emails update (12 SQL) is installed: ask for an email at checkout.
  const emailOn = !supabaseConnected || settings.order_alerts !== undefined;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (cleanPhone(form.phone).length < 9) return setErr("Please enter a phone number we can reach you on.");
    if (emailOn && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) return setErr("Please enter your email so we can send your order confirmation.");
    const gift = isGift ? cleanGiftDelivery(giftDel) : null;
    if (gift) {
      const problem = checkGiftDelivery(gift, settings);
      if (problem) return setErr(problem);
    }
    if (payBlock) return setErr(payBlock === "paused" ? "Online ordering is paused right now." : `${payBlock}.`);
    setBusy(true);
    // Gift boxes: what goes in each box, the wrapping and the card message, for the team packing it
    const giftNote = quick ? "" : giftNotes(cart, gifts, allProducts);
    const notes = [form.notes.trim(), gift ? giftDeliveryNote(gift) : "", giftNote].filter(Boolean).join("\n\n");
    const { data, error } = await placeOrder({
      ...form,
      notes,
      email: emailOn ? form.email.trim() : null,
      items: lines,
      coupons: coupons.map((c) => c.code),
      ...(paymentsOn && method ? { payment: method, slip: method === "bank" ? slip?.path ?? null : null } : {}),
    });
    setBusy(false);
    if (error || !data) {
      if (/slip/i.test(error ?? "")) setSlip(null);
      if (coupons.length && /code/i.test(error ?? "")) {
        setCoupons([]);
        setCouponErr(error ?? "");
        return setErr(`${error}. We removed the code${coupons.length > 1 ? "s" : ""}. Press the button again to order without ${coupons.length > 1 ? "them" : "it"}.`);
      }
      return setErr(error ?? "Something went wrong, please try again.");
    }
    const realDiscount = supabaseConnected ? data.discount : discount;
    const text = orderWhatsappText(
      settings,
      { order_no: data.order_no, ...form, notes },
      lines.map((l) => ({ name: l.product.name, qty: l.qty, price: l.product.price, size: l.size, color: l.color, sku: l.product.sku })),
      subtotal,
      supabaseConnected ? data.delivery_fee : fee,
      coupons.length ? { code: coupons.map((c) => c.code).join(" + "), discount: realDiscount, label: coupons.length === 1 ? coupons[0].label.replace(" · first order", "") : coupons.map((c) => c.label.replace(" · first order", "")).join(" + ") } : null,
      paymentsOn ? method : null,
    );
    const link = `https://wa.me/${cleanPhone(settings.whatsapp_number)}?text=${encodeURIComponent(text)}`;
    // Fill any blanks in the customer's saved details for next time.
    if (profile && (!profile.full_name || !profile.phone || !profile.address || !profile.city)) {
      supabase!.from("profiles").update({
        full_name: profile.full_name || form.name,
        phone: profile.phone || form.phone,
        address: profile.address || form.address,
        city: profile.city || form.city,
      }).eq("id", profile.id).then(() => {});
    }
    // Only keep details on this device if the customer asked us to (shared phones/computers).
    if (remember) localStorage.setItem(SAVED, JSON.stringify({ name: form.name, phone: form.phone, email: form.email, address: form.address, city: form.city }));
    else localStorage.removeItem(SAVED);
    localStorage.setItem("itsmenina:last-order", JSON.stringify({ order_no: data.order_no, phone: form.phone }));
    if (quick) sessionStorage.removeItem(EXPRESS_KEY);
    else clearCart();
    // Gift details first, so the admin email and the order list have them.
    if (gift) await saveGiftDelivery(data.order_no, form.phone, gift);
    // Email the admins the full order (and the customer a confirmation). WhatsApp is optional now.
    notifyOrder(data.order_no, form.phone);
    linkOrderVisit(data.order_no, form.phone);
    const finalTotal = supabaseConnected ? Number(data.total) || total : total;
    const orderSlip: SlipData = {
      order_no: data.order_no,
      created_at: new Date().toISOString(),
      status_label: "Received",
      name: form.name.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      items: lines.map((l) => ({ name: l.product.name, qty: l.qty, price: l.product.price, size: l.size, color: l.color })),
      subtotal,
      discount: realDiscount,
      discount_code: coupons.map((c) => c.code).join(" + ") || null,
      delivery_fee: supabaseConnected ? Number(data.delivery_fee) : fee,
      total: finalTotal,
      payment_method: paymentsOn ? method : null,
      payment_status: paymentsOn && method === "bank" ? "checking" : "unpaid",
    };
    setDone({ order_no: data.order_no, link, email: emailOn ? form.email.trim() : "", method: paymentsOn ? method : null, total: finalTotal, slip: orderSlip, bought: lines.map((l) => l.product.id), gift });
    window.scrollTo({ top: 0 });
  };

  if (done)
    return (
      <>
      <div className="relative mx-auto max-w-xl overflow-hidden px-6 pt-16 text-center">
        <Sparkle className="mx-auto h-20 w-20 text-olive" />
        <p className="mt-3 text-xs uppercase tracking-[0.3em] text-gold">Order {done.order_no}</p>
        <h1 className="mt-2 font-serif text-5xl text-bark">Thank you!</h1>
        <p className="mt-3 text-moss/75">
          Your order is placed. We&apos;ll contact you soon to confirm it
          {done.method === "bank" ? " once we check your payment slip" : done.method === "cod" ? `. You pay ${money(done.total, cur)} when your parcel arrives` : ""}.
        </p>
        {done.gift && (
          <div className="mt-6 rounded-2xl bg-[#fff3f6] p-5 text-left ring-1 ring-[#f6c1cf]">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#b8325a]">🎁 Gift delivery</p>
            <p className="mt-1 text-sm text-bark">
              <b>{whenLabel(done.gift, true)}</b>
              {done.gift.to_receiver ? <> to <b>{done.gift.receiver_name}</b>{done.gift.surprise ? ". We'll keep it a surprise and call you if the rider needs help." : "."}</> : " to you."}
            </p>
            {done.gift.special && settings.whatsapp_number && (
              <div className="mt-4 rounded-xl bg-white p-4 ring-2 ring-[#25d366]/60">
                <p className="text-sm font-extrabold text-bark">One more step for your special request</p>
                <p className="mt-1 text-xs text-moss/70">“{done.gift.special}”</p>
                <p className="mt-1 text-xs text-moss/70">Send it to us on WhatsApp. We&apos;ll tell you if we can do it and any extra cost before we pack your gift.</p>
                <a href={specialRequestLink(settings, done.gift, done.order_no)} target="_blank" rel="noreferrer" className="btn-wa mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold sm:w-auto">
                  <WhatsAppIcon /> Send my request on WhatsApp
                </a>
              </div>
            )}
          </div>
        )}
        {done.email && <p className="mt-2 text-sm text-moss/65">We&apos;re emailing a confirmation to <b className="text-bark">{done.email}</b>. If you don&apos;t see it in a few minutes, check your Spam or Promotions folder.</p>}
        <div className="mt-6 rounded-2xl bg-white/80 p-5 ring-1 ring-linen">
          <p className="text-sm font-semibold text-bark">Keep a copy of your order</p>
          <p className="mt-1 text-xs text-moss/65">Save your order slip to your phone, or print it / save it as a PDF.</p>
          <OrderSlip
            className="mt-4"
            data={done.slip}
            shop={{ store: settings.store_name ?? "itsmenina", currency: cur, whatsapp: settings.whatsapp_number, email: settings.contact_email, site: typeof window === "undefined" ? "" : window.location.origin }}
          />
        </div>
        <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link href="/track-order" className="btn-nav inline-flex items-center gap-2 rounded-full px-7 py-4 text-sm font-bold transition">Track my order</Link>
          <Link href="/shop" className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-4 text-sm font-bold text-bark ring-1 ring-linen transition hover:ring-gold">Keep shopping</Link>
        </div>
        <div className="mt-8 rounded-2xl bg-white/70 p-5 ring-1 ring-linen">
          <p className="text-sm text-moss/75">Want to chat about your order? <span className="text-moss/55">(optional)</span></p>
          <a href={done.link} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 btn-wa rounded-full px-6 py-3 text-sm font-bold">
            <WhatsAppIcon /> Send my order on WhatsApp
          </a>
        </div>
        <p className="mt-6 text-sm text-moss/60">
          Keep your order number <b>{done.order_no}</b>. You can check it anytime on <Link href="/track-order" className="font-semibold text-gold underline">Track order</Link>.
        </p>
      </div>
      <KeepShopping bought={done.bought} />
      </>
    );

  if (!loading && lines.length === 0)
    return (
      <div className="py-24 text-center">
        <Sparkle className="mx-auto h-20 w-20 text-olive/60" />
        <p className="mt-4 font-serif text-3xl text-moss">Your cart is empty</p>
        <Link href="/shop" className="btn-nav mt-6 inline-block rounded-full px-6 py-3 text-sm font-semibold transition">Start shopping</Link>
      </div>
    );

  const input = "w-full rounded-2xl bg-white px-4 py-3.5 text-[15px] ring-1 ring-linen outline-none transition focus:ring-2 focus:ring-gold";
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-8 sm:px-6">
      <h1 className="font-serif text-5xl text-bark">Checkout</h1>
      <p className="mt-1 text-moss/70">{paymentsOn ? "Choose how to pay and place your order right here. No need to message us." : "Place your order right here. We contact you to confirm it."}</p>

      <form onSubmit={submit} className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <section className="rounded-xl bg-white/70 p-5 ring-1 ring-linen sm:p-7">
            <h2 className="font-serif text-2xl text-bark">Your details</h2>
            <div className="mt-4 grid gap-3">
              <input className={input} required autoComplete="name" placeholder="Full name" value={form.name} onChange={set("name")} />
              <input className={input} required type="tel" autoComplete="tel" inputMode="tel" placeholder="Phone / WhatsApp number" value={form.phone} onChange={set("phone")} onBlur={contactDone} />
              {emailOn && <input className={input} required type="email" autoComplete="email" inputMode="email" placeholder="Email (for your order confirmation)" value={form.email} onChange={set("email")} onBlur={contactDone} />}
            </div>
          </section>
          {!hasGiftBox && !quick && (
            <label className={`flex cursor-pointer items-center gap-3 rounded-xl p-4 ring-1 transition ${giftTicked ? "bg-[#fff3f6] ring-[#b8325a]" : "bg-white/70 ring-linen hover:ring-[#f6c1cf]"}`}>
              <input type="checkbox" checked={giftTicked} onChange={(e) => setGiftTicked(e.target.checked)} className="h-5 w-5 accent-[#b8325a]" />
              <span className="text-sm">
                <b className="text-bark">🎁 This order is a gift</b>
                <span className="block text-xs text-moss/60">Send it to someone on a special day, keep it a surprise, or ask for something special.</span>
              </span>
            </label>
          )}
          {isGift && <GiftDeliveryForm value={giftDel} onChange={setGiftDel} settings={settings} />}
          <section className="rounded-xl bg-white/70 p-5 ring-1 ring-linen sm:p-7">
            <h2 className="font-serif text-2xl text-bark">{isGift && giftDel.to_receiver ? `${giftDel.receiver_name.trim() ? `${giftDel.receiver_name.trim().split(" ")[0]}'s` : "Their"} delivery address` : "Delivery address"}</h2>
            <div className="mt-4 grid gap-3">
              <textarea className={`${input} min-h-24`} required autoComplete="street-address" placeholder="House number, street, area" value={form.address} onChange={set("address")} />
              <input className={input} required autoComplete="address-level2" placeholder="City / town" value={form.city} onChange={set("city")} />
              <textarea className={`${input} min-h-20`} placeholder={isGift ? "Anything else we should know? (optional)" : "Anything we should know? (optional, e.g. gift note)"} value={form.notes} onChange={set("notes")} />
              <label className="flex items-start gap-2.5 pt-1 text-sm text-moss/80">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#1e2a44]" />
                <span>Remember my details on this device <span className="block text-xs text-moss/55">Don&apos;t tick this on a shared phone or computer.</span></span>
              </label>
            </div>
          </section>
          <PaymentPicker settings={settings} total={total} method={method} onMethod={setPickedMethod} slip={slip} onSlip={setSlip} />
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl bg-paper p-5 sm:p-7">
            <h2 className="font-serif text-2xl text-bark">{quick ? "Quick order" : "Your cart"}</h2>
            {quick && <p className="mt-1 text-xs text-moss/60">Just this item. Anything in your cart stays there for later.</p>}
            <div className="mt-4 space-y-4">
              {splitGiftLines(lines).boxes.map((b) => <GiftCartGroup key={b.id} id={b.id} lines={b.lines} cur={cur} />)}
              {splitGiftLines(lines).loose.map((l) => (
                <div key={l.key} className="flex gap-3">
                  <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl"><ProductImage src={imageFor(l.product, l.color)} alt="" seed={l.product.id} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-tight text-bark">{l.product.name}</p>
                    <p className="text-xs text-moss/60">{[l.size && `Size ${l.size}`, l.color].filter(Boolean).join(" · ")}</p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <QtyStepper small value={l.qty} onChange={(q) => changeQty(l.key, q)} />
                      <span className="text-sm font-bold text-moss">{money(l.product.price * l.qty, cur)}</span>
                    </div>
                    <button type="button" onClick={() => removeLine(l.key)} className="mt-1 text-[11px] text-moss/50 hover:text-[#a6483f]">Remove</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5"><FreeDeliveryBar subtotal={subtotal} /></div>
            <div className="mt-5 border-t border-linen pt-4">
              <p className="text-sm font-semibold text-bark">{coupons.length ? "Your codes" : "Have a coupon code?"}</p>
              {coupons.map((c) => (
                <div key={c.code} className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-[#bfe3cc]">
                  <span className="text-sm">
                    <b className="font-mono tracking-wider text-bark">{c.code}</b>
                    <span className="ml-2 text-[#1d9b50]">{c.label} applied</span>
                  </span>
                  <button type="button" onClick={() => removeCode(c.code)} className="text-xs font-semibold text-moss/60 hover:text-sale">Remove</button>
                </div>
              ))}
              {firstCode && !coupons.some((c) => c.code === firstCode) && canAddMore && (
                <button
                  type="button"
                  disabled={checking}
                  onClick={() => applyCode(firstCode)}
                  className="mt-2 flex w-full items-center justify-between gap-3 rounded-xl border-2 border-dashed border-gold/60 bg-lemon/60 px-4 py-2.5 text-left transition hover:border-gold disabled:opacity-60"
                >
                  <span className="text-sm text-bark">
                    <b>First order?</b> Get 10% off with <b className="font-mono tracking-wider">{firstCode}</b>
                    <span className="block text-[11px] text-moss/60">No account needed</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-honey px-3.5 py-1.5 text-xs font-extrabold text-bark">{checking ? "…" : "Add"}</span>
                </button>
              )}
              {canAddMore && (
                <div className="mt-2 flex gap-2">
                  <input
                    className="min-w-0 flex-1 rounded-xl bg-white px-4 py-3 font-mono text-sm uppercase tracking-wider ring-1 ring-linen outline-none placeholder:font-sans placeholder:normal-case placeholder:tracking-normal focus:ring-2 focus:ring-gold"
                    placeholder={coupons.length ? "Add another code" : "Enter code"}
                    value={code}
                    maxLength={30}
                    autoCapitalize="characters"
                    onChange={(e) => { setCode(e.target.value); setCouponErr(""); }}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (code.trim()) applyCode(); } }}
                  />
                  <button type="button" onClick={() => applyCode()} disabled={!code.trim() || checking} className="btn-nav rounded-xl px-5 text-sm font-bold transition disabled:opacity-50">
                    {checking ? "…" : "Apply"}
                  </button>
                </div>
              )}
              {couponErr && (
                <p className="mt-2 text-xs font-medium text-sale">
                  {couponErr}
                  {/sign in/i.test(couponErr) && !user && (
                    <>. <a href="/account" onClick={(e) => { e.preventDefault(); window.location.href = `/account?next=${encodeURIComponent(window.location.pathname + window.location.search)}`; }} className="font-bold underline">Sign in</a> (your cart stays as it is).</>
                  )}
                </p>
              )}
              <p className="mt-1.5 text-[11px] text-moss/50">
                {coupons.length && !canAddMore
                  ? coupons.length >= 3 ? "Up to 3 codes per order." : "This code can't be used with other codes."
                  : `Some codes can be used together. Their discounts add up.${!user && supabaseConnected ? " Codes other than the first-order code need you to sign in." : ""}`}
              </p>
            </div>
            <div className="mt-4 space-y-2 border-t border-linen pt-4 text-sm text-moss">
              <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal, cur)}</span></div>
              {coupons.filter((c) => c.discount > 0).map((c) => (
                <div key={c.code} className="flex justify-between text-[#1d9b50]"><span>Coupon {c.code}</span><span>−{money(c.discount, cur)}</span></div>
              ))}
              <div className="flex justify-between"><span>Delivery</span><span>{fee ? money(fee, cur) : "Free"}</span></div>
              <div className="flex justify-between pt-1 font-serif text-2xl text-bark"><span>Total</span><span>{money(total, cur)}</span></div>
              {paymentsOn && method && (
                <div className="flex justify-between text-xs text-moss/70"><span>Payment</span><span className="font-semibold">{method === "bank" ? (slip ? "Bank deposit · slip uploaded ✓" : "Bank deposit · slip needed") : "Cash on delivery"}</span></div>
              )}
            </div>
            {err && <p className="mt-4 rounded-xl bg-[#fbeeec] p-3 text-sm text-[#a6483f]">{err}</p>}
            <button disabled={busy || !!payBlock} className="mt-5 flex h-14 w-full items-center justify-center gap-2 btn-buy rounded-full text-[15px] font-bold shadow-lg shadow-[#ff6b35]/25 transition active:scale-[0.98] disabled:opacity-60">
              <BagIcon /> {busy ? "Placing your order…" : payBlock && payBlock !== "paused" ? payBlock : `Place order · ${money(total, cur)}`}
            </button>
            <p className="mt-3 text-center text-xs text-moss/60">{method === "bank" ? "Bank deposit · we check your slip and confirm your order" : method === "cod" ? "Cash on delivery · pay when it arrives" : "Cash on delivery or bank deposit"}</p>
            {settings.whatsapp_number && (
              <p className="mt-2 text-center text-xs text-moss/60">
                Prefer to chat?{" "}
                <a href={`https://wa.me/${cleanPhone(settings.whatsapp_number)}?text=${encodeURIComponent(`Hi ${settings.store_name}! I'd like to order:\n${lines.map((l) => `- ${l.qty} x ${l.product.name}${[l.size && `Size ${l.size}`, l.color].filter(Boolean).length ? ` (${[l.size && `Size ${l.size}`, l.color].filter(Boolean).join(", ")})` : ""}`).join("\n")}`)}`} target="_blank" rel="noreferrer" className="font-semibold text-[#1d9b50] underline">Order on WhatsApp instead</a>
              </p>
            )}
            <p className="mt-2 text-center text-[11px] leading-snug text-moss/55">By placing your order you agree to our <Link href="/info/terms" className="underline">Terms</Link> and <Link href="/info/privacy" className="underline">Privacy policy</Link>. We use your details only to deliver your order.</p>
          </div>
        </aside>
      </form>
    </div>
  );
}
