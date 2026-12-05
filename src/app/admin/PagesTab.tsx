"use client";

import { useState } from "react";
import { supabase, IMAGE_BUCKET } from "@/lib/supabase";
import { Markdown } from "@/components/Markdown";
import { slugify } from "@/lib/format";
import { STANDARD_CHARTS, chartImage, imageBody, storagePath } from "@/lib/sizeCharts";
import type { InfoPage } from "@/lib/types";
import type { AdminData } from "./page";
import { Btn, Card, Field, compressImage, inputCls } from "./ui";

type Mode = "table" | "image";
const isChart = (slug: string) => slug.startsWith("size-guide");
const rid = () => Math.random().toString(36).slice(2, 8);
const chartFilePath = (ext: string) => `size-charts/${Date.now()}-${rid()}.${ext}`;
const modeOf = (p: InfoPage | null): Mode => (p && chartImage(p.body) ? "image" : "table");

/** Remove an uploaded chart picture from storage. Ignores links that are not ours. */
async function removeFile(url: string | null | undefined) {
  const path = url ? storagePath(url, IMAGE_BUCKET) : null;
  if (path) await supabase!.storage.from(IMAGE_BUCKET).remove([path]);
}

export function PagesTab({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const [sel, setSel] = useState<InfoPage | null>(data.pages[0] ?? null);
  const [saved, setSaved] = useState<InfoPage | null>(data.pages[0] ?? null); // last saved copy, to clean up replaced pictures
  const [mode, setMode] = useState<Mode>(modeOf(data.pages[0] ?? null));
  const [tableStash, setTableStash] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [preview, setPreview] = useState(false);

  const charts = data.pages.filter((p) => isChart(p.slug));
  const others = data.pages.filter((p) => !isChart(p.slug));
  const isNew = !!sel && !data.pages.some((p) => p.slug === sel.slug);
  const chart = !!sel && isChart(sel.slug);
  const canDelete = chart && !isNew && sel!.slug !== "size-guide";
  const img = sel ? chartImage(sel.body) : null;
  const savedImg = saved ? chartImage(saved.body)?.url : undefined;

  const flash = (text: string, bad = false) => {
    setMsg({ text, bad });
    setTimeout(() => setMsg(null), bad ? 5000 : 2500);
  };

  /** Drop a picture uploaded in this edit that never got saved. */
  const dropPending = async () => {
    if (img && img.url !== savedImg) await removeFile(img.url);
  };

  const choose = async (p: InfoPage) => {
    await dropPending();
    setSel(p);
    setSaved(data.pages.some((x) => x.slug === p.slug) ? p : null);
    setMode(modeOf(p));
    setTableStash("");
    setPreview(false);
  };

  const addChart = () =>
    choose({ slug: `size-guide-new-${rid()}`, title: "Size guide · ", body: "" });

  const switchMode = async (m: Mode) => {
    if (!sel || m === mode) return;
    if (m === "image") {
      setTableStash(sel.body);
      setSel({ ...sel, body: "" });
    } else {
      await dropPending();
      setSel({ ...sel, body: tableStash || img?.notes || "" });
    }
    setMode(m);
    setPreview(false);
  };

  const applyStandard = (key: string) => {
    const t = STANDARD_CHARTS.find((c) => c.key === key);
    if (!t || !sel) return;
    if (sel.body.trim() && sel.body !== t.body && !confirm(`Replace the current chart with the standard “${t.name}” chart?`)) return;
    setSel({ ...sel, body: t.body, title: sel.title.replace(/·\s*$/, "").trim() === "Size guide" || !sel.title.trim() ? t.title : sel.title });
  };

  const upload = async (file: File | undefined) => {
    if (!file || !sel) return;
    setUploading(true);
    try {
      const blob = await compressImage(file, 2000, 0.9); // keep chart text sharp
      const ext = blob.type === "image/webp" ? "webp" : file.name.split(".").pop() || "jpg";
      const path = chartFilePath(ext);
      const { error } = await supabase!.storage.from(IMAGE_BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
      if (error) throw error;
      const url = supabase!.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
      await dropPending();
      setSel({ ...sel, body: imageBody(url, sel.title, img?.notes ?? "") });
    } catch (e) {
      flash(`Could not upload the picture: ${(e as Error).message}`, true);
    }
    setUploading(false);
  };

  const removeImage = async () => {
    if (!sel || !img) return;
    await dropPending();
    setSel({ ...sel, body: img.notes });
  };

  const setNotes = (notes: string) => sel && setSel({ ...sel, body: img ? imageBody(img.url, sel.title, notes) : notes });

  const save = async () => {
    if (!sel) return;
    if (!sel.title.trim() || sel.title.trim() === "Size guide ·") return flash("Give it a name, e.g. Size guide · Kids' clothing", true);
    if (chart && mode === "image" && !img) return flash("Upload the size chart picture first", true);
    if (chart && mode === "table" && !sel.body.trim()) return flash("Add the chart, or start from a standard one", true);
    let row = sel;
    if (isNew) {
      const base = `size-guide-${slugify(sel.title.replace(/^size guide\s*·?\s*/i, "")) || "chart"}`;
      let slug = base;
      for (let n = 2; data.pages.some((p) => p.slug === slug); n++) slug = `${base}-${n}`;
      row = { ...sel, slug };
    }
    setBusy(true);
    const { error } = await supabase!.from("pages").upsert({ ...row, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) return flash(error.message, true);
    if (savedImg && savedImg !== chartImage(row.body)?.url) await removeFile(savedImg); // old picture no longer used
    setSel(row);
    setSaved(row);
    flash(isNew ? "Size chart added 🌼 Pick it on any product." : "Saved 🌼");
    reload();
  };

  const remove = async () => {
    if (!sel || !canDelete) return;
    const used = data.products.filter((p) => p.size_guide === sel.slug).length;
    if (!confirm(`Delete “${sel.title}”?${used ? `\n\n${used} product(s) use it. They will stop showing a size guide.` : ""}\n\nThis can't be undone.`)) return;
    setBusy(true);
    const { error } = await supabase!.from("pages").delete().eq("slug", sel.slug);
    if (!error) {
      await removeFile(savedImg);
      await dropPending();
      if (used && data.sizeGuideReady) await supabase!.from("products").update({ size_guide: null }).eq("size_guide", sel.slug);
    }
    setBusy(false);
    if (error) return flash(error.message, true);
    const next = data.pages.find((p) => p.slug !== sel.slug) ?? null;
    setSel(next);
    setSaved(next);
    setMode(modeOf(next));
    flash("Size chart deleted");
    reload();
  };

  const navBtn = (p: InfoPage, label?: string) => (
    <button key={p.slug} onClick={() => choose(p)} className={`flex shrink-0 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-left text-sm font-semibold ${sel?.slug === p.slug ? "bg-gold text-cream" : "bg-white text-moss ring-1 ring-linen"}`}>
      <span>{label ?? p.title}</span>
      {isChart(p.slug) && <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${sel?.slug === p.slug ? "bg-white/15" : "bg-paper text-moss/70"}`}>{chartImage(p.body) ? "Picture" : "Table"}</span>}
    </button>
  );

  return (
    <div className="grid gap-5 md:grid-cols-[240px_1fr]">
      <div className="flex gap-2 overflow-x-auto md:flex-col">
        <p className="hidden px-1 pt-1 text-xs font-semibold uppercase tracking-wider text-moss/50 md:block">Size charts</p>
        {charts.map((p) => navBtn(p, p.title.replace(/^Size guide\s*·\s*/, "") || p.title))}
        {isNew && sel && <span className="shrink-0 rounded-2xl bg-gold px-4 py-3 text-left text-sm font-semibold text-cream">New size chart</span>}
        <button onClick={addChart} className="shrink-0 rounded-2xl border-2 border-dashed border-linen px-4 py-3 text-left text-sm font-semibold text-moss hover:border-gold">＋ Add size chart</button>
        <p className="hidden px-1 pt-4 text-xs font-semibold uppercase tracking-wider text-moss/50 md:block">Other pages</p>
        {others.map((p) => navBtn(p))}
      </div>

      {sel && (
        <Card className="space-y-4">
          <Field label={chart ? "Chart name" : "Title"} hint={chart ? "shown as the heading, e.g. Size guide · Kids' clothing" : undefined}>
            <input className={inputCls} value={sel.title} onChange={(e) => setSel({ ...sel, title: e.target.value, body: img ? imageBody(img.url, e.target.value, img.notes) : sel.body })} />
          </Field>

          {chart && (
            <div>
              <p className="text-sm font-semibold text-moss">Chart type</p>
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-2xl bg-paper p-1 sm:max-w-md">
                {([["table", "Table (type or use standard)"], ["image", "Picture (upload)"]] as const).map(([m, label]) => (
                  <button key={m} type="button" onClick={() => switchMode(m)} className={`rounded-xl px-3 py-2 text-sm font-semibold ${mode === m ? "bg-white text-bark shadow-sm" : "text-moss/70"}`}>{label}</button>
                ))}
              </div>
            </div>
          )}

          {chart && mode === "image" ? (
            <div className="space-y-4">
              {img ? (
                <div className="space-y-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={sel.title} className="max-h-[480px] w-full rounded-2xl bg-white object-contain ring-1 ring-linen" />
                  <div className="flex flex-wrap gap-2">
                    <label className="cursor-pointer rounded-full bg-white px-4 py-2 text-sm font-semibold text-moss ring-1 ring-linen hover:ring-gold">
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
                      {uploading ? "Uploading…" : "Replace picture"}
                    </label>
                    <button type="button" onClick={removeImage} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#a6483f] ring-1 ring-linen">Remove picture</button>
                  </div>
                </div>
              ) : (
                <label className="grid h-56 cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-linen bg-white text-center text-sm text-moss/60 hover:border-gold">
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
                  {uploading ? "Uploading…" : <span>＋<br />Upload a size chart picture<br /><span className="text-xs">JPG or PNG. We shrink it for fast loading and keep the text sharp.</span></span>}
                </label>
              )}
              <Field label="Notes under the picture" hint="optional">
                <textarea className={`${inputCls} min-h-24`} value={img ? img.notes : sel.body} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. All measurements in inches. Between sizes? Pick the bigger one." />
              </Field>
            </div>
          ) : (
            <>
              {chart && (
                <Field label="Start from a standard chart" hint="replaces the text below">
                  <select className={inputCls} value="" onChange={(e) => applyStandard(e.target.value)}>
                    <option value="">Choose a standard chart…</option>
                    {STANDARD_CHARTS.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
                  </select>
                </Field>
              )}
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-moss">Text</span>
                <button onClick={() => setPreview(!preview)} className="text-xs font-semibold text-gold">{preview ? "Edit" : "Preview"}</button>
              </div>
              {preview ? (
                <div className="rounded-2xl bg-cream p-4"><Markdown text={sel.body} /></div>
              ) : (
                <textarea className={`${inputCls} min-h-80 font-mono text-[13px]`} value={sel.body} onChange={(e) => setSel({ ...sel, body: e.target.value })} />
              )}
              <p className="text-xs text-moss/60">Tips: start a line with ## for a heading, - for a bullet, **word** for bold. Tables use | Size | Chest | lines.</p>
            </>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3">
            {msg && <span className={`text-sm ${msg.bad ? "text-[#a6483f]" : "text-olive"}`}>{msg.text}</span>}
            {canDelete && <Btn type="button" variant="danger" onClick={remove} disabled={busy}>Delete chart</Btn>}
            {isNew && <Btn type="button" variant="ghost" onClick={() => data.pages[0] && choose(data.pages[0])}>Cancel</Btn>}
            {!isNew && <a href={`/info/${sel.slug}`} target="_blank" className="text-sm text-moss underline">View page ↗</a>}
            <Btn onClick={save} disabled={busy || uploading}>{busy ? "Saving…" : isNew ? "Add size chart" : "Save"}</Btn>
          </div>
        </Card>
      )}
    </div>
  );
}
