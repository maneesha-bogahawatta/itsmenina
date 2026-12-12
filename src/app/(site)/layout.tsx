import { Suspense } from "react";
import { Header } from "@/components/Header";
import { Footer, WhatsAppFloat } from "@/components/Footer";
import { AddedToast, CartDrawer } from "@/components/CartDrawer";
import { SignupPopup } from "@/components/SignupPopup";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { SuggestFloat } from "@/components/SuggestFloat";
import { VisitTracker } from "@/components/VisitTracker";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="h-[104px] bg-cream" />}>
        <Header />
        <SignupPopup />
        <PrivacyNotice />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer />
      <Suspense fallback={null}>
        <WhatsAppFloat />
        <SuggestFloat />
        <VisitTracker />
      </Suspense>
      <CartDrawer />
      <AddedToast />
    </>
  );
}
