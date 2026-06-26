import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Klyps — Go viral, not manual.", template: "%s | Klyps" },
  description:
    "AI-powered video editing for TikTok, Instagram Reels, and YouTube Shorts. Auto captions, smart reframe, one-click export. Start free.",
  keywords: ["video editor", "AI video editing", "TikTok editor", "Reels editor", "CapCut alternative", "auto captions", "video creator"],
  authors: [{ name: "Klyps" }],
  creator: "Klyps",
  metadataBase: new URL("https://klyps.app"),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://klyps.app",
    siteName: "Klyps",
    title: "Klyps — Go viral, not manual.",
    description: "AI-powered video editing. Upload raw footage, enrich with AI, export for every platform in seconds.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Klyps — AI Video Editor" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Klyps — Go viral, not manual.",
    description: "AI-powered video editing for TikTok, Reels & Shorts.",
    images: ["/og-image.png"],
    creator: "@klypshq",
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#7C3AED",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-full flex flex-col bg-[#0F0F0F] text-[#F9FAFB] antialiased">
        {children}
      </body>
    </html>
  );
}
