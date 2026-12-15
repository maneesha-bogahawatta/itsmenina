"use client";

import { useState } from "react";
import { supabase, IMAGE_BUCKET } from "@/lib/supabase";
import { money } from "@/lib/format";
import { GIFT_BOX_SLUG, GIFT_FEE_SLUG, GIFT_WRAP_SLUG } from "@/lib/gifts";
import type { Product } from "@/lib/types";
import type { AdminData } from "./page";
import { Btn, Field, Modal, Toggle, compressImage, inputCls } from "./ui";

type Kind = "box" | "wrap" | "fee";
type Draft = { id?: string; kind: Kind; name: string; description: string; price: string; image: string | null; shown: boolean };

const KIND = {
  box: { slug: GIFT_BOX_SLUG, title: "Boxes", add: "+ Add a box", hint: "Shoppers pick one box for each gift." },
  wrap: { slug: GIFT_WRAP_SLUG, title: "Wrapping", add: "+ Add a wrapping", hint: "Ribbons, paper, flowers. Shoppers pick one." },
  fee: { slug: GIFT_FEE_SLUG, title: "Gift packing charge", add: "+ Add a packing charge", hint: "Added once to every gift box, for packing by hand and writing the card." },
} as const;

/**
 * Admin → Gift boxes. Every price the gift box builder charges lives here:
 * each box, each wrapping, and the packing charge added to every gift box.
 * They are products in hidden categories, so checkout charges them like any other item.
 */
