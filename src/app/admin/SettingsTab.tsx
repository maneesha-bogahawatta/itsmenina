"use client";

import { useState } from "react";
import { supabase, IMAGE_BUCKET } from "@/lib/supabase";
import { defaultSettings } from "@/lib/demo";
import { cleanPhone } from "@/lib/format";
import type { Settings } from "@/lib/types";
import type { AdminData } from "./page";
import { Btn, Card, Field, Toggle, compressImage, inputCls } from "./ui";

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
        <div className="grid grid-cols-2 gap-3">
          <Field label="Delivery fee"><input className={inputCls} inputMode="decimal" value={s.delivery_fee ?? ""} onChange={(e) => setS({ ...s, delivery_fee: e.target.value === "" ? null : Number(e.target.value) })} /></Field>
          <Field label="Free delivery over" hint="empty = never"><input className={inputCls} inputMode="decimal" value={s.free_delivery_over ?? ""} onChange={(e) => setS({ ...s, free_delivery_over: e.target.value === "" ? null : Number(e.target.value) })} /></Field>
        </div>
        <Field label="Top announcement bar" hint="leave empty to hide"><input className={inputCls} value={s.announcement ?? ""} onChange={set("announcement")} /></Field>
        <h3 className="pt-2 font-serif text-2xl text-bark">Payments</h3>
        {"cod_enabled" in s ? (
          <>
            <Toggle checked={!!s.cod_enabled} onChange={(v) => setS({ ...s, cod_enabled: v })} label="Accept cash on delivery (COD)" />
            <Toggle checked={!!s.bank_enabled} onChange={(v) => setS({ ...s, bank_enabled: v })} label="Accept bank deposit (customer uploads the slip)" />
            {s.bank_enabled && (
              <div className="grid gap-3 rounded-xl bg-paper p-3 sm:grid-cols-2">
                <Field label="Bank"><input className={inputCls} value={s.bank_name ?? ""} onChange={set("bank_name")} placeholder="e.g. Commercial Bank" /></Field>
                <Field label="Branch"><input className={inputCls} value={s.bank_branch ?? ""} onChange={set("bank_branch")} placeholder="e.g. Malabe" /></Field>
                <Field label="Account name"><input className={inputCls} value={s.bank_account_name ?? ""} onChange={set("bank_account_name")} /></Field>
                <Field label="Account number" hint="required"><input className={inputCls} value={s.bank_account_no ?? ""} onChange={set("bank_account_no")} /></Field>
                <p className="text-xs text-moss/60 sm:col-span-2">Customers see these details at checkout when they choose bank deposit.</p>
              </div>
            )}
            {!s.cod_enabled && !(s.bank_enabled && s.bank_account_no) && (
              <p className="rounded-xl bg-[#fbeeec] p-3 text-xs font-medium text-[#a6483f]">With no payment method on, customers can&apos;t place orders. Turn on at least one (bank deposit needs an account number).</p>
            )}
          </>
        ) : (
          <p className="text-xs text-moss/60">Run <code>supabase/updates/08_payments.sql</code> in Supabase to turn on payment choices (COD and bank deposit).</p>
        )}
        <h3 className="pt-2 font-serif text-2xl text-bark">Order emails</h3>
        {"order_alerts" in s ? (
          <>
            <Toggle checked={s.order_alerts !== false} onChange={(v) => setS({ ...s, order_alerts: v })} label="Email admins the full order when a customer orders" />
            <p className="text-xs text-moss/60">Choose who gets them in the Admins tab. Customers also get a confirmation email, and replies go to the contact email above.</p>
            {"status_emails" in s ? (
              <>
                <Toggle checked={s.status_emails !== false} onChange={(v) => setS({ ...s, status_emails: v })} label="Email customers when you change an order's status" />
                <p className="text-xs text-moss/60">Confirmed, Packed, Shipped, Delivered and Cancelled each send the customer a short email once. You also get a one-tap WhatsApp message on every order.</p>
              </>
            ) : (
              <p className="text-xs text-moss/60">Run <code>supabase/updates/16_order_updates.sql</code> in Supabase to choose whether customers get status emails (they are on until then).</p>
            )}
          </>
        ) : (
          <p className="text-xs text-moss/60">Run <code>supabase/updates/12_order_emails.sql</code> in Supabase to turn on order emails.</p>
        )}
        <h3 className="pt-2 font-serif text-2xl text-bark">Homepage offer</h3>
        <p className="text-xs text-moss/60">A strip under the homepage banner that shows everyone the first-order code. No account needed. It never pops up.</p>
        <Toggle checked={!!s.popup_enabled} onChange={(v) => setS({ ...s, popup_enabled: v })} label="Show the offer strip on the homepage" />
        <Field label="Offer title"><input className={inputCls} value={s.popup_title ?? ""} onChange={set("popup_title")} /></Field>
        <Field label="Offer text"><input className={inputCls} value={s.popup_text ?? ""} onChange={set("popup_text")} /></Field>
        <Field label="First-order code" hint="shown on the strip and at checkout; make it in Coupons with “First order only” on; empty = hide the strip"><input className={inputCls} value={s.discount_code ?? ""} onChange={set("discount_code")} /></Field>
        <h3 className="pt-2 font-serif text-2xl text-bark">Customer sign-in</h3>
        {"auth_google" in s ? (
          <>
            <p className="text-xs text-moss/60">Email sign-in is always on. Switch these on only after setting them up in Supabase (see the setup guide), or the buttons won&apos;t work.</p>
            <Toggle checked={!!s.auth_google} onChange={(v) => setS({ ...s, auth_google: v })} label="Show “Continue with Google”" />
            {"google_client_id" in s && (
              <Field label="Google Client ID" hint="optional, makes Google show your shop instead of supabase.co">
                <input className={inputCls} value={s.google_client_id ?? ""} onChange={set("google_client_id")} placeholder="1234…apps.googleusercontent.com" />
              </Field>
            )}
            <Toggle checked={!!s.auth_facebook} onChange={(v) => setS({ ...s, auth_facebook: v })} label="Show “Continue with Facebook”" />
          </>
        ) : (
          <p className="text-xs text-moss/60">Run <code>supabase/updates/04_customer_accounts.sql</code> in Supabase to turn on customer accounts.</p>
        )}
        <h3 className="pt-2 font-serif text-2xl text-bark">Privacy</h3>
        {"privacy_version" in s ? (
          <Field label="Privacy policy version" hint="change it (e.g. 1.0 → 1.1) after editing the policy. Customers agree to it when they create an account, and existing members are asked again in My account">
            <input className={inputCls} value={s.privacy_version ?? ""} onChange={set("privacy_version")} placeholder="1.0" />
          </Field>
        ) : (
          <p className="text-xs text-moss/60">Run <code>supabase/updates/07_privacy.sql</code> in Supabase to turn on privacy records.</p>
        )}
        <p className="text-xs text-moss/60">Edit the policy text in Info pages → Privacy policy.</p>
        <h3 className="pt-2 font-serif text-2xl text-bark">Contact details</h3>
        <Field label="Phone"><input className={inputCls} value={s.contact_phone ?? ""} onChange={set("contact_phone")} /></Field>
        <Field label="Email"><input className={inputCls} value={s.contact_email ?? ""} onChange={set("contact_email")} /></Field>
        <Field label="Address" hint="optional"><textarea className={`${inputCls} min-h-16`} value={s.address ?? ""} onChange={set("address")} /></Field>
        <Field label="Opening hours"><input className={inputCls} value={s.opening_hours ?? ""} onChange={set("opening_hours")} /></Field>
        <h3 className="pt-2 font-serif text-2xl text-bark">Social links</h3>
        <Field label="TikTok link" hint="e.g. https://www.tiktok.com/@nina_0_0_ (empty = Nina's page)"><input className={inputCls} value={s.tiktok_url ?? ""} onChange={set("tiktok_url")} placeholder="https://www.tiktok.com/@nina_0_0_" /></Field>
        <Field label="Instagram link" hint="optional"><input className={inputCls} value={s.instagram_url ?? ""} onChange={set("instagram_url")} /></Field>
        <Field label="Facebook Messenger link" hint="optional, e.g. https://m.me/yourpage"><input className={inputCls} value={s.messenger_url ?? ""} onChange={set("messenger_url")} /></Field>
      </Card>
      <Card className="space-y-4">
        <h3 className="font-serif text-2xl text-bark">Home page</h3>
        <p className="text-xs text-moss/60">The headline and photo below show when you have no banners. Add banners in the Banners tab for a sliding hero.</p>
        <Field label="Shop name"><input className={inputCls} value={s.store_name} onChange={set("store_name")} /></Field>
        <Field label="Tagline"><input className={inputCls} value={s.tagline ?? ""} onChange={set("tagline")} /></Field>
        <Field label="Big headline"><input className={inputCls} value={s.hero_title ?? ""} onChange={set("hero_title")} /></Field>
        <Field label="Text under the headline"><textarea className={`${inputCls} min-h-20`} value={s.hero_subtitle ?? ""} onChange={set("hero_subtitle")} /></Field>
        <Field label="Big photo" hint="optional; without it the hero shows a collage of your products">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {s.hero_image_url ? <img src={s.hero_image_url} alt="" className="h-20 w-16 rounded-xl object-cover" /> : <span className="grid h-20 w-16 place-items-center rounded-xl bg-paper text-[10px] text-moss/60">Product collage</span>}
            <div className="space-y-1">
              <input type="file" accept="image/*" onChange={(e) => uploadHero(e.target.files?.[0])} className="text-sm" />
              {s.hero_image_url && <button type="button" onClick={() => setS({ ...s, hero_image_url: null })} className="text-xs text-moss/60 underline">Remove photo</button>}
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
