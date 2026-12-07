"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { plainWhatsappLink } from "@/lib/format";
import { agreedVersion } from "./PrivacyNotice";
import { WhatsAppIcon } from "./Icons";

const TIP_KEY = "itsmenina:wa-tip"; // how many times the bubble has popped up this visit
const TIP_MAX = 2; // pop up at most twice per visit, so it helps without nagging
const TIP_SHOW_MS = 7000;
const TIP_AGAIN_MS = 45000;

/**
 * Floating WhatsApp button.
 * Attention cues: soft ripple rings and an occasional shine (pure CSS), plus a small
 * "Need help?" bubble with a little wiggle a few seconds in or after a scroll.
 * Everything is calm on checkout and switched off for people who prefer reduced motion.
 */
export function WhatsAppFloat() {
  const { settings } = useStore();
  const pathname = usePathname();
  const onCheckout = pathname.startsWith("/checkout");
  const hideOnPhone = pathname.startsWith("/product/") || onCheckout;
  const [tip, setTip] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (onCheckout) return;
    let count = 0;
    try {
      count = Number(sessionStorage.getItem(TIP_KEY) || 0);
    } catch {
      /* ignore */
    }
    if (count >= TIP_MAX) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let armed = false;
    const pop = () => {
      if (count >= TIP_MAX) return;
      // wait until the privacy notice at the bottom has been answered
      if (agreedVersion() !== (settings.privacy_version || "1.0")) return;
      count += 1;
      try {
        sessionStorage.setItem(TIP_KEY, String(count));
      } catch {
        /* ignore */
      }
      setTip(true);
      setNudge(true);
      timers.push(setTimeout(() => setNudge(false), 1200));
      timers.push(setTimeout(() => setTip(false), TIP_SHOW_MS));
      if (count < TIP_MAX) timers.push(setTimeout(pop, TIP_AGAIN_MS));
    };
    const arm = () => {
      if (armed) return;
      armed = true;
      window.removeEventListener("scroll", onScroll);
      pop();
    };
    const onScroll = () => {
      if (window.scrollY > 600) arm();
    };
    timers.push(setTimeout(arm, 6500));
    window.addEventListener("scroll", onScroll, { passive: true });
    const onPrivacy = () => {
      armed = false;
      timers.push(setTimeout(arm, 2500));
    };
    window.addEventListener("itsmenina:privacy", onPrivacy);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("itsmenina:privacy", onPrivacy);
    };
  }, [onCheckout, settings.privacy_version]);

  const stop = () => {
    setTip(false);
    setDone(true);
    try {
      sessionStorage.setItem(TIP_KEY, String(TIP_MAX));
    } catch {
      /* ignore */
    }
  };

  const showTip = tip && !done && !onCheckout;

  return (
    <div className={`fixed bottom-5 right-4 z-30 ${hideOnPhone ? "hidden md:block" : "block"}`}>
      <a
        href={plainWhatsappLink(settings, `Hi ${settings.store_name}! I have a question.`)}
        target="_blank"
        rel="noreferrer"
        onClick={stop}
        aria-label="Chat with us on WhatsApp"
        className="group relative block h-14 w-14 text-[#25D366]"
      >
        {/* ripple rings, staying behind the button */}
        {!onCheckout && (
          <>
            <span aria-hidden="true" className="fab-ring" style={{ "--d": "0s" } as React.CSSProperties} />
            <span aria-hidden="true" className="fab-ring" style={{ "--d": ".45s" } as React.CSSProperties} />
          </>
        )}
        <span
          className={`fab-shine relative grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,0.8)] ring-4 ring-white transition-[scale,box-shadow] duration-200 group-hover:scale-110 group-hover:shadow-[0_14px_34px_-8px_rgba(37,211,102,0.95)] group-active:scale-95 ${nudge ? "fab-nudge" : ""}`}
          style={{ "--sd": "3.5s" } as React.CSSProperties}
        >
          <WhatsAppIcon className="relative z-[2] h-7 w-7" />
        </span>

        {/* speech bubble above the button: pops up on its own, and on hover for mouse users */}
        <span
          aria-hidden="true"
          className={`absolute bottom-full right-0 mb-3 w-max max-w-[220px] rounded-2xl rounded-br-md bg-white px-3.5 py-2.5 text-left shadow-[0_12px_32px_-10px_rgba(17,21,34,0.45)] ring-1 ring-black/5 ${showTip ? "fab-tip block" : "hidden"} ${onCheckout ? "" : "[@media(hover:hover)]:group-hover:block"}`}
        >
          <span className="block text-[14px] font-bold leading-tight text-bark">
            Need help? <span className={showTip ? "fab-wave" : "inline-block"}>👋</span>
          </span>
          <span className="mt-0.5 block text-[12.5px] leading-snug text-moss/70">Chat with us on WhatsApp</span>
          <span className="absolute -bottom-1.5 right-5 h-3 w-3 rotate-45 bg-white ring-1 ring-black/5 [clip-path:polygon(100%_0,100%_100%,0_100%)]" />
        </span>
      </a>
      {showTip && (
        <button
          onClick={stop}
          aria-label="Hide the WhatsApp tip"
          className="fab-tip absolute -top-[4.6rem] right-[-6px] z-10 grid h-5 w-5 place-items-center rounded-full bg-white text-[10px] text-moss/60 shadow ring-1 ring-linen hover:text-moss"
        >
          ✕
        </button>
      )}
    </div>
  );
}
