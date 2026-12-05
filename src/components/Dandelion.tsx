/* Hand-drawn style dandelion seed-head, used as the logo mark and decorations. */
/* eslint-disable @next/next/no-img-element */
export function DandelionMark({ className = "h-8 w-8", stem = true }: { className?: string; stem?: boolean }) {
  return <img src={stem ? "/brand/dandelion.png" : "/brand/dandelion-head.png"} alt="" aria-hidden className={`${className} object-contain`} />;
}

export function Seed({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 40" className={className} aria-hidden="true" fill="none">
      <g stroke="currentColor" strokeLinecap="round" strokeWidth="0.7">
        {[-60, -40, -20, 0, 20, 40, 60].map((a) => {
          const r = ((a - 90) * Math.PI) / 180;
          return <line key={a} x1="12" y1="10" x2={12 + Math.cos(r) * 9} y2={10 + Math.sin(r) * 9} />;
        })}
        <line x1="12" y1="10" x2="12" y2="32" strokeWidth="0.6" />
        <ellipse cx="12" cy="34" rx="1.3" ry="3" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}

// Fixed positions (no randomness, so server and browser render the same thing).
const SEEDS = [
  { left: "6%", dur: "22s", delay: "0s", dx: "160px", size: "h-7 w-7" },
  { left: "18%", dur: "27s", delay: "6s", dx: "90px", size: "h-5 w-5" },
  { left: "33%", dur: "19s", delay: "3s", dx: "200px", size: "h-6 w-6" },
  { left: "47%", dur: "25s", delay: "11s", dx: "120px", size: "h-4 w-4" },
  { left: "61%", dur: "21s", delay: "8s", dx: "140px", size: "h-7 w-7" },
  { left: "74%", dur: "29s", delay: "2s", dx: "60px", size: "h-5 w-5" },
  { left: "86%", dur: "23s", delay: "14s", dx: "-80px", size: "h-6 w-6" },
  { left: "93%", dur: "26s", delay: "5s", dx: "-140px", size: "h-4 w-4" },
];

export function FloatingSeeds({ className = "text-white/70" }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {SEEDS.map((s, i) => (
        <span
          key={i}
          className="seed"
          style={{ left: s.left, ["--dur" as string]: s.dur, ["--delay" as string]: s.delay, ["--dx" as string]: s.dx }}
        >
          <Seed className={s.size} />
        </span>
      ))}
    </div>
  );
}

/** The itsmenina logo: a dandelion badge + clean wordmark. */
export function Logo({ name = "itsmenina", size = "md", light = false }: { name?: string; size?: "sm" | "md" | "lg"; light?: boolean }) {
  const mark = { sm: "h-11", md: "h-[56px] sm:h-[64px]", lg: "h-20" }[size];
  const text = { sm: "text-[1.25rem]", md: "text-[1.3rem] sm:text-[1.75rem]", lg: "text-[2rem]" }[size];
  const base = light ? "text-white" : "text-gold";
  // Split "itsmenina" into its · me · nina so each word reads on its own.
  const lower = name.toLowerCase().replace(/\s+/g, "");
  const parts = lower === "itsmenina" ? ["its", "me", "nina"] : null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={name}>
      <img src="/brand/dandelion.png" alt="" aria-hidden className={`${mark} -my-1 w-auto shrink-0 object-contain`} />
      <span className={`font-brand ${text} leading-none tracking-[0.06em] uppercase whitespace-nowrap [-webkit-text-stroke:0.35px_currentColor] ${base}`} aria-hidden="true">
        {parts ? (
          <>
            <span>{parts[0]}</span>
            <span className={`ml-[0.28em] ${light ? "text-honey" : "text-[#a8742c]"}`}>{parts[1]}</span>
            <span className="ml-[0.28em]">{parts[2]}</span>
          </>
        ) : (
          name
        )}
      </span>
    </span>
  );
}
