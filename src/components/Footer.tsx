"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { money, plainWhatsappLink } from "@/lib/format";
import { DandelionMark, FloatingSeeds } from "./Dandelion";
import { CashIcon, ChatIcon, InstagramIcon, MessengerIcon, SwapIcon, TikTokIcon, TruckIcon, WhatsAppIcon } from "./Icons";
import { NewsletterForm } from "./NewsletterForm";

export function PromiseStrip({ compact }: { compact?: boolean }) {
  const { settings } = useStore();
  const items = [
    { icon: <TruckIcon />, t: "Island-wide delivery", d: settings.free_delivery_over ? `Free over ${money(settings.free_delivery_over, settings.currency ?? "Rs.")}` : "2–5 working days" },
    { icon: <CashIcon />, t: "Cash on delivery", d: "Pay when it arrives" },
    { icon: <ChatIcon />, t: "Real people on WhatsApp", d: "We reply with love" },
    { icon: <SwapIcon />, t: "Easy exchange", d: "Within 7 days" },
  ];
  return (
    <div className={`no-scrollbar flex snap-x gap-3 overflow-x-auto lg:grid lg:grid-cols-4 lg:overflow-visible ${compact ? "" : "sm:gap-4"}`}>
      {items.map((i) => (
        <div key={i.t} className="flex min-w-[78%] shrink-0 snap-start items-center gap-3 rounded-2xl bg-white/70 p-3.5 ring-1 ring-linen sm:min-w-[45%] sm:p-4 lg:min-w-0">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-paper text-olive">{i.icon}</span>
          <span>
            <span className="block text-[13px] font-bold leading-tight text-bark">{i.t}</span>
            <span className="block text-[11px] text-moss/60">{i.d}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function Footer() {
  const { settings, categories } = useStore();
  const tops = categories.filter((c) => !c.parent_id);
  return (
    <footer className="relative mt-24 overflow-hidden bg-moss text-cream">
      <FloatingSeeds className="text-cream/20" />
      <div className="relative mx-auto max-w-6xl px-6 pt-16">
        <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr_1fr_1.1fr]">
          <div>
            <div className="flex items-center gap-2">
              <DandelionMark className="h-10 w-10 text-honey" />
              <span className="font-serif text-3xl font-semibold">{settings.store_name}</span>
            </div>
            <p className="mt-3 max-w-sm text-sm text-cream/70">Join the meadow for new drops, gentle stories and little surprises.</p>
            <div className="mt-5"><NewsletterForm dark /></div>
            <div className="mt-6 flex gap-3">
              <Social href={plainWhatsappLink(settings, `Hi ${settings.store_name}! 🌼`)} label="WhatsApp"><WhatsAppIcon /></Social>
              {settings.tiktok_url && <Social href={settings.tiktok_url} label="TikTok"><TikTokIcon /></Social>}
              {settings.instagram_url && <Social href={settings.instagram_url} label="Instagram"><InstagramIcon /></Social>}
              {settings.messenger_url && <Social href={settings.messenger_url} label="Messenger"><MessengerIcon /></Social>}
            </div>
          </div>
          <Col title="Shop">
            {tops.map((c) => <FLink key={c.id} href={`/shop?category=${c.slug}`}>{c.name}</FLink>)}
            <FLink href="/new-arrivals">New arrivals</FLink>
            <FLink href="/offers">Offers</FLink>
            <FLink href="/collabs">Brand collabs</FLink>
          </Col>
          <Col title="Help">
            <FLink href="/track-order">Track my order</FLink>
            <FLink href="/info/size-guide">Size guide</FLink>
            <FLink href="/info/delivery-returns">Delivery & returns</FLink>
            <FLink href="/info/faq">FAQ</FLink>
            <FLink href="/how-to-order">How to order</FLink>
            <FLink href="/favourites">My favourites</FLink>
          </Col>
          <Col title="Say hello">
            <FLink href="/story">Nina&apos;s story</FLink>
            <FLink href="/contact">Contact us</FLink>
            {settings.contact_phone && <li className="text-cream/80"><a href={`tel:${settings.contact_phone}`} className="hover:text-honey">{settings.contact_phone}</a></li>}
            {settings.contact_email && <li className="text-cream/80"><a href={`mailto:${settings.contact_email}`} className="hover:text-honey">{settings.contact_email}</a></li>}
            {settings.address && <li className="whitespace-pre-line text-cream/60">{settings.address}</li>}
            {settings.opening_hours && <li className="pt-1 text-xs text-cream/60">{settings.opening_hours}</li>}
          </Col>
        </div>
      </div>
      <div className="relative mt-14 border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 py-5 text-xs text-cream/50 sm:flex-row">
          <span>© {settings.store_name} · made softly, with wishes</span>
          <span className="flex gap-4">
            <Link href="/info/privacy" className="hover:text-honey">Privacy</Link>
            <Link href="/info/terms" className="hover:text-honey">Terms</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}

function Col({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="font-serif text-xl text-honey">{title}</h4>
      <ul className="mt-3 space-y-2 text-sm">{children}</ul>
    </div>
  );
}
function FLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <li><Link href={href} className="text-cream/80 hover:text-honey">{children}</Link></li>;
}
function Social({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer" aria-label={label} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition hover:bg-white/20">{children}</a>;
}

export function WhatsAppFloat() {
  const { settings } = useStore();
  const pathname = usePathname();
  const hideOnPhone = pathname.startsWith("/product/") || pathname.startsWith("/checkout");
  return (
    <a
      href={plainWhatsappLink(settings, `Hi ${settings.store_name}! 🌼 I have a question.`)}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className={`fixed bottom-5 right-4 z-30 ${hideOnPhone ? "hidden md:grid" : "grid"} h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,0.7)] transition hover:scale-110`}
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
