"use client";

import Link from "next/link";
import { useFavourites, useStore } from "@/lib/store";
import { ProductCard } from "@/components/ProductCard";
import { DandelionMark } from "@/components/Dandelion";

export default function FavouritesPage() {
  const { products } = useStore();
  const { favs } = useFavourites();
  const list = products.filter((p) => favs.includes(p.id));
  return (
    <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <h1 className="text-center font-serif text-5xl text-bark">My favourites</h1>
      <p className="mt-2 text-center text-moss/70">Saved on this device, just for you.</p>
      {list.length ? (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {list.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      ) : (
        <div className="py-16 text-center">
          <DandelionMark className="mx-auto h-20 w-20 text-olive/60 sway" />
          <p className="mt-4 font-serif text-2xl text-moss">Tap the little heart on anything you love.</p>
          <Link href="/shop" className="mt-4 inline-block font-semibold text-gold">Start exploring →</Link>
        </div>
      )}
    </div>
  );
}
