"use client";

import { useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { money } from "@/lib/format";
import type { Coupon } from "@/lib/types";
import type { AdminData } from "./page";
import { Btn, Card, Field, Modal, Toggle, inputCls, timeAgo } from "./ui";

type Status = "active" | "paused" | "expired" | "used-up" | "scheduled";

const STATUS: Record<Status, { label: string; cls: string }> = {
  active: { label: "Active", cls: "bg-[#d9ecd9] text-[#2f6a35]" },
  scheduled: { label: "Starts later", cls: "bg-[#dbe7ee] text-[#2f5466]" },
  paused: { label: "Paused", cls: "bg-[#f1e3bd] text-[#7a5d1d]" },
  expired: { label: "Expired", cls: "bg-[#f3dcd8] text-[#8a3a31]" },
  "used-up": { label: "Used up", cls: "bg-[#e7e2f0] text-[#5a4a78]" },
};

function statusOf(c: Coupon, now: number): Status {
  if (c.expires_at && new Date(c.expires_at).getTime() <= now) return "expired";
  if (c.usage_limit != null && c.used_count >= c.usage_limit) return "used-up";
  if (!c.active) return "paused";
  if (c.starts_at && new Date(c.starts_at).getTime() > now) return "scheduled";
  return "active";
}

function offLabel(c: Pick<Coupon, "kind" | "value" | "max_discount">, cur: string) {
  if (c.kind === "percent") return `${Number(c.value)}% off${c.max_discount ? ` (up to ${money(c.max_discount, cur)})` : ""}`;
  return `${money(c.value, cur)} off`;
}

// ISO <-> the value an <input type="datetime-local"> understands (local time).
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function fromLocalInput(v: string) {
  return v ? new Date(v).toISOString() : null;
}

function randomCode() {
  // No 0/O/1/I so codes are easy to read out on WhatsApp.
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return "NINA-" + Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

type Draft = {
  id?: string;
  code: string;
  kind: "percent" | "fixed";
  value: string;
  max_discount: string;
  min_order: string;
  starts_at: string;
  expires_at: string;
  usage_limit: string;
  per_customer_limit: string;
  active: boolean;
  note: string;
  members_only: boolean;
  first_order_only: boolean;
  combinable: boolean;
};

const EMPTY: Draft = {
  code: "",
  kind: "percent",
  value: "10",
  max_discount: "",
  min_order: "",
  starts_at: "",
  expires_at: "",
  usage_limit: "100",
  per_customer_limit: "1",
  active: true,
  note: "",
  members_only: false,
  first_order_only: false,
  combinable: false,
};

export function CouponsTab({ data, reload }: { data: AdminData; reload: () => Promise<void> }) {
  const cur = data.settings?.currency ?? "Rs.";
  const [now] = useState(() => Date.now());
  const [filter, setFilter] = useState<"" | Status>("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Coupon | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string; error?: boolean } | null>(null);
  const seq = useRef(0);

  const flash = (text: string, error = false) => {
    const id = ++seq.current;
    setToast({ id, text, error });
    window.setTimeout(() => setToast((t) => (t?.id === id ? null : t)), error ? 3500 : 1300);
  };

  if (!data.couponsReady)
    return (
      <Card className="max-w-2xl">
        <p className="font-serif text-2xl text-bark">One quick step to turn on coupons</p>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-moss/80">
          <li>Open your Supabase project → <b>SQL Editor</b> → <b>New query</b>.</li>
          <li>
            Copy everything from <code>supabase/updates/01_coupons.sql</code> in the GitHub repository, paste it and press <b>Run</b>.
          </li>
          <li>Come back here and refresh the page.</li>
        </ol>
      </Card>
    );

  const coupons = data.coupons;
  // The 14 update adds "first order only", "members only" and "use with other codes".
  const optsReady = coupons.length ? "combinable" in coupons[0] : true;
  const withStatus = coupons.map((c) => ({ c, st: statusOf(c, now) }));
  const list = withStatus.filter((x) => !filter || x.st === filter);
  const count = (s: Status) => withStatus.filter((x) => x.st === s).length;

  const edit = (c: Coupon) =>
    setDraft({
      id: c.id,
      code: c.code,
      kind: c.kind,
      value: String(Number(c.value)),
      max_discount: c.max_discount ? String(Number(c.max_discount)) : "",
      min_order: Number(c.min_order) ? String(Number(c.min_order)) : "",
      starts_at: toLocalInput(c.starts_at),
      expires_at: toLocalInput(c.expires_at),
      usage_limit: c.usage_limit ? String(c.usage_limit) : "",
      per_customer_limit: String(c.per_customer_limit),
      active: c.active,
      note: c.note ?? "",
      members_only: !!c.members_only,
      first_order_only: !!c.first_order_only,
      combinable: !!c.combinable,
    });

  const save = async () => {
    if (!draft) return;
    setErr("");
    const code = draft.code.replace(/\s/g, "").toUpperCase();
    const value = Number(draft.value);
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return setErr("Code must be 3–30 letters, numbers, - or _ (no spaces).");
    if (!(value > 0)) return setErr("Enter a discount bigger than 0.");
    if (draft.kind === "percent" && value > 100) return setErr("A percentage can't be more than 100.");
    const starts = fromLocalInput(draft.starts_at);
    const expires = fromLocalInput(draft.expires_at);
    if (starts && expires && new Date(expires) <= new Date(starts)) return setErr("The expiry must be after the start.");
    const per = Math.max(1, Math.floor(Number(draft.per_customer_limit) || 1));
    const limit = draft.usage_limit.trim() ? Math.floor(Number(draft.usage_limit)) : null;
    if (limit !== null && !(limit > 0)) return setErr("Total uses must be 1 or more (or leave it empty for no limit).");

    const row = {
      code,
      kind: draft.kind,
      value,
      max_discount: draft.kind === "percent" && Number(draft.max_discount) > 0 ? Number(draft.max_discount) : null,
      min_order: Number(draft.min_order) > 0 ? Number(draft.min_order) : 0,
      starts_at: starts,
      expires_at: expires,
      usage_limit: limit,
      per_customer_limit: per,
      active: draft.active,
      note: draft.note.trim() || null,
      ...(optsReady ? { members_only: draft.members_only, first_order_only: draft.first_order_only, combinable: draft.combinable } : {}),
    };
    setSaving(true);
    const res = draft.id
      ? await supabase!.from("coupons").update(row).eq("id", draft.id)
      : await supabase!.from("coupons").insert(row);
    setSaving(false);
    if (res.error) {
      return setErr(
        /duplicate|unique/i.test(res.error.message)
          ? `The code ${code} already exists. Pick another one.`
          : /members_only|first_order_only|combinable/.test(res.error.message)
            ? "Run supabase/updates/14_first_order_and_combine.sql in Supabase first, then try again."
            : res.error.message,
      );
    }
    setDraft(null);
    flash(draft.id ? `${code} saved` : `${code} created`);
    reload();
  };

  const patch = async (c: Coupon, p: Partial<Coupon>, msg: string) => {
    const { error } = await supabase!.from("coupons").update(p).eq("id", c.id);
    if (error) return flash(error.message, true);
    flash(msg);
    reload();
  };

  const remove = async () => {
    if (!toDelete) return;
    const { error } = await supabase!.from("coupons").delete().eq("id", toDelete.id);
    setToDelete(null);
    if (error) return flash(error.message, true);
    flash(`${toDelete.code} deleted`);
    reload();
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      flash(`${code} copied`);
    } catch {
      /* ignore */
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          <Chip active={!filter} onClick={() => setFilter("")}>All ({coupons.length})</Chip>
          {(Object.keys(STATUS) as Status[]).map((s) => (
            <Chip key={s} active={filter === s} onClick={() => setFilter(s)}>
              {STATUS[s].label} ({count(s)})
            </Chip>
          ))}
        </div>
        <Btn onClick={() => { setErr(""); setDraft({ ...EMPTY, code: randomCode() }); }}>+ New coupon</Btn>
      </div>

      {list.length === 0 && (
        <Card className="py-14 text-center text-moss/60">
          {coupons.length ? "No coupons here." : "No coupons yet. Create one and share the code with your customers."}
        </Card>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {list.map(({ c, st }) => {
          const usedIn = data.orders.filter((o) => (o.coupons?.length ? o.coupons.some((x) => x.id === c.id) : o.coupon_id === c.id) && o.status !== "cancelled");
          const pct = c.usage_limit ? Math.min(100, (c.used_count / c.usage_limit) * 100) : 0;
          return (
            <div key={c.id} className="rounded-2xl bg-white p-5 ring-1 ring-linen">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <button onClick={() => copy(c.code)} title="Copy code" className="font-mono text-xl font-bold tracking-wider text-bark hover:text-olive">
                    {c.code}
                  </button>
                  <p className="mt-0.5 text-sm font-semibold text-[#1d9b50]">{offLabel(c, cur)}</p>
                  {optsReady && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {c.first_order_only && <Tag cls="bg-lemon text-bark">First order only</Tag>}
                      {c.combinable ? <Tag cls="bg-[#d9ecd9] text-[#2f6a35]">Works with other codes</Tag> : <Tag cls="bg-paper text-moss/70">Use on its own</Tag>}
                      {c.members_only ? <Tag cls="bg-[#dbe7ee] text-[#2f5466]">Members only</Tag> : <Tag cls="bg-paper text-moss/70">No account needed</Tag>}
                    </div>
                  )}
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${STATUS[st].cls}`}>{STATUS[st].label}</span>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs text-moss/70">
                  <span>
                    <b className="text-bark">{c.used_count}</b> {c.usage_limit ? `of ${c.usage_limit} uses` : "uses (no limit)"}
                  </span>
                  <span>{c.per_customer_limit === 1 ? "Once per customer" : `${c.per_customer_limit}× per customer`}</span>
                </div>
                {c.usage_limit ? (
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper">
                    <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                  </div>
                ) : null}
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-moss/70">
                <dt>Minimum order</dt>
                <dd className="text-right text-bark">{Number(c.min_order) ? money(c.min_order, cur) : "None"}</dd>
                {c.starts_at && (
                  <>
                    <dt>Starts</dt>
                    <dd className="text-right text-bark">{new Date(c.starts_at).toLocaleString()}</dd>
                  </>
                )}
                <dt>Expires</dt>
                <dd className="text-right text-bark">{c.expires_at ? new Date(c.expires_at).toLocaleString() : "Never"}</dd>
              </dl>
              {c.note && <p className="mt-2 rounded-lg bg-cream px-3 py-2 text-xs text-moss">{c.note}</p>}
              {usedIn.length > 0 && (
                <p className="mt-2 truncate text-xs text-moss/60">
                  Used in {usedIn.slice(0, 6).map((o) => o.order_no).join(", ")}
                  {usedIn.length > 6 ? ` +${usedIn.length - 6} more` : ""}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2 border-t border-linen pt-3">
                <Btn variant="ghost" className="!px-3 !py-1.5 !text-xs" onClick={() => edit(c)}>Edit</Btn>
                {st !== "expired" &&
                  (c.active ? (
                    <Btn variant="ghost" className="!px-3 !py-1.5 !text-xs" onClick={() => patch(c, { active: false }, `${c.code} paused`)}>Pause</Btn>
                  ) : (
                    <Btn variant="ghost" className="!px-3 !py-1.5 !text-xs" onClick={() => patch(c, { active: true }, `${c.code} is live again`)}>Resume</Btn>
                  ))}
                {st !== "expired" && (
                  <Btn variant="ghost" className="!px-3 !py-1.5 !text-xs" onClick={() => patch(c, { expires_at: new Date().toISOString() }, `${c.code} expired`)}>
                    Expire now
                  </Btn>
                )}
                {c.used_count === 0 && (
                  <Btn variant="danger" className="!px-3 !py-1.5 !text-xs" onClick={() => setToDelete(c)}>Delete</Btn>
                )}
                <span className="ml-auto self-center text-[11px] text-moss/40">Created {timeAgo(c.created_at)}</span>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={!!draft} onClose={() => !saving && setDraft(null)} title={draft?.id ? "Edit coupon" : "New coupon"}>
        {draft && (
          <div className="grid gap-4">
            <Field label="Code" hint="What customers type at checkout">
              <div className="flex gap-2">
                <input
                  className={`${inputCls} font-mono uppercase tracking-wider`}
                  value={draft.code}
                  maxLength={30}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase().replace(/\s/g, "") })}
                />
                <Btn variant="ghost" type="button" onClick={() => setDraft({ ...draft, code: randomCode() })}>Random</Btn>
              </div>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Discount type">
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-white p-1 ring-1 ring-linen">
                  {(["percent", "fixed"] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setDraft({ ...draft, kind: k })}
                      className={`rounded-lg py-2 text-sm font-semibold ${draft.kind === k ? "bg-gold text-white" : "text-moss"}`}
                    >
                      {k === "percent" ? "% off" : `${cur} off`}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={draft.kind === "percent" ? "Percentage" : `Amount (${cur})`}>
                <input className={inputCls} type="number" min={1} max={draft.kind === "percent" ? 100 : undefined} value={draft.value} onChange={(e) => setDraft({ ...draft, value: e.target.value })} />
              </Field>
              {draft.kind === "percent" && (
                <Field label="Maximum discount" hint="optional">
                  <input className={inputCls} type="number" min={0} placeholder={`e.g. 1000`} value={draft.max_discount} onChange={(e) => setDraft({ ...draft, max_discount: e.target.value })} />
                </Field>
              )}
              <Field label="Minimum order" hint="optional">
                <input className={inputCls} type="number" min={0} placeholder="e.g. 3000" value={draft.min_order} onChange={(e) => setDraft({ ...draft, min_order: e.target.value })} />
              </Field>
              <Field label="Total uses" hint="empty = no limit">
                <input className={inputCls} type="number" min={1} value={draft.usage_limit} onChange={(e) => setDraft({ ...draft, usage_limit: e.target.value })} />
              </Field>
              <Field label="Uses per customer" hint="by phone number">
                <input className={inputCls} type="number" min={1} value={draft.per_customer_limit} onChange={(e) => setDraft({ ...draft, per_customer_limit: e.target.value })} />
              </Field>
              <Field label="Starts" hint="optional">
                <input className={inputCls} type="datetime-local" value={draft.starts_at} onChange={(e) => setDraft({ ...draft, starts_at: e.target.value })} />
              </Field>
              <Field label="Expires" hint="optional">
                <input className={inputCls} type="datetime-local" value={draft.expires_at} onChange={(e) => setDraft({ ...draft, expires_at: e.target.value })} />
              </Field>
            </div>

            <Field label="Private note" hint="only you see this">
              <input className={inputCls} placeholder="e.g. TikTok giveaway, December" value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
            </Field>
            {optsReady ? (
              <div className="grid gap-3 rounded-xl bg-cream/60 p-4">
                <ToggleHint
                  checked={draft.combinable}
                  onChange={(v) => setDraft({ ...draft, combinable: v })}
                  label="Can be used with other codes"
                  hint="Customers can add it together with other codes that also have this on. The discounts add up: 10% + 15% = 25% off the items."
                />
                <ToggleHint
                  checked={draft.first_order_only}
                  onChange={(v) => setDraft({ ...draft, first_order_only: v })}
                  label="First order only"
                  hint="Only for people who have never ordered before. We check their phone number and email against past orders. No account needed."
                />
                <ToggleHint
                  checked={draft.members_only}
                  onChange={(v) => setDraft({ ...draft, members_only: v })}
                  label="Members only"
                  hint="Customers must sign in to their account to use it. Leave off so anyone can use it."
                />
              </div>
            ) : (
              <p className="rounded-xl bg-cream p-3 text-xs text-moss/75">
                To let codes work together and give the first-order discount without an account, run <code>supabase/updates/14_first_order_and_combine.sql</code> in Supabase.
              </p>
            )}
            <Toggle checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} label="Active (customers can use it)" />

            {err && <p className="rounded-xl bg-[#fbeeec] p-3 text-sm text-[#a6483f]">{err}</p>}
            <div className="flex justify-end gap-2">
              <Btn variant="ghost" onClick={() => setDraft(null)} disabled={saving}>Cancel</Btn>
              <Btn onClick={save} disabled={saving}>{saving ? "Saving…" : draft.id ? "Save changes" : "Create coupon"}</Btn>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!toDelete} onClose={() => setToDelete(null)} title="Delete coupon?">
        {toDelete && (
          <div>
            <p className="text-moss/80">
              <b className="font-mono">{toDelete.code}</b> will be removed for good. It has never been used.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Btn variant="ghost" onClick={() => setToDelete(null)}>Keep it</Btn>
              <Btn variant="danger" onClick={remove}>Delete</Btn>
            </div>
          </div>
        )}
      </Modal>

      {toast && (
        <div key={toast.id} role="status" aria-live="polite" className={`toast-flash pointer-events-none fixed bottom-8 left-1/2 z-[60] rounded-full px-5 py-3 text-sm font-semibold text-white shadow-xl ${toast.error ? "bg-[#a6483f]" : "bg-bark"}`}>
          {toast.error ? "⚠️ " : "✓ "}
          {toast.text}
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${active ? "bg-gold text-cream" : "bg-white text-moss ring-1 ring-linen"}`}>
      {children}
    </button>
  );
}

function Tag({ cls, children }: { cls: string; children: React.ReactNode }) {
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{children}</span>;
}

function ToggleHint({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <div>
      <Toggle checked={checked} onChange={onChange} label={label} />
      <p className="mt-1 pl-14 text-xs text-moss/60">{hint}</p>
    </div>
  );
}
