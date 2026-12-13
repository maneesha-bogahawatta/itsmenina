import Link from "next/link";

export const metadata = { title: "How to order" };

const STEPS = [
  ["Fill your cart", "Tap Add to cart on anything you love, choose the size or colour and how many you would like."],
  ["Place your order", "At checkout add your name, phone, email and delivery address, choose cash on delivery or bank deposit, and press Place order. You get an order number and an email confirmation. Prefer to chat? You can still send your order on WhatsApp."],
  ["We confirm", "We contact you by phone, WhatsApp or email to confirm your order and delivery."],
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
        <Link href="/shop" className="btn-nav rounded-full px-7 py-3.5 text-sm font-semibold transition">Start shopping</Link>
      </div>
    </div>
  );
}
