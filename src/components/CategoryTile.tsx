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

type PhotoProps = {
  href: string;
  name: string;
  imageUrl?: string | null;
  count?: number;
  /** the big first tile: taller, with a "Shop now" line */
  lead?: boolean;
  tint?: string;
  /** no products yet: shows a "coming soon" tape instead of a count */
  soon?: boolean;
  className?: string;
};

/**
 * Women's category tile: a real product photo with the name laid over the bottom.
 * Uses the same hover / press / loading feedback as the round tiles (cat-tile classes).
 */
export function PhotoCategoryTile({ href, name, imageUrl, count, lead, tint = "bg-paper", soon, className = "" }: PhotoProps) {
  return (
    <Link
      href={href}
      aria-label={soon ? `${name}, coming soon` : count ? `${name}, ${count} ${count === 1 ? "item" : "items"}` : name}
      className={`cat-tile cat-photo group block h-full rounded-2xl outline-none [-webkit-tap-highlight-color:transparent] ${className}`}
    >
      <PhotoBody name={name} imageUrl={imageUrl} count={count} lead={lead} tint={tint} soon={soon} />
    </Link>
  );
}

function PhotoBody({ name, imageUrl, count, lead, tint, soon }: Omit<PhotoProps, "href" | "className">) {
  const { pending } = useLinkStatus();
  return (
    <div data-pending={pending || undefined} className="cat-tile-inner h-full">
      <div className={`cat-tile-card relative h-full min-h-[150px] overflow-hidden rounded-2xl ${imageUrl ? "bg-paper" : tint}`}>
        {imageUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="" loading="lazy" decoding="async" className="cat-tile-media absolute inset-0 h-full w-full object-cover object-top" />
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-bark/75 via-bark/25 to-transparent" />
          </>
        ) : (
          <span aria-hidden className="cat-tile-media absolute -right-4 -top-4 font-serif text-[9rem] leading-none text-bark/[0.06] sm:text-[11rem]">
            {name.charAt(0)}
          </span>
        )}
        <div className={`absolute inset-x-0 bottom-0 p-4 sm:p-5 ${imageUrl ? "text-white" : "text-bark"}`}>
          <h3 className={`cat-tile-name font-serif leading-tight ${lead ? "text-[1.5rem] sm:text-[2rem]" : "text-[1.05rem] sm:text-[1.3rem]"} ${imageUrl ? "!text-white" : ""}`}>
            {name}
          </h3>
          <span aria-hidden className="cat-tile-bar mt-1.5 block h-[3px] rounded-full bg-honey" />
          <span className={`mt-1 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide sm:text-[13px] ${imageUrl ? "text-white/85" : "text-moss/60"}`}>
            {soon ? "Coming soon · peek →" : lead ? "Shop now →" : count ? `${count} ${count === 1 ? "item" : "items"}` : "Explore →"}
          </span>
        </div>
        {soon && (
          <span aria-hidden className="soon-tape absolute -right-10 top-5 rotate-[35deg] px-10 py-1 shadow-md sm:-right-9 sm:top-6">
            <span className="block bg-honey px-2 text-[10px] font-black uppercase tracking-[0.2em] text-bark sm:text-[11px]">Soon</span>
          </span>
        )}
      </div>
    </div>
  );
}
