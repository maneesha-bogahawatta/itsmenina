"use client";

import { useState } from "react";
import { supabase, IMAGE_BUCKET } from "@/lib/supabase";
import { money, slugify } from "@/lib/format";
import { GIFT_FOR, OCCASIONS, isPackagingCategory } from "@/lib/gifts";
import { autoGiftFor, autoOccasions, cleanTags } from "@/lib/labels";
import { chartImage } from "@/lib/sizeCharts";
import { cleanColorImages } from "@/lib/colorImages";
import { ProductImage } from "@/components/ProductImage";
import type { Product } from "@/lib/types";
import type { AdminData } from "./page";
import { Btn, Field, Modal, Toggle, compressImage, inputCls } from "./ui";

type Draft = Omit<Product, "id" | "price" | "compare_at_price" | "stock_qty"> & {
  id?: string;
  price: string;
  compare_at_price: string;
  stock_qty: string;
  sizesText: string;
  colorsText: string;
};

const AUDIENCE_LABEL: Record<string, string> = { girls: "Women", boys: "Men", kids: "Kids", everyone: "Everyone" };
const catLabel = (cats: { id: string; name: string; audience: string }[], id: string | null) => {
  const c = cats.find((x) => x.id === id);
  return c ? `${c.name} · ${AUDIENCE_LABEL[c.audience]}` : "No category (not in any menu)";
};

const empty = (categoryId: string | null): Draft => ({
  name: "",
  slug: "",
  description: "",
  price: "",
  compare_at_price: "",
  category_id: categoryId,
  images: [],
  sizes: [],
  colors: [],
  sizesText: "",
  colorsText: "",
  in_stock: true,
  featured: false,
  is_published: true,
  collab_brand: "",
  sku: "",
  stock_qty: "",
  details: "",
  is_new: true,
  best_seller: false,
  sort_order: 0,
  size_guide: null,
  color_images: {},
  gift_for: [],
  occasions: [],
  tags: [],
});

