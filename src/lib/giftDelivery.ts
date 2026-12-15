import type { Settings } from "./types";
import { cleanPhone } from "./format";

/**
 * Gift delivery details, asked at checkout when the order is a gift.
 *
 * They are always written into the order note (so they show everywhere the note shows:
 * admin, emails, WhatsApp), and saved in orders.gift_delivery once the 20 SQL update is
 * installed, so the admin can sort gift orders by the day they must arrive.
 */
export type GiftTime = "any" | "morning" | "afternoon" | "evening";

/** A chosen day and time are only offered in Colombo and its suburbs (our own riders). Elsewhere it goes by courier. */
export type GiftArea = "colombo" | "outside";

export const COLOMBO_AREAS = "Colombo 1-15, Dehiwala, Mount Lavinia, Nugegoda, Kotte, Battaramulla, Rajagiriya, Maharagama, Wattala and nearby";

export type GiftDelivery = {
  /** null until the customer picks. Old orders (before this existed) have no area. */
  area?: GiftArea | null;
  /** true = deliver to the receiver (the address at checkout is theirs). false = deliver to the buyer. */
  to_receiver: boolean;
  receiver_name: string;
  receiver_phone: string;
  /** YYYY-MM-DD, or null for "as soon as it's ready". */
  date: string | null;
  time: GiftTime;
  /** Rider calls the buyer, never the receiver, before delivery. */
  surprise: boolean;
  /** Landmark, gate, office reception, best way to reach them. */
  directions: string;
  /** Anything special: agreed on WhatsApp. */
  special: string;
};

export const GIFT_TIMES: { key: GiftTime; label: string; hint: string }[] = [
  { key: "any", label: "Any time", hint: "" },
  { key: "morning", label: "Morning", hint: "9am to 12pm" },
  { key: "afternoon", label: "Afternoon", hint: "12pm to 4pm" },
  { key: "evening", label: "Evening", hint: "4pm to 7pm" },
];

/** Ideas shown as chips; tapping one adds it to the special request. */
export const SPECIAL_IDEAS = [
  "Add fresh flowers",
  "Add a cake",
  "Add balloons",
  "Name printed or engraved",
  "Deliver at an exact time",
  "Same-day or urgent delivery",
  "Bigger box / more items",
];

export const SPECIAL_MAX = 400;

export function emptyGiftDelivery(): GiftDelivery {
  return { area: null, to_receiver: true, receiver_name: "", receiver_phone: "", date: null, time: "any", surprise: true, directions: "", special: "" };
}

/** Days the shop needs to pack a gift (Admin → Gift boxes). 2 until the 20 SQL update is installed. */
export function leadDays(settings: Partial<Settings>) {
  const n = Number(settings.gift_lead_days);
  return Number.isFinite(n) && settings.gift_lead_days != null ? Math.max(0, Math.min(30, Math.round(n))) : 2;
}

