"use client";

import { useState } from "react";
import { supabase, IMAGE_BUCKET } from "@/lib/supabase";
import { slugify } from "@/lib/format";
import type { Audience, Category } from "@/lib/types";
import type { AdminData } from "./page";
import { Btn, Field, Modal, compressImage, inputCls } from "./ui";

type Draft = Partial<Category> & { name: string; audience: Audience };

export function CategoriesTab({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const [editing, setEditing] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setErr("");
    const row = {
      name: editing.name.trim(),
      slug: slugify(editing.slug || editing.name),
      audience: editing.parent_id ? data.categories.find((c) => c.id === editing.parent_id)?.audience ?? editing.audience : editing.audience,
      parent_id: editing.parent_id || null,
      description: editing.description || null,
      image_url: editing.image_url || null,
      sort_order: Number(editing.sort_order) || data.categories.length + 1,
    };
    const res = editing.id
      ? await supabase!.from("categories").update(row).eq("id", editing.id)
      : await supabase!.from("categories").insert(row);
    setBusy(false);
    if (res.error) return setErr(res.error.message);
    setEditing(null);
    reload();
  };

  const remove = async () => {
    if (!editing?.id) return;
    const count = data.products.filter((p) => p.category_id === editing.id).length;
    if (!confirm(`Delete “${editing.name}”?${count ? ` ${count} product(s) will be left without a category.` : ""}`)) return;
    await supabase!.from("categories").delete().eq("id", editing.id);
    setEditing(null);
    reload();
  };

  const move = async (cat: Category, dir: -1 | 1) => {
    const list = data.categories.filter((c) => (c.parent_id ?? null) === (cat.parent_id ?? null));
    const i = list.findIndex((c) => c.id === cat.id);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    await Promise.all(list.map((c, k) => supabase!.from("categories").update({ sort_order: k + 1 }).eq("id", c.id)));
    reload();
  };

  const uploadImage = async (f?: File) => {
    if (!f || !editing) return;
    const blob = await compressImage(f, 1200);
    const path = `categories/${Date.now()}.webp`;
    const { error } = await supabase!.storage.from(IMAGE_BUCKET).upload(path, blob, { contentType: blob.type });
    if (error) return setErr(error.message);
    setEditing({ ...editing, image_url: supabase!.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl });
  };

  return (
    <div>
      <div className="mb-5 flex justify-between">
        <p className="text-sm text-moss/70">Categories show on the home page and in the shop filters, in this order.</p>
        <Btn onClick={() => setEditing({ name: "", audience: "girls", parent_id: null })}>+ Add category</Btn>
      </div>
      <div className="grid gap-3">
        {data.categories.filter((c) => !c.parent_id).flatMap((c) => [c, ...data.categories.filter((s) => s.parent_id === c.id)]).map((c) => (
          <div key={c.id} className={`flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-linen ${c.parent_id ? "ml-8" : ""}`}>
            <div className="flex flex-col">
              <button onClick={() => move(c, -1)} className="text-xs text-moss/50 hover:text-moss" aria-label="Move up">▲</button>
              <button onClick={() => move(c, 1)} className="text-xs text-moss/50 hover:text-moss" aria-label="Move down">▼</button>
            </div>
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.image_url && <img src={c.image_url} alt="" className="h-full w-full object-cover" />}
            </div>
            <button className="flex-1 text-left" onClick={() => setEditing(c)}>
              <p className="font-semibold text-bark">{c.name}</p>
              <p className="text-xs text-moss/60">
                {c.parent_id ? "Sub-category · " : ""}For {c.audience === "everyone" ? "everyone" : c.audience} · {data.products.filter((p) => p.category_id === c.id).length} products
              </p>
            </button>
            <Btn variant="ghost" onClick={() => setEditing(c)}>Edit</Btn>
          </div>
        ))}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit category" : "New category"}>
        {editing && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Name"><input className={inputCls} required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Who is it for?">
              <select className={inputCls} value={editing.audience} onChange={(e) => setEditing({ ...editing, audience: e.target.value as Audience })}>
                <option value="girls">Girls (shows under “For her”)</option>
                <option value="boys">Boys (shows under “For him”)</option>
                <option value="kids">Kids (shows under “Kids”)</option>
                <option value="everyone">Everyone</option>
              </select>
            </Field>
            <Field label="Inside another category?" hint="makes it a sub-category">
              <select className={inputCls} value={editing.parent_id ?? ""} onChange={(e) => setEditing({ ...editing, parent_id: e.target.value || null })}>
                <option value="">No, it is a main category</option>
                {data.categories.filter((c) => !c.parent_id && c.id !== editing.id).map((c) => <option key={c.id} value={c.id}>Inside {c.name}</option>)}
              </select>
            </Field>
            <Field label="Short description"><input className={inputCls} value={editing.description ?? ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field>
            <Field label="Cover photo" hint="optional">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {editing.image_url && <img src={editing.image_url} alt="" className="h-16 w-16 rounded-xl object-cover" />}
                <input type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files?.[0])} className="text-sm" />
              </div>
            </Field>
            {err && <p className="text-sm text-[#a6483f]">{err}</p>}
            <div className="flex justify-between pt-2">
              {editing.id ? <Btn type="button" variant="danger" onClick={remove}>Delete</Btn> : <span />}
              <Btn disabled={busy}>{busy ? "Saving…" : "Save"}</Btn>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
