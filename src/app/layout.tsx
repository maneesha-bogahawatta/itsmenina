import type { Metadata, Viewport } from "next";
import { Outfit, Inter, Marcellus, Caveat } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { AuthProvider } from "@/lib/auth";

const display = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const brand = Marcellus({
  variable: "--font-marcellus",
  subsets: ["latin"],
  weight: "400",
});

const nunito = Inter({
  variable: "--font-nunito",
  subsets: ["latin"],
});

// Handwriting, used only on the Suggestions notebook (not preloaded on other pages).
const hand = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["500", "700"],
  preload: false,
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "itsmenina — jewellery, clothes & accessories online",
    template: "%s · itsmenina",
  },
  description:
    "Jewellery, clothing and accessories for women, men and kids. Order online or on WhatsApp.",
  openGraph: {
    title: "itsmenina",
    description: "Jewellery, clothing and accessories. Order online or on WhatsApp.",
  },
};

export const viewport: Viewport = {
  themeColor: "#1f2a44",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${brand.variable} ${nunito.variable} ${hand.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <StoreProvider><AuthProvider>{children}</AuthProvider></StoreProvider>
      </body>
    </html>
  );
}