export function GiftBoxTab({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const [edit, setEdit] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const cur = data.settings?.currency ?? "Rs.";
  const cat = (k: Kind) => data.categories.find((c) => c.slug === KIND[k].slug);
  const list = (k: Kind) => data.products.filter((p) => p.category_id && p.category_id === cat(k)?.id);
  const ready = cat("box") && cat("wrap") && cat("fee");

  const open = (kind: Kind, p?: Product) =>
    setEdit(
      p
        ? { id: p.id, kind, name: p.name, description: p.description ?? "", price: String(p.price), image: p.images[0] ?? null, shown: p.in_stock }
        : { kind, name: kind === "fee" ? "Gift packing & message card" : "", description: "", price: kind === "fee" ? "200" : "", image: null, shown: true },
    );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    const price = Number(edit.price);
    if (!edit.name.trim()) return setErr("Please add a name");
    if (!Number.isFinite(price) || price < 0) return setErr("Please enter a price (0 or more)");
    setBusy(true);
    setErr("");
    const row = {
      name: edit.name.trim(),
      description: edit.description.trim() || null,
      price,
      images: edit.image ? [edit.image] : [],
      in_stock: edit.shown,
    };
    const res = edit.id
      ? await supabase!.from("products").update(row).eq("id", edit.id)
      : await supabase!.from("products").insert({
          ...row,
          slug: `${KIND[edit.kind].slug}-${Math.random().toString(36).slice(2, 8)}`,
          category_id: cat(edit.kind)!.id,
          is_published: true,
          is_new: false,
          sort_order: list(edit.kind).length + 1,
        });
    setBusy(false);
    if (res.error) return setErr(res.error.message);
    setEdit(null);
    reload();
  };

  const remove = async () => {
    if (!edit?.id || !confirm("Delete this option? Orders that already have it keep it.")) return;
    await supabase!.from("products").delete().eq("id", edit.id);
    setEdit(null);
    reload();
  };

  const upload = async (f?: File) => {
    if (!f || !edit) return;
    setErr("");
    const blob = await compressImage(f);
    const path = `products/gift-${Date.now()}.webp`;
    const { error } = await supabase!.storage.from(IMAGE_BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
    if (error) return setErr(error.message);
    setEdit({ ...edit, image: supabase!.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl });
  };

  if (!ready)
    return (
      <div className="rounded-2xl bg-lemon p-5 text-sm text-moss ring-1 ring-honey/50">
        <p className="font-semibold text-bark">The gift box builder isn&apos;t set up yet</p>
        <p className="mt-1">
          Run <code>supabase/updates/17_gift_boxes.sql</code> in Supabase → SQL Editor. Until then the shop offers two free built-in boxes and wrappings with no packing charge.
        </p>
      </div>
    );

  const fee = list("fee").find((p) => p.in_stock && p.price > 0);

  return (
    <div className="space-y-8">
      <div className="rounded-2xl bg-[#fff3f6] p-4 text-sm text-moss ring-1 ring-[#f6c1cf]">
        <p className="font-semibold text-bark">🎁 What a shopper pays for a gift box</p>
        <p className="mt-1">
          Their treats + the box they pick + the wrapping they pick + {fee ? <b>{money(fee.price, cur)} {fee.name.toLowerCase()}</b> : <b>no packing charge (shown as &ldquo;on us 💛&rdquo;)</b>}.
          Every extra shows on the gift box page with what they get for it, before they add it to the cart.
        </p>
      </div>

      <LeadDays data={data} reload={reload} />

      {(["box", "wrap", "fee"] as Kind[]).map((k) => (
        <section key={k}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl text-bark">{KIND[k].title}</h2>
              <p className="text-xs text-moss/60">{KIND[k].hint}</p>
            </div>
            {(k !== "fee" || list("fee").length === 0) && <Btn onClick={() => open(k)}>{KIND[k].add}</Btn>}
          </div>
          {list(k).length === 0 ? (
            <p className="rounded-2xl border-2 border-dashed border-linen p-5 text-center text-sm text-moss/60">
              {k === "fee" ? "No packing charge: shoppers see packing and the card as free." : "None yet. Shoppers get the built-in free option until you add one."}
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {list(k).map((p) => (
                <button key={p.id} onClick={() => open(k, p)} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 ring-linen transition hover:ring-gold">
                  <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#fff3f6] text-2xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.images[0] ? <img src={p.images[0]} alt="" className="h-full w-full object-cover" /> : k === "box" ? "📦" : k === "wrap" ? "🎀" : "💝"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-bark">{p.name}</p>
                    <p className="truncate text-xs text-moss/60">{p.description || "No description"}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-bark">{p.price ? money(p.price, cur) : "Free"}</p>
                    <p className={`text-[11px] font-semibold ${p.in_stock ? "text-mint" : "text-moss/50"}`}>{p.in_stock ? "Showing" : "Hidden"}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      ))}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Edit" : KIND[edit?.kind ?? "box"].add.replace("+ ", "")}>
        {edit && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Name" hint={edit.kind === "fee" ? "Shown to shoppers, e.g. Gift packing & message card" : undefined}>
              <input className={inputCls} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </Field>
            <Field label="Price" hint={`${cur}${edit.kind === "fee" ? " · added once per gift box. 0 = free" : " · 0 = included"}`}>
              <input className={inputCls} inputMode="decimal" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value.replace(/[^\d.]/g, "") })} />
            </Field>
            <Field label={edit.kind === "fee" ? "What they get for it" : "Short description"} hint="one line, shown under the name">
              <input
                className={inputCls}
                placeholder={edit.kind === "fee" ? "Packed by hand with tissue paper, and your message written on a card." : "Soft pink box with a lid. Keeps forever."}
                value={edit.description}
                onChange={(e) => setEdit({ ...edit, description: e.target.value })}
              />
            </Field>
            {edit.kind !== "fee" && (
              <Field label="Photo" hint="optional · without one, a drawing in a matching colour shows">
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 overflow-hidden rounded-xl bg-paper">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {edit.image && <img src={edit.image} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <label className="cursor-pointer rounded-full bg-white px-4 py-2 text-sm font-semibold text-moss ring-1 ring-linen hover:ring-gold">
                    {edit.image ? "Change photo" : "Upload photo"}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
                  </label>
                  {edit.image && <button type="button" onClick={() => setEdit({ ...edit, image: null })} className="text-xs text-moss/60 hover:text-sale">Remove</button>}
                </div>
              </Field>
            )}
            <Toggle checked={edit.shown} onChange={(v) => setEdit({ ...edit, shown: v })} label={edit.kind === "fee" ? "Charge it on gift boxes" : "Show it in the gift box builder"} />
            {err && <p className="text-sm text-sale">{err}</p>}
            <div className="flex items-center justify-between gap-3 pt-2">
              {edit.id ? <Btn type="button" variant="danger" onClick={remove}>Delete</Btn> : <span />}
              <div className="flex gap-2">
                <Btn type="button" variant="ghost" onClick={() => setEdit(null)}>Cancel</Btn>
                <Btn type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Btn>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

/** How many days the team needs before a gift can be delivered. Checkout won't offer an earlier day. */
function LeadDays({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const installed = data.settings?.gift_lead_days !== undefined;
  const [days, setDays] = useState(String(data.settings?.gift_lead_days ?? 2));
  const [state, setState] = useState<"" | "saving" | "saved" | "error">("");
  if (!installed)
    return (
      <div className="rounded-2xl bg-lemon p-4 text-sm text-moss ring-1 ring-honey/50">
        <p className="font-semibold text-bark">🚚 Gift delivery days</p>
        <p className="mt-1">
          Gift orders already ask for the receiver, the delivery day and special requests (they are in the order note). Run <code>supabase/updates/20_gift_delivery.sql</code> to
          also get the &ldquo;Gift deliveries&rdquo; list in Orders sorted by day, and to set how many days you need here. Until then the earliest day is 2 days after the order.
        </p>
      </div>
    );
  const save = async () => {
    const n = Math.round(Number(days));
    if (!Number.isFinite(n) || n < 0 || n > 30) return setState("error");
    setState("saving");
    const { error } = await supabase!.from("settings").update({ gift_lead_days: n }).eq("id", 1);
    setState(error ? "error" : "saved");
    if (!error) reload();
  };
  return (
    <section className="rounded-2xl bg-white p-4 ring-1 ring-linen">
      <h2 className="font-serif text-xl text-bark">🚚 Gift delivery days</h2>
      <p className="text-xs text-moss/60">
        At checkout, gift orders pick the day it should arrive. The earliest day they can pick is this many days after the order. Faster requests come to you on WhatsApp.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} w-24`} inputMode="numeric" value={days} onChange={(e) => { setDays(e.target.value.replace(/[^\d]/g, "").slice(0, 2)); setState(""); }} />
        <span className="text-sm text-moss">days to pack and send</span>
        <Btn onClick={save} disabled={state === "saving"}>{state === "saving" ? "Saving…" : "Save"}</Btn>
        {state === "saved" && <span className="text-sm text-mint">Saved ✓</span>}
        {state === "error" && <span className="text-sm text-sale">Use a number from 0 to 30</span>}
      </div>
    </section>
  );
}
