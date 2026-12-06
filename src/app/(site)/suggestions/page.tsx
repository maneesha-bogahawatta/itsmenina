"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FlowingWords } from "@/components/FlowingWords";
import { submitSuggestion, uploadSuggestionPhoto, type SuggestionTopic } from "@/lib/store";
import { useAuth, firstName } from "@/lib/auth";
import { SUGGEST_SEEN_KEY } from "@/components/SuggestFloat";

const PHRASES = [
  { emoji: "👗", text: "Tell us the dress you're dreaming of…" },
  { emoji: "💭", text: "ඔබේ අදහස් අපට කියන්න…" },
  { emoji: "🔍", text: "Can't find it? We'll hunt it down for you…" },
  { emoji: "💡", text: "Got an idea? We're all ears…" },
  { emoji: "✨", text: "ඔබ කැමති ඇඳුම අපි හොයලා දෙන්නම්…" },
  { emoji: "💌", text: "Ask us anything, say anything…" },
];

const TOPICS: { key: SuggestionTopic; icon: string; label: string; hint: string }[] = [
  { key: "find", icon: "👗", label: "Find me something", hint: "Describe it: colour, style, size, or add a photo of what you love. We'll try to find it for you." },
  { key: "idea", icon: "💡", label: "I have an idea", hint: "What should we stock next? A colour, a style, a collab… your idea could be our next drop." },
  { key: "question", icon: "❓", label: "A question", hint: "Ask us anything about our clothes, sizes, delivery or us." },
  { key: "feedback", icon: "💛", label: "Feedback", hint: "What do you love? What could be better? Be honest, it helps us grow." },
];

const RULES = [
  ["💛", "Be kind. Every note is read by a real person."],
  ["🙈", "Don't share other people's personal details."],
  ["📷", "Only add photos you're allowed to share. Screenshots of styles you love are perfect."],
  ["🚫", "No ads, links to sell things or bad language."],
  ["💬", "Want a reply? Leave your phone or email. It's optional."],
];

type Photo = { path: string; url: string };

function encouragement(len: number) {
  if (len === 0) return "Start anywhere. There are no wrong answers ✍️";
  if (len < 25) return "Keep going, we're listening…";
  if (len < 90) return "Love it ✨ Any detail helps";
  return "This is so helpful, thank you 🙌";
}