export function ProductsTab({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const [editing, setEditing] = useState<Draft | null>(null);
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const currency = data.settings?.currency ?? "Rs.";

  // Gift box options (boxes, wrapping, packing charge) are managed in the Gift boxes tab
  const giftCats = new Set(data.categories.filter(isPackagingCategory).map((c) => c.id));
  const list = data.products.filter(
    (p) => !(p.category_id && giftCats.has(p.category_id)) && (!filter || p.category_id === filter) && (!q || p.name.toLowerCase().includes(q.toLowerCase()) || (p.tags ?? []).some((t) => t.includes(q.toLowerCase().replace(/#/g, "")))),
  );

  const open = (p?: Product) =>
    setEditing(
      p
        ? {
            ...p,
            price: String(p.price),
            compare_at_price: p.compare_at_price ? String(p.compare_at_price) : "",
            sizesText: p.sizes.join(", "),
            colorsText: p.colors.join(", "),
            collab_brand: p.collab_brand ?? "",
            description: p.description ?? "",
            sku: p.sku ?? "",
            details: p.details ?? "",
            stock_qty: p.stock_qty == null ? "" : String(p.stock_qty),
            size_guide: p.size_guide ?? null,
            color_images: p.color_images ?? {},
            gift_for: p.gift_for ?? [],
            occasions: p.occasions ?? [],
            tags: p.tags ?? [],
          }
        : empty(filter || null),
    );

  const quick = async (p: Product, patch: Partial<Product>) => {
    await supabase!.from("products").update(patch).eq("id", p.id);
    reload();
  };

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <input className={`${inputCls} sm:w-56`} placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={`${inputCls} sm:w-48`} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All categories</option>
            {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <Btn onClick={() => open()} className="py-3">+ Add product</Btn>
      </div>

      {list.length === 0 && <p className="py-16 text-center text-moss/60">No products yet. Tap “Add product” to create your first one 🌼</p>}

      <div className="grid gap-3">
        {list.map((p) => (
          <div key={p.id} className="flex items-center gap-4 rounded-2xl bg-white p-3 ring-1 ring-linen">
            <button onClick={() => open(p)} className="h-20 w-16 shrink-0 overflow-hidden rounded-xl">
              <ProductImage src={p.images[0]} alt="" seed={p.id} />
            </button>
            <button onClick={() => open(p)} className="min-w-0 flex-1 text-left">
              <p className="truncate font-semibold text-bark">{p.name}</p>
              <p className="text-sm text-moss/70">
                {money(p.price, currency)} · {catLabel(data.categories, p.category_id)}
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
                {!p.is_published && <span className="rounded-full bg-linen px-2 py-0.5">Hidden</span>}
                {!p.in_stock && <span className="rounded-full bg-[#f3dcd8] px-2 py-0.5">Sold out</span>}
                {p.is_new && <span className="rounded-full bg-[#eef0dc] px-2 py-0.5">New</span>}
                {p.best_seller && <span className="rounded-full bg-[#f1e3bd] px-2 py-0.5">★ Best seller</span>}
                {p.stock_qty != null && <span className="rounded-full bg-paper px-2 py-0.5">{p.stock_qty} left</span>}
                {p.collab_brand && <span className="rounded-full bg-[#e4e4cf] px-2 py-0.5">× {p.collab_brand}</span>}
                {(p.tags ?? []).slice(0, 4).map((t) => <span key={t} className="rounded-full bg-[#fdecef] px-2 py-0.5 text-[#b8325a]">#{t}</span>)}
              </div>
            </button>
            <div className="hidden flex-col gap-2 sm:flex">
              <Toggle checked={p.in_stock} onChange={(v) => quick(p, { in_stock: v })} label="In stock" />
              <Toggle checked={p.is_published} onChange={(v) => quick(p, { is_published: v })} label="Visible" />
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <ProductForm
          draft={editing}
          data={data}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await reload(); }}
        />
      )}
    </div>
  );
}

function ProductForm({ draft, data, onClose, onSaved }: { draft: Draft; data: AdminData; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState<Draft>(draft);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [err, setErr] = useState("");
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const upload = async (files: FileList | null, forColor?: string) => {
    if (!files?.length) return;
    setErr("");
    setUploading(files.length);
    const urls: string[] = [];
    for (const f of Array.from(files)) {
      try {
        const blob = await compressImage(f);
        const ext = blob.type === "image/webp" ? "webp" : f.name.split(".").pop() || "jpg";
        const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabase!.storage.from(IMAGE_BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
        if (error) throw error;
        urls.push(supabase!.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl);
      } catch (e) {
        setErr(`Could not upload ${f.name}: ${(e as Error).message}`);
      }
      setUploading((n) => n - 1);
    }
    setD((x) => ({
      ...x,
      images: [...x.images, ...urls],
      color_images: forColor ? { ...x.color_images, [forColor]: [...(x.color_images?.[forColor] ?? []), ...urls] } : x.color_images,
    }));
  };

  const moveImage = (i: number, dir: -1 | 1) => {
    const imgs = d.images.slice();
    const j = i + dir;
    if (j < 0 || j >= imgs.length) return;
    [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    set("images", imgs);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const split = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
    const baseSlug = slugify(d.slug || d.name) || "product";
    const slugTaken = data.products.some((p) => p.slug === baseSlug && p.id !== d.id);
    const row = {
      name: d.name.trim(),
      slug: slugTaken ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug,
      description: d.description,
      price: Number(d.price) || 0,
      compare_at_price: d.compare_at_price ? Number(d.compare_at_price) : null,
      category_id: d.category_id || null,
      images: d.images,
      sizes: split(d.sizesText),
      colors: split(d.colorsText),
      in_stock: d.in_stock,
      featured: d.featured,
      is_published: d.is_published,
      collab_brand: d.collab_brand?.trim() || null,
      sku: d.sku?.trim() || null,
      stock_qty: d.stock_qty === "" ? null : Math.max(0, Math.floor(Number(d.stock_qty) || 0)),
      details: d.details?.trim() || null,
      is_new: d.is_new,
      best_seller: d.best_seller,
      sort_order: Number(d.sort_order) || 0,
      updated_at: new Date().toISOString(),
      ...(data.sizeGuideReady ? { size_guide: d.size_guide || null } : {}),
      ...(data.colorImagesReady ? { color_images: cleanColorImages(d.color_images, split(d.colorsText), d.images) } : {}),
      ...(data.labelsReady ? { gift_for: d.gift_for ?? [], occasions: d.occasions ?? [], tags: cleanTags(d.tags ?? []) } : {}),
    };
    const res = d.id
      ? await supabase!.from("products").update(row).eq("id", d.id)
      : await supabase!.from("products").insert(row);
    setBusy(false);
    if (res.error) setErr(res.error.message);
    else onSaved();
  };

  const remove = async () => {
    if (!d.id || !confirm(`Delete “${d.name}”? This can't be undone.`)) return;
    setBusy(true);
    const { error } = await supabase!.from("products").delete().eq("id", d.id);
    setBusy(false);
    if (error) setErr(error.message);
    else onSaved();
  };

  return (
    <Modal open onClose={onClose} title={d.id ? "Edit product" : "New product"}>
      <form onSubmit={save} className="space-y-5">
        {/* Photos */}
        <div>
          <p className="text-sm font-semibold text-moss">Photos <span className="font-normal text-moss/50">the first photo is the main one</span></p>
          <div className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {d.images.map((src, i) => (
              <div key={src} className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-paper">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-gold px-2 py-0.5 text-[10px] text-cream">Main</span>}
                <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                  <button type="button" onClick={() => moveImage(i, -1)} className="h-7 w-7 rounded-full bg-white/90 text-xs" aria-label="Move left">◀</button>
                  <button type="button" onClick={() => set("images", d.images.filter((_, k) => k !== i))} className="h-7 rounded-full bg-white/90 px-2 text-xs text-[#a6483f]">Remove</button>
                  <button type="button" onClick={() => moveImage(i, 1)} className="h-7 w-7 rounded-full bg-white/90 text-xs" aria-label="Move right">▶</button>
                </div>
              </div>
            ))}
            <label className="grid aspect-[4/5] cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-linen bg-white text-center text-sm text-moss/60 hover:border-gold">
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
              {uploading > 0 ? `Uploading ${uploading}…` : <span>＋<br />Add photos</span>}
            </label>
          </div>
        </div>

        <Field label="Product name"><input className={inputCls} required value={d.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Dandelion Wish Necklace" /></Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Price"><input className={inputCls} required inputMode="decimal" value={d.price} onChange={(e) => set("price", e.target.value)} placeholder="2450" /></Field>
          <Field label="Old price" hint="optional, shows Sale"><input className={inputCls} inputMode="decimal" value={d.compare_at_price} onChange={(e) => set("compare_at_price", e.target.value)} /></Field>
        </div>

        <Field label="Category" hint="decides which menu it shows in: Women, Men or Kids">
          <select className={inputCls} required value={d.category_id ?? ""} onChange={(e) => set("category_id", e.target.value || null)}>
            <option value="" disabled>Choose a category…</option>
            {data.categories.filter((c) => !c.parent_id).map((c) => [
              <option key={c.id} value={c.id}>{c.name} ({AUDIENCE_LABEL[c.audience]})</option>,
              ...data.categories.filter((s) => s.parent_id === c.id).map((s) => <option key={s.id} value={s.id}>{"\u00a0\u00a0\u00a0↳ "}{s.name}</option>),
            ])}
          </select>
          {d.category_id && <p className="mt-1 text-xs text-moss/60">Shows under: <b>{AUDIENCE_LABEL[data.categories.find((c) => c.id === d.category_id)?.audience ?? "everyone"]}</b></p>}
        </Field>

        <Field label="Description"><textarea className={`${inputCls} min-h-28`} value={d.description ?? ""} onChange={(e) => set("description", e.target.value)} placeholder="Material, size details, care, a little story…" /></Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Sizes" hint="comma separated"><input className={inputCls} value={d.sizesText} onChange={(e) => set("sizesText", e.target.value)} placeholder="S, M, L" /></Field>
          <Field label="Colours" hint="comma separated"><input className={inputCls} value={d.colorsText} onChange={(e) => set("colorsText", e.target.value)} placeholder="Gold, Silver" /></Field>
        </div>

        <ColorPhotos
          ready={data.colorImagesReady}
          colors={d.colorsText.split(",").map((x) => x.trim()).filter(Boolean)}
          images={d.images}
          value={d.color_images ?? {}}
          onChange={(v) => set("color_images", v)}
          onUpload={upload}
          uploading={uploading > 0}
        />

        <GiftLabels data={data} draft={d} onChange={(patch) => setD((x) => ({ ...x, ...patch }))} />

        <SizeGuidePicker data={data} value={d.size_guide ?? null} onChange={(v) => set("size_guide", v)} />

        <Field label="Details" hint="one per line, e.g. Fabric: Cotton">
          <textarea className={`${inputCls} min-h-24 font-mono text-[13px]`} value={d.details ?? ""} onChange={(e) => set("details", e.target.value)} placeholder={"Fabric: Linen\nFit: Relaxed\nOccasion: Everyday\nModel: 5'5\", wearing S"} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Product code" hint="optional"><input className={inputCls} value={d.sku ?? ""} onChange={(e) => set("sku", e.target.value)} placeholder="NN-0001" /></Field>
          <Field label="Stock left" hint="optional"><input className={inputCls} inputMode="numeric" value={d.stock_qty} onChange={(e) => set("stock_qty", e.target.value)} placeholder="e.g. 5" /></Field>
        </div>

        <Field label="Collab brand" hint="only for brand collaborations"><input className={inputCls} value={d.collab_brand ?? ""} onChange={(e) => set("collab_brand", e.target.value)} /></Field>

        <div className="flex flex-wrap gap-x-6 gap-y-3 rounded-2xl bg-white p-4 ring-1 ring-linen">
          <Toggle checked={d.in_stock} onChange={(v) => set("in_stock", v)} label="In stock" />
          <Toggle checked={d.is_new} onChange={(v) => set("is_new", v)} label="New arrival" />
          <Toggle checked={d.best_seller} onChange={(v) => set("best_seller", v)} label="Best seller" />
          <Toggle checked={d.is_published} onChange={(v) => set("is_published", v)} label="Visible in shop" />
        </div>

        {err && <p className="rounded-xl bg-[#fbeeec] p-3 text-sm text-[#a6483f]">{err}</p>}

        <div className="sticky bottom-0 -mx-5 flex items-center justify-between gap-3 bg-cream px-5 py-3 sm:-mx-7 sm:px-7">
          {d.id ? <Btn type="button" variant="danger" onClick={remove} disabled={busy}>Delete</Btn> : <span />}
          <div className="flex gap-2">
            <Btn type="button" variant="ghost" onClick={onClose}>Cancel</Btn>
            <Btn disabled={busy || uploading > 0}>{busy ? "Saving…" : "Save product"}</Btn>
          </div>
        </div>
      </form>
    </Modal>
  );
}

const DEFAULT_GUIDE = "size-guide-men-shirts";

function SizeGuidePicker({ data, value, onChange }: { data: AdminData; value: string | null; onChange: (v: string | null) => void }) {
  const guides = data.pages.filter((p) => p.slug.startsWith("size-guide"));
  const on = !!value;
  if (!data.sizeGuideReady)
    return (
      <p className="rounded-2xl bg-white p-4 text-xs text-moss/70 ring-1 ring-linen">
        <b className="text-moss">Size guide on/off:</b> run <code>supabase/updates/02_size_guides.sql</code> in Supabase → SQL Editor to turn this on. Until then, items with sizes show the general size guide.
      </p>
    );
  const pick = () => (guides.some((g) => g.slug === DEFAULT_GUIDE) ? DEFAULT_GUIDE : guides[0]?.slug ?? null);
  return (
    <div className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-linen">
      <Toggle checked={on} onChange={(v) => onChange(v ? pick() : null)} label="Show a size guide on this product" />
      {on && (
        <div className="flex flex-wrap items-center gap-3">
          <select className={`${inputCls} flex-1`} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
            {guides.map((g) => <option key={g.slug} value={g.slug}>{g.title}{chartImage(g.body) ? " (picture)" : ""}</option>)}
            {value && !guides.some((g) => g.slug === value) && <option value={value}>{value} (missing)</option>}
          </select>
          <span className="text-xs text-moss/60">Add, edit or remove charts in Info pages → Size charts</span>
        </div>
      )}
    </div>
  );
}

function ColorPhotos({ ready, colors, images, value, onChange, onUpload, uploading }: {
  ready: boolean;
  colors: string[];
  images: string[];
  value: Record<string, string[]>;
  onChange: (v: Record<string, string[]>) => void;
  onUpload: (files: FileList | null, forColor?: string) => void;
  uploading: boolean;
}) {
  const linked = colors.some((c) => (value[c] ?? []).some((u) => images.includes(u)));
  const [open, setOpen] = useState(linked);
  if (!colors.length) return null;
  if (!ready)
    return (
      <p className="rounded-2xl bg-white p-4 text-xs text-moss/70 ring-1 ring-linen">
        <b className="text-moss">Photos for each colour:</b> run <code>supabase/updates/03_color_images.sql</code> in Supabase → SQL Editor to turn this on.
      </p>
    );
  const toggle = (c: string, u: string) => {
    const cur = value[c] ?? [];
    onChange({ ...value, [c]: cur.includes(u) ? cur.filter((x) => x !== u) : [...cur, u] });
  };
  return (
    <div className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-linen">
      <Toggle
        checked={open}
        onChange={(v) => { setOpen(v); if (!v) onChange({}); }}
        label="Show different photos for each colour"
      />
      {open && (
        <>
          <p className="text-xs text-moss/60">Tap the photos that show each colour, or upload new ones for it. When a shopper picks that colour, its photos show first. Photos not linked to any colour show for every colour.</p>
          {colors.map((c) => {
            const mine = (value[c] ?? []).filter((u) => images.includes(u));
            return (
              <div key={c}>
                <p className="text-sm font-semibold text-moss">{c} <span className="font-normal text-moss/50">{mine.length ? `${mine.length} photo${mine.length > 1 ? "s" : ""}` : "no photos yet, shows all photos"}</span></p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {images.map((u) => {
                    const on = mine.includes(u);
                    return (
                      <button key={u} type="button" onClick={() => toggle(c, u)} aria-pressed={on} title={on ? `Unlink from ${c}` : `Link to ${c}`} className={`relative h-16 w-13 overflow-hidden rounded-xl ring-2 transition ${on ? "ring-gold" : "opacity-50 ring-transparent hover:opacity-100"}`} style={{ width: "3.25rem" }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={u} alt="" className="h-full w-full object-cover" />
                        {on && <span className="absolute right-0.5 top-0.5 grid h-4 w-4 place-items-center rounded-full bg-gold text-[10px] text-cream">✓</span>}
                      </button>
                    );
                  })}
                  <label className="grid h-16 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-linen px-2 text-center text-[11px] leading-tight text-moss/60 hover:border-gold" style={{ width: "3.25rem" }}>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { onUpload(e.target.files, c); e.target.value = ""; }} />
                    {uploading ? "…" : <span>＋<br />Add</span>}
                  </label>
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

/** "Good gift for", occasions and tags: what lets one product show up in many searches and gift collections. */
function GiftLabels({ data, draft, onChange }: { data: AdminData; draft: Draft; onChange: (patch: Partial<Draft>) => void }) {
  const [tagText, setTagText] = useState("");
  if (!data.labelsReady)
    return (
      <p className="rounded-2xl bg-white p-4 text-xs text-moss/70 ring-1 ring-linen">
        <b className="text-moss">Gift labels and tags:</b> run <code>supabase/updates/19_gift_labels_and_tags.sql</code> in Supabase → SQL Editor to turn this on. Until then, search works out who a product suits from its category.
      </p>
    );
  const ref = { category_id: draft.category_id, name: draft.name };
  const autoFor = autoGiftFor(data.categories, ref);
  const autoOcc = autoOccasions(data.categories, ref);
  const ownFor = draft.gift_for ?? [];
  const ownOcc = draft.occasions ?? [];
  const forNow: string[] = ownFor.length ? ownFor : autoFor;
  const occNow: string[] = ownOcc.length ? ownOcc : autoOcc;
  const tags = draft.tags ?? [];
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const used = [...new Set(data.products.flatMap((p) => p.tags ?? []))].filter((t) => !tags.includes(t)).sort();
  const addTags = (text: string) => {
    const next = cleanTags([...tags, ...text.split(",")]);
    onChange({ tags: next });
    setTagText("");
  };
  const chip = (on: boolean, auto: boolean) =>
    `rounded-full px-3 py-1.5 text-sm transition active:scale-95 ${on ? (auto ? "bg-[#f6c1cf]/60 text-bark ring-1 ring-[#f6c1cf]" : "bg-[#b8325a] text-white") : "bg-white text-moss ring-1 ring-linen hover:ring-[#f6c1cf]"}`;

  return (
    <div className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-linen">
      <div>
        <p className="text-sm font-semibold text-moss">
          Good gift for{" "}
          {ownFor.length ? (
            <button type="button" onClick={() => onChange({ gift_for: [] })} className="ml-1 text-xs font-normal text-gold underline">use automatic</button>
          ) : (
            <span className="font-normal text-moss/50">automatic from the category, tap to change</span>
          )}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {GIFT_FOR.map((f) => (
            <button key={f.key} type="button" aria-pressed={forNow.includes(f.key)} onClick={() => onChange({ gift_for: toggle(forNow, f.key) })} className={chip(forNow.includes(f.key), !ownFor.length)}>
              {f.emoji} {f.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-moss/60">Shows up when people search things like “gift for men”, “for my wife” or “kids”. “For anyone” items (like chocolates) show for her, him and kids too.</p>
      </div>
      <div>
        <p className="text-sm font-semibold text-moss">
          Occasions{" "}
          {ownOcc.length ? (
            <button type="button" onClick={() => onChange({ occasions: [] })} className="ml-1 text-xs font-normal text-gold underline">use automatic</button>
          ) : (
            <span className="font-normal text-moss/50">{autoOcc.length ? "automatic: a gift-type category" : "none yet, tap to add"}</span>
          )}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {OCCASIONS.map((o) => (
            <button key={o.key} type="button" aria-pressed={occNow.includes(o.key)} onClick={() => onChange({ occasions: toggle(occNow, o.key) })} className={chip(occNow.includes(o.key), !ownOcc.length)}>
              {o.emoji} {o.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold text-moss">Tags <span className="font-normal text-moss/50">extra words people might search for</span></p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {tags.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-full bg-[#fdecef] py-1 pl-3 pr-1 text-sm text-[#b8325a]">
              #{t}
              <button type="button" onClick={() => onChange({ tags: tags.filter((x) => x !== t) })} className="grid h-5 w-5 place-items-center rounded-full hover:bg-white" aria-label={`Remove ${t}`}>✕</button>
            </span>
          ))}
          <input
            className={`${inputCls} min-w-40 flex-1 py-1.5`}
            value={tagText}
            list="product-tag-list"
            placeholder={tags.length ? "Add another…" : "e.g. sweet, office, chocolate lover"}
            onChange={(e) => (e.target.value.includes(",") ? addTags(e.target.value) : setTagText(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (tagText.trim()) addTags(tagText);
              } else if (e.key === "Backspace" && !tagText && tags.length) onChange({ tags: tags.slice(0, -1) });
            }}
            onBlur={() => tagText.trim() && addTags(tagText)}
          />
          <datalist id="product-tag-list">{used.map((t) => <option key={t} value={t} />)}</datalist>
        </div>
        {used.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="text-xs text-moss/50">Used before:</span>
            {used.slice(0, 12).map((t) => (
              <button key={t} type="button" onClick={() => addTags(t)} className="rounded-full bg-paper px-2 py-0.5 text-xs text-moss hover:bg-[#fdecef]">+ {t}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
