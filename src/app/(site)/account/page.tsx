"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { GoogleSignIn } from "@/components/GoogleSignIn";
import { JOIN_EMAIL_KEY, MemberTicket } from "@/components/MembersClub";
import { supabase } from "@/lib/supabase";
import { firstName, safeNext, useAuth, type Profile } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { money } from "@/lib/format";
import type { OrderLine, OrderStatus } from "@/lib/types";

const input = "w-full rounded-xl bg-white px-4 py-3 text-[15px] ring-1 ring-linen outline-none placeholder:text-moss/40 focus:ring-2 focus:ring-gold";

const STATUS: Record<OrderStatus, { label: string; cls: string }> = {
  new: { label: "Received", cls: "bg-[#eef2ff] text-[#3730a3]" },
  confirmed: { label: "Confirmed", cls: "bg-[#ecfeff] text-[#155e75]" },
  packed: { label: "Packed", cls: "bg-[#fef9c3] text-[#854d0e]" },
  shipped: { label: "On the way", cls: "bg-[#fff7ed] text-[#9a3412]" },
  delivered: { label: "Delivered", cls: "bg-[#dcfce7] text-[#166534]" },
  cancelled: { label: "Cancelled", cls: "bg-[#fee2e2] text-[#991b1b]" },
};

/** Friendlier wording for common Supabase sign-in errors. */
function niceError(msg: string) {
  if (/invalid login credentials/i.test(msg)) return "Wrong email or password.";
  if (/email not confirmed/i.test(msg)) return "Please confirm your email first. We sent you a link when you signed up.";
  if (/already registered|already been registered/i.test(msg)) return "This email already has an account. Sign in instead.";
  if (/provider is not enabled|unsupported provider/i.test(msg)) return "This sign-in option isn't switched on yet. Please use email for now.";
  if (/password should be at least/i.test(msg)) return "Use a password with at least 6 characters.";
  if (/rate limit|too many/i.test(msg)) return "Too many tries. Please wait a minute and try again.";
  return msg;
}

export default function AccountPage() {
  const { ready, user, recovering } = useAuth();
  const [next, setNext] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNext(safeNext(new URLSearchParams(window.location.search).get("next")));
  }, []);

  if (!supabase)
    return (
      <Shell>
        <h1 className="font-serif text-4xl text-bark">Accounts</h1>
        <p className="mt-3 text-moss/70">Accounts work once the store is connected to its database.</p>
      </Shell>
    );
  if (!ready) return <Shell><div className="h-64 animate-pulse rounded-2xl bg-linen" /></Shell>;
  if (recovering) return <Shell><NewPassword /></Shell>;
  if (!user) return <SignedOut next={next} />;
  return <SignedIn next={next} />;
}

function Shell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return <div className={`mx-auto px-4 pb-10 pt-10 sm:px-6 sm:pt-14 ${wide ? "max-w-5xl" : "max-w-md"}`}>{children}</div>;
}

/* ------------------------------------------------------------------ */
/* Signed out: sign in / create account                                */
/* ------------------------------------------------------------------ */

