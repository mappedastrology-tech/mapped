import { SHARE_IMAGE } from "@/lib/shareImage";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import CanonicalHost from "@/components/CanonicalHost";
import ThemeProvider from "@/components/ThemeProvider";
import AccountIsolation from "@/components/AccountIsolation";
import OfflineNotice from "@/components/OfflineNotice";
import ToastProvider from "@/components/Toast";
import { TierProvider } from "@/components/TierProvider";
import PurchaseThanks from "@/components/PurchaseThanks";
import { TierPreviewBadge } from "@/components/TierPreviewSwitch";
import ErrorMonitorInit from "@/components/ErrorMonitorInit";
import ApiBaseInit from "@/components/ApiBaseInit";
import NativeLinks from "@/components/NativeLinks";
import HoldGuard from "@/components/HoldGuard";
import NativeAuthBridge from "@/components/NativeAuthBridge";
import Tracking from "@/components/Tracking";
import CookieNotice from "@/components/CookieNotice";

// NOTE: We're using system fonts + CSS @import for Google Fonts
// instead of next/font, because next/font downloads fonts at build time
// and some build environments block that. This works just as well.

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mapped-astrology.netlify.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Mapped — astrology for your actual life",
  description:
    "Understand your birth chart. Understand your life. Mapped is grounded, all-in-one astrology you can dial from skeptical to mystical — chart, transits, tarot, rituals, and a learning library. A lens, not a prediction.",
  applicationName: "Mapped",
  appleWebApp: { capable: true, title: "Mapped", statusBarStyle: "default" },
  openGraph: {
    type: "website",
    siteName: "Mapped",
    url: SITE_URL,
    title: "Mapped — astrology for your actual life",
    description:
      "Understand your birth chart. Understand your life. Mapped is grounded, all-in-one astrology you can dial from skeptical to mystical — chart, transits, tarot, rituals, and a learning library. A lens, not a prediction.",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mapped — astrology for your actual life",
    description:
      "Understand your birth chart. Understand your life. Mapped is grounded, all-in-one astrology you can dial from skeptical to mystical — chart, transits, tarot, rituals, and a learning library. A lens, not a prediction.",
    images: [SHARE_IMAGE.url],
  },
};

// This tells mobile browsers to render at phone width and sets the
// status bar color to match our dark background
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  /**
   * No maximumScale.
   *
   * It was 1, which tells the browser to refuse pinch-zoom. That is a
   * straightforward WCAG 1.4.4 failure: anyone who needs to magnify a chart
   * glyph, a transit table or a line of body copy simply cannot, and this app
   * is full of small type over decorative backgrounds. iOS has ignored the
   * restriction since iOS 10; Android still honours it, so on Android it was
   * real.
   *
   * It is usually set to stop iOS auto-zooming when a small input takes
   * focus. The fix for that is the input's font-size (>= 16px), not taking
   * zoom away from everyone.
   */
  themeColor: "#14110E",
  /**
   * The keyboard must push the layout up, not sit on top of it.
   *
   * The default on Android WebView is `resizes-visual`, which shrinks only
   * the visual viewport — the layout stays full height, so a composer pinned
   * to the bottom of a 100dvh column ends up underneath the keyboard. On a
   * chat screen that is the one thing that cannot happen: you tap the box to
   * type and the box disappears.
   *
   * `resizes-content` shrinks the layout viewport too, so `dvh` and a bottom
   * flex row both land above the keyboard.
   */
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        {/* Typography system (five text faces; see the token notes in globals.css):
             Instrument Serif — headlines and mixed-case titles (self-hosted)
             Le Jour Serif / Le Jour Script — capitals and script accents (self-hosted)
             DM Sans — everything you read and every control
             Bodoni Moda — the wordmark's "mapp" and the small almanac line only
             JS Chanok — the home greeting, kept as Taylor chose it (self-hosted) */}
        {/* PWA — allows "Add to Home Screen" on mobile */}
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Mapped" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />

        {/* Theme script — runs before React hydrates to prevent flash */}
        <Script id="theme-init" src="/theme-init.js" strategy="beforeInteractive" />

        {/*
          The self-hosted faces are declared font-display: optional (see
          globals.css), which means the browser commits to whatever it has
          after a short window rather than re-laying-out the page later.
          Preloading these three — the ones used above the fold on nearly
          every screen — is what makes it normally win that window.
        */}
        <link rel="preload" as="font" type="font/woff2" href="/fonts/le-jour-serif.woff2" crossOrigin="anonymous" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/le-jour-script.woff2" crossOrigin="anonymous" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/instrument-serif-400.woff2" crossOrigin="anonymous" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/js-chanok-normal.woff2" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;0,6..96,600;0,6..96,700;1,6..96,400;1,6..96,500&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Noto+Sans+Symbols+2&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning className="min-h-dvh flex flex-col antialiased" style={{ backgroundColor: "var(--background)", color: "var(--foreground)" }}>
        {/* First, before anything else renders: if this is the retired
            vercel.app copy, hand the visitor back to the real site with their
            URL intact. See CanonicalHost — a sign-in that lands there can
            never complete. */}
        <CanonicalHost />
        <ApiBaseInit />
        <ErrorMonitorInit />
        {/* Website analytics and ad pixels. Never runs in the apps or on /admin (lib/tracking). */}
        <Tracking />
        <CookieNotice />
        <AccountIsolation />
        <NativeAuthBridge />
        <NativeLinks />
        <HoldGuard />
        <ThemeProvider>
          <ToastProvider>
            {/*
              Tier lives at the root, not in (tabs).

              It used to be mounted in src/app/(tabs)/layout.tsx, which covers
              the five tab screens and nothing else. /account and
              /rectification sit outside that group, so useTier() there fell
              back to the context default — tier "free" — and account settings
              showed the free plan card to every paying subscriber: no renewal
              date, no Manage Subscription, and an "Upgrade to Mapped+" button
              offered to someone already paying for it.

              Hoisting it here means a route cannot miss it by virtue of where
              its file happens to live. The cost is one extra read of the
              shared profile cache on signed-out screens, which resolves to
              null and settles on "free" without a network call.
            */}
            <TierProvider>
              <PurchaseThanks />
              {/* Renders nothing while online. */}
              <OfflineNotice />
              {/* Test accounts only, and only while previewing a plan. */}
              <TierPreviewBadge />
              {children}
            </TierProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
