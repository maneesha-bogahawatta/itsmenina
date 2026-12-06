"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

/* Google's own sign-in button (Google Identity Services).
   The sign-in happens on this site, so Google's screen shows the shop's address,
   not the database address. The result is handed to Supabase with signInWithIdToken. */

type GoogleId = {
  initialize: (o: Record<string, unknown>) => void;
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
};
declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

const SRC = "https://accounts.google.com/gsi/client";
let loading: Promise<void> | null = null;
function loadScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { loading = null; reject(new Error("Could not load Google sign-in")); };
    document.head.appendChild(s);
  });
  return loading;
}

async function makeNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const raw = btoa(String.fromCharCode(...bytes)).replace(/[^a-zA-Z0-9]/g, "");
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}

export function GoogleSignIn({ clientId, onDone, onError }: { clientId: string; onDone: () => void; onError: (msg: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadScript();
        const nonce = await makeNonce();
        if (cancelled || !box.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          nonce: nonce.hashed,
          ux_mode: "popup",
          use_fedcm_for_button: true,
          callback: async ({ credential }: { credential: string }) => {
            const { error } = await supabase!.auth.signInWithIdToken({ provider: "google", token: credential, nonce: nonce.raw });
            if (error) onError(error.message);
            else onDone();
          },
        });
        const width = Math.min(400, Math.max(240, box.current.clientWidth || 320));
        window.google.accounts.id.renderButton(box.current, { type: "standard", theme: "outline", size: "large", text: "continue_with", shape: "rectangular", logo_alignment: "center", width });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; };
  }, [clientId, onDone, onError]);

  if (failed) return <p className="rounded-xl bg-[#fbeeec] p-3 text-center text-sm text-[#a6483f]">Google sign-in couldn&apos;t load. Please use email, or try again later.</p>;
  return <div ref={box} className="flex min-h-11 w-full justify-center [&_iframe]:!mx-auto" />;
}
