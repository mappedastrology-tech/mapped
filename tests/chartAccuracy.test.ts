/** What the Insights tab says about a chart has to be true of that chart. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyzeChart, type Planet } from "../src/lib/chartAnalysis";
import { calculateChart } from "../src/lib/astro/calculateChart";
import { detectContradictions, detectStelliums } from "../src/lib/contradictions";
import { getSectInterpretation } from "../src/lib/chartInsights";
import { getSectLight } from "../src/lib/rulers";

const SIGNS = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"];
const at = (name: string, abs: number, house: string | null = null): Planet => ({ name, sign: SIGNS[Math.floor(abs / 30)], signNum: Math.floor(abs / 30), position: abs % 30, absPosition: abs, house, retrograde: false });
const link = (p1Name: string, p2Name: string, aspect: string) => ({ p1Name, p2Name, aspect, orbit: 1, aspectDegrees: 0 });

test("by day Mars asks the most and by night Saturn does, everywhere it is said", () => {
  for (const [house, day] of [["Tenth_House", true], ["Second_House", false]] as const) {
    const planets = [at("Sun", 100, house), at("Moon", 200, "Second_House")];
    const hardest = day ? "Mars" : "Saturn", kindest = day ? "Jupiter" : "Venus";
    const light = getSectLight(planets, []), sect = analyzeChart(planets, [], []).sect;
    assert.deepEqual([light?.malefic, sect?.malefic, light?.benefic, sect?.benefic], [hardest, hardest, kindest, kindest]);
    assert.match(getSectInterpretation(day).summary, new RegExp(`${hardest} is the planet that asks the most of you`));
  }
});

test("a yod is found and points at the right planet", () => {
  // Venus and Mars 60 degrees apart, both 150 from Saturn.
  const planets = [at("Venus", 0), at("Mars", 60), at("Saturn", 210)];
  const yods = analyzeChart(planets, [], [link("Venus", "Mars", "sextile")]).patterns.filter((p) => p.type === "yod");
  assert.equal(yods.length, 1);
  assert.equal(yods[0].details.apex, "Saturn");
  const wide = analyzeChart([at("Venus", 0), at("Mars", 60), at("Saturn", 214)], [], [link("Venus", "Mars", "sextile")]);
  assert.equal(wide.patterns.filter((p) => p.type === "yod").length, 0, "more than 3 degrees off is not a yod");
});

test("Chiron, the Nodes and Lilith are not counted as planets", () => {
  const planets = [at("Sun", 10, "First_House"), at("Moon", 15, "First_House"), at("Mars", 100, "Fourth_House")];
  const points = [at("Chiron", 45, "First_House"), at("Lilith", 190, "Seventh_House"), at("North Node", 20, "First_House")];
  const a = analyzeChart(planets, [], [link("Sun", "Lilith", "opposition"), link("Sun", "Mars", "square"), link("Lilith", "Mars", "square"), link("Moon", "Chiron", "sextile")], points);
  assert.deepEqual([a.elementBalance.fire, a.elementBalance.earth, a.elementBalance.air, a.elementBalance.water], [2, 0, 0, 1]);
  assert.deepEqual(a.patterns, []);
  assert.deepEqual(a.angularPlanets, ["Sun", "Moon", "Mars"]);
  assert.deepEqual(a.houseEmphasis, []);
  assert.deepEqual(a.unaspectedPlanets, ["Moon"], "a link to Chiron is not a link to a planet");
});

test("the same group of planets is told once", () => {
  for (let y = 1965; y < 2008; y++) {
    const c = calculateChart({ name: "T", birthDate: `${y}-02-11`, birthTime: "09:20", latitude: 29.76, longitude: -95.37, timezone: "America/Chicago" }) as unknown as { planets: Planet[]; houses: never[]; aspects: never[]; specialPoints: Planet[] };
    const signs = detectStelliums(c.planets).map((s) => [...s.planets].sort().join());
    for (const p of analyzeChart(c.planets, c.houses, c.aspects, c.specialPoints).patterns.filter((x) => x.type === "stellium")) {
      assert.equal(p.details.locationType, "house");
      assert.ok(!signs.includes([...p.planets].sort().join()), `${y}`);
      assert.ok(p.planets.length >= 3 && !p.planets.some((n) => /Chiron|Node|Lilith/.test(n)));
    }
  }
});

test("a tension needs a planet of your own, and none that a whole generation shares", () => {
  assert.equal(detectContradictions([at("Pluto", 220), at("Uranus", 250)]).length, 0);
  assert.equal(detectContradictions([at("Sun", 220), at("Uranus", 250)]).length, 0);
  assert.equal(detectContradictions([at("Jupiter", 220), at("Saturn", 250)]).length, 0);
  assert.equal(detectContradictions([at("Moon", 220), at("Mars", 340)]).length, 0, "Scorpio and Pisces get along");
  assert.equal(detectContradictions([at("Moon", 95), at("Saturn", 280)]).length, 1, "Cancer against Capricorn");
});

test("the page doesn't call common things rare", () => {
  const src = readFileSync("src/components/ChartInsightsPanel.tsx", "utf8");
  assert.doesNotMatch(src, /extremely rare|Rare findings|Most people don't have these/i);
});
