/**
 * The reading on a connection used to say everything twice.
 * The overview pasted in the Strengths list, one stock line covered every
 * lunar node link, and the joins left double full stops.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { calculateComposite } from "@/lib/astro/calculateComposite";
import { calculateSynastry } from "@/lib/astro/calculateSynastry";
import { ALL_COPY, fillNames, linkAstrology, linkMeaning, linkTopic, mirrorToNorthNode } from "@/lib/astro/connectionCopy";
import { buildConnectionReading, isEasy, type Relationship } from "@/lib/astro/connectionReading";
import { posToSign } from "@/lib/astro/constants";

const PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
type Pt = { name: string; sign: string; signNum: number; position: number; absPosition: number };

/** Made-up positions from a seeded generator: no real person's chart. */
function chart(seed: number, unknownTime = false) {
  let x = seed * 7919 + 13;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648) * 360;
  const at = (name: string, lon: number): Pt => ({ name, ...posToSign(lon) });
  const node = rnd();
  return {
    planets: PLANETS.map((n) => at(n, rnd())),
    specialPoints: [at("Chiron", rnd()), at("Lilith", rnd()), at("North Node", node), at("South Node", node + 180)],
    vertex: at("Vertex", rnd()),
    houses: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, ...posToSign(seed * 11 + i * 30) })),
    unknownTime,
  };
}

const sentences = (s: string) => s.split(/(?<=[.?!])\s+/).filter(Boolean);

test("every line reads cleanly in both directions", () => {
  for (const [group, pairs] of Object.entries(ALL_COPY)) {
    for (const [key, copy] of Object.entries(pairs)) {
      for (const kind of ["easy", "hard", "meet", "south"] as const) {
        const template = copy[kind];
        if (!template) continue;
        for (const readerIsA of [true, false]) {
          const text = fillNames(template, "Sam", readerIsA);
          const where = `${group} ${key} ${kind}: ${text}`;
          assert.ok(!/[{}]|undefined|\.\.|\.,|\s{2}|—/.test(text), where);
          assert.match(text, /^[A-Z].*[.?]$/, where);
          assert.ok(!/plain words/i.test(text), where);
          // Advice is addressed to the reader, so it can't tell them to ask or let themselves.
          assert.ok(!/\b(Ask|Let|Tell|Check that) you\b/.test(text), where);
        }
      }
    }
  }
});

test("a reading never says the same sentence twice, for any relationship", () => {
  for (let i = 1; i <= 150; i++) {
    const relationship = (["partner", "family", "friend"] as Relationship[])[i % 3];
    const syn = calculateSynastry(chart(i), chart(i + 500), relationship);
    const r = buildConnectionReading(syn, "Sam", relationship);
    const partner = relationship === "partner";
    const lines = [
      ...r.overview,
      ...[...r.strengths, ...r.growth, ...r.deeper].map((l) => linkMeaning(l, "Sam", partner)),
      ...r.themes.map((t) => (t.link ? linkMeaning(t.link, "Sam", partner) : t.summary)),
    ];
    const all = lines.flatMap(sentences);
    assert.equal(new Set(all).size, all.length, `pair ${i} repeats: ${all.filter((s, n) => all.indexOf(s) !== n).join(" | ")}`);
    assert.ok(!lines.some((l) => /\.\.|\.,/.test(l)), `pair ${i} has a broken join`);
    const topics = [...r.strengths, ...r.growth].map((l) => linkTopic(l, partner));
    assert.equal(new Set(topics).size, topics.length);
  }
});

test("Strengths and Growth areas hold planets only, on the right side", () => {
  for (let i = 1; i <= 100; i++) {
    const r = buildConnectionReading(calculateSynastry(chart(i), chart(i + 300), "partner"), "Sam", "partner");
    for (const l of [...r.strengths, ...r.growth]) {
      assert.ok(PLANETS.includes(l.p1Name) && PLANETS.includes(l.p2Name), `${l.p1Name} ${l.p2Name}`);
    }
    assert.ok(r.strengths.every((l) => !["square", "opposition"].includes(l.aspect) && isEasy(l)));
    assert.ok(r.growth.every((l) => !["trine", "sextile"].includes(l.aspect)));
  }
});

