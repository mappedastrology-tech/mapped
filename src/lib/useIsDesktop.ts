"use client";

/**
 * useIsDesktop — the single source of truth for the web-vs-mobile layout switch.
 * True on lg+ (>= 1024px), false below. Resolved after mount so SSR/first paint
 * always render the mobile component (no hydration mismatch).
 *
 * KILL SWITCH: FORCE_MOBILE forces the mobile layout everywhere regardless of
 * viewport — for mobile QA / simulation runs on a desktop browser.
 *
 *   >>> CURRENTLY OFF. Desktop browsers get the Web* screens. <<<
 *   Leaving it ON makes all of src/components/web/ unreachable at every
 *   viewport, which is silent — the app still works, it just serves the phone
 *   layout to everyone. Flip it back only for a QA run, and flip it back off.
 *   NEXT_PUBLIC_FORCE_MOBILE=1 does the same thing without a code change.
 */

import { useSyncExternalStore } from "react";
import { isInstalledApp } from "@/lib/isNativeApp";

// Env var wins if set ("1" on / "0" off); otherwise this default applies.
const FORCE_MOBILE_DEFAULT = false;
const envFlag = process.env.NEXT_PUBLIC_FORCE_MOBILE;
const FORCE_MOBILE = envFlag === "1" ? true : envFlag === "0" ? false : FORCE_MOBILE_DEFAULT;

const QUERY = "(min-width: 1024px)";

function subscribe(onChange: () => void): () => void {
  if (FORCE_MOBILE || isInstalledApp()) return () => {};
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function readClient(): boolean {
  // The native shell always gets the app layout, whatever the screen measures
  // — see lib/isNativeApp for why an iPad makes this necessary.
  if (FORCE_MOBILE || isInstalledApp()) return false;
  return window.matchMedia(QUERY).matches;
}

/**
 * The server and the first paint of a freshly loaded page still see "not
 * desktop" (no hydration mismatch). But on a move between pages, which
 * happens entirely in the browser, the answer is read straight away. It used
 * to wait for an effect, so every page that swaps a phone view for a laptop
 * view (Learn, the sign-up page) drew the phone view for a moment first, and
 * that showed on a laptop as a different page flashing up before the right one.
 */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, readClient, () => false);
}
