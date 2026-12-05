"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { FloatingSeeds } from "@/components/Dandelion";
import { TikTokIcon } from "@/components/Icons";

export default function StoryPage() {
  const { settings } = useStore();
  return (
    <>
      <section className="relative isolate overflow-hidden bg-bark">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/hero-dandelion.jpg" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-70" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent to-bark/80" />
        <FloatingSeeds />
        <div className="mx-auto flex min-h-[55vh] max-w-3xl flex-col items-center justify-end px-6 pb-14 text-center">
          <p className="text-xs uppercase tracking-[0.35em] text-honey">Our story</p>
          <h1 className="mt-3 font-serif text-5xl text-cream sm:text-6xl">Hello, it&apos;s me, Nina</h1>
        </div>
      </section>
      <article className="mx-auto max-w-2xl px-6 pt-14 text-lg leading-relaxed text-moss/85">
        <p className="whitespace-pre-line first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-6xl first-letter:leading-none first-letter:text-gold">
          {settings.about_text}
        </p>
        <p className="mt-6">
          A dandelion is a wish waiting to happen. Every piece in this shop is chosen to feel the same way: soft, hopeful and a little bit magical. Thank you for being part of Nina&apos;s world.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          {settings.tiktok_url && (
            <a href={settings.tiktok_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-moss px-6 py-3 text-sm font-semibold text-cream hover:bg-bark">
              <TikTokIcon className="h-4 w-4" /> Follow the stories
            </a>
          )}
          <Link href="/shop" className="rounded-full px-6 py-3 text-sm font-semibold text-moss ring-1 ring-moss/30 hover:bg-white">Visit the shop</Link>
        </div>
      </article>
    </>
  );
}
