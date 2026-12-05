"use client";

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
    return <p className={`font-serif text-lg italic ${dark ? "text-honey" : "text-olive"}`}>Thank you! A little wish is on its way to you 🌼</p>;

  return (
    <form onSubmit={submit} className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email"
        className={`flex-1 rounded-full px-5 py-3 text-sm outline-none ${dark ? "bg-white/10 text-cream placeholder:text-cream/50 ring-1 ring-white/20 focus:ring-honey" : "bg-white ring-1 ring-linen focus:ring-gold"}`}
      />
      <button
        disabled={state === "sending"}
        className="whitespace-nowrap rounded-full bg-gold px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#b48d3f] disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : "Join the meadow"}
      </button>
      {state === "error" && <p className="text-xs text-red-400">Something went wrong, please try again.</p>}
    </form>
  );
}
