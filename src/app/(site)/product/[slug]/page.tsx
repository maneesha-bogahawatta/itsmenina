import { Suspense } from "react";
import { ProductView } from "./ProductView";

export default function ProductPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-[70vh] max-w-[1320px] animate-pulse px-4 py-10"><div className="h-full rounded-3xl bg-linen" /></div>}>
      <ProductView />
    </Suspense>
  );
}
