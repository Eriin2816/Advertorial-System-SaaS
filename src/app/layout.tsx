import type { Metadata, Viewport } from "next";
import {
  Instrument_Sans,
  Bricolage_Grotesque,
  Geist_Mono,
} from "next/font/google";
import { ServiceWorkerRegistration } from "@/components/pwa/sw-registration";
import "./globals.css";

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const APP_DESCRIPTION =
  "AdvertsAI is an AI-powered platform for advertorial generation, approval workflows, landing page production, analytics, experimentation, and Shopify publishing.";

export const metadata: Metadata = {
  title: {
    default: "AdvertsAI — AI Advertorial & Landing Page Automation",
    template: "%s · AdvertsAI",
  },
  description: APP_DESCRIPTION,
  applicationName: "AdvertsAI",
  appleWebApp: {
    capable: true,
    title: "AdvertsAI",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  openGraph: {
    siteName: "AdvertsAI",
    title: "AdvertsAI — AI Advertorial & Landing Page Automation",
    description: APP_DESCRIPTION,
    type: "website",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // viewport-fit=cover enables safe-area-inset-* on notched devices.
  viewportFit: "cover",
  themeColor: "#16264d",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrument.variable} ${bricolage.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
