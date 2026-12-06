"use client";

import { useEffect, useState } from "react";

/** Splits text into what a reader sees as single letters (keeps Sinhala vowel signs with their letter). */
export function letters(text: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment: (t: string) => Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) return Array.from(new Seg(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  return Array.from(text);
}

/** Groups letters into words (so lines only wrap between words), keeping each letter's position. */
export function words(chars: string[]): [string, number][][] {
  const out: [string, number][][] = [[]];
  chars.forEach((c, k) => {
    if (c === " ") out.push([]);
    else out[out.length - 1].push([c, k]);
  });
  return out;
}

/**
 * Words flow out of the emoji one letter at a time, rest, then slide back in,
 * and the next phrase comes out.
 */
export function FlowingWords({ phrases, className = "" }: { phrases: { emoji: string; text: string }[]; className?: string }) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<"out" | "hold" | "in">("out");
  const [still, setStill] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStill(mq.matches);
  }, []);

  const chars = letters(phrases[i].text);

  useEffect(() => {
    if (still) {
      const t = setTimeout(() => setI((x) => (x + 1) % phrases.length), 3500);
      return () => clearTimeout(t);
    }
    let t: ReturnType<typeof setTimeout>;
    if (phase === "out") {
      if (n < chars.length) t = setTimeout(() => setN(n + 1), 55);
      else t = setTimeout(() => setPhase("hold"), 0);
    } else if (phase === "hold") {
      t = setTimeout(() => setPhase("in"), 2200);
    } else {
      if (n > 0) t = setTimeout(() => setN(n - 1), 22);
      else
        t = setTimeout(() => {
          setI((x) => (x + 1) % phrases.length);
          setPhase("out");
        }, 350);
    }
    return () => clearTimeout(t);
  }, [n, phase, chars.length, phrases.length, still]);

  const shown = still ? chars : chars.slice(0, n);
  return (
    <p className={`flex min-h-[1.3em] items-center ${className}`} aria-live="off">
      <span className={`mr-2 inline-block shrink-0 ${phase === "in" && !still ? "bubble-pulse" : ""}`} aria-hidden="true">
        {phrases[i].emoji}
      </span>
      <span className="sr-only">{phrases[i].text}</span>
      <span aria-hidden="true" className="min-w-0">
        {words(shown).map((w, wi) => (
          <span key={`${i}-w${wi}`}>
            {wi > 0 && " "}
            <span className="inline-block whitespace-nowrap">
              {w.map(([c, k]) => (
                <span key={`${i}-${k}`} className="letter-in">{c}</span>
              ))}
            </span>
          </span>
        ))}
        {!still && <span className="ml-0.5 inline-block h-[0.9em] w-[3px] translate-y-[0.1em] animate-pulse rounded-full bg-honey align-baseline" />}
      </span>
    </p>
  );
}
