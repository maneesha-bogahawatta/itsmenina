"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SUGGEST_BUCKET, type SuggestionTopic } from "@/lib/store";
import { cleanPhone } from "@/lib/format";
import type { AdminData } from "./page";
import { Card, inputCls, timeAgo } from "./ui";

export type Suggestion = {
  id: string;
  topic: SuggestionTopic;
  message: string;
  name: string | null;
  contact: string | null;
  photos: string[];
  status: "new" | "seen" | "done";
  admin_note: string | null;
  created_at: string;
};

const TOPIC: Record<SuggestionTopic, { icon: string; label: string; cls: string }> = {
  find: { icon: "👗", label: "Find me something", cls: "bg-[#fce7f3] text-[#9d174d]" },
  idea: { icon: "💬", label: "Note", cls: "bg-[#fef3c7] text-[#92400e]" },
  question: { icon: "❓", label: "Question", cls: "bg-[#e0e7ff] text-[#3730a3]" },
  feedback: { icon: "💛", label: "Feedback", cls: "bg-[#dcfce7] text-[#166534]" },
};
const STATUS = [
  { key: "new", label: "New" },
  { key: "seen", label: "Seen" },
  { key: "done", label: "Done" },
] as const;

function Photo({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    supabase!.storage.from(SUGGEST_BUCKET).createSignedUrl(path, 600).then(({ data }) => { if (alive) setUrl(data?.signedUrl ?? null); });
    return () => { alive = false; };
  }, [path]);
  const heic = /\.hei[cf]$/.test(path);
  if (!url) return <div className="h-24 w-24 animate-pulse rounded-xl bg-paper" />;
  return (
    <a href={url} target="_blank" rel="noreferrer" title="Open full size">
      {heic ? (
        <span className="grid h-24 w-24 place-items-center rounded-xl bg-paper text-center text-xs font-semibold text-gold underline">HEIC photo ↗</span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Customer photo" className="h-24 w-24 rounded-xl object-cover ring-1 ring-linen transition hover:opacity-90" />
      )}
    </a>
  );
}

export function SuggestionsTab({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const [filter, setFilter] = useState<"" | Suggestion["status"]>("");
  const [items, setItems] = useState(data.suggestions);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(data.suggestions);
  }, [data.suggestions]);

  if (!data.suggestionsReady)
    return (
      <Card className="max-w-xl">
        <h3 className="font-serif text-2xl text-bark">Turn on Suggestions</h3>
        <p className="mt-2 text-sm text-moss/75">Run <code>supabase/updates/09_suggestions.sql</code> in Supabase → SQL Editor. Then notes from the Suggestions page show up here.</p>
      </Card>
    );

  const patch = async (s: Suggestion, change: Partial<Suggestion>) => {
    setItems((xs) => xs.map((x) => (x.id === s.id ? { ...x, ...change } : x)));
    await supabase!.from("suggestions").update(change).eq("id", s.id);
  };
  const remove = async (s: Suggestion) => {
    if (!confirm("Delete this note and its photos? This can't be undone.")) return;
    setItems((xs) => xs.filter((x) => x.id !== s.id));
    if (s.photos.length) await supabase!.storage.from(SUGGEST_BUCKET).remove(s.photos);
    await supabase!.from("suggestions").delete().eq("id", s.id);
    await supabase!.from("file_trash").delete().eq("bucket", SUGGEST_BUCKET).in("path", s.photos.length ? s.photos : ["-"]);
    reload();
  };

  const list = items.filter((x) => !filter || x.status === filter);
  const replyLink = (s: Suggestion) => {
    const c = s.contact ?? "";
    if (c.includes("@")) return `mailto:${c}?subject=${encodeURIComponent("Your note to itsmenina")}`;
    const digits = cleanPhone(c);
    return digits.length >= 9 ? `https://wa.me/${digits.replace(/^0/, "94")}?text=${encodeURIComponent(`Hi${s.name ? ` ${s.name}` : ""}! Thanks for your note to itsmenina 💛 `)}` : null;
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <button onClick={() => setFilter("")} className={`rounded-full px-3.5 py-1.5 text-sm ${!filter ? "bg-gold text-white" : "bg-white ring-1 ring-linen"}`}>All ({items.length})</button>
        {STATUS.map((s) => (
          <button key={s.key} onClick={() => setFilter(s.key)} className={`rounded-full px-3.5 py-1.5 text-sm ${filter === s.key ? "bg-gold text-white" : "bg-white ring-1 ring-linen"}`}>
            {s.label} ({items.filter((x) => x.status === s.key).length})
          </button>
        ))}
      </div>
      {list.length === 0 && <p className="py-16 text-center text-moss/60">No notes here yet. They come from the Suggestions page on your shop.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((s) => {
          const t = TOPIC[s.topic] ?? TOPIC.idea;
          const reply = replyLink(s);
          return (
            <div key={s.id} className={`rounded-2xl bg-white p-5 ring-1 ${s.status === "new" ? "ring-honey" : "ring-linen"}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${t.cls}`}>{t.icon} {t.label}</span>
                {s.status === "new" && <span className="rounded-full bg-honey px-2 py-0.5 text-[10px] font-bold text-bark">NEW</span>}
                <span className="ml-auto text-xs text-moss/50">{timeAgo(s.created_at)}</span>
              </div>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-bark">{s.message}</p>
              {s.photos.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">{s.photos.map((p) => <Photo key={p} path={p} />)}</div>
              )}
              <p className="mt-3 text-sm text-moss/75">
                <b className="text-bark">{s.name || "Anonymous"}</b>
                {s.contact && <> · {s.contact}</>}
                {reply && (
                  <a href={reply} target="_blank" rel="noreferrer" className="ml-2 font-semibold text-[#1d9b50]">
                    {reply.startsWith("mailto") ? "Email ↗" : "WhatsApp ↗"}
                  </a>
                )}
              </p>
              <textarea defaultValue={s.admin_note ?? ""} onBlur={(e) => patch(s, { admin_note: e.target.value })} placeholder="Private note (e.g. found it, asked supplier…)" className={`${inputCls} mt-3 min-h-14 text-sm`} />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {STATUS.map((st) => (
                  <button key={st.key} onClick={() => patch(s, { status: st.key })} className={`rounded-full px-3 py-1.5 text-xs font-bold ${s.status === st.key ? "bg-gold text-white" : "bg-cream text-moss/60 hover:text-moss"}`}>
                    {st.label}
                  </button>
                ))}
                <button onClick={() => remove(s)} className="ml-auto text-xs text-moss/50 hover:text-sale">Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
