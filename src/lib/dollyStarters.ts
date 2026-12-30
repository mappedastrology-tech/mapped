/**
 * The opening questions offered on both Dolly screens.
 *
 * Shared because they had drifted apart, and desktop's had drifted into
 * being wrong: WebDolly hardcoded "What does my Cancer sun mean?" and
 * "Why do I feel so restless lately?" with pre-written mock answers attached,
 * left over from the design prototype. The Cancer line is wrong for about
 * eleven readers in twelve, and offering someone a question about a placement
 * they do not have is a worse first impression than offering nothing.
 *
 * These work for any chart, and each is tagged with where its answer would
 * come from, which is what colours the dot beside it.
 */

import type { DollyTagKind } from "@/lib/dollyReply";

export interface StarterPrompt {
  text: string;
  kind: DollyTagKind;
}

/**
 * Four, and short, so they sit in one row under the chat box on Dolly's first
 * page. A tap asks the whole question, so what lands in the chat is a sentence
 * and not a label.
 */
export interface QuickStart extends StarterPrompt {
  label: string;
}

export const QUICK_STARTS: readonly QuickStart[] = [
  { label: "Today's sky", text: "What's the sky doing to me today?", kind: "sky" },
  { label: "My patterns", text: "What patterns do I keep repeating?", kind: "card" },
  { label: "My blind spot", text: "What's my biggest blind spot?", kind: "chart" },
  { label: "About me now", text: "What should I know about myself right now?", kind: "chart" },
];
