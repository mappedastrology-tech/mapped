/** The free transit chart (/transit-chart): the same list a member sees, strongest first. */
import { calculateChart } from "@/lib/astro/calculateChart";
import { calculateTransits } from "@/lib/astro/calculateTransits";
import type { PairBirth } from "./pair";

export interface Touch { transitPlanet: string; transitSign: string; natalPlanet: string; natalSign: string; aspect: string; startDate?: string; exactDate?: string; endDate?: string }

/** `day` is the visitor's own date, YYYY-MM-DD. */
export function touchesFor(b: PairBirth, day: string): Touch[] {
  const c = calculateChart({ name: "", birthDate: b.birthDate, birthTime: b.birthTime ?? "12:00", unknownTime: !b.birthTime, latitude: b.latitude, longitude: b.longitude, timezone: b.timezone }) as unknown as
    { planets: { name: string; sign: string; absPosition: number; house: number | null }[]; houses: { number: number; absPosition: number }[] };
  // Without a birth time the Moon could be seven degrees away from here, which is wider than any of these links.
  const natalPlanets = b.birthTime ? c.planets : c.planets.filter((p) => p.name !== "Moon");
  const { transitAspects } = calculateTransits({ natalPlanets, natalHouses: c.houses, transitDate: day } as Parameters<typeof calculateTransits>[0]) as unknown as { transitAspects: Touch[] };
  return transitAspects;
}
