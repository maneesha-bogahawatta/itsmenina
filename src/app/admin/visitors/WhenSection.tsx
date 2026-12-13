"use client";

import { useMemo, useState } from "react";
import { Card } from "../ui";
import type { Report } from "./types";
import { DAYS, DAYS_LONG, Empty, SectionTitle, fmt, hourLabel, hourRange } from "./shared";

type Measure = "visits" | "orders";

/** Busiest day × hour, in Sri Lanka time. */
export function busiest(r: Report, m: Measure = "visits") {
  const cells = r.hours.filter((h) => h[m] > 0);
  if (!cells.length) return null;
  const top = cells.reduce((a, b) => (b[m] > a[m] ? b : a));
  const byDay = Array.from({ length: 7 }, (_, i) => r.hours.filter((h) => h.dow === i + 1).reduce((a, h) => a + h[m], 0));
  const byHour = Array.from({ length: 24 }, (_, i) => r.hours.filter((h) => h.hour === i).reduce((a, h) => a + h[m], 0));
  // best 3-hour window over the whole week
  let best = 0;
  let bestStart = 0;
  for (let h = 0; h < 24; h++) {
    const s = byHour[h] + byHour[(h + 1) % 24] + byHour[(h + 2) % 24];
    if (s > best) { best = s; bestStart = h; }
  }
  const day = byDay.indexOf(Math.max(...byDay));
  const total = byHour.reduce((a, b) => a + b, 0);
  return { top, day, byDay, byHour, windowStart: bestStart, windowShare: total ? Math.round((best / total) * 100) : 0, total };
}

const STEPS = ["#eef3fd", "#c9dbf9", "#93b6f2", "#5d90e9", "#2f6fde", "#1d4fae"];

export function WhenSection({ r }: { r: Report }) {
  const [m, setM] = useState<Measure>("visits");
  const [hover, setHover] = useState<{ dow: number; hour: number } | null>(null);
  const grid = useMemo(() => {
    const g: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
    r.hours.forEach((h) => { if (h.dow >= 1 && h.dow <= 7) g[h.dow - 1][h.hour] = h[m]; });
    return g;
  }, [r.hours, m]);
  const max = Math.max(1, ...grid.flat());
  const b = busiest(r, m);
  const color = (v: number) => (v === 0 ? "#f4f5f7" : STEPS[Math.min(STEPS.length - 1, Math.ceil((v / max) * (STEPS.length - 1)))]);
  const hv = hover ? grid[hover.dow][hover.hour] : null;
  const unit = m === "visits" ? "visits" : "orders";

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionTitle title="When people come to the shop" sub="Sri Lanka time · darker = busier · hover or tap a square" />
          <div className="flex gap-1 rounded-full bg-paper p-1" role="group" aria-label="Show">
            {(["visits", "orders"] as Measure[]).map((x) => (
              <button
                key={x}
                onClick={() => setM(x)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${m === x ? "bg-white text-bark shadow-sm" : "text-moss/70 hover:text-bark"}`}
              >
                {x === "visits" ? "Visits" : "Orders"}
              </button>
            ))}
          </div>
        </div>

        {!b ? (
          <Empty>{m === "orders" ? "No website orders in this time yet." : "No visits in this time yet."}</Empty>
        ) : (
          <>
            <p className="mt-3 min-h-[1.25rem] text-sm text-moss" aria-live="polite">
              {hover && hv != null ? (
                <><b>{DAYS_LONG[hover.dow]} {hourRange(hover.hour)}</b>: {fmt(hv)} {unit}</>
              ) : (
                <>Busiest: <b>{DAYS_LONG[b.top.dow - 1]} {hourRange(b.top.hour)}</b> · {fmt(b.windowShare)}% of {unit} come between <b>{hourLabel(b.windowStart)} and {hourLabel((b.windowStart + 3) % 24)}</b></>
              )}
            </p>
            <div className="mt-3 overflow-x-auto pb-1">
              <div className="min-w-[620px]" onMouseLeave={() => setHover(null)}>
                {grid.map((row, d) => (
                  <div key={d} className="flex items-center gap-[2px] py-[1px]">
                    <span className="w-10 shrink-0 text-xs text-moss/60">{DAYS[d]}</span>
                    {row.map((v, h) => (
                      <button
                        key={h}
                        type="button"
                        onMouseEnter={() => setHover({ dow: d, hour: h })}
                        onFocus={() => setHover({ dow: d, hour: h })}
                        onClick={() => setHover({ dow: d, hour: h })}
                        aria-label={`${DAYS_LONG[d]} ${hourRange(h)}: ${v} ${unit}`}
                        className={`h-7 flex-1 rounded-[4px] outline-none transition ${hover?.dow === d && hover.hour === h ? "ring-2 ring-honey" : ""}`}
                        style={{ background: color(v) }}
                      />
                    ))}
                  </div>
                ))}
                <div className="mt-1 flex gap-[2px] pl-10 text-[10px] text-moss/50">
                  {Array.from({ length: 24 }, (_, h) => (
                    <span key={h} className="flex-1 text-center">{h % 3 === 0 ? hourLabel(h) : ""}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-[11px] text-moss/60">
              <span>Quiet</span>
              {["#f4f5f7", ...STEPS].map((c) => <span key={c} className="h-3 w-5 rounded-[3px]" style={{ background: c }} />)}
              <span>Busy</span>
            </div>
          </>
        )}
      </Card>

      {b && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <SectionTitle title={`${m === "visits" ? "Visits" : "Orders"} by day of the week`} />
            <Columns values={b.byDay} labels={DAYS} unit={unit} highlight={b.day} />
          </Card>
          <Card>
            <SectionTitle title={`${m === "visits" ? "Visits" : "Orders"} by hour of the day`} sub="All days added together" />
            <Columns values={b.byHour} labels={Array.from({ length: 24 }, (_, h) => (h % 3 === 0 ? hourLabel(h) : ""))} full={Array.from({ length: 24 }, (_, h) => hourRange(h))} unit={unit} highlight={b.byHour.indexOf(Math.max(...b.byHour))} />
          </Card>
        </div>
      )}
      <p className="text-xs text-moss/60">
        Tip: post new items and stories on TikTok and Instagram shortly before your busiest hours, and reply to WhatsApp messages fastest then.
      </p>
    </div>
  );
}

function Columns({ values, labels, full, unit, highlight }: { values: number[]; labels: string[]; full?: string[]; unit: string; highlight: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...values);
  const i = hover ?? highlight;
  return (
    <div>
      <p className="mt-2 h-5 text-sm text-moss" aria-live="polite">
        <b>{full?.[i] ?? labels[i]}</b>: {fmt(values[i])} {unit}
      </p>
      <div className="mt-2 flex h-36 items-end gap-[3px] border-b border-moss/30" onMouseLeave={() => setHover(null)}>
        {values.map((v, k) => (
          <button
            key={k}
            type="button"
            className="flex h-full flex-1 items-end outline-none"
            onMouseEnter={() => setHover(k)}
            onFocus={() => setHover(k)}
            onClick={() => setHover(k)}
            aria-label={`${full?.[k] ?? labels[k]}: ${v} ${unit}`}
          >
            <span className={`w-full rounded-t-[4px] transition-colors ${k === i ? "bg-gold" : "bg-olive"}`} style={{ height: v ? `${Math.max(3, (v / max) * 100)}%` : 0 }} />
          </button>
        ))}
      </div>
      <div className="mt-1 flex gap-[3px] text-[10px] text-moss/50">
        {labels.map((l, k) => <span key={k} className="flex-1 text-center">{l}</span>)}
      </div>
    </div>
  );
}
