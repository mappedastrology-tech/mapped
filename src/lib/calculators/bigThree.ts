/**
 * The free zodiac calculator (/zodiac): Sun, Moon and rising sign. Runs in the
 * visitor's browser and is loaded only when they press the button.
 *
 * Without a birth time there is no rising sign, and the Moon (now and then the
 * Sun too) may have changed sign that day. Those days give both signs and the
 * clock time of the change, never a guess from noon.
 */
import { resolveBirthOffset } from "@/lib/astro/birthTimezone";
import { getHouses, getPlanetLongitude, julday } from "@/lib/astro/ephemeris";
import { SIGNS, type Sign } from "./bigThreeCopy";

export interface ZodiacBirth {
  birthDate: string;
  birthTime: string | null;
  latitude: number;
  longitude: number;
  timezone: string;
}

/** One sign, or the two it moved between that day and the minute it changed. */
export type DaySign = { sign: Sign } | { sign: Sign; then: Sign; at: string };

export type BigThree = (
  | { kind: "exact"; sun: Sign; moon: Sign; rising: Sign; risingNear: Sign | null }
  | { kind: "day"; sun: DaySign; moon: DaySign }
) & { /** Null when it changed sign that day and there is no birth time. */ venus: Sign | null; mars: Sign | null };

const signOf = (lon: number): Sign => SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)];

/** 14.6 → "2:36 PM" */
export function clock12(hour: number): string {
  const m = Math.min(1439, Math.max(0, Math.floor(hour * 60)));
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function bigThreeFor(b: ZodiacBirth): BigThree | null {
  const [y, m, d] = b.birthDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  const jdAt = (hour: number) => julday(y, m, d, hour - resolveBirthOffset(b.timezone, b.latitude, b.longitude, y, m, d, Math.min(23.99, Math.max(0, hour))).offsetHours);

  if (b.birthTime) {
    const [h, n] = b.birthTime.split(":").map(Number);
    const jd = jdAt(h + n / 60);
    const rising = (t: number) => signOf(getHouses(t, b.latitude, b.longitude).ascendant);
    const r = rising(jd);
    // Birth times are often rounded, and the rising sign changes about every two hours.
    const near = [rising(jd - 5 / 1440), rising(jd + 5 / 1440)].find((x) => x !== r) ?? null;
    return { kind: "exact", sun: signOf(getPlanetLongitude(jd, "Sun")), moon: signOf(getPlanetLongitude(jd, "Moon")), rising: r, risingNear: near, venus: signOf(getPlanetLongitude(jd, "Venus")), mars: signOf(getPlanetLongitude(jd, "Mars")) };
  }

  const day = (body: "Sun" | "Moon"): DaySign => {
    const at = (hour: number) => signOf(getPlanetLongitude(jdAt(hour), body));
    const first = at(0), last = at(23 + 59 / 60);
    if (first === last) return { sign: first };
    let lo = 0, hi = 23 + 59 / 60;
    while (hi - lo > 1 / 120) { const mid = (lo + hi) / 2; if (at(mid) === first) lo = mid; else hi = mid; }
    return { sign: first, then: last, at: clock12(hi) };
  };
  const allDay = (body: "Venus" | "Mars") => { const [first, last] = [0, 23 + 59 / 60].map((h) => signOf(getPlanetLongitude(jdAt(h), body))); return first === last ? first : null; };
  return { kind: "day", sun: day("Sun"), moon: day("Moon"), venus: allDay("Venus"), mars: allDay("Mars") };
}
