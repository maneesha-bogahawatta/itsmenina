"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export const PRIVACY_KEY = "itsmenina:privacy-agreed";

/** Version the visitor agreed to on this device (or null). */
export function agreedVersion() {
  try { return localStorage.getItem(PRIVACY_KEY); } catch { return null; }
}

/** Shown to new visitors (and again when the policy changes) until they agree. */
export function PrivacyNotice() {
  const { settings, loading } = useStore();
  const { profile } = useAuth();
  const version = settings.privacy_version || "1.0";
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (loading) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(agreedVersion() !== version && profile?.policy_version !== version);
  }, [loading, version, profile?.policy_version]);

  const agree = () => {
    try { localStorage.setItem(PRIVACY_KEY, version); } catch { /* ignore */ }
    window.dispatchEvent(new Event("itsmenina:privacy"));
    setShow(false);
    if (supabase && profile && profile.policy_version !== version) {
      supabase.from("profiles").update({ policy_version: version }).eq("id", profile.id).then(() => {});
    }
  };

  if (!show) return null;
  return (
    <div role="dialog" aria-labelledby="privacy-title" aria-describedby="privacy-text" className="fixed inset-x-3 bottom-3 z-[85] mx-auto max-w-3xl fade-up sm:bottom-5">
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-[0_24px_60px_-20px_rgba(17,21,34,0.55)] ring-1 ring-linen sm:flex-row sm:items-center sm:gap-6 sm:p-6">
        <div className="min-w-0 flex-1">
          <p id="privacy-title" className="font-serif text-lg text-bark">We respect your privacy 🌼</p>
          <p id="privacy-text" className="mt-1 text-sm leading-relaxed text-moss/80">
            We only use your details to process orders, run your account and, if you say yes, send you news. We count visits anonymously to see what&apos;s popular, but we don&apos;t use ad trackers and never sell your data. Please read our{" "}
            <Link href="/info/privacy" className="font-semibold text-gold underline underline-offset-2">Privacy policy</Link> to see what we collect and your rights.
          </p>
        </div>
        <div className="flex shrink-0 gap-2 sm:flex-col">
          <button onClick={agree} className="btn-nav h-11 flex-1 rounded-xl px-6 text-sm font-bold transition sm:flex-none">I agree</button>
          <Link href="/info/privacy" className="grid h-11 flex-1 place-items-center rounded-xl px-6 text-sm font-semibold text-moss ring-1 ring-linen hover:ring-gold sm:flex-none">Read policy</Link>
        </div>
      </div>
    </div>
  );
}
