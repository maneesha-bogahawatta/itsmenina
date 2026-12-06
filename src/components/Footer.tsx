"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { money, plainWhatsappLink } from "@/lib/format";
import { Logo } from "./Dandelion";
import { CashIcon, ChatIcon, InstagramIcon, MessengerIcon, SwapIcon, TikTokIcon, TruckIcon, WhatsAppIcon } from "./Icons";

export function PromiseStrip({ compact }: { compact?: boolean }) {
  const { settings } = useStore();
  const items = [
    { icon: <TruckIcon />, c: "bg-lemon text-bark", t: "Island-wide delivery", d: settings.free_delivery_over ? `Free over ${money(settings.free_delivery_over, settings.currency ?? "Rs.")}` : "2–5 working days" },
    { icon: <CashIcon />, c: "bg-lemon text-bark", t: "Cash on delivery", d: "Pay when it arrives" },
    { icon: <ChatIcon />, c: "bg-lemon text-bark", t: "Real-time support", d: "Chat with us on WhatsApp" },
    { icon: <SwapIcon />, c: "bg-lemon text-bark", t: "Easy exchange", d: "Within 7 days" },
  ];
  return (
    <div className={`no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:px-0 lg:overflow-visible ${compact ? "lg:grid-cols-2" : "lg:grid-cols-4 sm:gap-4"}`}>
      {items.map((i) => (
        <div key={i.t} className="flex min-w-[70%] shrink-0 snap-start items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-linen sm:min-w-[45%] sm:p-4 lg:min-w-0">
          <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full ${i.c} [&_svg]:h-7 [&_svg]:w-7`}>{i.icon}</span>
          <span>
            <span className="block text-[13px] font-bold leading-tight text-bark">{i.t}</span>
            <span className="block text-[12px] text-moss/60">{i.d}</span>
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
    <footer className="relative mt-14 overflow-hidden bg-bark text-white sm:mt-24">
      <div className="h-1.5 bg-honey" />
      <div className="relative mx-auto max-w-[1320px] px-6 pt-12 sm:pt-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.5fr_1fr_1fr_1.1fr] lg:gap-12">
          <div className="col-span-2 lg:col-span-1">
            <Logo name={settings.store_name} size="md" light />
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/75">
              Jewellery, clothing and accessories for women, men and kids, picked by Nina from the Nina stories on TikTok.
            </p>
            <ul className="mt-4 space-y-1.5 text-sm text-white/60">
              <li>Island-wide delivery · Cash on delivery</li>
              <li>Easy ordering and real-time help on WhatsApp</li>
            </ul>
            <Link href="/story" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-honey hover:underline">
              Read our story →
            </Link>
            <div className="mt-6 flex gap-3">
              <Social href={plainWhatsappLink(settings, `Hi ${settings.store_name}!`)} label="WhatsApp"><WhatsAppIcon /></Social>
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
            <FLink href="/account">My account</FLink>
            <FLink href="/track-order">Track my order</FLink>
            <FLink href="/info/size-guide">Size guide</FLink>
            <FLink href="/info/delivery-returns">Delivery & returns</FLink>
            <FLink href="/info/faq">FAQ</FLink>
            <FLink href="/how-to-order">How to order</FLink>
            <FLink href="/favourites">My favourites</FLink>
            <FLink href="/info/privacy">Privacy policy</FLink>
          </Col>
          <Col title="Say hello" wide>
            <FLink href="/story">Nina&apos;s story</FLink>
            <FLink href="/suggestions">Suggestions</FLink>
            <FLink href="/contact">Contact us</FLink>
            {settings.contact_phone && <li className="text-white/70"><a href={`tel:${settings.contact_phone}`} className="hover:text-honey">{settings.contact_phone}</a></li>}
            {settings.contact_email && <li className="text-white/70"><a href={`mailto:${settings.contact_email}`} className="hover:text-honey">{settings.contact_email}</a></li>}
            {settings.address && <li className="whitespace-pre-line text-white/50">{settings.address}</li>}
            {settings.opening_hours && <li className="pt-1 text-xs text-white/50">{settings.opening_hours}</li>}
          </Col>
        </div>
      </div>
      <div className="relative mt-14 border-t border-white/10">
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-2 px-6 pb-24 pt-5 text-xs text-white/40 sm:flex-row sm:pb-5">
          <span>© {settings.store_name} · Cash on delivery · Order on WhatsApp</span>
          <span className="flex gap-4">
            <Link href="/info/privacy" className="hover:text-honey">Privacy</Link>
            <Link href="/info/terms" className="hover:text-honey">Terms</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}

function Col({ title, children, wide }: { title: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2 lg:col-span-1" : ""}>
      <h4 className="text-sm font-bold uppercase tracking-[0.15em] text-honey">{title}</h4>
      <ul className="mt-3 space-y-2 text-sm">{children}</ul>
    </div>
  );
}
function FLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <li><Link href={href} className="text-white/70 transition hover:text-honey">{children}</Link></li>;
}
function Social({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer" aria-label={label} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-honey hover:text-bark">{children}</a>;
}

export function WhatsAppFloat() {
  const { settings } = useStore();
  const pathname = usePathname();
  const hideOnPhone = pathname.startsWith("/product/") || pathname.startsWith("/checkout");
  return (
    <a
      href={plainWhatsappLink(settings, `Hi ${settings.store_name}! I have a question.`)}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className={`fixed bottom-5 right-4 z-30 ${hideOnPhone ? "hidden md:grid" : "grid"} h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,0.7)] transition hover:scale-110`}
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
