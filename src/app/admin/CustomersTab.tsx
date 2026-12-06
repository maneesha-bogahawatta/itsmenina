"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/lib/auth";
import { money } from "@/lib/format";
import type { AdminData } from "./page";
import { Btn, Card, downloadCsv, timeAgo } from "./ui";

export function CustomersTab({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const [q, setQ] = useState("");
  const [onlyUpdates, setOnlyUpdates] = useState(false);
  const cur = data.settings?.currency ?? "Rs.";
  const [busyId, setBusyId] = useState<string | null>(null);

  const exportOne = (c: Profile) => {
    const phoneKey = (c.phone ?? "").replace(/\D/g, "").slice(-9);
    const out = {
      exported_at: new Date().toISOString(),
      profile: c,
      orders: data.orders.filter((o) => o.user_id === c.id),
      messages: data.leads.filter((l) => (c.email && l.email?.toLowerCase() === c.email.toLowerCase()) || (phoneKey.length === 9 && (l.phone ?? "").replace(/\D/g, "").endsWith(phoneKey))),
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }));
    a.download = `customer-data-${(c.email ?? c.id).replace(/[^a-z0-9]+/gi, "-")}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const eraseOne = async (c: Profile) => {
    const typed = prompt(`Delete all data for ${c.full_name || c.email}?\n\nThis deletes their account, saved details and messages. Their orders stay for accounting but without name, phone or address. This can't be undone.\n\nType DELETE to confirm.`);
    if (typed?.trim().toUpperCase() !== "DELETE") return;
    setBusyId(c.id);
    const { error } = await supabase!.rpc("admin_delete_customer", { p_user: c.id });
    setBusyId(null);
    if (error) return alert(/function|schema cache/i.test(error.message) ? "Run supabase/updates/07_privacy.sql in Supabase first." : error.message);
    reload();
  };

  if (!data.customersReady)
    return (
      <Card className="max-w-xl">
        <p className="font-serif text-2xl text-bark">Turn on customer accounts</p>
        <p className="mt-2 text-sm text-moss/70">
          Run <code>supabase/updates/04_customer_accounts.sql</code> in Supabase → SQL Editor → New query → Run. Then refresh this page.
        </p>
      </Card>
    );

  const stats = new Map<string, { count: number; spent: number; last: string }>();
  for (const o of data.orders) {
    if (!o.user_id || o.status === "cancelled") continue;
    const s = stats.get(o.user_id) ?? { count: 0, spent: 0, last: "" };
    s.count += 1;
    s.spent += Number(o.total);
    if (o.created_at > s.last) s.last = o.created_at;
    stats.set(o.user_id, s);
  }
  const adminEmails = new Set(data.admins.map((a) => a.email.toLowerCase()));
  const customers = data.customers.filter((c) => !c.email || !adminEmails.has(c.email.toLowerCase()));
  const term = q.trim().toLowerCase();
  const list = customers.filter(
    (c) =>
      (!onlyUpdates || c.wants_updates) &&
      (!term || [c.full_name, c.email, c.phone, c.city].some((v) => v?.toLowerCase().includes(term))),
  );
  const optedIn = customers.filter((c) => c.wants_updates).length;

  return (
    <div>
      <div className="mb-5 grid grid-cols-3 gap-3 sm:max-w-xl">
        {[
          ["Customers", customers.length],
          ["Want updates", optedIn],
          ["Have ordered", customers.filter((c) => stats.has(c.id)).length],
        ].map(([label, n]) => (
          <div key={label} className="rounded-2xl bg-white p-4 ring-1 ring-linen">
            <p className="font-serif text-3xl text-bark">{n}</p>
            <p className="text-xs text-moss/60">{label}</p>
          </div>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone" className="w-64 rounded-full bg-white px-4 py-2 text-sm ring-1 ring-linen outline-none focus:ring-gold" />
          <button onClick={() => setOnlyUpdates(!onlyUpdates)} className={`rounded-full px-3.5 py-1.5 text-sm ${onlyUpdates ? "bg-gold text-white" : "bg-white ring-1 ring-linen"}`}>
            Only people who want updates
          </button>
        </div>
        <Btn
          variant="ghost"
          onClick={() =>
            downloadCsv(
              "itsmenina-customers.csv",
              list.map((c) => ({
                name: c.full_name ?? "",
                email: c.email ?? "",
                phone: c.phone ?? "",
                city: c.city ?? "",
                address: c.address ?? "",
                wants_updates: c.wants_updates ? "yes" : "no",
                orders: stats.get(c.id)?.count ?? 0,
                spent: stats.get(c.id)?.spent ?? 0,
                joined: c.created_at ?? "",
              })),
            )
          }
        >
          Download CSV
        </Btn>
      </div>

      {list.length === 0 ? (
        <p className="py-16 text-center text-moss/60">{customers.length ? "No customers match." : "No customers yet. They appear here when someone creates an account."}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-linen">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-moss/60">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Updates</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Data</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => {
                const s = stats.get(c.id);
                return (
                  <tr key={c.id} className="border-t border-linen">
                    <td className="px-4 py-3"><p className="font-semibold text-bark">{c.full_name || "—"}</p><p className="text-xs text-moss/60">{c.email}</p></td>
                    <td className="px-4 py-3">{c.phone ? <a href={`https://wa.me/${c.phone.replace(/\D/g, "").replace(/^0/, "94")}`} target="_blank" rel="noreferrer" className="text-gold underline">{c.phone}</a> : "—"}</td>
                    <td className="px-4 py-3">{c.city || "—"}</td>
                    <td className="px-4 py-3">{s ? <>{s.count} · {money(s.spent, cur)}</> : "—"}</td>
                    <td className="px-4 py-3">{c.wants_updates ? <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-xs font-semibold text-[#166534]">Yes</span> : <span className="text-xs text-moss/50">No</span>}</td>
                    <td className="px-4 py-3 text-xs text-moss/60">{c.created_at ? timeAgo(c.created_at) : ""}{c.policy_version && <span className="block">Policy v{c.policy_version}</span>}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button onClick={() => exportOne(c)} className="rounded-full px-3 py-1.5 text-xs font-semibold text-moss ring-1 ring-linen hover:ring-gold">Download</button>
                      <button onClick={() => eraseOne(c)} disabled={busyId === c.id} className="ml-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#a6483f] ring-1 ring-[#f1c9c4] hover:bg-[#fbeeec] disabled:opacity-50">{busyId === c.id ? "…" : "Delete"}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