/** Today in Sri Lanka, as YYYY-MM-DD, plus `add` days. */
export function colomboDate(add = 0) {
  const now = new Date(Date.now() + add * 86400000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** "Fri 19 Dec" (with the year if it isn't this year). */
export function prettyDate(d: string | null | undefined, long = false) {
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return "";
  const dt = new Date(`${d}T12:00:00Z`);
  const sameYear = d.slice(0, 4) === colomboDate().slice(0, 4);
  return dt.toLocaleDateString("en-GB", { timeZone: "UTC", weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short", ...(sameYear ? {} : { year: "numeric" }) });
}

export function timeLabel(t: GiftTime | string | undefined) {
  const x = GIFT_TIMES.find((g) => g.key === t);
  return !x || x.key === "any" ? "" : `${x.label} (${x.hint})`;
}

/** When it should arrive, in words: "Fri 19 Dec, Morning (9am to 12pm)" or "As soon as it's ready". */
export function whenLabel(g: Pick<GiftDelivery, "date" | "time" | "area">, long = false) {
  if (g.area === "outside") return "By courier, as soon as it's ready";
  const t = timeLabel(g.time);
  return g.date ? [prettyDate(g.date, long), t].filter(Boolean).join(", ") : `As soon as it's ready${t ? `, ${t.toLowerCase()}` : ""}`;
}

/** Days from today (Colombo) to the delivery date. Negative = passed. null = no date. */
export function daysUntil(d: string | null | undefined) {
  if (!d) return null;
  return Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${colomboDate()}T00:00:00Z`)) / 86400000);
}

/** What is wrong with the details, or "" when they are fine. */
export function checkGiftDelivery(g: GiftDelivery, settings: Partial<Settings>) {
  if (!g.area) return "Please tell us if the gift is going to the Colombo area or outside Colombo.";
  if (g.to_receiver) {
    if (!g.receiver_name.trim()) return "Please tell us who will receive the gift.";
    if (cleanPhone(g.receiver_phone).length < 9) return "Please add the receiver's phone number, so the rider can find them.";
  }
  if (g.date) {
    const min = colomboDate(leadDays(settings));
    if (g.date < min) return `The earliest delivery day is ${prettyDate(min)}. For a sooner delivery, ask us on WhatsApp under "Something special".`;
    if (g.date > colomboDate(120)) return "Please pick a delivery day within the next 4 months.";
  }
  return "";
}

/** Trimmed copy, ready to save. */
export function cleanGiftDelivery(g: GiftDelivery): GiftDelivery {
  const colombo = g.area === "colombo";
  return {
    area: g.area === "colombo" || g.area === "outside" ? g.area : null,
    to_receiver: g.to_receiver,
    receiver_name: g.to_receiver ? g.receiver_name.trim().slice(0, 60) : "",
    receiver_phone: g.to_receiver ? g.receiver_phone.trim().slice(0, 20) : "",
    // A day and time only in the Colombo area.
    date: colombo && g.date && /^\d{4}-\d{2}-\d{2}$/.test(g.date) ? g.date : null,
    time: colombo && GIFT_TIMES.some((t) => t.key === g.time) ? g.time : "any",
    surprise: g.to_receiver ? g.surprise : false,
    directions: g.directions.trim().slice(0, 200),
    special: g.special.trim().slice(0, SPECIAL_MAX),
  };
}

export const DELIVERY_NOTE_START = "GIFT DELIVERY";

/** The block added to the order note. Plain text (WhatsApp links turn emoji into "?" on some phones). */
export function giftDeliveryNote(g: GiftDelivery) {
  return [
    `${DELIVERY_NOTE_START}`,
    g.area ? `Area: ${areaLabel(g.area)}` : "",
    `Arrive: ${whenLabel(g)}`,
    g.to_receiver ? `Deliver to: ${g.receiver_name} (${g.receiver_phone})` : "Deliver to: the buyer",
    g.surprise ? "SURPRISE: call the buyer, not the receiver, before delivery" : "",
    g.directions ? `Directions: ${g.directions}` : "",
    g.special ? `SPECIAL REQUEST (talk on WhatsApp): ${g.special}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Takes the gift delivery block out of a note (when it is shown on its own). */
export function noteWithoutDelivery(notes: string | null | undefined) {
  if (!notes) return "";
  return notes
    .split(/\n{2,}/)
    .filter((p) => !p.startsWith(DELIVERY_NOTE_START))
    .join("\n\n")
    .trim();
}

/** WhatsApp message for a special request, about a placed order (or before ordering, with no number). */
export function specialRequestText(settings: Partial<Settings>, g: Partial<GiftDelivery> | null, orderNo?: string) {
  const store = settings.store_name ?? "itsmenina";
  return [
    `Hi ${store}! I have a special request for my gift${orderNo ? ` order *${orderNo}*` : ""}.`,
    ``,
    g?.special ? `Request: ${g.special}` : `Request: `,
    ...(g?.area ? [`Area: ${areaLabel(g.area)}`] : []),
    ...(g?.date !== undefined && g ? [`Arrive: ${whenLabel({ date: g.date ?? null, time: g.time ?? "any", area: g.area })}`] : []),
    ...(g?.to_receiver && g.receiver_name ? [`For: ${g.receiver_name}`] : []),
    ``,
    `Can you do it, and how much extra would it be?`,
  ].join("\n");
}

export function specialRequestLink(settings: Partial<Settings>, g: Partial<GiftDelivery> | null, orderNo?: string) {
  return `https://wa.me/${cleanPhone(settings.whatsapp_number)}?text=${encodeURIComponent(specialRequestText(settings, g, orderNo))}`;
}

export function areaLabel(a: GiftArea | null | undefined) {
  return a === "colombo" ? "Colombo area" : a === "outside" ? "Outside Colombo (courier)" : "";
}
