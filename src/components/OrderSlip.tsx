"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { money } from "@/lib/format";

export type SlipData = {
  order_no: string;
  created_at: string;
  status_label?: string;
  name?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  items: { name: string; qty: number; price: number; size?: string | null; color?: string | null }[];
  subtotal: number;
  discount: number;
  discount_code?: string | null;
  delivery_fee: number;
  total: number;
  payment_method?: string | null;
  payment_status?: string | null;
};

type Shop = { store: string; currency: string; whatsapp?: string | null; email?: string | null; site: string };

const payText = (d: SlipData, cur: string) =>
  d.payment_method === "bank"
    ? d.payment_status === "paid" ? "Bank deposit · Paid" : "Bank deposit · Slip received, we're checking it"
    : d.payment_method === "cod" || !d.payment_method
      ? d.payment_status === "paid" ? "Cash on delivery · Paid" : `Cash on delivery · Pay ${money(d.total, cur)} when it arrives`
      : "";

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });
const opts = (i: SlipData["items"][number]) => [i.size && `Size ${i.size}`, i.color].filter(Boolean).join(" · ");

/** Draws the slip as a phone-friendly image (no extra libraries, any language works). */
async function drawSlip(d: SlipData, shop: Shop): Promise<Blob | null> {
  const W = 1080, P = 72, S = 2;
  const cur = shop.currency;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const sans = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans Sinhala', Arial, sans-serif";
  const serif = "Georgia, 'Times New Roman', serif";
  const font = (px: number, weight = 400, fam = sans) => (ctx.font = `${weight} ${px}px ${fam}`);
  const wrap = (text: string, max: number) => {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const t = line ? `${line} ${w}` : w;
      if (ctx.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t;
    }
    if (line) lines.push(line);
    return lines;
  };

  // Lay out first (to know the height), then paint.
  type Op = (y: number) => void;
  const ops: { h: number; op: Op }[] = [];
  const add = (h: number, op: Op = () => {}) => ops.push({ h, op });
  const text = (t: string, px: number, color: string, opt: { weight?: number; fam?: string; align?: "left" | "right" | "center"; x?: number; max?: number; lh?: number } = {}) => {
    font(px, opt.weight, opt.fam);
    const lines = opt.max ? wrap(t, opt.max) : [t];
    const lh = opt.lh ?? px * 1.35;
    for (const l of lines)
      add(lh, (y) => { font(px, opt.weight, opt.fam); ctx.fillStyle = color; ctx.textAlign = opt.align ?? "left"; ctx.fillText(l, opt.x ?? (opt.align === "right" ? W - P : opt.align === "center" ? W / 2 : P), y + px); });
  };
  const row = (l: string, r: string, px: number, color: string, weight = 400) => {
    font(px, weight);
    const rw = ctx.measureText(r).width;
    const lines = wrap(l, W - 2 * P - rw - 30);
    lines.forEach((ln, i) =>
      add(px * 1.4, (y) => {
        font(px, weight); ctx.fillStyle = color; ctx.textAlign = "left"; ctx.fillText(ln, P, y + px);
        if (i === 0) { ctx.textAlign = "right"; ctx.fillText(r, W - P, y + px); }
      }),
    );
  };
  const rule = (gap = 22) => add(gap * 2, (y) => { ctx.fillStyle = "#e8dfcc"; ctx.fillRect(P, y + gap, W - 2 * P, 2); });

  add(P);
  text(shop.store, 56, "#1e2a44", { fam: serif, align: "center" });
  text("ORDER SLIP", 24, "#b08d3c", { weight: 700, align: "center", lh: 44 });
  add(16);
  row(`Order ${d.order_no}`, d.status_label ?? "", 40, "#1e2a44", 700);
  text(when(d.created_at), 26, "#6b6656");
  rule();
  for (const i of d.items) {
    row(i.name, money(i.price * i.qty, cur), 30, "#2b2b2b", 600);
    text(`${i.qty} × ${money(i.price, cur)}${opts(i) ? `   ·   ${opts(i)}` : ""}`, 24, "#6b6656", { max: W - 2 * P });
    add(14);
  }
  rule(10);
  row("Subtotal", money(d.subtotal, cur), 28, "#2b2b2b");
  if (d.discount > 0) row(`Coupon ${d.discount_code ?? ""}`.trim(), `− ${money(d.discount, cur)}`, 28, "#1d9b50");
  row("Delivery", d.delivery_fee ? money(d.delivery_fee, cur) : "Free", 28, "#2b2b2b");
  add(8);
  row("Total", money(d.total, cur), 40, "#1e2a44", 700);
  const pay = payText(d, cur);
  if (pay) { add(8); text(pay, 26, "#6b6656", { max: W - 2 * P }); }
  if (d.name || d.address || d.city) {
    rule();
    text("DELIVER TO", 22, "#8a8576", { weight: 700, lh: 36 });
    if (d.name) text(d.name, 30, "#2b2b2b", { weight: 600, max: W - 2 * P });
    if (d.phone) text(d.phone, 26, "#2b2b2b");
    const a = [d.address?.replace(/\n/g, ", "), d.city].filter(Boolean).join(", ");
    if (a) text(a, 26, "#2b2b2b", { max: W - 2 * P });
  }
  rule();
  text(`Track your order: ${shop.site.replace(/^https?:\/\//, "")}/track-order`, 24, "#6b6656", { align: "center" });
  const contact = [shop.whatsapp && `WhatsApp ${shop.whatsapp}`, shop.email].filter(Boolean).join("  ·  ");
  if (contact) text(contact, 24, "#6b6656", { align: "center" });
  text("Thank you for shopping with us 💛", 26, "#b08d3c", { align: "center", weight: 600, lh: 48 });
  add(P);

  const H = ops.reduce((n, o) => n + o.h, 0);
  canvas.width = W * S;
  canvas.height = H * S;
  ctx.scale(S, S);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#b08d3c";
  ctx.fillRect(0, 0, W, 10);
  let y = 0;
  for (const o of ops) { o.op(y); y += o.h; }
  return new Promise((r) => canvas.toBlob(r, "image/png"));
}

