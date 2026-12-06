"use client";

import { useEffect, useRef, useState } from "react";
import { uploadSlip } from "@/lib/store";
import { money } from "@/lib/format";
import type { PaymentMethod, Settings } from "@/lib/types";

export type Slip = { path: string; name: string; preview: string | null };

/** Which payment methods the shop accepts right now. Empty array = payments update not installed. */
export function paymentMethods(s: Settings): PaymentMethod[] {
  if (s.cod_enabled === undefined) return [];
  const out: PaymentMethod[] = [];
  if (s.cod_enabled) out.push("cod");
  if (s.bank_enabled && s.bank_account_no) out.push("bank");
  return out;
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text.replace(/\s/g, ""));
          setOk(true);
          setTimeout(() => setOk(false), 1600);
        } catch { /* clipboard blocked */ }
      }}
      className="shrink-0 rounded-full bg-paper px-3 py-1 text-xs font-bold text-gold ring-1 ring-linen hover:ring-gold"
    >
      {ok ? "Copied ✓" : "Copy"}
    </button>
  );
}

export function PaymentPicker({
  settings,
  total,
  method,
  onMethod,
  slip,
  onSlip,
}: {
  settings: Settings;
  total: number;
  method: PaymentMethod | null;
  onMethod: (m: PaymentMethod) => void;
  slip: Slip | null;
  onSlip: (s: Slip | null) => void;
}) {
  const methods = paymentMethods(settings);
  const cur = settings.currency ?? "Rs.";
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");

  // Free the preview image when it's replaced or the page closes.
  useEffect(() => () => { if (slip?.preview) URL.revokeObjectURL(slip.preview); }, [slip]);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErr("");
    setUploading(true);
    const { path, error } = await uploadSlip(f);
    setUploading(false);
    if (error || !path) return setErr(error ?? "Upload failed. Please try again.");
    onSlip({ path, name: f.name, preview: f.type.startsWith("image/") && !/hei[cf]/.test(f.type) ? URL.createObjectURL(f) : null });
  };

  if (!methods.length)
    return settings.cod_enabled === undefined ? null : (
      <section className="rounded-xl bg-[#fbeeec] p-5 text-sm text-[#a6483f] ring-1 ring-[#f3d3cf] sm:p-7">
        Online ordering is paused right now. Please message us on WhatsApp to order.
      </section>
    );

  const options: Record<PaymentMethod, { icon: string; title: string; sub: string }> = {
    cod: { icon: "💵", title: "Cash on delivery", sub: "Pay when your parcel arrives" },
    bank: { icon: "🏦", title: "Bank deposit", sub: "Pay now and upload your slip" },
  };

  return (
    <section className="rounded-xl bg-white/70 p-5 ring-1 ring-linen sm:p-7">
      <h2 className="font-serif text-2xl text-bark">Payment</h2>
      <p className="mt-1 text-sm text-moss/65">How would you like to pay?</p>
      <div role="radiogroup" aria-label="Payment method" className={`mt-4 grid gap-3 ${methods.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {methods.map((m) => {
          const on = method === m;
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onMethod(m)}
              className={`flex items-center gap-3 rounded-2xl bg-white p-4 text-left transition ${on ? "ring-2 ring-gold shadow-sm" : "ring-1 ring-linen hover:ring-gold/50"}`}
            >
              <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-gold" : "border-linen"}`}>
                {on && <span className="h-2.5 w-2.5 rounded-full bg-gold" />}
              </span>
              <span className="text-xl" aria-hidden="true">{options[m].icon}</span>
              <span>
                <b className="block text-[15px] text-bark">{options[m].title}</b>
                <span className="text-xs text-moss/65">{options[m].sub}</span>
              </span>
            </button>
          );
        })}
      </div>
      {methods.length === 1 && methods[0] === "bank" && (
        <p className="mt-2 text-xs text-moss/60">We&apos;re taking bank deposits only right now.</p>
      )}

      {method === "bank" && (
        <div className="mt-5 space-y-4">
          <div className="rounded-2xl bg-lemon p-4 ring-1 ring-honey/40 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-bark/60">Step 1 · Deposit</p>
            <p className="mt-1 text-sm text-bark/80">
              Pay <b className="text-lg text-bark">{money(total, cur)}</b> to this account:
            </p>
            <dl className="mt-3 divide-y divide-honey/30 rounded-xl bg-white text-sm ring-1 ring-honey/30">
              {[
                ["Bank", settings.bank_name],
                ["Branch", settings.bank_branch],
                ["Account name", settings.bank_account_name],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 px-4 py-2.5">
                    <dt className="text-moss/60">{k}</dt>
                    <dd className="text-right font-semibold text-bark">{v}</dd>
                  </div>
                ))}
              <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                <dt className="whitespace-nowrap text-moss/60">Account no.</dt>
                <dd className="flex flex-wrap items-center justify-end gap-2 text-right font-mono font-bold tracking-wide text-bark">
                  {settings.bank_account_no}
                  <CopyBtn text={settings.bank_account_no ?? ""} />
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-bark/60">Tip: write your name or phone number as the reference.</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-moss/60">Step 2 · Upload your slip</p>
            <input ref={fileRef} type="file" accept="image/*,application/pdf,.heic,.heif" className="hidden" onChange={pick} />
            {slip ? (
              <div className="mt-2 flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-[#bfe3cc]">
                {slip.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={slip.preview} alt="Your payment slip" className="h-16 w-16 shrink-0 rounded-lg object-cover ring-1 ring-linen" />
                ) : (
                  <span className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-paper text-2xl" aria-hidden="true">📄</span>
                )}
                <span className="min-w-0 flex-1">
                  <b className="block text-sm text-[#1d9b50]">Slip uploaded ✓</b>
                  <span className="block truncate text-xs text-moss/60">{slip.name}</span>
                </span>
                <button type="button" onClick={() => fileRef.current?.click()} className="shrink-0 text-xs font-semibold text-gold underline">Change</button>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="mt-2 flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-linen bg-white px-4 py-6 text-center transition hover:border-gold disabled:opacity-70"
              >
                <span className="text-2xl" aria-hidden="true">{uploading ? "⏳" : "📤"}</span>
                <b className="text-sm text-bark">{uploading ? "Uploading…" : "Tap to upload your slip"}</b>
                <span className="text-xs text-moss/60">Photo, screenshot or PDF · up to 5 MB</span>
              </button>
            )}
            {err && <p className="mt-2 text-xs font-medium text-sale">{err}</p>}
            <p className="mt-2 text-[11px] text-moss/55">🔒 Your slip is stored privately. Only our team can see it.</p>
          </div>
        </div>
      )}
    </section>
  );
}
