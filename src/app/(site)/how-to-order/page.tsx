import Link from "next/link";

export const metadata = { title: "How to order" };

const STEPS = [
  ["Fill your bag", "Tap the little bag on anything you love, choose the size or colour and how many you would like."],
  ["Checkout on WhatsApp", "Add your name and delivery address. WhatsApp opens with your whole order and an order number written for you. Just press send."],
  ["We chat and confirm", "We will reply to confirm availability, delivery address, delivery charges and payment."],
  ["Your parcel floats to you", "We pack it with care and send it on its way. Check its progress anytime on the Track order page. 🌼"],
];

export default function HowToOrder() {
  return (
    <div className="mx-auto max-w-2xl px-6 pt-14">
      <p className="text-center text-xs uppercase tracking-[0.3em] text-gold">Super easy</p>
      <h1 className="mt-2 text-center font-serif text-5xl text-bark">How to order</h1>
      <ol className="mt-10 space-y-5">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="flex gap-5 rounded-3xl bg-white/70 p-6 ring-1 ring-linen">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-paper font-serif text-2xl text-gold">{i + 1}</span>
            <div>
              <h2 className="font-serif text-2xl text-bark">{t}</h2>
              <p className="mt-1 text-moss/75">{d}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-10 text-center">
        <Link href="/shop" className="rounded-full bg-gold px-7 py-3.5 text-sm font-semibold text-cream hover:bg-[#e8286b]">Start shopping</Link>
      </div>
    </div>
  );
}
