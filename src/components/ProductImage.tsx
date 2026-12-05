import { Sparkle } from "./Sparkle";

const TINTS = [
  "from-[#f3f4f6] to-[#e5e7eb]",
  "from-[#f6f1e7] to-[#ece3d2]",
  "from-[#eef2f8] to-[#dde5f1]",
  "from-[#f1f5f1] to-[#e1e9e1]",
];

export function ProductImage({ src, alt, seed = "", className = "" }: { src?: string | null; alt: string; seed?: string; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading="lazy" className={`h-full w-full object-cover ${className}`} />;
  }
  const tint = TINTS[[...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];
  return (
    <div className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${tint} text-moss/25 ${className}`}>
      <Sparkle className="h-16 w-16" />
      <span className="mt-3 px-4 text-center text-sm font-medium text-moss/45">{alt}</span>
    </div>
  );
}
