"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { agreedVersion } from "./PrivacyNotice";
import { letters, words } from "./FlowingWords";

/** Short lines that flow out of the button. "අදහස්" comes back between each one. */
const LINES = [
  "Can't find it? Ask us 👗",
  "අදහස්",
  "Got an idea? Tell us 💡",
  "අදහස්",
  "We'll find it for you 🔍",
  "අදහස්",
  "ඔබේ අදහස් කියන්න 💭",
  "අදහස්",
];

export const SUGGEST_SEEN_KEY = "itsmenina:suggest-seen";
const QUIET_KEY = "itsmenina:suggest-quiet";

function BubbleIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 7.5A3.5 3.5 0 0 1 9.5 4h13A3.5 3.5 0 0 1 26 7.5v9a3.5 3.5 0 0 1-3.5 3.5H15l-5.6 4.6c-.7.5-1.4.1-1.4-.7V20h-.5A3.5 3.5 0 0 1 4 16.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 7.6l1.05 2.35 2.35 1.05-2.35 1.05L16 14.4l-1.05-2.35L12.6 11l2.35-1.05z"
        fill="currentColor"
      />
    </svg>
  );
}

export function SuggestFloat() {
  const pathname = usePathname();
  const { settings } = useStore();
  const [show, setShow] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [seen, setSeen] = useState(true);
  const [still, setStill] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<"wait" | "out" | "hold" | "in" | "rest">(
    "wait",
  );

  const hidden =
    pathname.startsWith("/suggestions") || pathname.startsWith("/checkout");
  const hideOnPhone = pathname.startsWith("/product/");

  // Appear after a short scroll or a few seconds, once the privacy notice is answered.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      setSeen(!!localStorage.getItem(SUGGEST_SEEN_KEY));
      setQuiet(!!sessionStorage.getItem(QUIET_KEY));
    } catch {
      /* ignore */
    }
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    /* eslint-enable react-hooks/set-state-in-effect */
    const ok = () => agreedVersion() === (settings.privacy_version || "1.0");
    let t: ReturnType<typeof setTimeout> | undefined;
    const reveal = () => {
      if (ok()) setShow(true);
    };
    const onScroll = () => {
      if (window.scrollY > 350) reveal();
    };
    const arm = () => {
      if (ok() && !t) t = setTimeout(reveal, 4000);
    };
    arm();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("itsmenina:privacy", arm);
    return () => {
      if (t) clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("itsmenina:privacy", arm);
    };
  }, [settings.privacy_version]);

  // a single friendly wiggle when the button first slides in
  useEffect(() => {
    if (!show || still) return;
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    setNudge(true);
    const t = setTimeout(() => setNudge(false), 1300);
    return () => clearTimeout(t);
  }, [show, still]);

  const chars = letters(LINES[i]);
  const animate = show && !quiet && !still && !hidden;

  // out (letter by letter) → hold → in (back into the icon) → wait → next line
  useEffect(() => {
    if (!animate) return;
    let t: ReturnType<typeof setTimeout>;
    const short = chars.length < 8;
    if (phase === "rest")
      t = setTimeout(() => setPhase("wait"), 12000); // rest between rounds so it never nags
    else if (phase === "wait")
      t = setTimeout(() => setPhase("out"), i === 0 ? 900 : 700);
    else if (phase === "out")
      t =
        n < chars.length
          ? setTimeout(() => setN(n + 1), short ? 110 : 48)
          : setTimeout(() => setPhase("hold"), 0);
    else if (phase === "hold")
      t = setTimeout(() => setPhase("in"), short ? 1600 : 2600);
    else if (n > 0) t = setTimeout(() => setN(n - 1), short ? 70 : 20);
    else
      t = setTimeout(() => {
        const next = (i + 1) % LINES.length;
        setI(next);
        setPhase(next === 0 ? "rest" : "wait");
      }, 250);
    return () => clearTimeout(t);
  }, [animate, phase, n, i, chars.length]);

  const hush = () => {
    setQuiet(true);
    setN(0);
    try {
      sessionStorage.setItem(QUIET_KEY, "1");
    } catch {
      /* ignore */
    }
  };
  const visit = () => {
    try {
      localStorage.setItem(SUGGEST_SEEN_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  if (hidden) return null;
  const shown = still ? letters("අදහස්?") : chars.slice(0, n);
  const pillOpen = show && !quiet && shown.length > 0;

  return (
    <div
      className={`fixed bottom-5 left-4 z-30 ${hideOnPhone ? "hidden md:block" : "block"} transition-all duration-500 ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"}`}
    >
      <Link
        href="/suggestions"
        onClick={visit}
        aria-label="Suggestions: tell us your ideas or ask us to find a dress"
        className="group relative flex items-center"
      >
        {/* the words, flowing out to the right from behind the icon */}
        <span
          aria-hidden="true"
          className={`absolute left-7 top-1/2 flex h-11 -translate-y-1/2 items-center overflow-hidden whitespace-nowrap rounded-full bg-white pl-9 pr-4 text-[14px] font-bold text-bark shadow-[0_10px_30px_-12px_rgba(17,21,34,0.45)] ring-2 ring-honey transition-[opacity,transform] duration-300 sm:text-[15px] ${pillOpen ? "scale-100 opacity-100" : "pointer-events-none scale-75 opacity-0"}`}
          style={{
            maxWidth: "calc(100vw - 9rem)",
            transformOrigin: "left center",
          }}
        >
          <span>{words(shown).map((w, wi) => (
            <span key={`${i}-w${wi}`}>
              {wi > 0 && " "}
              <span className="inline-block">
                {w.map(([c, k]) => (
                  <span key={`${i}-${k}`} className="letter-in">
                    {c}
                  </span>
                ))}
              </span>
            </span>
          ))}</span>
        </span>

        {/* the icon, with soft honey ripples behind it while the words rest */}
        <span className="relative block h-14 w-14 text-honey">
          {show && !pillOpen && !still && (
            <>
              <span aria-hidden="true" className="fab-ring" style={{ "--d": "2.5s" } as React.CSSProperties} />
              <span aria-hidden="true" className="fab-ring" style={{ "--d": "2.95s" } as React.CSSProperties} />
            </>
          )}
          <span
            className={`fab-shine relative grid h-14 w-14 place-items-center rounded-full bg-honey text-bark shadow-[0_10px_30px_-8px_rgba(244,180,0,0.8)] ring-4 ring-white transition-[scale,box-shadow] duration-200 group-hover:scale-110 group-hover:shadow-[0_14px_34px_-8px_rgba(244,180,0,0.95)] group-active:scale-95 ${phase === "in" && n > 0 ? "bubble-pulse" : nudge ? "fab-nudge" : ""}`}
            style={{ "--sd": "0s" } as React.CSSProperties}
          >
            <BubbleIcon className="relative z-[2] h-7 w-7" />
          </span>
          {!seen && (
            <span className="absolute -right-0.5 -top-0.5 z-[3] flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sale opacity-70" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-sale ring-2 ring-white" />
            </span>
          )}
        </span>
      </Link>
      {pillOpen && (
        <button
          onClick={hush}
          aria-label="Stop the moving words"
          className="absolute -left-1.5 -top-1.5 z-10 grid h-5 w-5 place-items-center rounded-full bg-white text-[10px] text-moss/60 shadow ring-1 ring-linen hover:text-moss"
        >
          ✕
        </button>
      )}
    </div>
  );
}
