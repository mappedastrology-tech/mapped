"use client";

import { useEffect } from "react";
import { localDay } from "@/lib/localDay";

/**
 * Start the page again when someone comes back to it on a later day.
 *
 * A phone app stays open for days. Home and the Almanac work out "today" once,
 * so the next morning they still showed yesterday's sky and card.
 */
export function useNewDayReload(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const opened = localDay();
    const check = () => {
      if (document.visibilityState !== "visible" || localDay() === opened) return;
      // Never throw away something half typed.
      const typed = Array.from(document.querySelectorAll<HTMLTextAreaElement>("textarea")).some((t) => t.value.trim());
      if (!typed) window.location.reload();
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    // A laptop left open on Home never loses focus, so nothing told it.
    const timer = window.setInterval(check, 60000);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      window.clearInterval(timer);
    };
  }, [active]);
}
