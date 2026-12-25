/**
 * The rules behind Connections, held to outside references.
 *
 * What used to be wrong: every pair had 5 to 8 degrees of room, so two people
 * had about 58 links; the score counted every conjunction as easy and added
 * points for hard Saturn and Pluto links, so half of all couples got 78 or
 * more and nobody got under 58.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { calculateComposite } from "@/lib/astro/calculateComposite";
import { calculateSynastry } from "@/lib/astro/calculateSynastry";
import { buildConnectionReading, scoreOf } from "@/lib/astro/connectionReading";
import { angleDiff, posToSign } from "@/lib/astro/constants";
import { balanceOf, findLink, linkLimit, toneOf } from "@/lib/astro/linkRules";
import { buildAreas, linkSky } from "@/lib/astro/person/areas";

const PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const POINTS = ["Chiron", "Lilith", "North Node", "Vertex"];
const DEGREES: Record<string, number> = { conjunction: 0, opposition: 180, trine: 120, square: 90, sextile: 60 };

/** Made-up positions. Mercury and Venus stay near the Sun, as they do in the sky. */
function chart(seed: number, unknownTime = false) {
  let x = (seed * 48271) % 2147483647;
  const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) rnd();
  const at = (name: string, lon: number) => ({ name, ...posToSign(lon) });
  const sun = rnd() * 360, node = rnd() * 360;
  const lon: Record<string, number> = { Sun: sun, Mercury: sun + (rnd() - 0.5) * 50, Venus: sun + (rnd() - 0.5) * 90 };
  return {
    planets: PLANETS.map((n) => at(n, lon[n] ?? rnd() * 360)),
    specialPoints: [at("Chiron", rnd() * 360), at("Lilith", rnd() * 360), at("North Node", node), at("South Node", node + 180)],
    vertex: at("Vertex", rnd() * 360),
    unknownTime,
  };
}
const pairs = Array.from({ length: 400 }, (_, i) => [chart(i + 1), chart(i + 5001)] as const);
const read = (a: ReturnType<typeof chart>, b: ReturnType<typeof chart>) => buildConnectionReading(calculateSynastry(a, b, "partner"), "June", "partner");

test("every link is really that angle, that close, and none is missed", () => {
  for (const [a, b] of pairs.slice(0, 60)) {
    const list = (c: ReturnType<typeof chart>) => [...c.planets, ...c.specialPoints.filter((p) => p.name !== "South Node"), c.vertex];
    const want: string[] = [];
    for (const p of list(a)) for (const q of list(b)) for (const [aspect, d] of Object.entries(DEGREES)) {
      const orb = Math.round(Math.abs(angleDiff(p.absPosition, q.absPosition) - d) * 100) / 100;
      if (orb <= linkLimit(aspect, p.name, q.name)) want.push(`${p.name} ${aspect} ${q.name} ${orb}`);
    }
    const got = calculateSynastry(a, b, "partner").crossAspects.map((l) => `${l.p1Name} ${l.aspect} ${l.p2Name} ${l.orb}`);
    assert.deepEqual(got.sort(), want.sort());
  }
});

test("limits: widest for the Sun and Moon, a few degrees for points and slow planets", () => {
  for (const aspect of Object.keys(DEGREES)) {
    const [light, planet, slow, shared, point] = [["Sun", "Venus"], ["Venus", "Mars"], ["Venus", "Pluto"], ["Neptune", "Pluto"], ["Venus", "North Node"]].map(([a, b]) => linkLimit(aspect, a, b));
    assert.ok(light >= planet && planet >= slow && slow >= shared && shared >= point, aspect);
    assert.ok(light <= 7 && point <= 3, aspect);
    assert.equal(linkLimit(aspect, "Sun", "Pluto"), linkLimit(aspect, "Pluto", "Sun"));
  }
  assert.equal(findLink("Venus", 10, "Mars", 16), null);
  assert.deepEqual(findLink("Sun", 10, "Mars", 16), ["conjunction", 6]);
  assert.deepEqual(findLink("Sun", 359, "Moon", 3), ["conjunction", 4]);
});

test("a conjunction is as easy or as hard as its two planets", () => {
  const tone = (p1Name: string, aspect: string, p2Name: string) => toneOf({ p1Name, p2Name, aspect });
  assert.equal(tone("Mars", "conjunction", "Saturn"), 2);
  assert.equal(tone("Moon", "conjunction", "Saturn"), 2);
  assert.equal(tone("Pluto", "conjunction", "Venus"), 1);
  assert.equal(tone("Sun", "conjunction", "Venus"), 0);
  assert.equal(tone("Moon", "conjunction", "Chiron"), 1);
  assert.equal(tone("Moon", "opposition", "North Node"), 1);
  assert.equal(tone("Sun", "opposition", "Moon"), 1);
  assert.equal(tone("Mars", "opposition", "Saturn"), 2);
  assert.equal(tone("Mercury", "square", "Mercury"), 2);
  for (const a of [...PLANETS, ...POINTS]) for (const b of [...PLANETS, ...POINTS]) for (const aspect of Object.keys(DEGREES)) {
    assert.equal(tone(a, aspect, b), tone(b, aspect, a), `${a} ${aspect} ${b}`);
    if (aspect === "trine" || aspect === "sextile") assert.equal(tone(a, aspect, b), 0);
  }
});

