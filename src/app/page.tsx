/**
 * "/" — two different pages from one route.
 *
 *   website   the marketing homepage (components/home/MarketingHome),
 *             rendered on the server so search engines and AI tools read it
 *   app build the app's front door (components/home/AppFrontDoor): create a
 *             chart or sign in, never a marketing page (App Review 4.2)
 *
 * APP_BUILD is set by scripts/build-app.mjs, so the choice is made when the
 * page is built.
 */
import type { Metadata } from "next";
import AppFrontDoor from "@/components/home/AppFrontDoor";
import MarketingHome from "@/components/home/MarketingHome";
import HomeRedirect from "@/components/home/HomeRedirect";
import { appLaunched } from "@/lib/launch";

export const metadata: Metadata = {
  title: "Mapped: your chart called. It has notes.",
  description: "Get a full reading of your chart, numerology and human design, plus a detailed reading of every relationship in your life. Make your free chart.",
  alternates: { canonical: "/" },
};

const ORG_LD = {
  "@context": "https://schema.org", "@type": "Organization", name: "Mapped",
  description: "Mapped is an astrology app that gives you a full reading of your chart, numerology and human design, plus a detailed reading of every relationship in your life.",
};

export default function Home() {
  if (process.env.APP_BUILD === "1") return <AppFrontDoor />;
  const launched = appLaunched();
  return (
    <>
      <HomeRedirect launched={launched} />
      <MarketingHome launched={launched} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_LD) }} />
    </>
  );
}
