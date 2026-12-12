"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackView } from "@/lib/analytics";

/** Counts one anonymous page view each time the shopper opens a page. */
export function VisitTracker() {
  const pathname = usePathname();
  const last = useRef<{ path: string; at: number } | null>(null);

  useEffect(() => {
    if (!pathname) return;
    const now = Date.now();
    // Skip the duplicate run React makes in development and quick double navigations.
    if (last.current && last.current.path === pathname && now - last.current.at < 2000) return;
    last.current = { path: pathname, at: now };
    trackView(pathname);
  }, [pathname]);

  return null;
}
