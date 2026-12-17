"use client";

/**
 * On a laptop, Account sits inside the same web shell as every other page, so
 * it has the top menu instead of only a Back link. Phones are unchanged.
 */

import DesktopWebRoute from "@/components/web/DesktopWebRoute";
import WebEmbed from "@/components/web/WebEmbed";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <DesktopWebRoute
      web={<WebEmbed maxWidth={1100} footerTagline="Your account & preferences.">{children}</WebEmbed>}
      mobile={children}
    />
  );
}
