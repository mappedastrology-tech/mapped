import { detectCrisis } from "@/lib/crisis";

/** Heard by SupportCard in the tab layout. */
export const SUPPORT_EVENT = "mapped:show-support";

/**
 * Show the support card if any of these words read like a crisis.
 *
 * The journal has always done this. Notes on a card, a question asked of a
 * spread and a ritual check-in are just as likely a place to write it, and
 * nothing looked there. The check runs on this device; the note is still saved
 * and nobody is told.
 */
export function offerSupport(...texts: (string | null | undefined)[]): boolean {
  if (typeof window === "undefined" || !texts.some((t) => detectCrisis(t))) return false;
  window.dispatchEvent(new Event(SUPPORT_EVENT));
  return true;
}
