"use client";

/**
 * Desktop Journal is the phone's Journal inside the web shell.
 *
 * The separate desktop screen could only add an entry. Entries could not be
 * opened, edited or deleted; there was no title, photo, mood, burn page or
 * voice-to-text; no week strip, calendar or archive; and tarot pulls never
 * showed. Its prompt was one fixed sentence for everyone, saved under a
 * made-up prompt id, while the header said it was "timed to the Moon". It
 * also skipped two things the phone does before saving: the free plan's
 * monthly entry limit, and the crisis check that shows support numbers. The
 * phone page already widens at lg, so desktop shows that.
 */

import WebEmbed from "./WebEmbed";
import dynamic from "next/dynamic";

// Same on-demand load as the phone route (journal/page.tsx). JournalClient
// wraps itself in Suspense for the ?prompt / ?generatePrompt links.
const JournalClient = dynamic(() => import("@/app/(tabs)/journal/JournalClient"), { ssr: false });

export default function WebJournal() {
  return (
    <WebEmbed current="journal" maxWidth={1100} footerTagline="Your words, kept in rhythm with the sky.">
      <JournalClient />
    </WebEmbed>
  );
}
