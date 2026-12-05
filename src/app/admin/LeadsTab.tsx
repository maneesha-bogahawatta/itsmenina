"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { cleanPhone } from "@/lib/format";
import type { Lead } from "@/lib/types";
import type { AdminData } from "./page";
import { Btn, downloadCsv, timeAgo } from "./ui";

const KIND: Record<Lead["kind"], string> = { newsletter: "📬 Newsletter", contact: "💌 Message", collab: "🤝 Collab" };
const STATUS: Lead["status"][] = ["new", "contacted", "done"];

export function LeadsTab({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const [kind, setKind] = useState<"" | Lead["kind"]>("");
  const list = data.leads.filter((l) => !kind || l.kind === kind);

  const setStatus = async (l: Lead, status: Lead["status"]) => {
    await supabase!.from("leads").update({ status }).eq("id", l.id);
    reload();
  };
  const remove = async (l: Lead) => {
    if (!confirm("Delete this lead?")) return;
    await supabase!.from("leads").delete().eq("id", l.id);
    reload();
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["", "newsletter", "contact", "collab"] as const).map((k) => (
            <button key={k} onClick={() => setKind(k)} className={`rounded-full px-3.5 py-1.5 text-sm ${kind === k ? "bg-gold text-white" : "bg-white ring-1 ring-linen"}`}>
              {k ? KIND[k] : "All"} ({k ? data.leads.filter((l) => l.kind === k).length : data.leads.length})
            </button>
          ))}
        </div>
        <Btn variant="ghost" onClick={() => downloadCsv("itsmenina-leads.csv", list as unknown as Record<string, unknown>[])}>Download CSV</Btn>
      </div>

      {list.length === 0 && <p className="py-16 text-center text-moss/60">No leads yet. They appear here when someone joins the newsletter or sends a message.</p>}

      <div className="grid gap-3">
        {list.map((l) => (
          <div key={l.id} className={`rounded-2xl bg-white p-4 ring-1 ${l.status === "new" ? "ring-gold" : "ring-linen"}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs text-moss/60">{KIND[l.kind]} · {timeAgo(l.created_at)}</p>
                <p className="mt-0.5 font-semibold text-bark">{l.name || l.email || l.phone}</p>
                <p className="text-sm text-moss/80">
                  {l.email && <a href={`mailto:${l.email}`} className="mr-3 underline">{l.email}</a>}
                  {l.phone && <a href={`https://wa.me/${cleanPhone(l.phone)}`} target="_blank" rel="noreferrer" className="underline">{l.phone}</a>}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select value={l.status} onChange={(e) => setStatus(l, e.target.value as Lead["status"])} className="rounded-full bg-paper px-3 py-1.5 text-xs font-semibold">
                  {STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <button onClick={() => remove(l)} className="text-xs text-moss/40 hover:text-[#a6483f]">Delete</button>
              </div>
            </div>
            {l.message && <p className="mt-2 whitespace-pre-line rounded-xl bg-cream p-3 text-sm text-moss">{l.message}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
