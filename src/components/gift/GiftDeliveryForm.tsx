"use client";

import { useState } from "react";
import type { Settings } from "@/lib/types";
import { WhatsAppIcon } from "@/components/Icons";
import {
  COLOMBO_AREAS,
  GIFT_TIMES,
  SPECIAL_IDEAS,
  SPECIAL_MAX,
  colomboDate,
  leadDays,
  prettyDate,
  specialRequestLink,
  type GiftDelivery,
} from "@/lib/giftDelivery";

const input = "w-full rounded-2xl bg-white px-4 py-3.5 text-[15px] ring-1 ring-[#f6c1cf] outline-none transition focus:ring-2 focus:ring-[#b8325a]";

/**
 * Checkout: who receives the gift, the day it should arrive, and anything special.
 * Special requests are agreed on WhatsApp (price, if it's possible), so we say that clearly.
 */
export function GiftDeliveryForm({ value, onChange, settings }: { value: GiftDelivery; onChange: (g: GiftDelivery) => void; settings: Partial<Settings> }) {
  const set = <K extends keyof GiftDelivery>(k: K, v: GiftDelivery[K]) => onChange({ ...value, [k]: v });
  const lead = leadDays(settings);
  const min = colomboDate(lead);
  const max = colomboDate(120);
  const [showSpecial, setShowSpecial] = useState(!!value.special);
  const addIdea = (idea: string) => {
    const cur = value.special.trim();
    if (cur.toLowerCase().includes(idea.toLowerCase())) return;
    set("special", (cur ? `${cur.replace(/[.,;]$/, "")}, ${idea.toLowerCase()}` : idea).slice(0, SPECIAL_MAX));
  };
  const hasWa = !!settings.whatsapp_number;

  return (
    <section className="rounded-xl bg-[#fff3f6] p-5 ring-1 ring-[#f6c1cf] sm:p-7" aria-labelledby="gift-delivery">
      <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#b8325a]">🎁 It&apos;s a gift</p>
      <h2 id="gift-delivery" className="mt-1 font-serif text-2xl text-bark">Gift delivery</h2>
      <p className="mt-1 text-sm text-moss/70">Tell us who it&apos;s for and when it should arrive. We pack it by hand for that day.</p>

      {/* Who receives it */}
      <p className="mt-5 text-sm font-bold text-bark">Who should we deliver to?</p>
      <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup">
        {[
          { v: true, t: "Straight to them", s: "We deliver to the receiver" },
          { v: false, t: "To me", s: "I'll give it myself" },
        ].map((o) => (
          <button
            key={String(o.v)}
            type="button"
            role="radio"
            aria-checked={value.to_receiver === o.v}
            onClick={() => set("to_receiver", o.v)}
            className={`rounded-2xl px-3 py-3 text-left transition ${value.to_receiver === o.v ? "bg-white ring-2 ring-[#b8325a]" : "bg-white/60 ring-1 ring-[#f6c1cf] hover:bg-white"}`}
          >
            <span className="block text-sm font-extrabold text-bark">{o.t}</span>
            <span className="block text-xs text-moss/60">{o.s}</span>
          </button>
        ))}
      </div>

      {value.to_receiver && (
        <div className="mt-3 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={input} required autoComplete="off" placeholder="Receiver's name" value={value.receiver_name} onChange={(e) => set("receiver_name", e.target.value.slice(0, 60))} />
            <input className={input} required type="tel" inputMode="tel" autoComplete="off" placeholder="Receiver's phone (for the rider)" value={value.receiver_phone} onChange={(e) => set("receiver_phone", e.target.value.slice(0, 20))} />
          </div>
          <label className="flex items-start gap-2.5 rounded-2xl bg-white/70 p-3 text-sm text-moss">
            <input type="checkbox" checked={value.surprise} onChange={(e) => set("surprise", e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#b8325a]" />
            <span>
              <b className="text-bark">Keep it a surprise</b>
              <span className="block text-xs text-moss/60">We call you, not them, if the rider needs directions. They only see us at the door.</span>
            </span>
          </label>
          <p className="text-xs text-moss/60">Add <b>their</b> address in the next box.</p>
        </div>
      )}

      {/* Where: a day and time only in the Colombo area */}
      <p className="mt-6 text-sm font-bold text-bark">Where is it going?</p>
      <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup">
        {[
          { v: "colombo" as const, t: "Colombo area", s: "Pick the day and time" },
          { v: "outside" as const, t: "Outside Colombo", s: "Island-wide by courier" },
        ].map((o) => (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={value.area === o.v}
            onClick={() => onChange({ ...value, area: o.v, ...(o.v === "outside" ? { date: null, time: "any" as const } : {}) })}
            className={`rounded-2xl px-3 py-3 text-left transition ${value.area === o.v ? "bg-white ring-2 ring-[#b8325a]" : "bg-white/60 ring-1 ring-[#f6c1cf] hover:bg-white"}`}
          >
            <span className="block text-sm font-extrabold text-bark">{o.t}</span>
            <span className="block text-xs text-moss/60">{o.s}</span>
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-[11px] text-moss/55">Colombo area: {COLOMBO_AREAS}.</p>

      {value.area === "outside" && (
        <div className="mt-3 rounded-2xl bg-white/70 p-3 text-sm text-moss">
          <b className="text-bark">Sent by courier as soon as it&apos;s ready</b>, usually {lead + 1}-{lead + 4} days. Couriers can&apos;t deliver on a set day or time outside Colombo.
          Need it by a special day? Tell us under &ldquo;Want something special?&rdquo; and we&apos;ll see what we can do on WhatsApp.
        </div>
      )}

      {value.area === "colombo" && (
        <>
        <p className="mt-5 text-sm font-bold text-bark">When should it arrive?</p>
        <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup">
          <button
            type="button"
            role="radio"
            aria-checked={!value.date}
            onClick={() => set("date", null)}
            className={`rounded-2xl px-3 py-3 text-left transition ${!value.date ? "bg-white ring-2 ring-[#b8325a]" : "bg-white/60 ring-1 ring-[#f6c1cf] hover:bg-white"}`}
          >
            <span className="block text-sm font-extrabold text-bark">As soon as it&apos;s ready</span>
            <span className="block text-xs text-moss/60">Usually {lead + 1}-{lead + 3} days</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={!!value.date}
            onClick={() => !value.date && set("date", min)}
            className={`rounded-2xl px-3 py-3 text-left transition ${value.date ? "bg-white ring-2 ring-[#b8325a]" : "bg-white/60 ring-1 ring-[#f6c1cf] hover:bg-white"}`}
          >
            <span className="block text-sm font-extrabold text-bark">On a special day</span>
            <span className="block text-xs text-moss/60">Birthday, anniversary…</span>
          </button>
        </div>
        {value.date && (
          <div className="mt-3">
            <label className="block text-xs font-semibold text-moss/70">
              Delivery day
              <input type="date" required className={`${input} mt-1`} min={min} max={max} value={value.date} onChange={(e) => set("date", e.target.value || min)} />
            </label>
            <p className="mt-1.5 text-xs text-moss/60">
              {value.date >= min ? <>Arrives <b className="text-bark">{prettyDate(value.date, true)}</b>. </> : null}
              Earliest is {prettyDate(min)}{lead ? ` (we need ${lead} day${lead > 1 ? "s" : ""} to pack it)` : ""}. Sooner? Ask us below.
            </p>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {GIFT_TIMES.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => set("time", t.key)}
              aria-pressed={value.time === t.key}
              className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${value.time === t.key ? "bg-[#b8325a] text-white" : "bg-white text-moss ring-1 ring-[#f6c1cf] hover:ring-[#b8325a]"}`}
            >
              {t.label}
              {t.hint && <span className={`ml-1 font-normal ${value.time === t.key ? "text-white/80" : "text-moss/50"}`}>{t.hint}</span>}
            </button>
          ))}
        </div>
        {value.time !== "any" && <p className="mt-1.5 text-[11px] text-moss/55">We do our best to arrive in this time. Couriers can&apos;t promise an exact hour.</p>}
        </>
      )}

      <input
        className={`${input} mt-4`}
        placeholder="Directions for the rider (optional)"
        value={value.directions}
        onChange={(e) => set("directions", e.target.value.slice(0, 200))}
      />

      {/* Something special */}
      <div className="mt-5 rounded-2xl bg-white p-4 ring-1 ring-[#f6c1cf]">
        <button type="button" onClick={() => setShowSpecial(!showSpecial)} className="flex w-full items-center justify-between gap-3 text-left" aria-expanded={showSpecial}>
          <span>
            <span className="block text-sm font-extrabold text-bark">✨ Want something special?</span>
            <span className="block text-xs text-moss/60">Flowers, a cake, a name on it, an exact time… we&apos;ll arrange it with you on WhatsApp.</span>
          </span>
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#fff3f6] text-[#b8325a] transition ${showSpecial ? "rotate-45" : ""}`} aria-hidden>+</span>
        </button>
        {showSpecial && (
          <div className="mt-3">
            <div className="flex flex-wrap gap-1.5">
              {SPECIAL_IDEAS.map((idea) => (
                <button key={idea} type="button" onClick={() => addIdea(idea)} className="rounded-full bg-[#fff3f6] px-3 py-1.5 text-xs font-semibold text-bark ring-1 ring-[#f6c1cf] transition hover:bg-white hover:ring-[#b8325a]">
                  + {idea}
                </button>
              ))}
            </div>
            <textarea
              className={`${input} mt-3 min-h-24`}
              placeholder="Tell us what you have in mind"
              value={value.special}
              onChange={(e) => set("special", e.target.value.slice(0, SPECIAL_MAX))}
            />
            <div className="mt-2 rounded-xl bg-lemon/70 px-3 py-2.5 text-xs leading-relaxed text-moss">
              <b className="text-bark">How it works:</b> place your order as usual. On the next screen, tap <b>Send my request on WhatsApp</b>. We reply to tell you if we can do it and any extra cost
              {hasWa ? "" : "."}
              {hasWa && (
                <>
                  , or{" "}
                  <a href={specialRequestLink(settings, value)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-[#1d9b50] underline">
                    ask us first <WhatsAppIcon className="h-3.5 w-3.5" />
                  </a>
                  .
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