test("swapping the two people swaps who does what", () => {
  const mine = linkMeaning({ p1Name: "Mars", p2Name: "Moon", aspect: "square" }, "Sam", true);
  const theirs = linkMeaning({ p1Name: "Moon", p2Name: "Mars", aspect: "square" }, "Sam", true);
  assert.match(mine, /^You move fast .* Sam can feel hurt/);
  assert.match(theirs, /^Sam moves fast .* you can feel hurt/);
  assert.match(linkAstrology({ p1Name: "Moon", p2Name: "Mars", aspect: "square" }, "Sam"), /Your Moon and Sam's Mars/);
});

test("a South Node link is the North Node link it mirrors, and counts once", () => {
  assert.deepEqual(
    mirrorToNorthNode({ p1Name: "Moon", p2Name: "South Node", aspect: "sextile" }),
    { p1Name: "Moon", p2Name: "North Node", aspect: "trine" },
  );
  const syn = calculateSynastry(chart(4), chart(9), "partner");
  assert.ok(syn.crossAspects.every((a) => a.p1Name !== "South Node" && a.p2Name !== "South Node"));
  assert.equal(syn.crossAspects.length, syn.totalAspects);
});

test("an unknown birth time takes the Moon and the Vertex out of the comparison", () => {
  const syn = calculateSynastry(chart(4), chart(9, true), "partner");
  assert.ok(syn.crossAspects.every((a) => a.p2Name !== "Moon" && a.p2Name !== "Vertex"));
  assert.ok(syn.crossAspects.some((a) => a.p1Name === "Moon"), "the reader's own Moon stays");
  // A reading saved before that rule still drops them.
  const old = calculateSynastry(chart(4), chart(9), "partner");
  assert.ok(buildConnectionReading(old, "Sam", "partner", { them: true }).all.every((a) => a.p2Name !== "Moon"));
});

test("a composite chart with an unknown birth time has no houses or Rising", () => {
  const known = calculateComposite({ chart1: chart(4), chart2: chart(9) });
  assert.equal(known.houses.length, 12);
  assert.ok(known.bigThree.rising && known.bigThree.moon);
  const c = calculateComposite({ chart1: chart(4), chart2: chart(9, true) });
  assert.equal(c.houses.length, 0);
  assert.equal(c.bigThree.rising, undefined);
  assert.ok(c.planets.every((p) => p.house === null));
  assert.ok(c.aspects.every((a) => a.p1Name !== "Moon" && a.p2Name !== "Moon"));
});

test("Sun and Moon themes name whose planet is whose", () => {
  let checked = 0;
  for (let i = 1; i <= 300; i++) {
    const syn = calculateSynastry(chart(i), chart(i + 700), "family");
    for (const t of syn.themes) {
      if (!["Natural Understanding", "Push and Pull Dynamic"].includes(t.title) || !/^Your (Sun|Moon) and their/.test(t.summary)) continue;
      assert.ok(t.link && t.summary.startsWith(`Your ${t.link.p1Name} and their ${t.link.p2Name}`));
      checked++;
    }
  }
  assert.ok(checked > 20);
});

test("Connections page: unknown times are sent, and family patterns read the parent's planet first", () => {
  const page = readFileSync("src/app/(tabs)/maps/page.tsx", "utf8");
  assert.equal(page.match(/unknownTime: formUnknownTime \|\| !formBirthTime,/g)?.length, 2);
  assert.equal(page.match(/const key = `\$\{asp\.p2Name\}→\$\{asp\.p1Name\}`;/g)?.length, 2);
  assert.ok(!page.includes("`${asp.p1Name}→${asp.p2Name}`"));
});
