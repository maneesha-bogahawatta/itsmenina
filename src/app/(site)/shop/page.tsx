import { Suspense } from "react";
import { ProductGridSkeleton } from "@/components/ProductCard";
import { ShopView } from "./ShopView";

export const metadata = { title: "Shop" };

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-16"><ProductGridSkeleton count={8} /></div>}>
      <ShopView />
    </Suspense>
  );
}