test("hard links lower the score, points and shared slow planets leave it alone", () => {
  const l = (p1Name: string, aspect: string, p2Name: string, orb = 1) => ({ p1Name, p2Name, aspect, orb });
  const base = [l("Sun", "trine", "Moon"), l("Venus", "square", "Saturn")];
  const s = scoreOf(base);
  assert.ok(scoreOf([...base, l("Mars", "conjunction", "Saturn")]) < s);
  assert.ok(scoreOf([...base, l("Moon", "square", "Pluto")]) < s, "a hard Pluto link used to add points");
  assert.ok(scoreOf([...base, l("Venus", "trine", "Mars")]) > s);
  assert.ok(scoreOf([...base, l("Venus", "trine", "Mars", 0.2)]) > scoreOf([...base, l("Venus", "trine", "Mars", 4.8)]), "closer counts more");
  assert.equal(scoreOf([...base, l("Sun", "conjunction", "North Node"), l("Pluto", "square", "Uranus")]), s);
  assert.equal(scoreOf([]), 50);
});

test("scores spread out, use every label, and don't depend on who is reading", () => {
  const scores: number[] = [], labels = new Set<string>();
  for (const [a, b] of pairs) {
    const [mine, theirs] = [read(a, b), read(b, a)];
    assert.equal(mine.score, theirs.score);
    assert.equal(mine.all.length, theirs.all.length);
    scores.push(mine.score);
    labels.add(mine.label);
  }
  scores.sort((a, b) => a - b);
  const at = (q: number) => scores[Math.floor(q * scores.length)];
  assert.ok(at(0.5) >= 54 && at(0.5) <= 63, `middle ${at(0.5)}`);
  assert.ok(at(0.84) - at(0.16) >= 20, `spread ${at(0.16)} to ${at(0.84)}`);
  assert.ok(at(0.9) < 85, "most couples can't all be close matches");
  assert.equal(labels.size, 7, [...labels].join(", "));
});

test("the score, the sentence and the five marks tell the same story", () => {
  const none = Object.fromEntries(PLANETS.map((p) => [p, null]));
  for (const [a, b] of pairs) {
    const r = read(a, b);
    const { areas } = buildAreas(r.all, "June", "partner", none, none);
    const marks = areas.filter((x) => x.links.length).map((x) => x.verdict as number);
    if (r.score >= 80) assert.ok(marks.filter((v) => v === 0).length >= marks.filter((v) => v === 2).length, `score ${r.score}, marks ${marks}`);
    if (r.score <= 35) assert.ok(marks.filter((v) => v === 2).length >= marks.filter((v) => v === 0).length, `score ${r.score}, marks ${marks}`);
    if (r.score >= 65) assert.match(r.overview[0], /easy ones/);
    if (r.score < 42) assert.match(r.overview[0], /take effort/);
    // The words at the top of a panel come from a link that agrees with its mark.
    for (const x of areas) if (x.links.length && x.verdict !== 1) assert.equal(toneOf(x.links[0]), x.verdict);
  }
});

test("a comparison saved by the old rules loses its loose links on the page", () => {
  const old = {
    crossAspects: [
      { p1Name: "Venus", p2Name: "Mars", aspect: "trine", orb: 6.9 },
      { p1Name: "Sun", p2Name: "Lilith", aspect: "square", orb: 5 },
      { p1Name: "Sun", p2Name: "Moon", aspect: "trine", orb: 5.5 },
    ],
    fatedContacts: [], themes: [], harmony: 3, tension: 0,
  };
  assert.deepEqual(buildConnectionReading(old, "June", "partner").all.map((l) => l.p2Name), ["Moon"]);
  assert.ok(balanceOf(old.crossAspects.slice(2)) > 0);
});

test("a missing birth time never claims an exact distance", () => {
  const l = { p1Name: "Sun", p2Name: "Mars", aspect: "trine", orb: 0.04 };
  assert.match(linkSky(l), /It's exact\.$/);
  assert.match(linkSky(l, undefined, true), /within about 1° of exact, and a missing birth time can move that a little\.$/);
  const syn = calculateSynastry(chart(3), chart(8, true), "friend");
  assert.ok(syn.crossAspects.every((x) => x.p2Name !== "Moon" && x.p2Name !== "Vertex"));
});

test("a blended chart keeps Chiron and the node to a few degrees", () => {
  for (const [a, b] of pairs.slice(0, 80)) {
    for (const x of calculateComposite({ chart1: a, chart2: b }).aspects) {
      if ([x.p1Name, x.p2Name].some((n) => POINTS.includes(n))) assert.ok(x.orbit <= 3, `${x.p1Name} ${x.aspect} ${x.p2Name} ${x.orbit}`);
    }
  }
});

test("Connections compares the two charts again when it loads", () => {
  const page = readFileSync("src/app/(tabs)/maps/page.tsx", "utf8");
  assert.match(page, /synastry: calculateSynastry\(\s*mine as any/);
  assert.match(page, /sameComparison\(was\?\.synastry, conn\.synastry\)/);
  assert.match(page, /return `\$\{SYNASTRY_VERSION\}\|` \+ familyMembers/);
});
