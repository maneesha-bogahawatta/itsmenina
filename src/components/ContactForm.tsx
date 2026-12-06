"use client";

import Link from "next/link";
import { useState } from "react";
import { saveLead } from "@/lib/store";

export function ContactForm({ kind = "contact" }: { kind?: "contact" | "collab" }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email && !form.phone) return;
    setState("sending");
    const { error } = await saveLead({ kind, ...form });
    setState(error ? "error" : "done");
  };

  if (state === "done")
    return (
      <div className="rounded-3xl bg-paper p-8 text-center">
        <p className="font-serif text-3xl text-bark">Thank you 🌼</p>
        <p className="mt-2 text-moss/75">Your message floated to us safely. We&apos;ll be in touch soon.</p>
      </div>
    );

  const input = "w-full rounded-2xl bg-white px-4 py-3 text-sm ring-1 ring-linen outline-none focus:ring-gold";
  return (
    <form onSubmit={submit} className="grid gap-3">
      <input className={input} placeholder={kind === "collab" ? "Your name & brand" : "Your name"} value={form.name} onChange={set("name")} required />
      <div className="grid gap-3 sm:grid-cols-2">
        <input className={input} type="email" placeholder="Email" value={form.email} onChange={set("email")} />
        <input className={input} type="tel" placeholder="Phone / WhatsApp" value={form.phone} onChange={set("phone")} />
      </div>
      <textarea
        className={`${input} min-h-32`}
        placeholder={kind === "collab" ? "Tell us about your brand and your idea" : "How can we help?"}
        value={form.message}
        onChange={set("message")}
        required
      />
      {!form.email && !form.phone && <p className="text-xs text-moss/60">Please leave an email or phone number so we can reply.</p>}
      <button disabled={state === "sending"} className="btn-nav rounded-full px-6 py-3.5 text-sm font-semibold transition disabled:opacity-60">
        {state === "sending" ? "Sending…" : "Send message"}
      </button>
      {state === "error" && <p className="text-sm text-[#b0584f]">Something went wrong. Please try again or message us on WhatsApp.</p>}
      <p className="text-[11px] text-moss/55">We only use your details to reply to you. See our <Link href="/info/privacy" className="underline">Privacy policy</Link>.</p>
    </form>
  );
}
