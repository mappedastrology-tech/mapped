/**
 * Everything Places works out from the lines themselves: how far a city is from
 * one, how strong that is, and which color a line wears. The lines come from
 * calculateAstrocartography; nothing here moves them.
 */
import { distanceToLine } from "../lineDistance";
import { PLACE_CITIES, type PlaceCity } from "./cities";
import { ANGLE_IS, PLACE_LINES, type PlaceAngle } from "./meanings";

export interface RawLine { planet: string; angle: string; points: [number, number][] }
export interface PlaceLine { key: string; planet: string; angle: PlaceAngle; label: string; points: [number, number][]; near: { city: PlaceCity; miles: number }[] }
export type Strength = "Strong" | "Noticeable" | "Faint";

export const PLACE_PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "North Node"];
export const PLACE_ANGLES: PlaceAngle[] = ["ASC", "DSC", "MC", "IC"];
const MILES_PER_DEGREE = 69.1;

export const lineKey = (planet: string, angle: string) => `${planet}|${angle}`;
export const milesFrom = (lat: number, lng: number, points: [number, number][]) => distanceToLine(lat, lng, points) * MILES_PER_DEGREE;

/**
 * One set of words for strength, used on every part of the page. Astrologers
 * disagree on reach: astro.com says at least 150 miles, Jim Lewis said 300 to
 * 400 in 1976 and up to 700 by 1982. So 150 and 350 are the steps, and nothing
 * past 700 is shown.
 */
export function strengthOf(miles: number): Strength | null {
  return miles <= 150 ? "Strong" : miles <= 350 ? "Noticeable" : miles <= 700 ? "Faint" : null;
}

/** "About 60 miles", in steps a map this size can honestly claim. */
export function milesWord(miles: number): string {
  return miles < 25 ? "less than 25 miles" : `about ${Math.round(miles / 10) * 10} miles`;
}

/** The lines the page can talk about, each with the listed cities it reaches, nearest first. */
export function readLines(raw: RawLine[]): PlaceLine[] {
  return raw.flatMap((l) => {
    const angle = l.angle as PlaceAngle;
    if (!PLACE_LINES[l.planet] || !ANGLE_IS[angle] || l.points.length < 2) return [];
    const near = PLACE_CITIES.map((city) => ({ city, miles: milesFrom(city.lat, city.lng, l.points) }))
      .filter((c) => c.miles <= 700).sort((a, b) => a.miles - b.miles);
    return [{ key: lineKey(l.planet, angle), planet: l.planet, angle, label: `${l.planet}, ${ANGLE_IS[angle].part.toLowerCase()}`, points: l.points, near }];
  });
}

/** Every line that reaches a place, nearest first. */
export function linesNear(lat: number, lng: number, lines: PlaceLine[]): { line: PlaceLine; miles: number }[] {
  return lines.map((line) => ({ line, miles: milesFrom(lat, lng, line.points) })).filter((l) => l.miles <= 700).sort((a, b) => a.miles - b.miles);
}

const STEP: Record<Strength, number> = { Strong: 0, Noticeable: 1, Faint: 2 };
/**
 * The cities a group of lines reaches, strong ones first. Within a step the
 * lines keep the order they were given in, which for a question is best answer
 * first, so the list opens on the same line as the globe.
 */
export function citiesFor(lines: PlaceLine[], country?: string | null): { city: PlaceCity; line: PlaceLine; miles: number }[] {
  const best = new Map<string, { city: PlaceCity; line: PlaceLine; miles: number; rank: number }>();
  lines.forEach((line, order) => {
    for (const { city, miles } of line.near) {
      if (country && city.country !== country) continue;
      const rank = STEP[strengthOf(miles)!] * 100 + order, had = best.get(city.name);
      if (!had || rank < had.rank) best.set(city.name, { city, line, miles, rank });
    }
  });
  return [...best.values()].sort((a, b) => a.rank - b.rank || a.miles - b.miles);
}

/** The listed city closest to a point on the map. */
export function nearestCity(lat: number, lng: number): { city: PlaceCity; miles: number } {
  return PLACE_CITIES.map((city) => ({ city, miles: milesFrom(lat, lng, [[city.lat, city.lng]]) })).sort((a, b) => a.miles - b.miles)[0];
}

/** The line to open on: the first that passes a listed city closely enough to notice. */
export function firstLine(lines: PlaceLine[]): PlaceLine | undefined {
  return lines.find((l) => (l.near[0]?.miles ?? Infinity) <= 350) ?? lines[0];
}

/* ─── Color ─── */

/** [light, dark]. Each reads at 5 to 1 or better against the name tag's own text. */
export const LINE_COLORS: [string, string][] = [
  ["#a80f2e", "#ff7080"], ["#8f5200", "#ffc453"], ["#00664a", "#79dfb2"], ["#5620ae", "#c6a6ff"], ["#00607a", "#62def5"], ["#8a1a9c", "#eb94ff"],
  ["#1c44b0", "#94b8ff"], ["#b03608", "#ff9a5c"], ["#545c00", "#d2dc85"], ["#b52f58", "#ffb3c8"], ["#5f3a1a", "#ffe6a8"],
];
/**
 * A planet's four lines are always four colors, and the next planet's differ
 * too, so every tap changes the color. With 11 colors for 44 lines the color
 * says "a different line", and the name tag says which one.
 */
export function colorIndex(planet: string, angle: PlaceAngle): number {
  return (Math.max(0, PLACE_PLANETS.indexOf(planet)) + PLACE_ANGLES.indexOf(angle) * 4) % LINE_COLORS.length;
}
/** Colors for lines that are on show together. No two of them match, up to 11. */
export function litColors(lines: PlaceLine[]): Map<string, number> {
  const out = new Map<string, number>(), used = new Set<number>();
  for (const l of lines) {
    let i = colorIndex(l.planet, l.angle);
    for (let n = 0; n < LINE_COLORS.length && used.has(i); n++) i = (i + 1) % LINE_COLORS.length;
    used.add(i); out.set(l.key, i);
  }
  return out;
}
