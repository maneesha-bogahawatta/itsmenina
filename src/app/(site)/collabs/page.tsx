"use client";

import { useStore } from "@/lib/store";
import { ProductCard } from "@/components/ProductCard";
import { ContactForm } from "@/components/ContactForm";
import { Sparkle } from "@/components/Sparkle";
import { SectionTitle } from "@/components/SectionTitle";

export default function CollabsPage() {
  const { products } = useStore();
  const collabs = products.filter((p) => p.collab_brand);
  const brands = [...new Set(collabs.map((p) => p.collab_brand!))];

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-14 sm:px-6">
      <div className="text-center">
        <Sparkle className="mx-auto h-16 w-16 text-gold" />
        <p className="mt-3 text-xs uppercase tracking-[0.3em] text-gold">Brand collaborations</p>
        <h1 className="mt-2 font-serif text-5xl text-bark">Brand collaborations</h1>
        <p className="mx-auto mt-3 max-w-xl text-moss/75">We team up with fun brands our fans love, to make special pieces you can only get here.</p>
      </div>

      {brands.map((b) => (
        <section key={b} className="mt-14">
          <h2 className="font-serif text-3xl text-bark">itsmenina × {b}</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {collabs.filter((p) => p.collab_brand === b).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      ))}

      {brands.length === 0 && (
        <p className="mt-12 text-center font-serif text-2xl text-gold">Our first collaboration is coming soon.</p>
      )}

      <section className="mx-auto mt-20 grid max-w-5xl gap-10 rounded-2xl bg-paper p-8 sm:p-12 md:grid-cols-2">
        <div>
          <SectionTitle eyebrow="For brands" title="Let's make something fun together" />
          <p className="mt-4 text-moss/75">Our community loves calm, thoughtful, beautiful things, and the Nina stories reach them every week. If your brand feels at home here, tell us your idea.</p>
        </div>
        <ContactForm kind="collab" />
      </section>
    </div>
  );
}
