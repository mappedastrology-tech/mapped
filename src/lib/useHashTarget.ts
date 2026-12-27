"use client";

/**
 * Lands a link such as "/account#birth-time" on its section.
 *
 * The sections there appear one by one as their data arrives, so when the
 * browser looks for the anchor it isn't on the page yet and the link leaves you
 * at the top. This waits for the section, then holds it in place while the ones
 * above it finish loading. It lets go the moment the person scrolls or types.
 */

import { useEffect } from "react";

const WAIT_MS = 15_000;
const HOLD_MS = 2_500;

export function useHashTarget() {
  useEffect(() => {
    // An email link puts its own values here ("#access_token=…").
    const id = window.location.hash.slice(1);
    if (!/^[a-z][a-z0-9-]*$/i.test(id)) return;
    const started = Date.now();
    let found = 0;
    const timer = setInterval(() => {
      const now = Date.now();
      const el = document.getElementById(id);
      if (el) {
        found ||= now;
        if (!el.style.scrollMarginTop) el.style.scrollMarginTop = "96px";
        el.scrollIntoView({ block: "start", behavior: "instant" });
      }
      if (found ? now - found > HOLD_MS : now - started > WAIT_MS) stop();
    }, 100);
    const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    const stop = () => {
      clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, stop));
    };
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    return stop;
  }, []);
}
