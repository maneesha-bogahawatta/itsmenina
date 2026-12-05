"use client";

import { useStore } from "@/lib/store";
import { plainWhatsappLink } from "@/lib/format";
import { ContactForm } from "@/components/ContactForm";
import { WhatsAppIcon } from "@/components/Icons";
import { SectionTitle } from "@/components/SectionTitle";

export default function ContactPage() {
  const { settings } = useStore();
  return (
    <div className="mx-auto grid max-w-5xl gap-12 px-6 pt-14 md:grid-cols-2">
      <div>
        <SectionTitle eyebrow="Say hello" title="We'd love to hear from you" />
        <p className="mt-4 text-moss/75">Questions about a piece, sizes, delivery, or just want to say hi? Send us a note, or chat with us on WhatsApp for the quickest reply.</p>
        <a
          href={plainWhatsappLink(settings, `Hi ${settings.store_name}! 🌼`)}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-sm font-bold text-white shadow-lg"
        >
          <WhatsAppIcon /> Chat on WhatsApp
        </a>
      </div>
      <ContactForm />
    </div>
  );
}
