"use client";

import { useState } from "react";
import { supabase, IMAGE_BUCKET } from "@/lib/supabase";
import { defaultSettings } from "@/lib/demo";
import { cleanPhone } from "@/lib/format";
import type { Settings } from "@/lib/types";
import type { AdminData } from "./page";
import { Btn, Card, Field, compressImage, inputCls } from "./ui";

export function SettingsTab({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const [s, setS] = useState<Settings>({ ...defaultSettings, ...(data.settings ?? {}) });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const set = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setS({ ...s, [k]: e.target.value });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase!
      .from("settings")
      .upsert({ id: 1, ...s, whatsapp_number: cleanPhone(s.whatsapp_number), updated_at: new Date().toISOString() });
    setBusy(false);
    setMsg(error ? error.message : "Saved 🌼");
    if (!error) reload();
    setTimeout(() => setMsg(""), 2500);
  };

  const uploadHero = async (f?: File) => {
    if (!f) return;
    const blob = await compressImage(f, 2000, 0.85);
    const path = `site/hero-${Date.now()}.webp`;
    const { error } = await supabase!.storage.from(IMAGE_BUCKET).upload(path, blob, { contentType: blob.type });
    if (error) return setMsg(error.message);
    setS({ ...s, hero_image_url: supabase!.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl });
  };

  return (
    <form onSubmit={save} className="grid gap-6 md:grid-cols-2">
      <Card className="space-y-4">
        <h3 className="font-serif text-2xl text-bark">Orders</h3>
        <Field label="WhatsApp number" hint="with country code, e.g. 94771234567">
          <input className={inputCls} value={s.whatsapp_number ?? ""} onChange={set("whatsapp_number")} />
        </Field>
        <Field label="Currency label"><input className={inputCls} value={s.currency ?? ""} onChange={set("currency")} placeholder="Rs." /></Field>
        <Field label="Top announcement bar" hint="leave empty to hide"><input className={inputCls} value={s.announcement ?? ""} onChange={set("announcement")} /></Field>
        <h3 className="pt-2 font-serif text-2xl text-bark">Social links</h3>
        <Field label="TikTok link"><input className={inputCls} value={s.tiktok_url ?? ""} onChange={set("tiktok_url")} /></Field>
        <Field label="Instagram link" hint="optional"><input className={inputCls} value={s.instagram_url ?? ""} onChange={set("instagram_url")} /></Field>
      </Card>
      <Card className="space-y-4">
        <h3 className="font-serif text-2xl text-bark">Home page</h3>
        <Field label="Shop name"><input className={inputCls} value={s.store_name} onChange={set("store_name")} /></Field>
        <Field label="Tagline"><input className={inputCls} value={s.tagline ?? ""} onChange={set("tagline")} /></Field>
        <Field label="Big headline"><input className={inputCls} value={s.hero_title ?? ""} onChange={set("hero_title")} /></Field>
        <Field label="Text under the headline"><textarea className={`${inputCls} min-h-20`} value={s.hero_subtitle ?? ""} onChange={set("hero_subtitle")} /></Field>
        <Field label="Big photo" hint="leave as is to keep the dandelion">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.hero_image_url || "/img/hero-dandelion.jpg"} alt="" className="h-20 w-16 rounded-xl object-cover" />
            <div className="space-y-1">
              <input type="file" accept="image/*" onChange={(e) => uploadHero(e.target.files?.[0])} className="text-sm" />
              {s.hero_image_url && <button type="button" onClick={() => setS({ ...s, hero_image_url: null })} className="text-xs text-moss/60 underline">Use the dandelion photo again</button>}
            </div>
          </div>
        </Field>
        <Field label="Nina's story text" hint="shown on the home and story pages"><textarea className={`${inputCls} min-h-32`} value={s.about_text ?? ""} onChange={set("about_text")} /></Field>
      </Card>
      <div className="sticky bottom-4 flex items-center justify-end gap-3 md:col-span-2">
        {msg && <span className="rounded-full bg-white px-4 py-2 text-sm text-olive shadow">{msg}</span>}
        <Btn className="px-8 py-3 shadow-lg" disabled={busy}>{busy ? "Saving…" : "Save settings"}</Btn>
      </div>
    </form>
  );
}
