"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { DandelionMark, FloatingSeeds } from "@/components/Dandelion";
import { ProductCard, ProductGridSkeleton } from "@/components/ProductCard";
import { NewsletterForm } from "@/components/NewsletterForm";
import { TikTokIcon } from "@/components/Icons";
import { SectionTitle } from "@/components/SectionTitle";

export default function Home() {
  const { settings, categories, products, loading } = useStore();
  const featured = (products.filter((p) => p.featured).length ? products.filter((p) => p.featured) : products).slice(0, 8);
  const newest = products.slice(0, 10);
  const collabs = products.filter((p) => p.collab_brand);
  const hero = settings.hero_image_url || "/img/hero-dandelion.jpg";

  return (
    <>
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-bark">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={hero} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_30%] opacity-90" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-bark/30 via-bark/20 to-bark/80" />
        <FloatingSeeds />
        <div className="mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-end px-6 pb-16 pt-32 sm:min-h-[85vh]">
          <p className="fade-up text-xs uppercase tracking-[0.35em] text-honey">{settings.tagline}</p>
          <h1 className="fade-up mt-3 max-w-2xl font-serif text-5xl font-medium leading-[1.05] text-cream sm:text-7xl" style={{ animationDelay: "0.1s" }}>
            {settings.hero_title}
          </h1>
          <p className="fade-up mt-4 max-w-md text-base text-cream/85 sm:text-lg" style={{ animationDelay: "0.2s" }}>
            {settings.hero_subtitle}
          </p>
          <div className="fade-up mt-8 flex flex-wrap gap-3" style={{ animationDelay: "0.3s" }}>
            <Link href="/shop" className="rounded-full bg-cream px-7 py-3.5 text-sm font-semibold text-moss shadow-lg transition hover:bg-white">
              Explore the shop
            </Link>
            <Link href="/story" className="rounded-full px-7 py-3.5 text-sm font-semibold text-cream ring-1 ring-cream/50 backdrop-blur transition hover:bg-white/10">
              Nina&apos;s story
            </Link>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <SectionTitle eyebrow="Wander around" title="Pick a little meadow" />
        <div className="no-scrollbar -mx-4 mt-8 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-4">
          {categories.map((c, i) => (
            <Link
              key={c.id}
              href={`/shop?category=${c.slug}`}
              className="group relative flex aspect-[4/5] w-[62%] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-3xl bg-paper p-5 sm:w-auto"
            >
              {c.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image_url} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              ) : (
                <div className={`absolute inset-0 bg-gradient-to-br ${["from-[#efe2c0] to-[#cdb57a]", "from-[#efe7d6] to-[#d7bfa8]", "from-[#e8e6cf] to-[#a9a97a]", "from-[#e5e6d6] to-[#8f9a74]"][i % 4]}`}>
                  <DandelionMark className="absolute -right-6 -top-4 h-48 w-48 text-white/50 sway" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-bark/60 via-transparent" />
              <div className="relative">
                <h3 className="font-serif text-2xl text-cream">{c.name}</h3>
                {c.description && <p className="mt-1 text-xs text-cream/85">{c.description}</p>}
                <span className="mt-3 inline-block text-xs font-semibold text-honey transition group-hover:translate-x-1">Shop now →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <SectionTitle eyebrow="Picked with love" title="Little favourites" />
          <Link href="/shop" className="shrink-0 text-sm font-semibold text-olive hover:text-gold">See all →</Link>
        </div>
        <div className="mt-8">
          {loading ? (
            <ProductGridSkeleton />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {featured.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </section>

      {/* STORY BAND */}
      <section className="relative mt-24 overflow-hidden bg-paper">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 md:grid-cols-2">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-[2.5rem] shadow-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/hero-dandelion.jpg" alt="A white dandelion glowing in golden light" className="h-full w-full object-cover" />
          </div>
          <div>
            <SectionTitle eyebrow="From the Nina stories" title="A calm little corner of the internet" />
            <p className="mt-5 leading-relaxed text-moss/80">{settings.about_text}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/story" className="rounded-full bg-moss px-6 py-3 text-sm font-semibold text-cream hover:bg-bark">Read our story</Link>
              {settings.tiktok_url && (
                <a href={settings.tiktok_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-moss ring-1 ring-moss/30 hover:bg-white">
                  <TikTokIcon className="h-4 w-4" /> Watch on TikTok
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* NEW IN */}
      {newest.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
          <SectionTitle eyebrow="Just floated in" title="New in the meadow" />
          <div className="no-scrollbar -mx-4 mt-8 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
            {newest.map((p) => (
              <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[30%] lg:w-[22%]">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* COLLABS */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#e9dcb6] via-[#efe6cf] to-[#d8d2ad] px-6 py-14 text-center sm:px-12">
          <DandelionMark className="absolute -left-10 -top-10 h-56 w-56 text-white/60" />
          <DandelionMark className="absolute -bottom-16 -right-8 h-64 w-64 text-white/50" />
          <div className="relative">
            <p className="text-xs uppercase tracking-[0.3em] text-olive">Brand collaborations</p>
            <h2 className="mt-3 font-serif text-4xl text-bark sm:text-5xl">
              {collabs.length ? "Made together, with friends" : "Something lovely is blooming"}
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-moss/80">
              {collabs.length
                ? "Special pieces we made with brands we adore."
                : "We are planning gentle collaborations with brands we adore. Are you a brand that fits Nina's world? We would love to hear from you."}
            </p>
            <Link href="/collabs" className="mt-7 inline-block rounded-full bg-moss px-7 py-3.5 text-sm font-semibold text-cream hover:bg-bark">
              {collabs.length ? "See the collabs" : "Collaborate with us"}
            </Link>
          </div>
        </div>
      </section>

      {/* HOW TO ORDER */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <SectionTitle eyebrow="Easy as a wish" title="How ordering works" center />
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {[
            ["Find your favourite", "Browse the meadow and tap a piece you love."],
            ["Tap “Order on WhatsApp”", "Your chosen item, size and price are written for you."],
            ["Chat with us", "We confirm details, delivery and payment right in the chat."],
          ].map(([t, d], i) => (
            <div key={t} className="rounded-3xl bg-white/70 p-7 text-center ring-1 ring-linen">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-paper font-serif text-2xl text-gold">{i + 1}</div>
              <h3 className="mt-4 font-serif text-2xl text-bark">{t}</h3>
              <p className="mt-2 text-sm text-moss/75">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="mx-auto max-w-3xl px-6 pt-20 text-center">
        <DandelionMark className="mx-auto h-16 w-16 text-olive sway" />
        <h2 className="mt-4 font-serif text-4xl text-bark">Make a wish with us</h2>
        <p className="mt-3 text-moss/75">Be the first to hear about new drops, restocks and Nina&apos;s new stories.</p>
        <div className="mt-6 flex justify-center">
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