function SignedOut({ next }: { next: string | null }) {
  const { settings } = useStore();
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [updates, setUpdates] = useState(false);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState("");
  // Came from the homepage "join" box: open on Create account, with their email filled in.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") !== "signup") return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setMode("signup");
    try {
      const saved = sessionStorage.getItem(JOIN_EMAIL_KEY);
      if (saved) { setEmail(saved); sessionStorage.removeItem(JOIN_EMAIL_KEY); }
    } catch { /* ignore */ }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  const back = () => `${window.location.origin}/account${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  const social = async (provider: "google" | "facebook") => {
    setErr("");
    const { error } = await supabase!.auth.signInWithOAuth({ provider, options: { redirectTo: back() } });
    if (error) setErr(niceError(error.message));
  };

  const afterSocial = useCallback(() => { if (next) router.push(next); }, [next, router]);
  const socialError = useCallback((m: string) => setErr(niceError(m)), []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    if (mode === "forgot") {
      const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/account` });
      setBusy(false);
      if (error) return setErr(niceError(error.message));
      return setSent(`If ${email.trim()} has an account, we've sent a link to reset the password.`);
    }
    if (mode === "signup") {
      const { data, error } = await supabase!.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: back(), data: { full_name: name.trim(), wants_updates: updates, policy_version: settings.privacy_version || "1.0" } },
      });
      setBusy(false);
      if (error) return setErr(niceError(error.message));
      if (data.user && !data.session) return setSent(`Almost done! We sent a confirmation link to ${email.trim()}. Open it to finish creating your account.`);
      if (next) router.push(next);
      return;
    }
    const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) return setErr(niceError(error.message));
    if (next) router.push(next);
  };

  const anySocial = settings.auth_google || settings.auth_facebook;

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 pb-10 pt-10 sm:px-6 sm:pt-14 md:grid-cols-[1fr_minmax(0,420px)] md:items-start">
      <div className="order-2 md:order-1 md:pt-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a8742c]">Your account</p>
        <h1 className="mt-2 font-serif text-[2rem] leading-tight text-bark sm:text-[2.6rem]">Shop as a guest, or join for more</h1>
        <p className="mt-3 max-w-md text-moss/75">You never need an account to browse or order. Create one free to get these extras:</p>
        <ul className="mt-6 space-y-4">
          {[
            ["🏷️", "Use coupon codes", "First-order code works without an account. Other codes need you signed in."],
            ["📦", "See all your orders", "Check every order and its status in one place."],
            ["✨", "Hear about new stock first", "Get news of new arrivals and offers."],
            ["⚡", "Faster checkout", "Your name, phone and address are filled in for you."],
            ["💳", "Card payments (coming soon)", "Paying by card will need an account."],
          ].map(([icon, t, d]) => (
            <li key={t} className="flex gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-paper text-lg" aria-hidden="true">{icon}</span>
              <span><b className="block text-[15px] text-bark">{t}</b><span className="text-sm text-moss/70">{d}</span></span>
            </li>
          ))}
        </ul>
      </div>

      <div className="order-1 rounded-2xl bg-white p-6 shadow-[0_24px_50px_-30px_rgba(17,21,34,0.4)] ring-1 ring-linen sm:p-7 md:order-2">
        {sent ? (
          <div className="text-center">
            <p className="text-4xl" aria-hidden="true">📬</p>
            <p className="mt-3 font-serif text-2xl text-bark">Check your email</p>
            <p className="mt-2 text-sm text-moss/75">{sent}</p>
            <button onClick={() => { setSent(""); setMode("signin"); }} className="mt-5 text-sm font-semibold text-gold underline underline-offset-4">Back to sign in</button>
          </div>
        ) : (
          <>
            {mode !== "forgot" ? (
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-paper p-1" role="tablist">
                {([["signin", "Sign in"], ["signup", "Create account"]] as const).map(([m, label]) => (
                  <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr(""); }} className={`rounded-lg py-2.5 text-sm font-semibold transition ${mode === m ? "bg-white text-bark shadow-sm" : "text-moss/70"}`}>{label}</button>
                ))}
              </div>
            ) : (
              <div>
                <p className="font-serif text-2xl text-bark">Reset your password</p>
                <p className="mt-1 text-sm text-moss/70">Enter your email and we&apos;ll send you a link.</p>
              </div>
            )}

            {mode !== "forgot" && anySocial && (
              <div className="mt-5 space-y-2.5">
                {settings.auth_google && settings.google_client_id?.trim() && (
                  <GoogleSignIn clientId={settings.google_client_id.trim()} onDone={afterSocial} onError={socialError} />
                )}
                {settings.auth_google && !settings.google_client_id?.trim() && (
                  <button onClick={() => social("google")} className="flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-white text-sm font-semibold text-bark ring-1 ring-linen transition hover:bg-paper">
                    <GoogleIcon /> Continue with Google
                  </button>
                )}
                {settings.auth_facebook && (
                  <button onClick={() => social("facebook")} className="flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-[#1877f2] text-sm font-semibold text-white transition hover:bg-[#166fe0]">
                    <FacebookIcon /> Continue with Facebook
                  </button>
                )}
                <div className="flex items-center gap-3 pt-2 text-xs text-moss/50"><span className="h-px flex-1 bg-linen" />or with email<span className="h-px flex-1 bg-linen" /></div>
              </div>
            )}

            <form onSubmit={submit} className="mt-5 space-y-3">
              {mode === "signup" && (
                <label className="block">
                  <span className="text-sm font-semibold text-moss">Your name</span>
                  <input className={`${input} mt-1`} required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                </label>
              )}
              <label className="block">
                <span className="text-sm font-semibold text-moss">Email</span>
                <input className={`${input} mt-1`} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              {mode !== "forgot" && (
                <label className="block">
                  <span className="flex items-center justify-between text-sm font-semibold text-moss">
                    Password
                    {mode === "signin" && <button type="button" onClick={() => { setMode("forgot"); setErr(""); }} className="text-xs font-semibold text-gold">Forgot password?</button>}
                  </span>
                  <input className={`${input} mt-1`} type="password" required minLength={6} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "signup" ? "At least 6 characters" : ""} />
                </label>
              )}
              {mode === "signup" && (
                <label className="flex items-start gap-2.5 pt-1 text-sm text-moss/80">
                  <input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#1e2a44]" />
                  <span>I have read and agree to the <Link href="/info/privacy" target="_blank" className="font-semibold text-gold underline underline-offset-2">Privacy policy</Link> and <Link href="/info/terms" target="_blank" className="underline underline-offset-2">terms</Link> <span className="block text-xs text-moss/55">Needed to create an account. We use your details only to run your account and orders.</span></span>
                </label>
              )}
              {mode === "signup" && (
                <label className="flex items-start gap-2.5 pt-1 text-sm text-moss/80">
                  <input type="checkbox" checked={updates} onChange={(e) => setUpdates(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#1e2a44]" />
                  <span>Yes, send me news about new stock and offers <span className="block text-xs text-moss/55">Optional. You can stop any time in My account.</span></span>
                </label>
              )}
              {err && <p className="rounded-xl bg-[#fbeeec] p-3 text-sm text-[#a6483f]">{err}</p>}
              <button disabled={busy} className="btn-nav h-12 w-full rounded-xl text-sm font-bold transition disabled:opacity-60">
                {busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
              </button>
              {mode === "forgot" && <button type="button" onClick={() => setMode("signin")} className="w-full text-sm font-semibold text-moss/70">Back to sign in</button>}
            </form>
            {mode !== "forgot" && (
              <p className="mt-4 text-center text-xs text-moss/55">
                By {mode === "signup" ? (settings.auth_google ? "continuing with Google or creating an account" : "creating an account") : "signing in"} you agree to our <Link href="/info/terms" className="underline">terms</Link> and <Link href="/info/privacy" className="underline">privacy policy</Link>.
              </p>
            )}
            <p className="mt-4 text-center text-xs text-moss/55"><Link href="/shop" className="font-semibold text-gold">Continue as a guest →</Link></p>
          </>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Password reset link opened                                          */
/* ------------------------------------------------------------------ */

function NewPassword() {
  const { setRecovering } = useAuth();
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase!.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setErr(niceError(error.message));
    setRecovering(false);
  };
  return (
    <form onSubmit={save} className="rounded-2xl bg-white p-6 ring-1 ring-linen sm:p-7">
      <p className="font-serif text-2xl text-bark">Choose a new password</p>
      <input className={`${input} mt-4`} type="password" required minLength={6} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 6 characters" />
      {err && <p className="mt-3 rounded-xl bg-[#fbeeec] p-3 text-sm text-[#a6483f]">{err}</p>}
      <button disabled={busy} className="btn-nav mt-4 h-12 w-full rounded-xl text-sm font-bold disabled:opacity-60">{busy ? "Saving…" : "Save new password"}</button>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Signed in: details + orders                                         */
/* ------------------------------------------------------------------ */

type MyOrder = { id: string; order_no: string; status: OrderStatus; total: number; items: OrderLine[]; created_at: string; discount_code: string | null };

function SignedIn({ next }: { next: string | null }) {
  const { user, profile, accountsReady, refreshProfile, signOut } = useAuth();
  const { settings } = useStore();
  const router = useRouter();
  const cur = settings.currency ?? "Rs.";
  const [orders, setOrders] = useState<MyOrder[] | null>(null);

  // Came here from checkout (e.g. to use a coupon): go straight back.
  useEffect(() => {
    if (next) router.replace(next);
  }, [next, router]);

  useEffect(() => {
    if (!user || !accountsReady) return;
    supabase!
      .from("orders")
      .select("id,order_no,status,total,items,created_at,discount_code")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => setOrders(((data ?? []) as MyOrder[]).map((o) => ({ ...o, total: Number(o.total) }))));
  }, [user, accountsReady]);

  return (
    <Shell wide>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a8742c]">My account</p>
          <h1 className="mt-2 font-serif text-[2rem] leading-tight text-bark sm:text-[2.6rem]">Hi {firstName(profile, user) || "there"}</h1>
          <p className="mt-1 text-sm text-moss/70">{user?.email}</p>
        </div>
        <button onClick={signOut} className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-moss ring-1 ring-linen hover:ring-gold">Sign out</button>
      </div>

      {!accountsReady && (
        <p className="mt-6 rounded-xl bg-[#fff7ed] p-4 text-sm text-[#9a3412]">Accounts are still being set up. You&apos;re signed in, but saving details and seeing orders will work once the store finishes its update.</p>
      )}

      {accountsReady && profile && settings.privacy_version && profile.policy_version !== settings.privacy_version && (
        <PolicyUpdate version={settings.privacy_version} profileId={profile.id} onDone={refreshProfile} />
      )}

      {settings.discount_code && (
        <section className="mt-8 grid items-center gap-6 rounded-2xl bg-lemon p-6 ring-1 ring-honey/40 sm:grid-cols-[1fr_auto] sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-bark/60">First order offer</p>
            <h2 className="mt-1 font-serif text-2xl text-bark sm:text-3xl">Your 10% off code</h2>
            <p className="mt-2 max-w-sm text-sm text-moss/75">Add this code at checkout to save 10% on your first order with us.</p>
          </div>
          <div className="w-[300px] max-w-full justify-self-center"><MemberTicket code={settings.discount_code} locked={false} /></div>
        </section>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Details key={profile?.updated_at ?? profile?.id ?? "none"} profile={profile} onSaved={refreshProfile} disabled={!accountsReady} />

        <section className="rounded-2xl bg-white p-5 ring-1 ring-linen sm:p-6">
          <h2 className="font-serif text-xl text-bark">My orders</h2>
          {orders === null ? (
            <div className="mt-4 h-24 animate-pulse rounded-xl bg-paper" />
          ) : orders.length === 0 ? (
            <div className="mt-4 rounded-xl bg-paper p-5 text-center text-sm text-moss/70">
              No orders yet. Orders you place while signed in show up here.
              <Link href="/shop" className="mt-3 block font-semibold text-gold">Start shopping →</Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-linen">
              {orders.map((o) => (
                <li key={o.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-bark">{o.order_no}</p>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[o.status]?.cls ?? ""}`}>{STATUS[o.status]?.label ?? o.status}</span>
                  </div>
                  <p className="mt-1 text-xs text-moss/60">{new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}{o.discount_code ? ` · coupon ${o.discount_code}` : ""}</p>
                  <p className="mt-2 text-sm text-moss/80">{o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</p>
                  <p className="mt-1 text-sm font-semibold text-bark">{money(o.total, cur)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <PrivacyCard orders={orders} />
    </Shell>
  );
}

/** Shown only in My account when the privacy policy changed since this customer agreed. */
function PolicyUpdate({ version, profileId, onDone }: { version: string; profileId: string; onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const agree = async () => {
    setBusy(true);
    await supabase!.from("profiles").update({ policy_version: version }).eq("id", profileId);
    await onDone();
    setBusy(false);
  };
  return (
    <section className="mt-8 flex flex-col gap-4 rounded-2xl bg-white p-5 ring-1 ring-honey/60 sm:flex-row sm:items-center sm:p-6">
      <div className="min-w-0 flex-1">
        <p className="font-serif text-lg text-bark">We updated our privacy policy</p>
        <p className="mt-1 text-sm text-moss/75">
          Please read the new <Link href="/info/privacy" className="font-semibold text-gold underline underline-offset-2">Privacy policy</Link> (version {version}) and let us know you agree.
        </p>
      </div>
      <button onClick={agree} disabled={busy} className="btn-nav h-11 shrink-0 rounded-xl px-6 text-sm font-bold transition disabled:opacity-60">{busy ? "Saving…" : "I agree"}</button>
    </section>
  );
}

function Details({ profile, onSaved, disabled }: { profile: Profile | null; onSaved: () => Promise<void>; disabled: boolean }) {
  const [f, setF] = useState({
    full_name: profile?.full_name ?? "",
    phone: profile?.phone ?? "",
    address: profile?.address ?? "",
    city: profile?.city ?? "",
    wants_updates: profile?.wants_updates ?? false,
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setBusy(true);
    const { error } = await supabase!.from("profiles").update(f).eq("id", profile.id);
    setBusy(false);
    setMsg(error ? error.message : "Saved");
    setTimeout(() => setMsg(""), 2500);
    if (!error) onSaved();
  };

  return (
    <form onSubmit={save} className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-linen sm:p-6">
      <h2 className="font-serif text-xl text-bark">My details</h2>
      <p className="text-xs text-moss/60">Used to fill in checkout for you.</p>
      <input className={input} placeholder="Full name" autoComplete="name" value={f.full_name} onChange={(e) => set("full_name", e.target.value)} />
      <input className={input} placeholder="Phone (e.g. 077 123 4567)" type="tel" autoComplete="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
      <textarea className={`${input} min-h-20`} placeholder="Delivery address" autoComplete="street-address" value={f.address} onChange={(e) => set("address", e.target.value)} />
      <input className={input} placeholder="City" autoComplete="address-level2" value={f.city} onChange={(e) => set("city", e.target.value)} />
      <label className="flex items-start gap-2.5 pt-1 text-sm text-moss/80">
        <input type="checkbox" checked={f.wants_updates} onChange={(e) => set("wants_updates", e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#1e2a44]" />
        Tell me about new stock and offers
      </label>
      <div className="flex items-center justify-end gap-3 pt-1">
        {msg && <span className="text-sm text-olive">{msg}</span>}
        <button disabled={busy || disabled} className="btn-nav rounded-xl px-6 py-3 text-sm font-bold disabled:opacity-60">{busy ? "Saving…" : "Save details"}</button>
      </div>
    </form>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
    </svg>
  );
}

function PrivacyCard({ orders }: { orders: MyOrder[] | null }) {
  const { user, profile, accountsReady, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const download = async () => {
    // Visit history linked to this account (needs the 15 SQL update; skipped before it).
    let visits: unknown = [];
    try {
      const { data: v, error } = await supabase!.rpc("my_visit_history");
      if (!error) visits = v ?? [];
    } catch { /* ignore */ }
    const data = {
      exported_at: new Date().toISOString(),
      account: { email: user?.email, created_at: user?.created_at, sign_in_method: user?.app_metadata?.provider },
      profile,
      orders: orders ?? [],
      visit_history: visits,
      saved_on_this_device: (() => {
        try { return JSON.parse(localStorage.getItem("itsmenina:customer") ?? "null"); } catch { return null; }
      })(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "my-itsmenina-data.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const remove = async () => {
    const typed = prompt("This permanently deletes your account, saved details and messages. Your past orders stay in our accounting records but without your name, phone or address.\n\nType DELETE to confirm.");
    if (typed?.trim().toUpperCase() !== "DELETE") return;
    setBusy(true);
    setErr("");
    const { error } = await supabase!.rpc("delete_my_account");
    setBusy(false);
    if (error) return setErr(/function|schema cache/i.test(error.message) ? "Deleting accounts isn't switched on yet. Please email contactnina00@gmail.com and we'll do it for you." : error.message);
    try { ["itsmenina:customer", "itsmenina:last-order"].forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
    await signOut();
    alert("Your account has been deleted.");
  };

  return (
    <section className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-linen sm:p-6">
      <h2 className="font-serif text-xl text-bark">Privacy &amp; your data</h2>
      <p className="mt-1 text-sm text-moss/70">
        You can download everything we hold about you, or delete your account. Read our <Link href="/info/privacy" className="font-semibold text-gold underline underline-offset-2">Privacy policy</Link> for details.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={download} className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-moss ring-1 ring-linen hover:ring-gold">Download my data</button>
        <button onClick={remove} disabled={busy || !accountsReady} className="rounded-full px-5 py-2.5 text-sm font-semibold text-[#a6483f] ring-1 ring-[#f1c9c4] hover:bg-[#fbeeec] disabled:opacity-50">{busy ? "Deleting…" : "Delete my account"}</button>
      </div>
      {err && <p className="mt-3 rounded-xl bg-[#fbeeec] p-3 text-sm text-[#a6483f]">{err}</p>}
    </section>
  );
}
