/**
 * The homepage's "Today and the Almanac" example, worked out for the real
 * next three days when the page opens, so it never shows dates that have
 * already passed. Same app code and same made-up reader (an Aries Sun) as
 * the fixed EXAMPLE_DAYS in homeExamples.ts, which stay as what the page
 * shows before this loads (and what search engines read).
 *
 * Loaded with import() from HomeDemos, so the astronomy code stays out of
 * the homepage's first download.
 */

import { getTodaySky, getGoodForToday, getHoldOffToday } from "@/lib/almanacData";
import { buildFallbackHoroscope } from "@/lib/fallbackHoroscope";
import { MOON_SIGN_DAY } from "@/lib/almanacVoice";
import type { ExampleDay } from "./homeExamples";

const MOON_FILE: Record<string, string> = { new: "new-moon", full: "full-moon", "last-quarter": "third-quarter" };
const CLOSING = /\s*Take it one moment at a time — the rest will follow\.\s*$/;

function label(d: Date, i: number): string {
  if (i === 0) return "Today";
  if (i === 1) return "Tomorrow";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export function buildExampleDays(now: Date): ExampleDay[] {
  const out: ExampleDay[] = [];
  for (let i = 0; i < 3; i++) {
    // Today reads from now (so a quiet Moon already over isn't listed);
    // later days read from the start of the day.
    const d = i === 0 ? now : new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const sky = getTodaySky(d);
    const horo = buildFallbackHoroscope(
      { moonPhase: sky.moonPhase.label, zodiacSeason: sky.sunSign },
      { sun: "Aries", moon: "", rising: "" },
    );
    out.push({
      label: label(d, i),
      moonImage: `/moons/${MOON_FILE[sky.moonPhase.phase] ?? sky.moonPhase.phase}.webp`,
      phase: sky.moonPhase.label,
      lit: Math.round(sky.moonPhase.illumination),
      moonSign: sky.moonSign,
      moonTheme: MOON_SIGN_DAY[sky.moonSign] ?? "",
      headline: horo.headline,
      horoscope: horo.horoscope.replace(CLOSING, ""),
      goodFor: getGoodForToday(d).activities.slice(0, 3).map((a) => a.activity),
      holdOff: getHoldOffToday(d).items.slice(0, 3).map((a) => a.activity),
    });
  }
  return out;
}
