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

import { useEffect, useState } from "react";
import { isInstalledApp } from "@/lib/isNativeApp";

// Env var wins if set ("1" on / "0" off); otherwise this default applies.
const FORCE_MOBILE_DEFAULT = false;
const envFlag = process.env.NEXT_PUBLIC_FORCE_MOBILE;
const FORCE_MOBILE = envFlag === "1" ? true : envFlag === "0" ? false : FORCE_MOBILE_DEFAULT;

const QUERY = "(min-width: 1024px)";

function readClient(): boolean {
  // The native shell always gets the app layout, whatever the screen measures
  // — see lib/isNativeApp for why an iPad makes this necessary.
  if (FORCE_MOBILE || isInstalledApp()) return false;
  return window.matchMedia(QUERY).matches;
}

// Set once the first page has finished loading in this tab. Before that the
// answer has to match what the server drew ("not desktop"); after it, every
// page the visitor moves to is drawn only in the browser, so it can be right
// from the first frame.
let pageLoaded = false;

/**
 * Every page that swaps a phone view for a laptop view (Learn, the sign-up
 * page, the app tabs) used to start each page change on "not desktop" and
 * correct itself a moment later, so a laptop showed the phone view flash up
 * before the right page. Now only the very first page of a visit starts that
 * way, as it must to match the server.
 */
export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() => (pageLoaded && typeof window !== "undefined" ? readClient() : false));
  useEffect(() => {
    pageLoaded = true;
    if (FORCE_MOBILE || isInstalledApp()) { setIsDesktop(false); return; }
    const mq = window.matchMedia(QUERY);
    const apply = () => setIsDesktop(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return isDesktop;
}

/**
 * Whether this tab has finished its first page and so knows its layout.
 * False only during the first render of the first page of a visit, when the
 * answer from useIsDesktop is a placeholder matching the server's drawing.
 * Lets a page keep the phone view hidden on a laptop until the answer is in,
 * instead of showing it for a moment (see components/web/DesktopWebRoute).
 */
export function useLayoutKnown(): boolean {
  const [known, setKnown] = useState(() => pageLoaded);
  useEffect(() => { setKnown(true); }, []);
  return known;
}
