"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";

/**
 * The 10% first-order offer, shown as a calm strip under the homepage banner (no popup).
 * Everyone sees the code and can copy it: no account needed. Checkout checks the
 * phone number and email against earlier orders.
 * Admin: Settings → Homepage offer (popup_enabled / popup_title / popup_text / discount_code).
 */
export function OfferStrip() {
  const { settings, loading } = useStore();
  const [copied, setCopied] = useState(false);
  const code = settings.discount_code || null;

  if (loading || !settings.popup_enabled || !code) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the code is still visible */
    }
  };

  return (
    <section aria-label="First order offer" className="mx-auto max-w-[1320px] px-4 pt-4 sm:px-6 sm:pt-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-lemon px-4 py-3.5 ring-1 ring-honey/50 sm:flex-nowrap sm:gap-6 sm:px-7 sm:py-5">
        <span className="shrink-0 rotate-[-3deg] rounded-lg bg-gold px-2.5 py-1.5 font-serif text-base font-extrabold sm:rounded-xl sm:px-4 sm:py-2 sm:text-2xl leading-none text-white shadow-sm">
          10% <span className="text-honey">OFF</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-serif text-base leading-snug text-bark sm:text-xl">{settings.popup_title || "New here? Get 10% off"}</p>
          <p className="mt-0.5 text-xs text-moss/75 sm:text-sm">{settings.popup_text || "Use the code at checkout on your first order. No account needed."}</p>
        </div>
        <button onClick={copy} aria-label={`Copy code ${code}`} className="flex w-full shrink-0 items-center justify-between gap-3 rounded-full sm:w-auto sm:justify-start border-2 border-dashed border-gold bg-white py-1.5 pl-5 pr-1.5 transition hover:bg-paper">
          <span className="font-mono text-base font-bold tracking-[0.2em] text-moss">{code}</span>
          <span className="rounded-full bg-honey px-4 py-2 text-xs font-extrabold text-bark">{copied ? "Copied ✓" : "Copy"}</span>
        </button>
      </div>
    </section>
  );
}
