import { Suspense } from "react";
import { GiftBuilder } from "./GiftBuilder";

export const metadata = {
  title: "Build a gift box",
  description: "Choose chocolates, jewellery and cute gifts, pick the box and wrapping and add your message. Packed by hand and delivered island-wide.",
};

export default function GiftBoxPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <GiftBuilder />
    </Suspense>
  );
}
