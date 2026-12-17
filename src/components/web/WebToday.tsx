"use client";

/**
 * Desktop Today is the phone's Home page inside the web shell.
 *
 * It used to be its own screen, and it fell a long way behind the app: no
 * moon, solstice or retrograde banners, no "Ask Dolly" from the horoscope, no
 * Lean in / Avoid, no check-in, no daily quote, no oracle decks, no card
 * reading sheet (journal it, save it, share it, go deeper), no planetary day,
 * nakshatra or "On the horizon", no birth-time reminder and no "New here?"
 * card. Its daily card ignored the free plan's one pull a day, its journal
 * and ritual cards printed the same fixed sentence every day as if it were
 * today's reading, and a failed horoscope left it on "Reading today's sky"
 * forever. The phone page already widens to two columns at lg, so desktop
 * shows that, the way Tarot, Connections, Chart and Rituals already do. One
 * Home means the website and the app can't drift apart again.
 */

import WebEmbed from "./WebEmbed";
import dynamic from "next/dynamic";

// Loaded on demand, like the phone page's own heavy tabs, so the tabs layout
// (which imports every desktop screen) doesn't carry Home on every route.
const HomePage = dynamic(() => import("@/app/(tabs)/home/page"), { ssr: false });

export default function WebToday() {
  return (
    <WebEmbed current="today" maxWidth={1100} footerTagline="Your day, arranged the way you read it.">
      <HomePage />
    </WebEmbed>
  );
}
