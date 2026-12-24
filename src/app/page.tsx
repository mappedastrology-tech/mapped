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

/**
 * Runs while the page is still being read, before anything is drawn: if this
 * browser holds a Supabase session, mark <html> so home.css keeps the
 * marketing page out of sight while HomeRedirect moves the person on to the
 * app. Signed in on a laptop, opening mappedastrology.com used to show the
 * whole marketing page first (Taylor, Dec 17 2026). A browser with no session,
 * which includes every search engine and AI crawler, never gets the mark, so
 * they read the page as before. HomeRedirect takes the mark off if the session
 * turns out not to be valid, and home.css shows the page anyway after four
 * seconds in case scripts never run.
 *
 * A sign-in that comes back to "/" (Google or Apple returning here with the
 * new session still in the address) has nothing saved yet, so the address
 * itself counts as signed in. Without that the marketing page showed for a
 * few seconds straight after signing in (Taylor, Dec 23 2026).
 */
const SIGNED_IN_MARK = `(function(){try{var h=location.hash||"",q=location.search||"";if(h.indexOf("access_token=")>-1||h.indexOf("refresh_token=")>-1||/[?&]code=/.test(q)){document.documentElement.classList.add("mh-signed-in");return}var s=window.localStorage;for(var i=0;i<s.length;i++){var k=s.key(i);if(k&&/^sb-.+-auth-token$/.test(k)&&(s.getItem(k)||"").indexOf("refresh_token")>-1){document.documentElement.classList.add("mh-signed-in");return}}}catch(e){}})();`;

export default function Home() {
  if (process.env.APP_BUILD === "1") return <AppFrontDoor />;
  const launched = appLaunched();
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SIGNED_IN_MARK }} />
      <HomeRedirect launched={launched} />
      <MarketingHome launched={launched} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_LD) }} />
    </>
  );
}
