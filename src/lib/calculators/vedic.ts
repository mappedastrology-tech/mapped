/**
 * The free Vedic chart (/vedic-birth-chart): the same settings a member gets
 * when they choose the Vedic zodiac (Lahiri, whole signs, mean nodes).
 */
import { calculateChart } from "@/lib/astro/calculateChart";
import { currentDasha, vimshottariDasha } from "@/lib/astro/vedic/dasha";
import type { VedicDetails } from "@/lib/astro/vedic/vedicChart";
import type { PairBirth } from "./pair";

export interface VedicResult {
  timed: boolean;
  bodies: { name: string; sign: string; western: string; star: string; pada: number; retrograde: boolean }[];
  /** Two when the birth time is missing and the Moon crossed into the next one that day. */
  stars: string[];
  moonSigns: string[];
  rising: string | null;
  /** The planet whose period of life they are in now, and when it began and ends. */
  period: { lord: string; start: string; end: string } | null;
}

/** Where the nine Vedic planets sit in the Western chart, under their Western names. */
const WEST: Record<string, string> = { Rahu: "North Node", Ketu: "South Node" };

export function vedicFor(b: PairBirth, now = new Date()): VedicResult | null {
  const cast = (birthTime: string, sidereal: boolean) => calculateChart({
    name: "", birthDate: b.birthDate, birthTime, unknownTime: !b.birthTime, latitude: b.latitude, longitude: b.longitude, timezone: b.timezone,
    ...(sidereal ? { zodiacSystem: "sidereal" as const, ayanamsa: "lahiri" } : {}),
  }) as unknown as { vedic?: VedicDetails; planets: { name: string; sign: string }[]; specialPoints: { name: string; sign: string }[] };
  const noon = b.birthTime ?? "12:00", v = cast(noon, true).vedic, west = cast(noon, false);
  if (!v) return null;
  const moonAt = (t: string) => cast(t, true).vedic!.grahas.find((g) => g.name === "Moon")!;
  const moons = b.birthTime ? [v.grahas.find((g) => g.name === "Moon")!] : [moonAt("00:00"), moonAt("23:59")];
  const life = b.birthTime ? currentDasha(vimshottariDasha(v.moonLongitude, new Date(v.birthUtc)), now) : null;
  const all = [...west.planets, ...west.specialPoints];
  return {
    timed: !!b.birthTime,
    bodies: v.grahas.map((g) => ({ name: g.name, sign: g.sign, western: all.find((p) => p.name === (WEST[g.name] ?? g.name))!.sign, star: g.nakshatra, pada: g.pada, retrograde: g.retrograde && !WEST[g.name] })),
    stars: [...new Set(moons.map((m) => m.nakshatra))], moonSigns: [...new Set(moons.map((m) => m.sign))],
    rising: v.ascendant?.sign ?? null,
    period: life && { lord: life.maha.lord, start: life.maha.start.toISOString().slice(0, 10), end: life.maha.end.toISOString().slice(0, 10) },
  };
}
