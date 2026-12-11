"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FlowingWords } from "@/components/FlowingWords";
import { submitSuggestion, uploadSuggestionPhoto } from "@/lib/store";
import { useAuth, firstName } from "@/lib/auth";
import { SUGGEST_SEEN_KEY } from "@/components/SuggestFloat";

const PHRASES = [
  { emoji: "💭", text: "What's on your mind?" },
  { emoji: "💭", text: "ඔබේ අදහස් අපිට කියන්න" },
  { emoji: "👗", text: "A dress you're dreaming of?" },
  { emoji: "💭", text: "ඔබේ අදහස් අපිට කියන්න" },
  { emoji: "💡", text: "An idea for us?" },
  { emoji: "💭", text: "ඔබේ අදහස් අපිට කියන්න" },
];

// One tap to start writing: the blank page is the hardest part.
const STARTERS = ["I'm looking for… ", "I wish you had… ", "I love… ", "මට ඕනේ… "];

type Photo = { path: string; url: string };

export default function SuggestionsPage() {
  const { user, profile } = useAuth();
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
  const paperRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try { localStorage.setItem(SUGGEST_SEEN_KEY, "1"); } catch { /* ignore */ }
  }, []);

  // Signed in: sign the note for them (they can change it).
  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName((n) => n || firstName(profile, user) || "");
    setContact((c) => c || profile?.phone || user.email || "");
  }, [user, profile]);

  const start = (s: string) => {
    setMessage((m) => (m.trim() ? `${m.trimEnd()}\n${s}` : s));
    paperRef.current?.focus();
    requestAnimationFrame(() => {
      const el = paperRef.current;
      if (el) el.setSelectionRange(el.value.length, el.value.length);
    });
  };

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
    const { error } = await submitSuggestion({ topic: "idea", message: message.trim(), name: name.trim(), contact: contact.trim(), photos: photos.map((p) => p.path) });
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
    <div className="mx-auto max-w-4xl px-3 pb-10 pt-10 sm:px-6 sm:pt-14">
      {sent ? (
        <div className="py-10 text-center">
          <div className="envelope-fly text-7xl" aria-hidden="true">💌</div>
          <h1 className="mt-4 font-serif text-4xl text-bark">Thank you{name ? `, ${name.split(" ")[0]}` : ""}!</h1>
          <p className="mt-2 text-moss/70">We got your note. ස්තූතියි 💛</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button onClick={again} className="btn-signup rounded-full px-6 py-3 text-sm font-extrabold transition">Write another</button>
            <Link href="/new-arrivals" className="rounded-full bg-white px-6 py-3 text-sm font-bold text-bark ring-1 ring-linen hover:ring-gold">Keep shopping</Link>
          </div>
        </div>
      ) : (
        <>
          <h1 className="sr-only">Suggestions</h1>
          <FlowingWords phrases={PHRASES} className="justify-center whitespace-nowrap font-serif text-[clamp(1.1rem,5.9vw,1.9rem)] leading-tight text-bark sm:text-4xl md:text-5xl" />

          <form onSubmit={send} className="mt-8">
            <div className="overflow-hidden rounded-[1.75rem] bg-[#fffdf6] shadow-[0_30px_60px_-38px_rgba(17,21,34,0.55)] ring-1 ring-[#eadfc4]">
              <div className="border-b-2 border-dashed border-[#eadfc4] pb-2 pl-14 pr-5 pt-4">
                <span className="font-hand text-2xl font-bold text-bark">Dear itsmenina,</span>
              </div>
              <textarea
                ref={paperRef}
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
                placeholder="Write anything…"
                aria-label="Your note"
                rows={7}
                className="notebook-lines font-hand block min-h-[252px] w-full resize-y pb-4 pl-14 pr-5 pt-[6px] text-[24px] leading-[36px] text-[#1e3a8a] outline-none placeholder:text-[#9aa6bf]"
              />

              {!message && (
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-4 pl-14 pr-4 sm:pr-5">
                  {STARTERS.map((s) => (
                    <button key={s} type="button" onClick={() => start(s)} className="font-hand shrink-0 whitespace-nowrap rounded-full bg-white px-3 py-1 text-base sm:px-3.5 sm:text-lg text-[#1e3a8a] ring-1 ring-[#d9e4f5] transition hover:ring-honey">
                      {s.trim()}
                    </button>
                  ))}
                </div>
              )}

              {/* photos + sign-off */}
              <div className="space-y-4 border-t border-[#eadfc4] py-4 pl-14 pr-4 sm:pr-5">
                <input ref={fileRef} type="file" accept="image/*,.heic,.heif" multiple className="hidden" onChange={addPhotos} />
                <div className="flex flex-wrap items-center gap-3">
                  {photos.map((p, k) => (
                    <div key={p.path} className="relative" style={{ transform: `rotate(${k % 2 ? 3 : -3}deg)` }}>
                      <div className="rounded-md bg-white p-1 pb-3 shadow-md ring-1 ring-black/5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt={`Your photo ${k + 1}`} className="h-16 w-16 object-cover" />
                      </div>
                      <button type="button" onClick={() => { URL.revokeObjectURL(p.url); setPhotos((ps) => ps.filter((x) => x.path !== p.path)); }} aria-label="Remove photo" className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-bark text-xs text-white">✕</button>
                    </div>
                  ))}
                  {photos.length < 3 && (
                    <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="font-hand flex items-center gap-1.5 px-1 text-xl text-[#1e3a8a]/80 hover:text-[#1e3a8a] disabled:opacity-60">
                      <span aria-hidden="true">📎</span>
                      {uploading ? "adding…" : photos.length ? "add another" : "add a photo"}
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="— your name" aria-label="Your name (optional)" className="font-hand w-full border-b-2 border-dashed border-[#d9e4f5] bg-transparent pb-1 text-xl text-[#1e3a8a] md:text-2xl outline-none placeholder:text-[#9aa6bf] focus:border-gold" />
                  <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} placeholder="phone, if you'd like a reply" aria-label="Phone or email (optional)" className="font-hand w-full border-b-2 border-dashed border-[#d9e4f5] bg-transparent pb-1 text-xl text-[#1e3a8a] md:text-2xl outline-none placeholder:text-[#9aa6bf] focus:border-gold" />
                  <input value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                </div>
              </div>
            </div>

            {err && <p className="mt-3 rounded-xl bg-[#fbeeec] p-3 text-sm text-[#a6483f]">{err}</p>}
            <div className="mt-5 text-center">
              <button disabled={busy || uploading} className="btn-signup w-full rounded-full px-10 py-4 text-base font-extrabold shadow-lg shadow-honey/30 transition hover:-translate-y-0.5 disabled:opacity-60 sm:w-auto">
                {busy ? "Sending…" : "Send 💌"}
              </button>
              <p className="mt-3 text-xs text-moss/50">
                No sign-in needed · Please be kind · <Link href="/info/privacy" className="underline">Privacy</Link>
              </p>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
