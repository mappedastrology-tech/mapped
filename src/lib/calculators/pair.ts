/**
 * Two people's charts, for /compatibility-chart and /composite-chart. The same
 * engines and the same words as Connections in the app.
 */
import { calculateChart } from "@/lib/astro/calculateChart";
import { calculateComposite } from "@/lib/astro/calculateComposite";
import { calculateSynastry } from "@/lib/astro/calculateSynastry";
import { buildConnectionReading, type ConnectionReading, type Relationship } from "@/lib/astro/connectionReading";

export interface PairBirth { birthDate: string; birthTime: string | null; latitude: number; longitude: number; timezone: string }

export const chartOf = (b: PairBirth) => calculateChart({
  name: "", birthDate: b.birthDate, birthTime: b.birthTime ?? "12:00", unknownTime: !b.birthTime, latitude: b.latitude, longitude: b.longitude, timezone: b.timezone,
}) as unknown as Parameters<typeof calculateSynastry>[0] & Parameters<typeof calculateComposite>[0]["chart1"];

export function connectionFor(you: PairBirth, them: PairBirth, name: string, relation: Relationship): ConnectionReading & { missing: { you: boolean; them: boolean } } {
  const missing = { you: !you.birthTime, them: !them.birthTime };
  return { ...buildConnectionReading(calculateSynastry(chartOf(you), chartOf(them), relation), name, relation, missing), missing };
}

export interface Blend { sun: string; moon: string | null; rising: string | null; saturn: number | null; venus: string; timed: boolean }

export function blendFor(you: PairBirth, them: PairBirth): Blend {
  const c = calculateComposite({ chart1: chartOf(you), chart2: chartOf(them) });
  const at = (n: string) => c.planets.find((p) => p.name === n);
  return { sun: at("Sun")!.sign, moon: at("Moon")?.sign ?? null, rising: c.bigThree.rising ?? null, saturn: at("Saturn")?.house ?? null, venus: at("Venus")!.sign, timed: !c.missingTime };
}
