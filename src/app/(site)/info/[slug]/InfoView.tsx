"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { plainWhatsappLink } from "@/lib/format";
import { Markdown } from "@/components/Markdown";
import { Sparkle } from "@/components/Sparkle";

export function InfoView() {
  const { slug } = useParams<{ slug: string }>();
  const { pages, settings } = useStore();
  const page = pages.find((p) => p.slug === slug);
  if (!page)
    return (
      <div className="py-24 text-center">
        <p className="font-serif text-3xl text-moss">This page has floated away.</p>
        <Link href="/" className="mt-4 inline-block font-semibold text-gold">Back home →</Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-2xl px-6 pt-14">
      <Sparkle className="h-12 w-12 text-olive" />
      <h1 className="mt-2 font-serif text-5xl text-bark">{page.title}</h1>
      <div className="mt-8 text-[15px]"><Markdown text={page.body} /></div>
      <div className="mt-12 rounded-3xl bg-paper p-6">
        <p className="font-serif text-xl text-bark">Still wondering about something?</p>
        <a href={plainWhatsappLink(settings, `Hi ${settings.store_name}! I have a question.`)} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-gold">Ask us on WhatsApp →</a>
      </div>
      <nav className="mt-10 flex flex-wrap gap-2">
        {pages.filter((p) => p.slug !== slug && !p.slug.startsWith("size-guide-")).map((p) => (
          <Link key={p.slug} href={`/info/${p.slug}`} className="rounded-full bg-white px-4 py-2 text-sm text-moss ring-1 ring-linen hover:ring-gold">{p.title}</Link>
        ))}
      </nav>
    </div>
  );
}
