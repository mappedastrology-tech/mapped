"use client";

/**
 * Desktop Almanac is the phone's Almanac inside the web shell.
 *
 * The separate desktop screen had no Week or Month view, no lunar calendar,
 * no tap-through on Good for / Hold off (score, factors, best window, "for
 * your chart"), no garden or fishing detail (zone, frost dates, water body,
 * bite curve), no Moon & body lore, no "Visible tonight", and no info tips.
 * Its garden zone came from this browser only, so a laptop could score a
 * day differently from the phone, and its "Coming up" lines were stock
 * sentences guessed from each title. The phone page already widens at lg, so
 * desktop shows that.
 */

import WebEmbed from "./WebEmbed";
import dynamic from "next/dynamic";

// Same on-demand load as the phone route (almanac/page.tsx).
const AlmanacPageContent = dynamic(() => import("@/app/(tabs)/almanac/AlmanacPageContent"), { ssr: false });

export default function WebAlmanac() {
  return (
    <WebEmbed current="almanac" maxWidth={1100} footerTagline="Read the sky, then trust yourself.">
      <AlmanacPageContent />
    </WebEmbed>
  );
}
