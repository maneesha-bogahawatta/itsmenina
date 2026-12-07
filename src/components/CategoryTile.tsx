"use client";

import Link, { useLinkStatus } from "next/link";

type Props = {
  href: string;
  name: string;
  bg: string;
  emoji: string;
  imageUrl?: string | null;
  count?: number;
  className?: string;
};

/**
 * Home page "Shop by category" tile.
 * Hover (mouse only): the card lifts, the picture zooms a little and a yellow bar grows under the centred name.
 * Press / tap: the card sinks slightly so the touch is felt.
 * While the category page loads: the card keeps a yellow outline and the bar fills, so the shopper sees their tap was taken.
 */
export function CategoryTile({ href, name, bg, emoji, imageUrl, count, className = "" }: Props) {
  return (
    <Link
      href={href}
      aria-label={count ? `${name}, ${count} ${count === 1 ? "item" : "items"}` : name}
      className={`cat-tile group block rounded-2xl outline-none [-webkit-tap-highlight-color:transparent] ${className}`}
    >
      <TileBody name={name} bg={bg} emoji={emoji} imageUrl={imageUrl} count={count} />
    </Link>
  );
}

function TileBody({ name, bg, emoji, imageUrl, count }: Omit<Props, "href" | "className">) {
  const { pending } = useLinkStatus();
  return (
    <div data-pending={pending || undefined} className="cat-tile-inner">
      <div
        className={`cat-tile-card relative grid aspect-square place-items-center overflow-hidden rounded-2xl ${bg}`}
      >
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" loading="lazy" decoding="async" className="cat-tile-media absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span aria-hidden className="cat-tile-media text-[5.5rem] leading-none sm:text-8xl">{emoji}</span>
        )}
      </div>
      <div className="mt-3.5 flex flex-col items-center px-1 text-center">
        <h3 className="cat-tile-name text-[13px] font-semibold uppercase leading-snug tracking-[0.06em] text-bark sm:text-[15px]">
          {name}
        </h3>
        <span aria-hidden className="cat-tile-bar mt-1.5 block h-[3px] rounded-full bg-honey" />
        {count ? (
          <span aria-hidden className="mt-1 text-[11px] font-medium tracking-wide text-moss/50 sm:text-xs">
            {count} {count === 1 ? "item" : "items"}
          </span>
        ) : null}
      </div>
    </div>
  );
}
