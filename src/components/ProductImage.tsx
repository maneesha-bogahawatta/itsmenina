import { Sparkle } from "./Sparkle";

const TINTS = [
  "from-[#ffe3ee] to-[#ffc2d8] text-gold",
  "from-[#fff4c7] to-[#ffe08a] text-[#f0a400]",
  "from-[#dcf7ef] to-[#a9ead9] text-mint",
  "from-[#ece5ff] to-[#d3c6ff] text-olive",
  "from-[#e1f0ff] to-[#b9dcff] text-sky",
  "from-[#ffe8dc] to-[#ffc9ab] text-peach",
];

export function ProductImage({ src, alt, seed = "", className = "" }: { src?: string | null; alt: string; seed?: string; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading="lazy" className={`h-full w-full object-cover ${className}`} />;
  }
  const tint = TINTS[[...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];
  return (
    <div className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${tint} ${className}`}>
      <Sparkle className="h-14 w-14 opacity-80" />
      <span className="mt-2 px-4 text-center font-serif text-sm text-bark/60">{alt}</span>
    </div>
  );
}
