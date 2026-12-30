/**
 * The free birth chart (/birth-chart): the wheel and where each planet sits.
 * The same engine as the signed-in chart (lib/astro/calculateChart), with the
 * same settings a new account starts on, so the two can't disagree. Runs in
 * the visitor's browser and is loaded only when they press the button; the
 * page's own example is worked out when the site is built.
 */
import { calculateChart } from "@/lib/astro/calculateChart";
import type { WheelBody, WheelCusp } from "@/lib/chartWheel/geometry";
import type { ZodiacBirth } from "./bigThree";

/** A planet and where it was. `house` is null without a birth time. */
export interface PlacedPlanet extends WheelBody { sign: string; house: number | null }

export interface BirthChart {
  timed: boolean;
  /** The Sun, the Moon and the eight planets, in the usual order. */
  planets: PlacedPlanet[];
  /** Twelve cusps, or none without a birth time. */
  houses: WheelCusp[];
  /** The exact rising degree and its sign, when the time is known. */
  ascendant: number | null;
  rising: string | null;
  /** The other sign, when a few minutes would change the rising sign. */
  risingNear: string | null;
  aspects: { p1Name: string; p2Name: string; aspect: string }[];
  /** Without a birth time, each planet that changed sign that day, with both signs. */
  either: Record<string, [string, string]>;
  /** So far north or south that Placidus houses can't be drawn, and Porphyry ones were used. */
  polar: boolean;
}

const TEN = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

export function birthChartFor(b: ZodiacBirth): BirthChart | null {
  const [y, m, d] = b.birthDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  const timed = !!b.birthTime;
  const c = calculateChart({
    name: "", birthDate: b.birthDate, birthTime: b.birthTime ?? "12:00", unknownTime: !timed,
    latitude: b.latitude, longitude: b.longitude, timezone: b.timezone,
  }) as {
    planets: { name: string; sign: string; absPosition: number; house: number | null; retrograde: boolean }[];
    houses: { number: number; absPosition: number }[];
    ascendant: { sign: string; absPosition: number } | null;
    risingCusp: { alternate: string } | null;
    aspects: { p1Name: string; p2Name: string; aspect: string }[];
    eitherSign: Record<string, [string, string]>;
    polarFallback: boolean;
  };
  const planets = TEN.map((n) => c.planets.find((p) => p.name === n)).filter((p) => !!p)
    .map((p) => ({ name: p.name, sign: p.sign, absPosition: p.absPosition, house: timed ? p.house : null, retrograde: p.retrograde }));
  return {
    timed, planets,
    houses: c.houses.map((h) => ({ number: h.number, absPosition: h.absPosition })),
    ascendant: c.ascendant?.absPosition ?? null,
    rising: c.ascendant?.sign ?? null,
    risingNear: c.risingCusp?.alternate ?? null,
    aspects: c.aspects.filter((a) => TEN.includes(a.p1Name) && TEN.includes(a.p2Name)).map((a) => ({ p1Name: a.p1Name, p2Name: a.p2Name, aspect: a.aspect })),
    either: timed ? {} : c.eitherSign,
    polar: timed && c.polarFallback,
  };
}

/** The birthday the page uses to show a whole chart. It belongs to nobody. */
export const EXAMPLE_BIRTH: ZodiacBirth = { birthDate: "1994-03-14", birthTime: "18:20", latitude: 29.4246, longitude: -98.4951, timezone: "America/Chicago" };
