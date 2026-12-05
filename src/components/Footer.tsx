"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { plainWhatsappLink } from "@/lib/format";
import { DandelionMark, FloatingSeeds } from "./Dandelion";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "./Icons";
import { NewsletterForm } from "./NewsletterForm";

export function Footer() {
  const { settings, categories } = useStore();
  return (
    <footer className="relative mt-24 overflow-hidden bg-moss text-cream">
      <FloatingSeeds className="text-cream/25" />
      <div className="relative mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <DandelionMark className="h-10 w-10 text-honey" />
            <span className="font-serif text-3xl font-semibold">{settings.store_name}</span>
          </div>
          <p className="mt-3 max-w-sm text-sm text-cream/70">
            Join the meadow for new drops, gentle stories and little surprises.
          </p>
          <div className="mt-5">
            <NewsletterForm dark />
          </div>
        </div>
        <div>
          <h4 className="font-serif text-xl text-honey">Shop</h4>
          <ul className="mt-3 space-y-2 text-sm text-cream/80">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/shop?category=${c.slug}`} className="hover:text-honey">{c.name}</Link>
              </li>
            ))}
            <li><Link href="/collabs" className="hover:text-honey">Brand collabs</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-serif text-xl text-honey">Say hello</h4>
          <ul className="mt-3 space-y-2 text-sm text-cream/80">
            <li><Link href="/story" className="hover:text-honey">Nina&apos;s story</Link></li>
            <li><Link href="/contact" className="hover:text-honey">Contact us</Link></li>
            <li><Link href="/how-to-order" className="hover:text-honey">How to order</Link></li>
          </ul>
          <div className="mt-5 flex gap-3">
            <a href={plainWhatsappLink(settings, `Hi ${settings.store_name}! 🌼`)} target="_blank" rel="noreferrer" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="WhatsApp"><WhatsAppIcon /></a>
            {settings.tiktok_url && <a href={settings.tiktok_url} target="_blank" rel="noreferrer" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="TikTok"><TikTokIcon /></a>}
            {settings.instagram_url && <a href={settings.instagram_url} target="_blank" rel="noreferrer" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Instagram"><InstagramIcon /></a>}
          </div>
        </div>
      </div>
      <div className="relative border-t border-white/10 py-5 text-center text-xs text-cream/50">
        © {settings.store_name} · made softly, with wishes
      </div>
    </footer>
  );
}

export function WhatsAppFloat() {
  const { settings } = useStore();
  return (
    <a
      href={plainWhatsappLink(settings, `Hi ${settings.store_name}! 🌼 I have a question.`)}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-30 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-110"
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