export default function SuggestionsPage() {
  const { user, profile } = useAuth();
  const [topic, setTopic] = useState<SuggestionTopic>("find");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [trap, setTrap] = useState(""); // stays empty for people; bots fill it in
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [today, setToday] = useState("");
  useEffect(() => {
    try { localStorage.setItem(SUGGEST_SEEN_KEY, "1"); } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long" }));
  }, []);
  const paperRef = useRef<HTMLTextAreaElement>(null);

  // Signed in: sign the note for them (they can change it).
  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName((n) => n || firstName(profile, user) || "");
    setContact((c) => c || profile?.phone || user.email || "");
  }, [user, profile]);


  const t = TOPICS.find((x) => x.key === topic)!;

  const addPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 3 - photos.length);
    e.target.value = "";
    if (!files.length) return;
    setErr("");
    setUploading(true);
    const added: Photo[] = [];
    for (const f of files) {
      const { path, error } = await uploadSuggestionPhoto(f);
      if (error || !path) { setErr(error ?? "Upload failed"); break; }
      added.push({ path, url: URL.createObjectURL(f) });
    }
    setUploading(false);
    setPhotos((p) => [...p, ...added]);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (trap) return setSent(true);
    if (message.trim().length < 3) {
      setErr("Write a few words first ✍️");
      paperRef.current?.focus();
      return;
    }
    setErr("");
    setBusy(true);
    const { error } = await submitSuggestion({ topic, message: message.trim(), name: name.trim(), contact: contact.trim(), photos: photos.map((p) => p.path) });
    setBusy(false);
    if (error) return setErr(error);
    setSent(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const again = () => {
    setMessage("");
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]);
    setSent(false);
  };

  return (
    <div className="relative overflow-hidden">
      {/* soft colour blobs */}
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-honey/25 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-24 top-64 h-80 w-80 rounded-full bg-[#f9c6d0]/40 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto max-w-[1180px] px-4 pb-6 pt-10 sm:px-6 sm:pt-14">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full bg-lemon px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-bark ring-1 ring-honey/50">
            Suggestions · අදහස්
          </p>
          <h1 className="mt-4 font-serif text-[2.3rem] leading-[1.05] text-bark sm:text-6xl">Your ideas shape our shop</h1>
          <FlowingWords phrases={PHRASES} className="mx-auto mt-5 max-w-2xl justify-center text-left text-lg font-semibold text-[#a8742c] sm:text-2xl" />
          <p className="mx-auto mt-4 max-w-xl text-moss/75">
            Ask us to find a dress, share an idea or just tell us what&apos;s on your mind. <b className="text-bark">No sign-in needed.</b> We read every single note.
          </p>
        </div>

        {sent ? (
          <div className="mx-auto mt-10 max-w-xl rounded-[2rem] bg-white p-8 text-center shadow-[0_30px_60px_-40px_rgba(17,21,34,0.5)] ring-1 ring-linen sm:p-10">
            <div className="envelope-fly text-7xl" aria-hidden="true">💌</div>
            <h2 className="mt-4 font-serif text-3xl text-bark">Your note is on its way!</h2>
            <p className="mt-2 text-moss/75">
              Thank you{name ? `, ${name.split(" ")[0]}` : ""}. We read every note{contact ? " and we'll get back to you soon" : ""}. ස්තූතියි! 💛
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button onClick={again} className="btn-signup rounded-full px-6 py-3 text-sm font-extrabold transition">Write another note</button>
              <Link href="/new-arrivals" className="rounded-full bg-white px-6 py-3 text-sm font-bold text-bark ring-1 ring-linen hover:ring-gold">See new arrivals</Link>
            </div>
          </div>
        ) : (
          <form onSubmit={send} className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              {/* 1. pick a topic: an easy first step */}
              <p className="text-sm font-bold text-bark">What&apos;s on your mind?</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {TOPICS.map((x) => {
                  const on = topic === x.key;
                  return (
                    <button
                      key={x.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setTopic(x.key)}
                      className={`flex items-center gap-2 rounded-2xl px-3.5 py-3 text-left text-sm font-bold transition ${on ? "bg-gold text-white shadow-md" : "bg-white text-bark ring-1 ring-linen hover:ring-gold/60"}`}
                    >
                      <span className="text-lg" aria-hidden="true">{x.icon}</span>
                      {x.label}
                    </button>
                  );
                })}
              </div>

              {/* 2. the notebook */}
              <div className="relative mt-5 overflow-hidden rounded-[1.75rem] bg-[#fffdf6] shadow-[0_30px_60px_-38px_rgba(17,21,34,0.55)] ring-1 ring-[#eadfc4]">
                {/* binding holes */}
                <div className="pointer-events-none absolute left-3 top-0 hidden h-full flex-col justify-around py-10 sm:flex" aria-hidden="true">
                  {[0, 1, 2, 3].map((k) => <span key={k} className="h-4 w-4 rounded-full bg-cream shadow-[inset_0_2px_3px_rgba(0,0,0,0.15)]" />)}
                </div>
                <div className="flex items-center justify-between border-b-2 border-dashed border-[#eadfc4] bg-lemon/60 px-6 py-3 sm:pl-14">
                  <span className="font-hand text-2xl font-bold text-bark">Dear itsmenina,</span>
                  <span className="font-hand text-lg text-moss/60">{today}</span>
                </div>
                <textarea
                  ref={paperRef}
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
                  placeholder={t.hint}
                  aria-label="Your note"
                  rows={8}
                  className="notebook-lines font-hand block min-h-[288px] w-full resize-y pb-4 pl-14 pr-5 pt-[6px] text-[24px] leading-[36px] text-[#1e3a8a] outline-none placeholder:text-[#9aa6bf] sm:pl-16"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eadfc4] px-6 py-2.5 text-xs sm:pl-14">
                  <span className="font-semibold text-[#a8742c]" aria-live="polite">{encouragement(message.trim().length)}</span>
                  <span className="text-moss/50">{message.length}/2000</span>
                </div>

                {/* photos */}
                <div className="border-t border-[#eadfc4] px-6 py-4 sm:pl-14">
                  <input ref={fileRef} type="file" accept="image/*,.heic,.heif" multiple className="hidden" onChange={addPhotos} />
                  <div className="flex flex-wrap items-center gap-3">
                    {photos.map((p, k) => (
                      <div key={p.path} className="relative" style={{ transform: `rotate(${k % 2 ? 3 : -3}deg)` }}>
                        <div className="rounded-md bg-white p-1.5 pb-4 shadow-md ring-1 ring-black/5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.url} alt={`Your photo ${k + 1}`} className="h-20 w-20 object-cover" />
                        </div>
                        <span className="absolute -top-2 left-1/2 h-4 w-10 -translate-x-1/2 rotate-2 bg-honey/60" aria-hidden="true" />
                        <button type="button" onClick={() => { URL.revokeObjectURL(p.url); setPhotos((ps) => ps.filter((x) => x.path !== p.path)); }} aria-label="Remove photo" className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-bark text-xs text-white">✕</button>
                      </div>
                    ))}
                    {photos.length < 3 && (
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => fileRef.current?.click()}
                        className="flex h-[6.5rem] w-[6.5rem] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#e2cf9f] bg-white/70 text-center text-xs font-bold text-bark transition hover:border-gold disabled:opacity-60"
                      >
                        <span className="text-2xl" aria-hidden="true">{uploading ? "⏳" : "📎"}</span>
                        {uploading ? "Adding…" : photos.length ? "Add another" : "Add a photo"}
                      </button>
                    )}
                    <p className="max-w-[14rem] text-xs text-moss/60">
                      {topic === "find" ? "Seen something you love? Add a photo or screenshot and we'll look for it." : "Optional: up to 3 photos."}
                    </p>
                  </div>
                </div>

                {/* sign-off */}
                <div className="grid gap-3 border-t border-[#eadfc4] bg-lemon/30 px-6 py-4 sm:grid-cols-2 sm:pl-14">
                  <label className="block">
                    <span className="font-hand text-xl text-moss/70">— From</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Your name (optional)" className="font-hand mt-0.5 w-full border-b-2 border-dashed border-[#d9e4f5] bg-transparent pb-1 text-2xl text-[#1e3a8a] outline-none placeholder:text-[#9aa6bf] focus:border-gold" />
                  </label>
                  <label className="block">
                    <span className="font-hand text-xl text-moss/70">Reply to me at</span>
                    <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} placeholder="Phone or email (optional)" className="font-hand mt-0.5 w-full border-b-2 border-dashed border-[#d9e4f5] bg-transparent pb-1 text-2xl text-[#1e3a8a] outline-none placeholder:text-[#9aa6bf] focus:border-gold" />
                  </label>
                  {/* hidden from people: catches spam bots */}
                  <input value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                </div>
              </div>

              {err && <p className="mt-3 rounded-xl bg-[#fbeeec] p-3 text-sm text-[#a6483f]">{err}</p>}
              <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row">
                <button disabled={busy || uploading} className="btn-signup w-full rounded-full px-8 py-4 text-base font-extrabold shadow-lg shadow-honey/30 transition hover:-translate-y-0.5 disabled:opacity-60 sm:w-auto">
                  {busy ? "Sending…" : "Send my note 💌"}
                </button>
                <p className="text-center text-xs text-moss/60 sm:text-left">
                  Free, private and no sign-in. Only our team reads it. <Link href="/info/privacy" className="underline">Privacy policy</Link>
                </p>
              </div>
            </div>

            {/* rules + why */}
            <aside className="space-y-5 lg:pt-8">
              <div className="rounded-[1.75rem] bg-white p-6 ring-1 ring-linen">
                <h2 className="font-serif text-xl text-bark">Little house rules</h2>
                <ul className="mt-3 space-y-3">
                  {RULES.map(([icon, text]) => (
                    <li key={text} className="flex gap-3 text-sm text-moss/80">
                      <span aria-hidden="true">{icon}</span>
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[1.75rem] bg-gold p-6 text-white">
                <h2 className="font-serif text-xl">Why your note matters</h2>
                <ul className="mt-3 space-y-2.5 text-sm text-white/85">
                  <li>🛍️ We stock what you ask for</li>
                  <li>🔍 We&apos;ll try to find that dress for you</li>
                  <li>🌟 Your idea could be our next drop</li>
                </ul>
              </div>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}
