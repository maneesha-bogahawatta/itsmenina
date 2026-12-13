"use client";

import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { OCCASIONS, giftEmoji } from "@/lib/gifts";
import type { CartItem, Product } from "@/lib/types";
import { ProductImage } from "../ProductImage";
import { imageFor } from "@/lib/colorImages";

type Line = CartItem & { product: Product };

/** Splits cart lines into loose items and gift boxes (each box keeps its items together). */
export function splitGiftLines<T extends Line>(lines: T[]) {
  const loose = lines.filter((l) => !l.gift);
  const ids = [...new Set(lines.map((l) => l.gift).filter(Boolean))] as string[];
  return { loose, boxes: ids.map((id) => ({ id, lines: lines.filter((l) => l.gift === id) })) };
}

export function GiftCartGroup({ id, lines, cur }: { id: string; lines: Line[]; cur: string }) {
  const { gifts, removeGift, categories } = useStore();
  const g = gifts[id];
  const occ = OCCASIONS.find((o) => o.key === g?.occasion);
  const isPack = (l: Line) => !!g && [g.boxId, g.wrapId, g.feeId].includes(l.product_id);
  const inside = lines.filter((l) => !isPack(l));
  const total = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  return (
    <div className="rounded-2xl bg-[#fff3f6] p-3.5 ring-1 ring-[#f6c1cf]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#b8325a]">🎁 Gift box{occ ? ` · ${occ.label}` : ""}</p>
          <p className="font-serif text-lg leading-tight text-bark">{g?.to ? `For ${g.to}` : "Your gift box"}</p>
        </div>
        <button type="button" onClick={() => removeGift(id)} className="text-xs text-moss/50 hover:text-[#a6483f]">Remove</button>
      </div>
      <div className="mt-2.5 flex -space-x-2">
        {inside.slice(0, 6).map((l) => (
          <div key={l.key} className="h-11 w-11 overflow-hidden rounded-xl ring-2 ring-white">
            {imageFor(l.product, l.color) ? (
              <ProductImage src={imageFor(l.product, l.color)} alt="" seed={l.product.id} />
            ) : (
              <span className="grid h-full w-full place-items-center bg-white text-xl">{giftEmoji(categories, l.product)}</span>
            )}
          </div>
        ))}
      </div>
      <ul className="mt-2 space-y-0.5 text-xs text-moss/75">
        {inside.map((l) => (
          <li key={l.key}>
            {l.qty} × {l.product.name}
            {[l.size, l.color].filter(Boolean).length ? ` (${[l.size, l.color].filter(Boolean).join(", ")})` : ""}
          </li>
        ))}
        {g && <li className="text-moss/55">{g.boxName} · {g.wrapName}{g.message ? " · card ✓" : ""}</li>}
      </ul>
      {g?.message && <p className="mt-2 rounded-lg bg-white/70 px-2.5 py-1.5 font-hand text-lg leading-tight text-bark">“{g.message}”</p>}
      <p className="mt-2 text-right text-sm font-bold text-moss">{money(total, cur)}</p>
    </div>
  );
}
