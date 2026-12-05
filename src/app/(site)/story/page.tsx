"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { Sparkle } from "@/components/Sparkle";
import { TikTokIcon } from "@/components/Icons";

export default function StoryPage() {
  const { settings } = useStore();
  return (
    <>
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-gold via-[#ff74a6] to-olive">
        <Sparkle className="floaty absolute left-[10%] top-10 h-14 w-14 text-honey" />
        <Sparkle className="absolute bottom-10 right-[12%] h-12 w-12 text-white/50" />
        <div className="mx-auto flex min-h-[42vh] max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.3em] text-honey">Our story</p>
          <h1 className="mt-3 font-serif text-5xl text-white sm:text-7xl">Hey, it&apos;s me, Nina! 👋</h1>
        </div>
      </section>
      <article className="mx-auto max-w-2xl px-6 pt-14 text-lg leading-relaxed text-moss/85">
        <p className="whitespace-pre-line first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-6xl first-letter:leading-none first-letter:text-gold first-letter:font-serif">
          {settings.about_text}
        </p>
        <p className="mt-6">
          Every piece in this shop is picked to make you smile: cute, comfy, fun to wear and easy on your pocket. Thank you for being part of Nina&apos;s world 💖
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          {settings.tiktok_url && (
            <a href={settings.tiktok_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-semibold text-cream hover:bg-[#e8286b]">
              <TikTokIcon className="h-4 w-4" /> Follow the stories
            </a>
          )}
          <Link href="/shop" className="rounded-full px-6 py-3 text-sm font-semibold text-moss ring-1 ring-moss/30 hover:bg-white">Visit the shop</Link>
        </div>
      </article>
    </>
  );
}
