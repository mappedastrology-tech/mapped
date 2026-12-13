"use client";
import WebEmbed from "./WebEmbed";
import TarotPageContent from "@/app/(tabs)/tarot/TarotPageContent";

/**
 * Desktop tarot is the mobile tarot page inside the web shell.
 *
 * It used to be its own drag-from-deck screen, and it drifted: it saved every
 * pull to history without asking, had no Save button, past readings, question
 * box or spreads beyond three cards, never drew a reversed card, offered
 * "Card of the Day", "The Cross" and "Year Ahead" tiles that did nothing, and
 * could only be drawn from by dragging. One page for both means the two
 * cannot drift apart again.
 */
export default function WebTarot() {
  return (
    <WebEmbed current="tarot" maxWidth={640} footerTagline="A deck to think with.">
      <TarotPageContent />
    </WebEmbed>
  );
}
