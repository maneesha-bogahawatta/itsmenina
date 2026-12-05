"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Markdown } from "@/components/Markdown";
import type { InfoPage } from "@/lib/types";
import type { AdminData } from "./page";
import { Btn, Card, Field, inputCls } from "./ui";

export function PagesTab({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const [sel, setSel] = useState<InfoPage | null>(data.pages[0] ?? null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [preview, setPreview] = useState(false);

  const save = async () => {
    if (!sel) return;
    setBusy(true);
    const { error } = await supabase!.from("pages").upsert({ ...sel, updated_at: new Date().toISOString() });
    setBusy(false);
    setMsg(error ? error.message : "Saved 🌼");
    setTimeout(() => setMsg(""), 2500);
    if (!error) reload();
  };

  return (
    <div className="grid gap-5 md:grid-cols-[220px_1fr]">
      <div className="flex gap-2 overflow-x-auto md:flex-col">
        {data.pages.map((p) => (
          <button key={p.slug} onClick={() => setSel(p)} className={`shrink-0 rounded-2xl px-4 py-3 text-left text-sm font-semibold ${sel?.slug === p.slug ? "bg-moss text-cream" : "bg-white text-moss ring-1 ring-linen"}`}>
            {p.title}
          </button>
        ))}
      </div>
      {sel && (
        <Card className="space-y-4">
          <Field label="Title"><input className={inputCls} value={sel.title} onChange={(e) => setSel({ ...sel, title: e.target.value })} /></Field>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-moss">Text</span>
            <button onClick={() => setPreview(!preview)} className="text-xs font-semibold text-gold">{preview ? "Edit" : "Preview"}</button>
          </div>
          {preview ? (
            <div className="rounded-2xl bg-cream p-4"><Markdown text={sel.body} /></div>
          ) : (
            <textarea className={`${inputCls} min-h-80 font-mono text-[13px]`} value={sel.body} onChange={(e) => setSel({ ...sel, body: e.target.value })} />
          )}
          <p className="text-xs text-moss/60">Tips: start a line with ## for a heading, - for a bullet, **word** for bold. Tables use | Size | Bust | lines.</p>
          <div className="flex items-center justify-end gap-3">
            {msg && <span className="text-sm text-olive">{msg}</span>}
            <a href={`/info/${sel.slug}`} target="_blank" className="text-sm text-moss underline">View page ↗</a>
            <Btn onClick={save} disabled={busy}>{busy ? "Saving…" : "Save page"}</Btn>
          </div>
        </Card>
      )}
    </div>
  );
}
