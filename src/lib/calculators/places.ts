/**
 * The free part of the places map (/astrocartography): three of a chart's 44
 * lines and the listed city each one runs closest to. The whole map is part of
 * Mapped+, so the rest is only counted here.
 */
import { calculateAstrocartography } from "@/lib/astro/calculateAstrocartography";
import { resolveBirthOffset } from "@/lib/astro/birthTimezone";
import { linesNear, readLines, type PlaceLine, type RawLine } from "@/lib/astro/places/places";
import type { PlaceCity } from "@/lib/astro/places/cities";
import type { PairBirth } from "./pair";

export interface PlacePick { line: PlaceLine; city: PlaceCity; miles: number }
export interface PlacesResult { picks: PlacePick[]; home: { line: PlaceLine; miles: number } | null; more: PlacePick[]; total: number }

export const SHOWN = ["Sun", "Venus", "Jupiter"];

export function placesFor(b: PairBirth): PlacesResult | null {
  if (!b.birthTime) return null;
  const [y, m, d] = b.birthDate.split("-").map(Number), [h, n] = b.birthTime.split(":").map(Number);
  const { offsetHours } = resolveBirthOffset(b.timezone, b.latitude, b.longitude, y, m, d, h + n / 60);
  const utc = new Date(Date.UTC(y, m - 1, d, h, n) - offsetHours * 36e5);
  const raw = calculateAstrocartography({
    birthYear: utc.getUTCFullYear(), birthMonth: utc.getUTCMonth() + 1, birthDay: utc.getUTCDate(), birthHourUtc: utc.getUTCHours() + utc.getUTCMinutes() / 60 + utc.getUTCSeconds() / 3600,
    birthLat: b.latitude, birthLng: b.longitude,
  }).lines as RawLine[];
  const lines = readLines(raw).filter((l) => l.planet !== "Chiron");
  /** The city a planet's four lines come closest to. */
  const best = (planet: string): PlacePick | null => lines.filter((l) => l.planet === planet && l.near[0])
    .map((line) => ({ line, city: line.near[0].city, miles: line.near[0].miles })).sort((a, z) => a.miles - z.miles)[0] ?? null;
  const some = (names: string[]) => names.map(best).filter((x): x is PlacePick => !!x);
  return { picks: some(SHOWN), more: some(["Moon", "Mars", "Mercury", "Saturn", "Neptune", "Uranus"]), home: linesNear(b.latitude, b.longitude, lines)[0] ?? null, total: lines.length };
}
