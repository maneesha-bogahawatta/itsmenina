/**
 * A drawn gift box that fills up as things are added. Used on the homepage and in the builder.
 * Pure CSS/SVG, so it is sharp on every screen and costs nothing to load.
 */
export type ArtItem = { key: string; image?: string | null; emoji: string; label?: string };

export function Bow({ colour, className = "" }: { colour: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 70" className={className} aria-hidden="true">
      <path d="M60 38 C40 6 8 4 10 26 C12 44 40 44 60 38Z" fill={colour} />
      <path d="M60 38 C80 6 112 4 110 26 C108 44 80 44 60 38Z" fill={colour} />
      <path d="M60 38 C44 24 26 20 24 28 C30 34 44 38 60 38Z" fill="#000" opacity=".12" />
      <path d="M60 38 C76 24 94 20 96 28 C90 34 76 38 60 38Z" fill="#000" opacity=".12" />
      <path d="M56 40 L40 68 L50 64 L54 70 L60 42Z" fill={colour} />
      <path d="M64 40 L80 68 L70 64 L66 70 L60 42Z" fill={colour} />
      <ellipse cx="60" cy="38" rx="10" ry="9" fill={colour} />
      <ellipse cx="57" cy="35" rx="4" ry="3" fill="#fff" opacity=".35" />
    </svg>
  );
}

export function GiftBoxArt({
  colour = "#f6c6d2",
  ribbon = "#b8325a",
  items = [],
  closed = false,
  className = "",
  max = 6,
}: {
  colour?: string;
  ribbon?: string;
  items?: ArtItem[];
  closed?: boolean;
  className?: string;
  max?: number;
}) {
  const shown = closed ? [] : items.slice(0, max);
  const n = shown.length;
  return (
    <div className={`@container relative mx-auto aspect-[1/1] w-full select-none ${className}`} aria-hidden="true">
      {/* soft glow */}
      <div className="absolute inset-x-[8%] bottom-[4%] h-[10%] rounded-[50%] bg-black/15 blur-md" />

      {/* lid */}
      <div
        className={`absolute left-[14%] right-[14%] z-30 transition-all duration-700 ease-[cubic-bezier(.3,1.4,.5,1)] ${closed ? "top-[39.5%] rotate-0" : "top-[4%] -rotate-[9deg] gift-lid"}`}
      >
        <div className="relative rounded-[10px] shadow-[0_10px_18px_-10px_rgba(0,0,0,.45)]" style={{ background: `linear-gradient(180deg, ${colour}, ${shade(colour, -10)})`, aspectRatio: "72 / 12" }}>
          <div className="absolute inset-y-0 left-1/2 w-[12%] -translate-x-1/2" style={{ background: ribbon }} />
          <div className="absolute inset-x-0 bottom-0 h-[22%] rounded-b-[10px] bg-black/10" />
        </div>
        <Bow colour={ribbon} className="absolute -top-[110%] left-1/2 w-[38%] -translate-x-1/2 drop-shadow" />
      </div>

      {/* inside back wall */}
      <div className="absolute left-[17%] right-[17%] top-[45%] z-0 h-[8%] rounded-t-md" style={{ background: shade(colour, -28) }} />

      {/* items peeking out */}
      <div className="absolute inset-x-[19%] top-[30%] z-10 h-[30%]">
        {shown.map((it, i) => {
          const spread = n <= 1 ? 0 : (i / (n - 1) - 0.5) * 2; // -1 .. 1
          const left = 50 + spread * 34;
          const rot = spread * 16;
          const lift = Math.abs(spread) * 12;
          return (
            <div
              key={it.key}
              className="gift-pop absolute aspect-square w-[38%] -translate-x-1/2 overflow-hidden rounded-2xl bg-white shadow-md ring-2 ring-white"
              style={{ left: `${left}%`, top: `${lift}%`, transform: `translateX(-50%) rotate(${rot}deg)`, zIndex: 10 - Math.round(Math.abs(spread) * 5) }}
              title={it.label}
            >
              {it.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="grid h-full w-full place-items-center bg-gradient-to-br from-[#fff7f9] to-[#fde8ee] text-[clamp(18px,7cqw,44px)] leading-none">{it.emoji}</span>
              )}
            </div>
          );
        })}
      </div>

      {/* front face */}
      <div
        className="absolute bottom-[8%] left-[16%] right-[16%] top-[50%] z-20 overflow-hidden rounded-b-[14px] rounded-t-[4px] shadow-[inset_0_-12px_24px_-12px_rgba(0,0,0,.25)]"
        style={{ background: `linear-gradient(160deg, ${shade(colour, 8)}, ${colour} 45%, ${shade(colour, -12)})` }}
      >
        <div className="absolute inset-y-0 left-1/2 w-[12%] -translate-x-1/2" style={{ background: ribbon }} />
        <div className="absolute inset-x-0 top-0 h-[10%] bg-black/10" />
      </div>
    </div>
  );
}

/** Lightens (+) or darkens (−) a hex colour by a percentage. */
function shade(hex: string, pct: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (pct / 100) * (pct > 0 ? 255 - c : c))));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
