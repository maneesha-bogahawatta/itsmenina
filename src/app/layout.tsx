import type { Metadata, Viewport } from "next";
import { Outfit, Nunito } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";

const display = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "itsmenina — cute jewellery & clothes for girls and boys",
    template: "%s · itsmenina",
  },
  description:
    "Jewellery, clothes and tiny treasures for the fans of Nina stories. Order easily on WhatsApp.",
  openGraph: {
    title: "itsmenina",
    description: "Little treasures, softly made. For the fans of Nina stories.",
  },
};

export const viewport: Viewport = {
  themeColor: "#ff3d7f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${nunito.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
