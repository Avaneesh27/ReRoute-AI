import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { CookieConsent } from "@/components/shared/CookieConsent";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ReRoute AI — Dellivery NDR Rescue",
    template: "%s | ReRoute AI",
  },
  description:
    "AI-powered multilingual NDR delivery recovery platform for Dellivery last-mile D2C operations. Automate WhatsApp recovery, prevent RTOs, and sync idempotently with your TMS.",
  applicationName: "ReRoute AI",
  openGraph: {
    type: "website",
    siteName: "ReRoute AI — Dellivery NDR Rescue",
    title: "ReRoute AI — Dellivery NDR Rescue",
    description:
      "Automate COD non-delivery recovery in English, Hindi, Hinglish, and Tamil with idempotent TMS write-backs and human takeover.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "ReRoute AI — Dellivery NDR Rescue",
    description:
      "Multilingual AI delivery recovery console for D2C logistics operations.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased bg-[#f8fafc] text-[#0f172a] overflow-x-hidden">
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
