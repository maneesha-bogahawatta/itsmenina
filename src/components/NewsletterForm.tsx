"use client";

import Link from "next/link";
import { useState } from "react";
import { saveLead } from "@/lib/store";

export function NewsletterForm({ dark = false }: { dark?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setState("sending");
    const { error } = await saveLead({ kind: "newsletter", email });
    setState(error ? "error" : "done");
  };

  if (state === "done")
    return <p className={`font-serif text-lg ${dark ? "text-honey" : "text-gold"}`}>Thanks! You&apos;re on the list.</p>;

  return (
    <form onSubmit={submit} className="w-full max-w-md">
      <div className="flex w-full flex-col gap-2 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email"
        className={`flex-1 rounded-full px-5 py-3 text-sm outline-none ${dark ? "bg-white text-bark placeholder:text-moss/50 ring-2 ring-white/40 focus:ring-honey" : "bg-white ring-1 ring-linen focus:ring-gold"}`}
      />
      <button
        disabled={state === "sending"}
        className={`whitespace-nowrap rounded-full px-6 py-3 text-sm font-extrabold transition hover:-translate-y-0.5 disabled:opacity-60 btn-signup`}
      >
        {state === "sending" ? "Sending…" : "Get my 10% off"}
      </button>
      </div>
      <p className={`mt-2 text-[11px] leading-snug ${dark ? "text-white/60" : "text-moss/55"}`}>News and offers by email. Unsubscribe any time. <Link href="/info/privacy" className="underline">Privacy policy</Link></p>
      {state === "error" && <p className="text-xs text-red-400">Something went wrong, please try again.</p>}
    </form>
  );
}
