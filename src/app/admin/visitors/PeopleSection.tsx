"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Btn, Card, Modal, inputCls, timeAgo } from "../ui";
import type { AdminData } from "../page";
import type { FoundVisitor, Report, Step, VisitorDetail } from "./types";
import { Empty, SectionTitle, Thumb, cash, categoryName, deviceLabel, fmt, pageLabel, productById, productBySlug, sourceWithIcon } from "./shared";

/** A visitor code you can click to open that visitor's history. */
export function Code({ code, onOpen }: { code: string | null; onOpen: (c: string) => void }) {
  if (!code) return <span className="text-moss/40">–</span>;
  return (
    <button onClick={() => onOpen(code)} className="rounded-lg bg-paper px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-gold ring-1 ring-linen hover:bg-lemon hover:ring-honey">
      {code}
    </button>
  );
}

export function PeopleSection({ r, data, onOpen }: { r: Report; data: AdminData; onOpen: (c: string) => void }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState<FoundVisitor[] | null>(null);
  const [busy, setBusy] = useState(false);

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const t = q.trim();
    if (t.length < 2) return setFound(null);
    setBusy(true);
    const { data: res } = await supabase!.rpc("analytics_find_visitors", { p_q: t });
    setBusy(false);
    const list = (res ?? []) as FoundVisitor[];
    setFound(list);
    if (list.length === 1 && list[0].code === t.toUpperCase().replace(/[^A-Z0-9]/g, "")) onOpen(list[0].code);
  };

  return (
    <div className="space-y-6">
      <Card className="bg-paper">
        <SectionTitle title="Find a visitor" sub="Type a visitor code (like K7Q2MX), or a customer's name, phone, email or order number" />
        <form onSubmit={search} className="mt-3 flex flex-wrap gap-2">
          <input className={`${inputCls} min-w-0 flex-1`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Visitor code, name, phone, email or NN-1024" aria-label="Find a visitor" />
          <Btn type="submit" disabled={busy || q.trim().length < 2}>{busy ? "Searching…" : "Search"}</Btn>
        </form>
        {found && (
          found.length ? (
            <ul className="mt-3 divide-y divide-linen rounded-2xl bg-white ring-1 ring-linen">
              {found.map((v) => (
                <li key={v.code}>
                  <button onClick={() => onOpen(v.code)} className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left text-sm hover:bg-lemon/50">
                    <span className="flex items-center gap-3">
                      <span className="font-mono font-bold tracking-wider text-gold">{v.code}</span>
                      <span className="font-semibold text-bark">{v.name ?? "Not linked to a customer"}</span>
                    </span>
                    <span className="text-xs text-moss/60">
                      {fmt(v.visits)} visits · first came from {sourceWithIcon(v.first_source)} · last seen {timeAgo(v.last_seen)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-moss/70">No visitor found. Names, phones and emails only match visitors who signed in or placed a website order.</p>
          )
        )}
      </Card>

      <Card>
        <SectionTitle title="Recent visitors" sub="Everyone who visited in this time, latest first. Tap a code to see everything they did." />
        {r.visitors.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-moss/50">
                  <th className="py-2 pr-3 font-semibold">Visitor</th>
                  <th className="py-2 pr-3 font-semibold">Customer</th>
                  <th className="py-2 pr-3 text-right font-semibold">Visits</th>
                  <th className="py-2 pr-3 text-right font-semibold">Pages</th>
                  <th className="py-2 pr-3 font-semibold">Came from</th>
                  <th className="py-2 pr-3 font-semibold">Did</th>
                  <th className="py-2 font-semibold">Last seen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linen">
                {r.visitors.map((v) => (
                  <tr key={v.code}>
                    <td className="py-2 pr-3"><Code code={v.code} onOpen={onOpen} /></td>
                    <td className="max-w-[160px] truncate py-2 pr-3 text-bark">{v.name ?? <span className="text-moss/40">–</span>}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{fmt(v.visits)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{fmt(v.views)}</td>
                    <td className="whitespace-nowrap py-2 pr-3 text-moss">{sourceWithIcon(v.source)} <span className="text-moss/50">{deviceLabel(v.device).split(" ")[0]}</span></td>
                    <td className="whitespace-nowrap py-2 pr-3">
                      <span className="flex gap-1">
                        <Tag tone={v.is_new ? "sky" : "mint"}>{v.is_new ? "new" : "returning"}</Tag>
                        {v.carted && <Tag tone="lemon">bag</Tag>}
                        {v.orders > 0 && <Tag tone="mint">ordered</Tag>}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-2 text-moss/60">{timeAgo(v.last_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No visitors in this time yet.</Empty>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Came back most often" sub="Loyal visitors in this time" />
          {r.loyal.length ? (
            <ul className="mt-3 divide-y divide-linen text-sm">
              {r.loyal.map((v) => (
                <li key={v.code} className="flex items-center justify-between gap-3 py-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <Code code={v.code} onOpen={onOpen} />
                    <span className="truncate text-bark">{v.name ?? ""}</span>
                  </span>
                  <span className="shrink-0 text-xs text-moss/60"><b className="text-bark">{fmt(v.visits)}</b> visits · {fmt(v.views)} pages{v.orders > 0 ? ` · ${v.orders} ordered` : ""}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No one has come back more than once in this time yet.</Empty>
          )}
        </Card>
        <Card>
          <SectionTitle title="Latest page views" sub="Live list of what visitors are opening now" />
          <ul className="mt-3 divide-y divide-linen text-sm">
            {r.recent.slice(0, 12).map((v, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2">
                <span className="flex min-w-0 items-center gap-2">
                  <Code code={v.code} onOpen={onOpen} />
                  <span className="truncate text-moss">{pageLabel(v.path, data)}</span>
                </span>
                <span className="shrink-0 text-xs text-moss/60">{timeAgo(v.created_at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <p className="text-xs text-moss/60">
        A visitor code belongs to one browser. The same person on a phone and a computer has two codes until they sign in or order on both.
      </p>
    </div>
  );
}

function Tag({ tone, children }: { tone: "sky" | "mint" | "lemon"; children: React.ReactNode }) {
  const c = { sky: "bg-skysoft text-olive", mint: "bg-mintsoft text-mint", lemon: "bg-lemon text-bark" }[tone];
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${c}`}>{children}</span>;
}

/* ---------- One visitor's history ---------- */

export function VisitorModal({ code, data, onClose }: { code: string | null; data: AdminData; onClose: () => void }) {
  const [v, setV] = useState<VisitorDetail | null | undefined>(undefined);
  const [open, setOpen] = useState<number>(0);

  useEffect(() => {
    if (!code) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setV(undefined);
    setOpen(0);
    supabase!.rpc("analytics_visitor", { p_code: code }).then(({ data: d }) => setV((d ?? null) as VisitorDetail | null));
  }, [code]);

  return (
    <Modal open={!!code} onClose={onClose} title={`Visitor ${code ?? ""}`}>
      {v === undefined ? (
        <p className="py-10 text-center text-sm text-moss/60">Loading…</p>
      ) : v === null ? (
        <p className="text-sm text-moss/70">This visitor code wasn&apos;t found. It may be older than 13 months.</p>
      ) : (
        <div className="space-y-5 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Mini label="Visits" value={fmt(v.totals.visits)} />
            <Mini label="Pages" value={fmt(v.totals.views)} />
            <Mini label="Products seen" value={fmt(v.totals.products)} />
            <Mini label="Orders" value={fmt(v.orders.length)} />
          </div>
          <div className="rounded-2xl bg-white p-4 ring-1 ring-linen">
            <p className="text-moss">
              First visit <b className="text-bark">{new Date(v.first_seen).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</b> from {sourceWithIcon(v.first_source)} · last seen {timeAgo(v.last_seen)} ·{" "}
              {(v.totals.devices ?? []).map(deviceLabel).join(", ")}
            </p>
            {v.account ? (
              <p className="mt-2 text-moss">
                👤 Customer account: <b className="text-bark">{v.account.name || "No name"}</b>
                {v.account.email && <> · {v.account.email}</>}
                {v.account.phone && <> · {v.account.phone}</>}
              </p>
            ) : (
              <p className="mt-2 text-moss/60">Not signed in. Shown as an anonymous visitor{v.orders.length ? ", linked by their order" : ""}.</p>
            )}
          </div>

          {v.orders.length > 0 && (
            <div>
              <h4 className="mb-2 font-semibold text-bark">Orders</h4>
              <ul className="divide-y divide-linen rounded-2xl bg-white ring-1 ring-linen">
                {v.orders.map((o) => (
                  <li key={o.order_no} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                    <span><b className="text-bark">{o.order_no}</b> · {o.customer_name}</span>
                    <span className="text-xs text-moss/60">{cash(o.total, data)} · {o.status} · {new Date(o.created_at).toLocaleDateString()}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(v.searches.length > 0 || v.top_products.length > 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {v.searches.length > 0 && (
                <div>
                  <h4 className="mb-2 font-semibold text-bark">Searched for</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {v.searches.map((s) => (
                      <span key={s.term} className={`rounded-full px-2.5 py-1 text-xs ring-1 ${s.results === 0 ? "bg-[#fdecef] text-sale ring-[#f6c7d1]" : "bg-white text-moss ring-linen"}`}>
                        {s.term}{s.times > 1 ? ` ×${s.times}` : ""}{s.results === 0 ? " · nothing found" : ""}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {v.top_products.length > 0 && (
                <div>
                  <h4 className="mb-2 font-semibold text-bark">Products they looked at most</h4>
                  <ul className="space-y-1.5">
                    {v.top_products.slice(0, 5).map((p) => {
                      const prod = productBySlug(data, p.slug);
                      return (
                        <li key={p.slug} className="flex items-center gap-2">
                          <Thumb src={prod?.images?.[0]} />
                          <span className="min-w-0 flex-1 truncate text-bark">{prod?.name ?? p.slug}</span>
                          <span className="text-xs text-moss/60">{p.views}×</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div>
            <h4 className="mb-2 font-semibold text-bark">Every visit</h4>
            <ol className="space-y-2">
              {v.visits.map((s, i) => {
                const mins = Math.round((Date.parse(s.ended) - Date.parse(s.started)) / 60000);
                const isOpen = open === i;
                return (
                  <li key={s.session_id} className="rounded-2xl bg-white ring-1 ring-linen">
                    <button onClick={() => setOpen(isOpen ? -1 : i)} className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left" aria-expanded={isOpen}>
                      <span className="font-semibold text-bark">{new Date(s.started).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
                      <span className="text-xs text-moss/60">
                        {sourceWithIcon(s.source)}{s.campaign ? ` · ${s.campaign}` : ""} · {deviceLabel(s.device)} · {s.steps.filter((x) => x.kind === "view").length} pages{mins > 0 ? ` · ${mins} min` : ""} {isOpen ? "▴" : "▾"}
                      </span>
                    </button>
                    {isOpen && (
                      <ol className="space-y-1 border-t border-linen px-4 py-3">
                        {s.steps.map((st, k) => (
                          <li key={k} className="flex gap-3">
                            <span className="w-14 shrink-0 text-xs tabular-nums text-moss/50">{new Date(st.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>
                            <span className="min-w-0 text-moss"><StepText st={st} data={data} /></span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 text-center ring-1 ring-linen">
      <p className="font-serif text-2xl text-bark">{value}</p>
      <p className="text-[11px] uppercase tracking-wider text-moss/60">{label}</p>
    </div>
  );
}

function StepText({ st, data }: { st: Step; data: AdminData }) {
  const p = productById(data, st.product_id);
  switch (st.kind) {
    case "view":
      return <>👀 {st.path?.startsWith("/product/") ? <>Looked at <b className="text-bark">{pageLabel(st.path, data)}</b></> : <>Opened {pageLabel(st.path ?? "", data)}</>}</>;
    case "search":
      return <>🔍 Searched <b className="text-bark">“{st.term}”</b> <span className={st.results === 0 ? "font-semibold text-sale" : "text-moss/60"}>{st.results === 0 ? "· nothing found" : `· ${st.results} found`}</span></>;
    case "search_click":
      return <>👆 Picked <b className="text-bark">{p?.name ?? "a product"}</b> from the search</>;
    case "category":
      return <>📂 Opened category <b className="text-bark">{categoryName(data, st.category)}</b></>;
    case "add_to_cart":
      return <>🛍️ Added <b className="text-bark">{p?.name ?? "a product"}</b>{st.qty && st.qty > 1 ? ` ×${st.qty}` : ""} to the bag</>;
    case "favourite":
      return <>♡ Saved <b className="text-bark">{p?.name ?? "a product"}</b> to favourites</>;
    case "order":
      return <span className="font-semibold text-mint">✅ Placed order {st.order_no}</span>;
  }
}
