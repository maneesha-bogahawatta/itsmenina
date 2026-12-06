"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { firstName, useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";

/** sessionStorage key: the email typed on the homepage, prefilled on the sign-up form. */
export const JOIN_EMAIL_KEY = "itsmenina:join-email";

const PERKS: [string, string][] = [
  ["🏷️", "Member-only offers"],
  ["✨", "New stock news first"],
  ["📦", "Track every order"],
  ["⚡", "Faster checkout"],
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The coupon "ticket". Locked (blurred) for visitors, revealed for members. */
export function MemberTicket({ code, locked, blur = 7 }: { code: string | null; locked: boolean; blur?: number }) {
  const [copied, setCopied] = useState(false);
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
    <div className="relative mx-auto w-full max-w-[340px] rotate-[-2deg] transition-transform duration-300 hover:rotate-0">
      <div className="relative overflow-hidden rounded-2xl bg-gold text-white shadow-[0_24px_40px_-24px_rgba(17,21,34,0.7)]">
        <div className="flex items-center justify-between px-5 pt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">
          <span>itsmenina</span>
          <span>Member pass</span>
        </div>
        <p className="px-5 pt-2 font-serif text-[3.4rem] font-extrabold leading-none">
          {code ? <>10% <span className="text-honey">OFF</span></> : <span className="text-honey">Perks</span>}
        </p>
        <p className="px-5 pb-4 pt-1 text-sm text-white/80">{code ? "your first order" : "for members only"}</p>
        {/* perforation */}
        <div className="relative border-t-2 border-dashed border-white/25">
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-lemon" />
          <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-lemon" />
        </div>
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          {code ? (
            <>
              <span
                className="select-none font-mono text-xl font-bold tracking-[0.2em] transition-[filter] duration-500"
                style={locked ? { filter: `blur(${blur}px)` } : undefined}
                aria-hidden={locked}
              >
                {locked ? "NINA••••" : code}
              </span>
              {locked ? (
                <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
                  <span aria-hidden="true">🔒</span> Join to unlock
                </span>
              ) : (
                <button onClick={copy} className="rounded-full bg-honey px-4 py-1.5 text-xs font-extrabold text-bark transition hover:brightness-95">
                  {copied ? "Copied ✓" : "Copy code"}
                </button>
              )}
            </>
          ) : (
            <span className="text-sm text-white/80">{locked ? "🔒 Join free to unlock" : "Unlocked ✓"}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function MembersClub() {
  const { settings, categories } = useStore();
  const { ready, user, profile } = useAuth();
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const code = settings.discount_code || null;
  const tops = categories.filter((c) => !c.parent_id).slice(0, 6);

  // Signed in: show the member pass, unlocked.
  if (ready && user) {
    return (
      <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
        <div className="text-center md:text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-bark/60">Member perks</p>
          <h2 className="mt-2 font-serif text-[2rem] leading-tight sm:text-5xl">Welcome back{firstName(profile, user) ? `, ${firstName(profile, user)}` : ""}!</h2>
          <p className="mx-auto mt-3 max-w-md text-bark/70 md:mx-0">
            {code ? "Your member code is ready. Add it at checkout to save 10% on your order." : "You're a member. Your offers and orders are all in one place."}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">
            <Link href="/new-arrivals" className="btn-signup rounded-full px-6 py-3 text-sm font-extrabold transition">Shop new arrivals</Link>
            <Link href="/account" className="rounded-full bg-white px-6 py-3 text-sm font-bold text-bark ring-1 ring-honey/60 transition hover:ring-gold">My account</Link>
          </div>
        </div>
        <MemberTicket code={code} locked={false} />
      </div>
    );
  }

  const validEmail = EMAIL_RE.test(email.trim());
  // Goal-gradient: show progress growing with each small step.
  const progress = 20 + (picked.length ? 35 : 0) + (validEmail ? 35 : 0);
  const blur = validEmail ? 3 : picked.length ? 5 : 7;
  const pickedNames = tops.filter((c) => picked.includes(c.id)).map((c) => c.name);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (validEmail) sessionStorage.setItem(JOIN_EMAIL_KEY, email.trim());
    } catch {
      /* private mode: they'll just type it again */
    }
    router.push("/account?mode=signup");
  };

  return (
    <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
      <div className="text-center md:order-first md:text-left">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-bark/60">itsmenina members · free to join</p>
        <h2 className="mt-2 font-serif text-[2rem] leading-tight sm:text-5xl">{code ? "Your 10% off is waiting" : "Members get more"}</h2>
        <p className="mx-auto mt-3 max-w-md text-bark/70 md:mx-0">
          Make a free account in 30 seconds. {code ? "Get 10% off your first order, " : "Get member-only offers, "}hear about new stock first and track your orders.
        </p>

        {tops.length > 0 && (
          <div className="mt-6">
            <p className="text-sm font-semibold text-bark">What do you love? <span className="font-normal text-bark/55">Tap any</span></p>
            <div className="mt-2.5 flex flex-wrap justify-center gap-2 md:justify-start">
              {tops.map((c) => {
                const on = picked.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(c.id)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${on ? "bg-gold text-white shadow-sm" : "bg-white text-bark ring-1 ring-honey/50 hover:ring-gold"}`}
                  >
                    {on ? "✓ " : ""}{c.name}
                  </button>
                );
              })}
            </div>
            <p className={`mt-2 text-sm text-bark/70 transition-opacity ${pickedNames.length ? "opacity-100" : "opacity-0"}`} aria-live="polite">
              {pickedNames.length ? `Great taste! Members hear first when new ${pickedNames.slice(0, 2).join(" & ")}${pickedNames.length > 2 ? " and more" : ""} land.` : "\u00a0"}
            </p>
          </div>
        )}

        <form onSubmit={join} className="mx-auto mt-4 w-full max-w-md md:mx-0">
          <div className="flex w-full flex-col gap-2 sm:flex-row">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email"
              aria-label="Your email"
              className="flex-1 rounded-full bg-white px-5 py-3 text-sm outline-none ring-1 ring-linen focus:ring-gold"
            />
            <button className="btn-signup whitespace-nowrap rounded-full px-6 py-3 text-sm font-extrabold transition hover:-translate-y-0.5">
              {code ? "Unlock my 10% off" : "Join free"}
            </button>
          </div>
        </form>

        {/* progress */}
        <div className="mx-auto mt-4 max-w-md md:mx-0">
          <div className="h-2 overflow-hidden rounded-full bg-white ring-1 ring-honey/40">
            <div className="h-full rounded-full bg-honey transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1.5 text-xs font-semibold text-bark/60">
            {progress < 55 ? "Let's get you started" : progress < 90 ? "Nice, nearly there" : "One last step: set a password"}
          </p>
        </div>

        <p className="mt-4 text-xs text-bark/55">
          Free · No spam, you choose if you want news{settings.auth_google ? " · Or join in one tap with Google" : ""}
          <br />
          Already a member? <Link href="/account" className="font-semibold text-gold underline">Sign in</Link> · <Link href="/info/privacy" className="underline">Privacy policy</Link>
        </p>
      </div>

      <div className="order-first md:order-last">
        <MemberTicket code={code} locked blur={blur} />
        <ul className="mx-auto mt-7 hidden max-w-[340px] grid-cols-2 gap-2.5 md:grid">
          {PERKS.map(([icon, t]) => (
            <li key={t} className="flex items-center gap-2 rounded-xl bg-white/70 px-3 py-2.5 text-[13px] font-semibold text-bark ring-1 ring-honey/30">
              <span aria-hidden="true">{icon}</span>
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
