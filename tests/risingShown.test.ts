/**
 * The rising sign is one of the first things people look for in a chart. The
 * wheel stopped naming it on Dec 25 2026 and left only an unlabeled mark.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calculateChart } from "../src/lib/astro/calculateChart";
import { storedRising } from "../src/lib/storedRising";

type Degree = { sign: string; signNum: number; position: number; absPosition: number };
const born = { name: "Test", birthDate: "1994-06-15", birthTime: "15:20", latitude: 29.7604, longitude: -95.3698, timezone: "America/Chicago" };
const chart = (over = {}) => calculateChart({ ...born, ...over } as never) as unknown as { houses: (Degree & { number: number })[]; ascendant: Degree; bigThree: { rising: string } };

test("the chart page and a person's page say the rising sign under the name, and list it third", () => {
  for (const f of ["src/app/(tabs)/you/page.tsx", "src/app/(tabs)/maps/person/ChartTab.tsx"]) {
    const src = readFileSync(f, "utf8");
    assert.match(src, /className="cs-big3"/, f);
    assert.match(src, /slice\(0, 2\)[^\n]*[rR]ising[^\n]*slice\(2\)/, f);
  }
});

test("a chart saved before the rising degree was stored still has it, and it is a true degree or nothing", () => {
  const c = chart(), row = { unknown_time: false, ascendant: null, houses: c.houses, house_system: "placidus", zodiac_system: "tropical" };
  assert.equal(storedRising(row)?.sign, c.bigThree.rising);
  assert.ok(Math.abs(storedRising(row)!.absPosition - c.ascendant.absPosition) < 0.01);
  assert.deepEqual(storedRising({ ...row, ascendant: c.ascendant }), c.ascendant);
  const w = chart({ houseSystem: "whole_sign" });
  assert.equal(storedRising({ ...row, houses: w.houses, house_system: "whole_sign" }), null, "a whole-sign cusp is not the rising degree");
  assert.equal(storedRising({ ...row, unknown_time: true }), null);
});
