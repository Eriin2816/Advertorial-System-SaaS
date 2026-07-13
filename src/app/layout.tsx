import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Newsreader, JetBrains_Mono } from "next/font/google";
import { ServiceWorkerRegistration } from "@/components/pwa/sw-registration";
import "./globals.css";

// Body / UI sans — clean and quiet, so the serif headings carry the character.
const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

// Display serif — editorial headings & wordmark (reference typography).
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700"],
});

// Monospace — labels, tags, status, section eyebrows.
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

// Set the theme before first paint to avoid a flash of the wrong mode.
const THEME_INIT = `(function(){try{var t=localStorage.getItem('theme');document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light');}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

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
      suppressHydrationWarning
      className={`${instrument.variable} ${newsreader.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
