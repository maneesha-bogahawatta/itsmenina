"use client";

import { useEffect, useState } from "react";

/** Bottom sheet on phones, centred dialog / side drawer on bigger screens. */
export function Sheet({
  open,
  onClose,
  title,
  side = "center",
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  side?: "center" | "right" | "left";
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShown(false);
      return;
    }
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const panel =
    side === "right"
      ? `right-0 top-0 h-full w-full max-w-md ${shown ? "translate-x-0" : "translate-x-full"}`
      : side === "left"
        ? `left-0 top-0 h-full w-[86%] max-w-sm ${shown ? "translate-x-0" : "-translate-x-full"}`
        : `inset-x-0 bottom-0 max-h-[92vh] rounded-t-[2rem] sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:rounded-[2rem] ${shown ? "translate-y-0 sm:-translate-y-1/2 sm:opacity-100" : "translate-y-full sm:-translate-y-[45%] sm:opacity-0"}`;

  return (
    <div className={`fixed inset-0 z-[60] transition-[visibility] duration-300 ${open ? "visible" : "pointer-events-none invisible"}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-bark/45 backdrop-blur-[2px] transition-opacity duration-300 ${shown ? "opacity-100" : "opacity-0"}`} onClick={onClose} />
      <div role="dialog" aria-modal="true" className={`absolute flex flex-col bg-cream shadow-2xl transition-all duration-300 ease-out ${panel}`}>
        {title !== undefined && (
          <div className="flex items-center justify-between gap-3 border-b border-linen px-5 py-4">
            <div className="font-serif text-2xl text-bark">{title}</div>
            <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full text-moss hover:bg-paper" aria-label="Close">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-linen bg-cream px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}
