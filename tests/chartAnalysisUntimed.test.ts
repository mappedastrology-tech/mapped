/**
 * An untimed chart has no houses. The Insights tab used to say "12 empty
 * houses" while the rest of the page said houses can't be calculated.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyzeChart } from "../src/lib/chartAnalysis";
import { calculateChart } from "../src/lib/astro/calculateChart";

test("no birth time: no house findings at all", () => {
  const c = calculateChart({ name: "T", birthDate: "1990-05-15", birthTime: "12:00", unknownTime: true, latitude: 30.27, longitude: -97.74, timezone: "America/Chicago" } as never) as unknown as {
    planets: { name: string; sign: string; position: number; absPosition: number; house: number | null; retrograde: boolean }[];
    aspects: never[];
  };
  const planets = c.planets.map((p) => ({ ...p, house: null }));
  const a = analyzeChart(planets as never, [], c.aspects);
  assert.deepEqual(a.emptyHouses, []);
  assert.deepEqual(a.houseEmphasis, []);
  assert.deepEqual(a.angularPlanets, []);
});

test("the /you backfill does not refetch an untimed chart for its missing Midheaven", () => {
  const src = readFileSync("src/app/(tabs)/you/page.tsx", "utf8");
  assert.match(src, /hasLilith && \(chartData\.midheaven \|\| chartData\.unknownTime\)/);
});
