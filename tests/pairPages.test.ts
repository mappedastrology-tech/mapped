/** /compatibility-chart and /composite-chart: the counts they print, and what a missing birth time leaves out. */
import test from "node:test";
import assert from "node:assert/strict";
import { blendFor, chartOf, connectionFor } from "../src/lib/calculators/pair";
import { PAIR_CHECK } from "../src/lib/calculators/compatibilityCopy";
import { calculateSynastry } from "../src/lib/astro/calculateSynastry";
import { buildConnectionReading } from "../src/lib/astro/connectionReading";
import { isPersonal } from "../src/lib/astro/linkRules";
import { SIGN_ELEMENT } from "../src/lib/astro/constants";

const YOU = { birthDate: "1990-07-04", birthTime: "09:05", latitude: 41.88, longitude: -87.63, timezone: "America/Chicago" };
const THEM = { birthDate: "1988-11-20", birthTime: "21:40", latitude: 34.05, longitude: -118.24, timezone: "America/Los_Angeles" };

test("the averages for made-up pairs", () => {
  let s = 7;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const two = (n: number) => String(n).padStart(2, "0");
  const born = () => {
    const d = new Date(Date.UTC(1960, 0, 1) + Math.floor(r() * 18263) * 864e5);
    return { birthDate: d.toISOString().slice(0, 10), birthTime: `${two(Math.floor(r() * 24))}:${two(Math.floor(r() * 60))}`, latitude: 41.88, longitude: -87.63, timezone: "America/Chicago" };
  };
  const pool = Array.from({ length: 400 }, () => chartOf(born()));
  const sun = (c: (typeof pool)[number]) => SIGN_ELEMENT[c.planets.find((p) => p.name === "Sun")!.sign];
  const same: number[] = [], other: number[] = []; let links = 0, both = 0;
  for (let i = 0; i < 4000; i++) {
    const a = pool[Math.floor(r() * 400)], b = pool[Math.floor(r() * 400)];
    if (a === b) continue;
    const x = buildConnectionReading(calculateSynastry(a, b, "partner"), "Sam", "partner");
    (sun(a) === sun(b) ? same : other).push(x.score);
    links += x.all.filter(isPersonal).length;
    if (x.strengths.length && x.growth.length) both++;
  }
  const mean = (n: number[]) => Math.round(n.reduce((a, b) => a + b, 0) / n.length), pairs = same.length + other.length;
  assert.deepEqual({ pairs, links: Math.round(links / pairs), same: mean(same), other: mean(other), average: mean([...same, ...other]) }, PAIR_CHECK);
  assert.ok(both / pairs > 0.99, "nearly every pair has easy links and harder ones");
});

test("a missing birth time leaves that person's Moon out", () => {
  const r = connectionFor(YOU, { ...THEM, birthTime: null }, "Sam", "friend");
  assert.deepEqual(r.missing, { you: false, them: true });
  assert.ok(r.all.every((l) => l.p2Name !== "Moon"));
  assert.ok(connectionFor(YOU, THEM, "Sam", "partner").strengths.length > 0);
});

test("the blend is the halfway point, and needs both times for the rising sign", () => {
  // Cancer and Scorpio meet in Virgo, as both pages say.
  const b = blendFor(YOU, THEM);
  assert.equal(b.sun, "Vir");
  assert.ok(b.rising && b.saturn);
  assert.equal(blendFor({ ...YOU, birthTime: null }, THEM).rising, null);
});
