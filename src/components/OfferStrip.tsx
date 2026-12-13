"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";

/**
 * The 10% off offer, shown as a calm strip under the homepage banner (no popup).
 * Visitors get a "Join free" button; signed-in members see their code.
 * Admin: Settings → Homepage offer (popup_enabled / popup_title / popup_text).
 */
export function OfferStrip() {
  const { settings, loading } = useStore();
  const { ready, user } = useAuth();
  const [copied, setCopied] = useState(false);
  const code = settings.discount_code || null;

  if (loading || !settings.popup_enabled || !ready) return null;
  if (user && !code) return null;

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the code is still visible */
    }
  };

  return (
    <section aria-label="Member offer" className="mx-auto max-w-[1320px] px-4 pt-4 sm:px-6 sm:pt-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-lemon px-4 py-3.5 ring-1 ring-honey/50 sm:flex-nowrap sm:gap-6 sm:px-7 sm:py-5">
        <span className="shrink-0 rotate-[-3deg] rounded-lg bg-gold px-2.5 py-1.5 font-serif text-base font-extrabold sm:rounded-xl sm:px-4 sm:py-2 sm:text-2xl leading-none text-white shadow-sm">
          10% <span className="text-honey">OFF</span>
        </span>
        <div className="min-w-0 flex-1">
          {user ? (
            <>
              <p className="font-serif text-base leading-snug text-bark sm:text-xl">Your member code is ready</p>
              <p className="mt-0.5 text-xs text-moss/75 sm:text-sm">Add it at checkout while signed in to save 10%.</p>
            </>
          ) : (
            <>
              <p className="font-serif text-base leading-snug text-bark sm:text-xl">{settings.popup_title || "Want 10% off?"}</p>
              <p className="mt-0.5 text-xs text-moss/75 sm:text-sm">{settings.popup_text || "Create a free account and get 10% off your first order."}</p>
            </>
          )}
        </div>
        {user && code ? (
          <button onClick={copy} className="flex w-full shrink-0 items-center justify-between gap-3 rounded-full sm:w-auto sm:justify-start border-2 border-dashed border-gold bg-white py-1.5 pl-5 pr-1.5 transition hover:bg-paper">
            <span className="font-mono text-base font-bold tracking-[0.2em] text-moss">{code}</span>
            <span className="rounded-full bg-honey px-4 py-2 text-xs font-extrabold text-bark">{copied ? "Copied ✓" : "Copy"}</span>
          </button>
        ) : (
          <div className="flex w-full shrink-0 flex-col items-center gap-1.5 sm:w-auto sm:items-end">
            <Link href="/account?mode=signup" className="btn-signup w-full whitespace-nowrap rounded-full px-7 py-2.5 text-center text-sm font-extrabold sm:py-3 transition hover:-translate-y-0.5 sm:w-auto">
              {code ? "Join free & get 10% off" : "Join free"}
            </Link>
            <Link href="/account" className="hidden text-xs text-moss/60 hover:text-moss sm:block">Already a member? <span className="font-semibold underline">Sign in</span></Link>
          </div>
        )}
      </div>
    </section>
  );
}
