"use client";

import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { Sheet } from "./Sheet";
import { ProductImage } from "./ProductImage";
import { colorThumbs, imageFor } from "@/lib/colorImages";
import { OptionGroup } from "./OptionGroup";

export function QuickAdd({ product, open, onClose }: { product: Product; open: boolean; onClose: () => void }) {
  const { settings, addToCart } = useStore();
  const [size, setSize] = useState("");
  const [color, setColor] = useState(product.colors.length === 1 ? product.colors[0] : "");
  const [warn, setWarn] = useState(false);

  const add = () => {
    if ((product.sizes.length && !size) || (product.colors.length && !color)) return setWarn(true);
    addToCart({ product_id: product.id, qty: 1, size: size || undefined, color: color || undefined });
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Quick add"
      footer={
        <button onClick={add} className="btn-buy h-12 w-full rounded-full text-sm font-bold transition active:scale-[0.98]">
          Add to cart · {money(product.price, settings.currency ?? "Rs.")}
        </button>
      }
    >
      <div className="p-5">
        <div className="flex gap-4">
          <div className="h-28 w-22 shrink-0 overflow-hidden rounded-2xl" style={{ width: "5.5rem" }}>
            <ProductImage src={imageFor(product, color)} alt={product.name} seed={product.id} />
          </div>
          <div>
            <p className="font-serif text-xl leading-snug text-bark">{product.name}</p>
            <p className="mt-1 font-bold text-moss">{money(product.price, settings.currency ?? "Rs.")}</p>
            <Link href={`/product/${product.slug}`} onClick={onClose} className="mt-2 inline-block text-xs font-semibold text-gold">View full details →</Link>
          </div>
        </div>
        {product.sizes.length > 0 && <OptionGroup label="Size" options={product.sizes} value={size} onChange={(v) => { setSize(v); setWarn(false); }} />}
        {product.colors.length > 0 && <OptionGroup label="Colour" options={product.colors} thumbs={colorThumbs(product)} value={color} onChange={(v) => { setColor(v); setWarn(false); }} />}
        {warn && <p className="mt-4 text-sm font-semibold text-[#b0584f]">Please choose a {product.sizes.length && !size ? "size" : "colour"} 🌼</p>}
      </div>
    </Sheet>
  );
}
