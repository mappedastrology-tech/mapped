"use client";

/**
 * Make the phone's Back (Android's back button, the browser's back, the iOS
 * edge swipe in a browser) step back inside a screen that keeps its own
 * sub-views in state, instead of leaving the page.
 *
 * Tarot keeps "spreads → pick → reading → card" in a `view` state variable,
 * so Back went straight past all of it to whatever page came before — and
 * took an unsaved reading with it. While a sub-view is open this keeps ONE
 * extra history entry (same URL) on top; Back pops that entry, we call
 * `onBack`, and if we are still inside a sub-view the entry is put back.
 *
 * - `active`: a sub-view is open (Back should stay on this page).
 * - `stepKey`: changes whenever the sub-view changes, so the entry is re-armed
 *   after each Back step.
 * - When the screen closes its sub-views itself (an in-page back button), the
 *   extra entry is removed with history.back(), so the next Back leaves the
 *   page as expected rather than doing nothing.
 *
 * Works in the Capacitor app too: Android's back button goes back in the web
 * view's history when it can.
 */

import { useEffect, useRef } from "react";

const MARK = "mappedInPageBack";

export function useInPageBack(active: boolean, stepKey: string, onBack: () => void): void {
  const armed = useRef(false);
  const ignoreNextPop = useRef(false);
  const onBackRef = useRef(onBack);

  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  // Landing back on our own leftover entry (e.g. Back from another page that
  // was opened while a sub-view was up): skip past it so it costs no extra tap.
  useEffect(() => {
    try {
      if ((window.history.state as Record<string, unknown> | null)?.[MARK]) {
        ignoreNextPop.current = true;
        window.history.back();
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (active && !armed.current) {
      window.history.pushState({ [MARK]: true }, "");
      armed.current = true;
    } else if (!active && armed.current) {
      armed.current = false;
      ignoreNextPop.current = true;
      window.history.back();
    }
  }, [active, stepKey]);

  useEffect(() => {
    const onPop = () => {
      if (ignoreNextPop.current) { ignoreNextPop.current = false; return; }
      if (!armed.current) return;
      armed.current = false;
      onBackRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
}
