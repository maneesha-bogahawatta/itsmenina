/* Hand-drawn style dandelion seed-head, used as the logo mark and decorations. */
export function DandelionMark({ className = "h-8 w-8", stem = true }: { className?: string; stem?: boolean }) {
  const rays = Array.from({ length: 28 }, (_, i) => (i * 360) / 28);
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none">
      <g stroke="currentColor" strokeLinecap="round">
        {rays.map((a) => {
          const r = (a * Math.PI) / 180;
          const x = 32 + Math.cos(r) * 17;
          const y = 26 + Math.sin(r) * 17;
          return (
            <g key={a}>
              <line x1="32" y1="26" x2={x} y2={y} strokeWidth="0.8" opacity="0.7" />
              <circle cx={x} cy={y} r="1.6" strokeWidth="0.7" />
            </g>
          );
        })}
        <circle cx="32" cy="26" r="2.4" fill="currentColor" stroke="none" />
        {stem && <path d="M32 28 C 31 40, 34 50, 31 62" strokeWidth="1.3" />}
      </g>
    </svg>
  );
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

/** The itsmenina logo: a sunny dandelion badge + playful wordmark. */
export function Logo({ name = "itsmenina", size = "md", light = false }: { name?: string; size?: "sm" | "md" | "lg"; light?: boolean }) {
  const badge = { sm: "h-8 w-8", md: "h-10 w-10", lg: "h-12 w-12" }[size];
  const text = { sm: "text-xl", md: "text-[1.6rem]", lg: "text-3xl" }[size];
  const split = name.toLowerCase().endsWith("nina") ? [name.slice(0, -4), name.slice(-4)] : [name, ""];
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`grid ${badge} shrink-0 place-items-center rounded-full bg-gradient-to-br from-honey to-[#ffb020] shadow-[0_6px_16px_-6px_rgba(255,176,32,0.8)]`}>
        <DandelionMark className="h-[78%] w-[78%] text-white" />
      </span>
      <span className={`font-serif ${text} font-extrabold leading-none tracking-tight ${light ? "text-white" : "text-bark"}`}>
        {split[0]}
        <span className="text-gold">{split[1]}</span>
      </span>
    </span>
  );
}
