"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import type { AdminData } from "./page";
import { Btn, Card, Field, inputCls, timeAgo } from "./ui";

export type AdminRow = { email: string; added_at?: string | null; added_by?: string | null; note?: string | null; order_emails?: boolean };

export function AdminsTab({ data, reload, me }: { data: AdminData; reload: () => Promise<void>; me: string }) {
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const flash = (text: string, bad = false) => {
    setMsg({ text, bad });
    setTimeout(() => setMsg(null), bad ? 6000 : 3500);
  };
  const profileFor = (e: string) => data.customers.find((c) => c.email?.toLowerCase() === e.toLowerCase());

  const add = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = email.trim().toLowerCase();
    if (!e) return;
    if (data.admins.some((a) => a.email.toLowerCase() === e)) return flash(`${e} is already an admin`, true);
    if (!confirm(`Give ${e} full admin access?\n\nThey will be able to see orders and customer details, change products and prices, and add or remove other admins.`)) return;
    setBusy(true);
    const { error } = await supabase!.rpc("add_admin", { p_email: e, p_note: note.trim() || null });
    setBusy(false);
    if (error) return flash(error.message, true);
    setEmail("");
    setNote("");
    flash(`${e} is now an admin`);
    reload();
  };

  const setOrderEmails = async (a: AdminRow, on: boolean) => {
    setBusy(true);
    const { error } = await supabase!.rpc("set_admin_order_emails", { p_email: a.email, p_on: on });
    setBusy(false);
    if (error) return flash(error.message, true);
    flash(on ? `${a.email} will get new-order emails` : `${a.email} won't get new-order emails`);
    reload();
  };
  const emailsReady = data.admins.some((a) => "order_emails" in a);

  const remove = async (a: AdminRow) => {
    if (!confirm(`Remove admin access for ${a.email}?\n\nTheir customer account stays. They just can't open the admin dashboard any more.`)) return;
    setBusy(true);
    const { error } = await supabase!.rpc("remove_admin", { p_email: a.email });
    setBusy(false);
    if (error) return flash(error.message, true);
    flash(`${a.email} is no longer an admin`);
    reload();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div>
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="font-serif text-2xl text-bark">Admin team <span className="text-base text-moss/50">({data.admins.length})</span></h3>
          {msg && <span className={`text-sm ${msg.bad ? "text-[#a6483f]" : "text-olive"}`}>{msg.text}</span>}
        </div>
        <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-linen">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-moss/60">
              <tr>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Added</th>
                {emailsReady && <th className="px-4 py-3">Order emails</th>}
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {data.admins.map((a) => {
                const p = profileFor(a.email);
                const isMe = a.email.toLowerCase() === me.toLowerCase();
                return (
                  <tr key={a.email} className="border-t border-linen">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-bark">
                        {p?.full_name || a.email.split("@")[0]}
                        {isMe && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold uppercase text-white">You</span>}
                      </p>
                      <p className="text-xs text-moss/60">{a.email}</p>
                      {a.note && <p className="mt-0.5 text-xs text-moss/70">{a.note}</p>}
                    </td>
                    <td className="px-4 py-3">
                      {p ? (
                        <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-xs font-semibold text-[#166534]">Has an account</span>
                      ) : (
                        <span className="rounded-full bg-[#fff7ed] px-2 py-0.5 text-xs font-semibold text-[#9a3412]">No account yet</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-moss/60">
                      {a.added_at ? timeAgo(a.added_at) : "at setup"}
                      {a.added_by && <span className="block">by {a.added_by}</span>}
                    </td>
                    {emailsReady && (
                      <td className="px-4 py-3">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-moss">
                          <input type="checkbox" disabled={busy} checked={a.order_emails !== false} onChange={(e) => setOrderEmails(a, e.target.checked)} className="h-4 w-4 accent-[#1e2a44]" />
                          {a.order_emails !== false ? "On" : "Off"}
                        </label>
                      </td>
                    )}
                    <td className="px-4 py-3 text-right">
                      {data.adminsManageReady && !isMe && data.admins.length > 1 && (
                        <button onClick={() => remove(a)} disabled={busy} className="rounded-full px-3 py-1.5 text-xs font-semibold text-[#a6483f] ring-1 ring-[#f1c9c4] hover:bg-[#fbeeec]">Remove</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-moss/60">Admins don&apos;t appear in the Customers tab. You can&apos;t remove yourself or the last admin, so nobody gets locked out.</p>
      </div>

      <Card className="space-y-4">
        <h3 className="font-serif text-2xl text-bark">Add an admin</h3>
        {data.adminsManageReady ? (
          <form onSubmit={add} className="space-y-3">
            <Field label="Their email"><input className={inputCls} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" /></Field>
            <Field label="Note" hint="optional, e.g. Packing orders"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} /></Field>
            <Btn disabled={busy} className="w-full">{busy ? "Saving…" : "Add admin"}</Btn>
            <p className="text-xs text-moss/60">
              Then send them this link: <b>{typeof window !== "undefined" ? window.location.origin : ""}/admin</b>. They sign in, or create a password, with this same email.
            </p>
          </form>
        ) : (
          <p className="text-sm text-moss/70">
            Run <code>supabase/updates/05_admin_team.sql</code> in Supabase → SQL Editor → New query → Run, then refresh. After that you can add and remove admins here.
          </p>
        )}
      </Card>
    </div>
  );
}
