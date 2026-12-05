"use client";

import { useState } from "react";
import { supabase, IMAGE_BUCKET } from "@/lib/supabase";
import type { Banner } from "@/lib/types";
import type { AdminData } from "./page";
import { Btn, Field, Modal, Toggle, compressImage, inputCls } from "./ui";

type Draft = Partial<Banner>;

export function BannersTab({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const [edit, setEdit] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    setBusy(true);
    const row = {
      title: edit.title || null,
      subtitle: edit.subtitle || null,
      image_url: edit.image_url || null,
      link_url: edit.link_url || "/shop",
      button_text: edit.button_text || "Shop now",
      sort_order: edit.sort_order ?? data.banners.length + 1,
      active: edit.active ?? true,
    };
    const res = edit.id ? await supabase!.from("banners").update(row).eq("id", edit.id) : await supabase!.from("banners").insert(row);
    setBusy(false);
    if (res.error) return setErr(res.error.message);
    setEdit(null);
    reload();
  };
  const remove = async () => {
    if (!edit?.id || !confirm("Delete this banner?")) return;
    await supabase!.from("banners").delete().eq("id", edit.id);
    setEdit(null);
    reload();
  };
  const move = async (i: number, dir: -1 | 1) => {
    const list = data.banners.slice();
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    await Promise.all(list.map((b, k) => supabase!.from("banners").update({ sort_order: k + 1 }).eq("id", b.id)));
    reload();
  };
  const upload = async (f?: File) => {
    if (!f || !edit) return;
    setErr("");
    const blob = await compressImage(f, 2200, 0.85);
    const path = `banners/${Date.now()}.webp`;
    const { error } = await supabase!.storage.from(IMAGE_BUCKET).upload(path, blob, { contentType: blob.type });
    if (error) return setErr(error.message);
    setEdit({ ...edit, image_url: supabase!.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl });
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-moss/70">The big sliding banners at the top of the home page. With none, the dandelion banner shows.</p>
        <Btn onClick={() => setEdit({ active: true, link_url: "/shop", button_text: "Shop now" })}>+ Add banner</Btn>
      </div>
      <div className="grid gap-3">
        {data.banners.map((b, i) => (
          <div key={b.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-linen">
            <div className="flex flex-col">
              <button onClick={() => move(i, -1)} className="text-xs text-moss/50 hover:text-moss" aria-label="Move up">▲</button>
              <button onClick={() => move(i, 1)} className="text-xs text-moss/50 hover:text-moss" aria-label="Move down">▼</button>
            </div>
            <div className="h-14 w-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#5d5a2e] to-[#c9a24f]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {b.image_url && <img src={b.image_url} alt="" className="h-full w-full object-cover" />}
            </div>
            <button onClick={() => setEdit(b)} className="min-w-0 flex-1 text-left">
              <p className="truncate font-semibold text-bark">{b.title || "(no title)"}</p>
              <p className="truncate text-xs text-moss/60">{b.active ? "Showing" : "Hidden"} · links to {b.link_url}</p>
            </button>
            <Btn variant="ghost" onClick={() => setEdit(b)}>Edit</Btn>
          </div>
        ))}
        {data.banners.length === 0 && <p className="py-10 text-center text-sm text-moss/60">No banners yet.</p>}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Edit banner" : "New banner"}>
        {edit && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Photo" hint="wide photos look best">
              <div className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {edit.image_url && <img src={edit.image_url} alt="" className="aspect-[16/9] w-full rounded-2xl object-cover" />}
                <input type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0])} className="text-sm" />
              </div>
            </Field>
            <Field label="Big title"><input className={inputCls} value={edit.title ?? ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="New in the meadow" /></Field>
            <Field label="Small text"><input className={inputCls} value={edit.subtitle ?? ""} onChange={(e) => setEdit({ ...edit, subtitle: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Button text"><input className={inputCls} value={edit.button_text ?? ""} onChange={(e) => setEdit({ ...edit, button_text: e.target.value })} /></Field>
              <Field label="Button goes to"><input className={inputCls} value={edit.link_url ?? ""} onChange={(e) => setEdit({ ...edit, link_url: e.target.value })} placeholder="/new-arrivals" /></Field>
            </div>
            <p className="text-xs text-moss/60">Handy links: /shop, /new-arrivals, /offers, /shop?for=girls, /shop?category=jewellery, /collabs</p>
            <Toggle checked={edit.active ?? true} onChange={(v) => setEdit({ ...edit, active: v })} label="Show on the home page" />
            {err && <p className="text-sm text-[#a6483f]">{err}</p>}
            <div className="flex justify-between pt-2">
              {edit.id ? <Btn type="button" variant="danger" onClick={remove}>Delete</Btn> : <span />}
              <Btn disabled={busy}>{busy ? "Saving…" : "Save banner"}</Btn>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
