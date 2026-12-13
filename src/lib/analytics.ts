"use client";

import { supabase } from "./supabase";

/**
 * First-party visit counting. Each browser gets a random visitor number (no name, email, phone or IP);
 * each tab visit gets a random session number that remembers where the visitor came from.
 */
const VISITOR_KEY = "itsmenina:visitor";
const SESSION_KEY = "itsmenina:visit";
/** Set on devices where someone opened the admin panel, so the shop owner's own browsing is never counted. */
export const ADMIN_DEVICE_KEY = "itsmenina:admin-device";
const SESSION_GAP = 30 * 60 * 1000;

type Visit = { id: string; source: string; referrer: string | null; utm: [string | null, string | null, string | null]; at: number };

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|uptime|facebookexternalhit|whatsapp\/|phantom|selenium|playwright|puppeteer/i;

function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function deviceType(ua: string, touch = 0): "mobile" | "tablet" | "desktop" {
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
  if (/Macintosh/i.test(ua) && touch > 1) return "tablet"; // iPad in desktop mode
  if (/Mobi|iPhone|iPod|Android|Opera Mini|IEMobile/i.test(ua)) return "mobile";
  return "desktop";
}

const ALIASES: Record<string, string> = {
  tt: "tiktok", tiktok: "tiktok",
  ig: "instagram", insta: "instagram", instagram: "instagram",
  fb: "facebook", facebook: "facebook", meta: "facebook",
  wa: "whatsapp", whatsapp: "whatsapp",
  yt: "youtube", youtube: "youtube",
  google: "google",
};

/** Works out where a visit came from: link tag (?utm_source=), the app's built-in browser, or the referring site. */
export function detectSource(utmSource: string | null, referrerHost: string | null, ua: string): string {
  if (utmSource) {
    const k = utmSource.toLowerCase().trim();
    return ALIASES[k] ?? (k.replace(/[^a-z0-9_.-]/g, "").slice(0, 30) || "other");
  }
  // TikTok, Instagram and Facebook open links in their own browser and often send no referrer.
  if (/musical_ly|bytedance|tiktok/i.test(ua)) return "tiktok";
  if (/instagram/i.test(ua)) return "instagram";
  if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return "facebook";
  if (!referrerHost) return "direct";
  const h = referrerHost.toLowerCase();
  if (/(^|\.)tiktok\.com$/.test(h)) return "tiktok";
  if (/(^|\.)instagram\.com$/.test(h)) return "instagram";
  if (/(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(h)) return "facebook";
  if (/(^|\.)(whatsapp\.com|wa\.me)$/.test(h) || h === "com.whatsapp" || h === "com.whatsapp.w4b") return "whatsapp";
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return "youtube";
  if (/(^|\.)google\.[a-z.]+$/.test(h) || h === "com.google.android.googlequicksearchbox") return "google";
  if (/(^|\.)(bing\.com|duckduckgo\.com|yahoo\.com)$/.test(h)) return "search";
  return "other";
}

function referrerHost(): string | null {
  try {
    if (!document.referrer) return null;
    const u = new URL(document.referrer);
    // Android apps appear as android-app://com.whatsapp/
    const host = u.protocol === "android-app:" ? u.host || u.pathname.replace(/^\/+/, "").split("/")[0] : u.hostname;
    if (!host || host === location.hostname) return null;
    return host;
  } catch {
    return null;
  }
}

function currentVisit(): Visit {
  const now = Date.now();
  let visit: Visit | null = null;
  try { visit = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch { /* ignore */ }
  const q = new URLSearchParams(location.search);
  const utm: Visit["utm"] = [q.get("utm_source"), q.get("utm_medium"), q.get("utm_campaign")];
  const ref = referrerHost();
  // A new visit starts after 30 minutes away, or when they arrive again from a new link.
  if (!visit || now - visit.at > SESSION_GAP || (utm[0] && utm[0] !== visit.utm[0])) {
    visit = { id: uuid(), source: detectSource(utm[0], ref, navigator.userAgent), referrer: ref, utm, at: now };
  }
  visit.at = now;
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(visit)); } catch { /* ignore */ }
  return visit;
}

function visitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      id = uuid();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return uuid();
  }
}

/** False for admins' own devices, bots and test browsers, and before Supabase is connected. */
function counting() {
  if (!supabase || typeof window === "undefined") return false;
  if (location.pathname.startsWith("/admin")) return false;
  if (navigator.webdriver || BOT_UA.test(navigator.userAgent)) return false;
  try { if (localStorage.getItem(ADMIN_DEVICE_KEY)) return false; } catch { /* ignore */ }
  return true;
}

export function trackView(path: string) {
  if (path.startsWith("/admin") || !counting()) return;
  const visit = currentVisit();
  supabase!
    .rpc("track_view", {
      p_visitor: visitorId(),
      p_session: visit.id,
      p_path: path,
      p_source: visit.source,
      p_referrer: visit.referrer,
      p_utm_source: visit.utm[0],
      p_utm_medium: visit.utm[1],
      p_utm_campaign: visit.utm[2],
      p_device: deviceType(navigator.userAgent, navigator.maxTouchPoints),
    })
    .then(() => {}, () => {});
}

type EventKind = "search" | "search_click" | "category" | "add_to_cart" | "favourite";

/** Searches that look like a phone number or an email address are never sent. */
export function looksPersonal(term: string) {
  return /@/.test(term) || /[0-9][0-9 +-]{6,}/.test(term);
}

const SENT_KEY = "itsmenina:visit-sent";
/** Sends the same search or category only once per visit (typing, then pressing Enter, counts once). */
function once(visitId: string, key: string) {
  try {
    const sent = JSON.parse(sessionStorage.getItem(SENT_KEY) || "{}") as { v?: string; k?: string[] };
    const keys = sent.v === visitId ? sent.k ?? [] : [];
    if (keys.includes(key)) return false;
    sessionStorage.setItem(SENT_KEY, JSON.stringify({ v: visitId, k: [...keys, key].slice(-100) }));
  } catch { /* ignore */ }
  return true;
}

/**
 * Records something a shopper did: a search (with how many products it found), a click on a search result,
 * opening a category, adding to the bag or to favourites. Needs the 15 SQL update; does nothing before it.
 */
export function trackEvent(
  kind: EventKind,
  data: { term?: string; results?: number; productId?: string; category?: string; qty?: number } = {},
) {
  if (!counting()) return;
  const term = data.term?.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 60);
  if (kind === "search" || kind === "search_click") {
    if (!term || term.length < 2 || looksPersonal(term)) return;
  }
  const visit = currentVisit();
  if (kind === "search" && !once(visit.id, `s:${term}`)) return;
  if (kind === "category" && !once(visit.id, `c:${data.category}`)) return;
  supabase!
    .rpc("track_event", {
      p_visitor: visitorId(),
      p_session: visit.id,
      p_kind: kind,
      p_term: term ?? null,
      p_results: data.results ?? null,
      p_product: data.productId ?? null,
      p_category: data.category ?? null,
      p_qty: data.qty ?? null,
    })
    .then(() => {}, () => {});
}

/** Links a just-placed website order to this browser's visits, so admins can see what led to the order. */
export function linkOrderVisit(orderNo: string, phone: string) {
  if (!counting()) return;
  const visit = currentVisit();
  supabase!
    .rpc("link_order_visit", { p_visitor: visitorId(), p_session: visit.id, p_order_no: orderNo, p_phone: phone })
    .then(() => {}, () => {});
}
