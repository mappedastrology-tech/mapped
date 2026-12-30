/**
 * /birth-chart: the free chart agrees with the app's own, and what the page
 * says about its example and about birthdays without a time is true.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE_BIRTH, birthChartFor } from "../src/lib/calculators/birthChart";
import { BIRTH_CHART_ANSWER, BIRTH_CHART_QUESTIONS, DAY_CHECK, EXAMPLE_SAYS, HOUSES, PLANETS } from "../src/lib/calculators/birthChartCopy";
import { calculatorAddressFor } from "../src/lib/calculators/shortAddresses";
import { calculateChart } from "../src/lib/astro/calculateChart";
import { getPlanetLongitude, julday } from "../src/lib/astro/ephemeris";
import { WAITING, opening } from "../src/lib/calculators/waitingCopy";
import { SIGNS } from "../src/lib/calculators/bigThreeCopy";
import { readFileSync } from "node:fs";
import { resolveBirthOffset } from "../src/lib/astro/birthTimezone";

const at = (c: ReturnType<typeof birthChartFor>, n: string) => c!.planets.find((p) => p.name === n)!;

test("the free chart is the chart an account shows", () => {
  const free = birthChartFor(EXAMPLE_BIRTH)!;
  const app = calculateChart({ name: "", birthDate: EXAMPLE_BIRTH.birthDate, birthTime: EXAMPLE_BIRTH.birthTime!, latitude: EXAMPLE_BIRTH.latitude, longitude: EXAMPLE_BIRTH.longitude, timezone: EXAMPLE_BIRTH.timezone }) as unknown as { planets: { name: string; absPosition: number; house: number }[] };
  for (const p of free.planets) {
    const q = app.planets.find((x) => x.name === p.name)!;
    assert.equal(p.absPosition, q.absPosition);
    assert.equal(p.house, q.house);
  }
  assert.equal(free.planets.length, 10);
  assert.equal(free.houses.length, 12);
});

test("what the page says about its example is true", () => {
  const c = birthChartFor(EXAMPLE_BIRTH)!;
  assert.deepEqual([at(c, "Sun").sign, at(c, "Sun").house], ["Pis", 7]);
  assert.equal(at(c, "Moon").sign, "Ari");
  assert.equal(c.rising, "Vir");
  assert.deepEqual(c.planets.filter((p) => p.house === 6).map((p) => p.name), ["Mercury", "Mars", "Saturn"]);
  // EXAMPLE_SAYS was written for exactly these signs and houses.
  assert.equal(c.planets.map((p) => `${p.sign}${p.house}`).join(" "), "Pis7 Ari8 Aqu6 Ari7 Pis6 Sco2 Pis6 Cap5 Cap5 Sco3");
  assert.deepEqual(Object.keys(EXAMPLE_SAYS), c.planets.map((p) => p.name));
  const most = Math.max(...Array.from({ length: 12 }, (_, i) => c.planets.filter((p) => p.house === i + 1).length));
  assert.equal(most, 3);
  assert.ok(c.aspects.some((x) => x.aspect === "square" && [x.p1Name, x.p2Name].sort().join() === "Moon,Uranus"));
});

test("without a birth time there are no houses and no rising sign", () => {
  const c = birthChartFor({ ...EXAMPLE_BIRTH, birthTime: null })!;
  assert.equal(c.timed, false);
  assert.equal(c.houses.length, 0);
  assert.equal(c.rising, null);
  assert.ok(c.planets.every((p) => p.house === null));
  // The Moon went into Taurus the next day, so look at a day it really changed.
  const next = birthChartFor({ ...EXAMPLE_BIRTH, birthDate: "1994-03-15", birthTime: null })!;
  assert.deepEqual(next.either.Moon, ["Ari", "Tau"]);
});

test("the share of days a sign changes, as printed on the page", () => {
  const sign = (l: number) => Math.floor((((l % 360) + 360) % 360) / 30);
  let days = 0, moon = 0, sun = 0;
  for (let t = Date.UTC(DAY_CHECK.from, 0, 1); t < Date.UTC(DAY_CHECK.to + 1, 0, 1); t += 864e5) {
    const d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
    const jd = (h: number) => julday(y, m, day, h - resolveBirthOffset("America/Chicago", 41.88, -87.63, y, m, day, h).offsetHours);
    const a = jd(0), b = jd(23.99);
    days++;
    if (sign(getPlanetLongitude(a, "Moon")) !== sign(getPlanetLongitude(b, "Moon"))) moon++;
    if (sign(getPlanetLongitude(a, "Sun")) !== sign(getPlanetLongitude(b, "Sun"))) sun++;
  }
  assert.equal(days, DAY_CHECK.days);
  assert.equal(Math.round((moon / days) * 100), DAY_CHECK.moon);
  assert.equal(Math.round((sun / days) * 100), DAY_CHECK.sun);
});

test("the words", () => {
  assert.equal(PLANETS.length, 10);
  assert.equal(HOUSES.length, 12);
  const all = [BIRTH_CHART_ANSWER, ...BIRTH_CHART_QUESTIONS.flatMap((x) => [x.q, x.a]), ...HOUSES.map((h) => h.text), ...PLANETS.map((p) => p.about)].join(" ");
  assert.doesNotMatch(all, /—|plain words/i);
});

test("other spellings of the address", () => {
  assert.equal(calculatorAddressFor("/BirthChart"), "/birth-chart");
  assert.equal(calculatorAddressFor("/birth%20chart"), "/birth-chart");
  assert.equal(calculatorAddressFor("/birth-chart"), null);
});

test("every sign has an opening for each of the four cards", () => {
  for (const [planet, bySign] of Object.entries(WAITING)) {
    assert.deepEqual(Object.keys(bySign).sort(), [...SIGNS].sort(), planet);
    for (const pair of Object.values(bySign)) for (const x of pair) {
      assert.match(x, /[.]$/);
      assert.doesNotMatch(x, /—|--|'/);
    }
  }
  assert.deepEqual(opening("One thing — here. Then it's more."), ["One thing, here.", "Then it’s more."]);
});

test("folded parts stay in the page, and a jump opens them", () => {
  const guide = readFileSync("src/components/calculators/BirthChartGuide.tsx", "utf8");
  for (const id of ["read", "planets", "houses", "time", "free", "how"]) assert.match(guide, new RegExp(`<Fold id="${id}"`));
  assert.match(readFileSync("src/components/calculators/CalcShell.tsx", "utf8"), /<OpenOnJump \/>/);
});
