import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted (OFL licensed) so builds never depend on a font CDN.
const inter = localFont({ src: "./fonts/InterTight-var.woff2", variable: "--font-inter-tight", weight: "100 900", display: "swap" });
const serif = localFont({
  src: [
    { path: "./fonts/InstrumentSerif-Regular.woff2", style: "normal", weight: "400" },
    { path: "./fonts/InstrumentSerif-Italic.woff2", style: "italic", weight: "400" },
  ],
  variable: "--font-instrument-serif",
  display: "swap",
});

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "OBSIDIAN — Atelier of Modern Form", template: "%s · OBSIDIAN" },
  description: "Heavyweight essentials, numbered drops and outerwear designed to move with you. Order directly on WhatsApp, Instagram or Messenger.",
  openGraph: { type: "website", siteName: "OBSIDIAN", images: ["/og.jpg"] },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f4f2ee",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable} antialiased`}>
      <body className="min-h-svh bg-paper text-ink">{children}</body>
    </html>
  );
}