/** Download slip (image) + Print / Save as PDF, and the printable slip itself. */
export function OrderSlip({ data, shop, className = "" }: { data: SlipData; shop: Shop; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);
  const cur = shop.currency;

  const download = async () => {
    setBusy(true);
    try {
      const blob = await drawSlip(data, shop);
      if (!blob) return;
      const name = `${shop.store.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-order-${data.order_no}.png`;
      const file = new File([blob], name, { type: "image/png" });
      // Phones: share sheet lets people save to Photos or send it on WhatsApp. Elsewhere: a normal download.
      const touch = typeof navigator !== "undefined" && "canShare" in navigator && matchMedia("(pointer: coarse)").matches;
      if (touch && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `Order ${data.order_no}` }).catch(() => {});
      } else {
        const url = URL.createObjectURL(blob);
        const a = Object.assign(document.createElement("a"), { href: url, download: name });
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
    } finally {
      setBusy(false);
    }
  };

  const print = () => {
    document.body.classList.add("printing-slip");
    const done = () => { document.body.classList.remove("printing-slip"); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    window.print();
    setTimeout(done, 1000);
  };

  return (
    <>
      <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`}>
        <button type="button" onClick={download} disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-bark px-5 py-3 text-sm font-bold text-cream transition disabled:opacity-60">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3v12m0 0 5-5m-5 5-5-5M4 19h16" /></svg>
          {busy ? "Making slip…" : "Download order slip"}
        </button>
        <button type="button" onClick={print} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-bark ring-1 ring-linen transition hover:ring-gold">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z" /></svg>
          Print / Save as PDF
        </button>
      </div>

      {/* Only shown when printing. Lives at the end of <body> so nothing on the page can move it. */}
      {mounted && createPortal(
      <div id="order-slip" aria-hidden className="hidden">
        <div style={{ fontFamily: "Helvetica, Arial, sans-serif", color: "#2b2b2b", maxWidth: 640, margin: "0 auto", padding: 24, textAlign: "left" }}>
          <div style={{ textAlign: "center", borderBottom: "3px solid #b08d3c", paddingBottom: 12 }}>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 30, color: "#1e2a44" }}>{shop.store}</div>
            <div style={{ fontSize: 11, letterSpacing: 3, color: "#b08d3c", fontWeight: 700 }}>ORDER SLIP</div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontSize: 18, fontWeight: 700, color: "#1e2a44" }}>
            <span>Order {data.order_no}</span>
            <span>{data.status_label}</span>
          </div>
          <div style={{ fontSize: 12, color: "#6b6656" }}>{when(data.created_at)}</div>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14, fontSize: 13 }}>
            <thead>
              <tr style={{ fontSize: 10, textTransform: "uppercase", color: "#8a8576", textAlign: "left" }}>
                <th style={{ paddingBottom: 4 }}>Item</th><th style={{ textAlign: "center" }}>Qty × price</th><th style={{ textAlign: "right" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((i, k) => (
                <tr key={k} style={{ borderTop: "1px solid #eee5d3" }}>
                  <td style={{ padding: "6px 0" }}><b>{i.name}</b>{opts(i) && <div style={{ fontSize: 11, color: "#6b6656" }}>{opts(i)}</div>}</td>
                  <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>{i.qty} × {money(i.price, cur)}</td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}><b>{money(i.price * i.qty, cur)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ borderTop: "1px solid #e8dfcc", marginTop: 6, paddingTop: 6, fontSize: 13 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Subtotal</span><span>{money(data.subtotal, cur)}</span></div>
            {data.discount > 0 && <div style={{ display: "flex", justifyContent: "space-between", color: "#1d9b50" }}><span>Coupon {data.discount_code}</span><span>− {money(data.discount, cur)}</span></div>}
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Delivery</span><span>{data.delivery_fee ? money(data.delivery_fee, cur) : "Free"}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 700, color: "#1e2a44", marginTop: 4 }}><span>Total</span><span>{money(data.total, cur)}</span></div>
            {payText(data, cur) && <div style={{ fontSize: 12, color: "#6b6656", marginTop: 4 }}>{payText(data, cur)}</div>}
          </div>
          {(data.name || data.address || data.city) && (
            <div style={{ borderTop: "1px solid #e8dfcc", marginTop: 12, paddingTop: 10, fontSize: 13, lineHeight: 1.5 }}>
              <div style={{ fontSize: 10, letterSpacing: 2, color: "#8a8576", fontWeight: 700 }}>DELIVER TO</div>
              {data.name && <div><b>{data.name}</b></div>}
              {data.phone && <div>{data.phone}</div>}
              <div>{[data.address?.replace(/\n/g, ", "), data.city].filter(Boolean).join(", ")}</div>
            </div>
          )}
          <div style={{ borderTop: "1px solid #e8dfcc", marginTop: 12, paddingTop: 10, fontSize: 11, color: "#6b6656", textAlign: "center", lineHeight: 1.6 }}>
            Track your order: {shop.site.replace(/^https?:\/\//, "")}/track-order
            <br />
            {[shop.whatsapp && `WhatsApp ${shop.whatsapp}`, shop.email].filter(Boolean).join(" · ")}
            <br />
            <span style={{ color: "#b08d3c", fontWeight: 600 }}>Thank you for shopping with us!</span>
          </div>
        </div>
      </div>,
      document.body)}
    </>
  );
}
