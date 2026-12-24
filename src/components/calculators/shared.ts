"use client";

import { useEffect, useState } from "react";

/** True once we know this visitor is signed in to Mapped. */
export function useSignedIn(): boolean {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    let dead = false;
    import("@/lib/supabase").then(({ supabase }) => supabase.auth.getSession()).then(({ data }) => { if (!dead) setSignedIn(!!data.session); }).catch(() => {});
    return () => { dead = true; };
  }, []);
  return signedIn;
}

/**
 * Move to the result, for eyes and for screen readers. The browser can draw a
 * frame before React has put the result on the page, so look again until it’s there.
 */
export function showResult(framesLeft = 60): void {
  requestAnimationFrame(() => {
    const el = document.getElementById("result");
    if (!el) { if (framesLeft > 0) showResult(framesLeft - 1); return; }
    el.focus({ preventScroll: true });
    el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
}

/** The time zone of the city someone picked. Only its coordinates are sent. */
export async function timezoneFor(lat: number, lon: number): Promise<string> {
  const res = await fetch(`/api/timezone?lat=${lat}&lng=${lon}`);
  const { timezone } = await res.json();
  if (!res.ok || !timezone) throw new Error("timezone");
  return timezone;
}

/** Says so when the clocks changed that night and the birth time happened twice or not at all. */
export async function clockChangeNote(timezone: string, lat: number, lon: number, birthDate: string, birthTime: string | null): Promise<string | null> {
  if (!birthTime) return null;
  const { resolveBirthOffset } = await import("@/lib/astro/birthTimezone");
  const [y, m, d] = birthDate.split("-").map(Number); const [h, n] = birthTime.split(":").map(Number);
  const a = resolveBirthOffset(timezone, lat, lon, y, m, d, h + n / 60).ambiguity;
  if (a?.kind === "overlap") return "The clocks went back that night, so your birth time happened twice. We used the first one.";
  if (a?.kind === "gap") return "The clocks went forward that night and skipped your birth time. We read it as the time before the change.";
  return null;
}

export const CITY_ERROR = "We couldn’t look up your city’s time zone just now. Please try again in a moment.";
