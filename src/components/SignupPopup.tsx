"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { saveLead, useStore } from "@/lib/store";
import { Sparkle } from "./Sparkle";

const KEY = "itsmenina:popup-seen";

export function SignupPopup() {
  const { settings, loading } = useStore();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");

  useEffect(() => {
    if (loading || !settings.popup_enabled || pathname.startsWith("/checkout")) return;
    if (localStorage.getItem(KEY)) return;
    const t = setTimeout(() => setOpen(true), 9000);
    return () => clearTimeout(t);
  }, [loading, settings.popup_enabled, pathname]);

  const close = () => {
    localStorage.setItem(KEY, "1");
    setOpen(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    await saveLead({ kind: "newsletter", email, phone, message: "Signup popup" });
    localStorage.setItem(KEY, "1");
    setState("done");
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] grid place-items-end bg-bark/50 p-3 backdrop-blur-sm sm:place-items-center" onClick={close}>
      <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md overflow-hidden rounded-[2rem] bg-cream shadow-2xl fade-up">
        <div className="relative grid h-40 place-items-center overflow-hidden bg-gradient-to-br from-gold via-[#ff6fa0] to-olive text-white">
          <Sparkle className="floaty absolute left-6 top-5 h-10 w-10 text-honey" />
          <Sparkle className="absolute bottom-4 right-14 h-8 w-8 text-white/50" />
          <p className="font-serif text-6xl font-extrabold leading-none">10% <span className="text-honey">OFF</span></p>
          <button onClick={close} aria-label="Close" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/80 text-moss">✕</button>
        </div>
        <div className="p-6 text-center">
          {state === "done" ? (
            <>
              <Sparkle className="mx-auto h-12 w-12 text-olive" />
              <p className="mt-2 font-serif text-3xl text-bark">Yay! Here&apos;s your code 🎉</p>
              {settings.discount_code ? (
                <>
                  <p className="mt-2 text-sm text-moss/75">Use this code in your WhatsApp order:</p>
                  <p className="mx-auto mt-3 w-fit rounded-2xl border-2 border-dashed border-gold bg-paper px-6 py-3 font-mono text-2xl font-bold tracking-widest text-moss">{settings.discount_code}</p>
                </>
              ) : (
                <p className="mt-2 text-sm text-moss/75">Thanks for joining the club 💖</p>
              )}
              <button onClick={close} className="mt-5 h-12 w-full rounded-full bg-gold text-sm font-bold text-cream">Start shopping</button>
            </>
          ) : (
            <>
              <p className="font-serif text-3xl text-bark">{settings.popup_title}</p>
              <p className="mt-2 text-sm text-moss/75">{settings.popup_text}</p>
              <form onSubmit={submit} className="mt-5 grid gap-2.5">
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" className="rounded-full bg-white px-5 py-3 text-sm ring-1 ring-linen outline-none focus:ring-2 focus:ring-gold" />
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp number (optional)" className="rounded-full bg-white px-5 py-3 text-sm ring-1 ring-linen outline-none focus:ring-2 focus:ring-gold" />
                <button disabled={state === "sending"} className="h-12 rounded-full bg-gold text-sm font-extrabold text-white shadow-lg shadow-gold/30 transition hover:bg-[#e8286b] disabled:opacity-60">
                  {state === "sending" ? "Sending…" : "Unlock my gift"}
                </button>
              </form>
              <button onClick={close} className="mt-3 text-xs text-moss/50 hover:text-moss">No thanks</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
