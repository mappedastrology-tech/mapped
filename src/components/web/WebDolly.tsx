"use client";

/**
 * Desktop Dolly is the phone's Dolly page inside the web shell.
 *
 * The separate desktop chat saved nothing: a conversation was gone on
 * reload, never appeared in the phone's history, and never reached Dolly's
 * memory (the phone folds recent turns into it every few messages). It had
 * no chats list, no new chat, no "Save this reading?", no action or follow-up
 * chips, no stop button, timeout or "Try again", and it ignored the "Ask
 * Dolly" hand-off from tarot and Home, so those links opened a blank chat.
 * It let the server refuse a free account instead of showing the plan first,
 * still sent a free account's crisis message, could start a second reply
 * while the first was streaming (garbling the thread), and filed reported
 * replies without the conversation they came from.
 *
 * The chat owns its scrolling (the thread scrolls, the composer stays put),
 * so it gets the full-height frame. Its confirm sheets are z 50, above the
 * shell's header.
 */

import dynamic from "next/dynamic";
import WebEmbed from "./WebEmbed";

// Same chunk as the phone route, loaded on demand.
const DollyTab = dynamic(() => import("@/app/(tabs)/dolly/page"), { ssr: false });

export default function WebDolly() {
  return (
    <WebEmbed current="dolly" maxWidth={900} fill>
      <DollyTab />
    </WebEmbed>
  );
}
