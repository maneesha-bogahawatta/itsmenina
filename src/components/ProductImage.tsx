import { DandelionMark } from "./Dandelion";

const TINTS = [
  "from-[#efe4c8] to-[#d9c48f]",
  "from-[#e9e3cf] to-[#b9b98a]",
  "from-[#f3e6da] to-[#e2c6ad]",
  "from-[#ede8d6] to-[#c8c19a]",
];

export function ProductImage({
  src,
  alt,
  seed = "",
  className = "",
}: {
  src?: string | null;
  alt: string;
  seed?: string;
  className?: string;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading="lazy" className={`h-full w-full object-cover ${className}`} />;
  }
  const tint = TINTS[[...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];
  return (
    <div className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${tint} text-moss/60 ${className}`}>
      <DandelionMark className="h-20 w-20 sway" />
      <span className="mt-2 px-4 text-center font-serif text-sm italic text-moss/70">{alt}</span>
    </div>
  );
}
