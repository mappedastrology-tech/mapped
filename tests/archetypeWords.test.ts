import { test } from "node:test";
import assert from "node:assert/strict";
import { ARCHETYPES } from "@/lib/resonance/archetypes";
import { ANIMAL_GUIDES } from "@/lib/resonance/animals";
import { FACET_ABOUT, behindText, shortText, sidesInOrder, strongestTraits, whyMatched } from "@/lib/resonance/shortText";
import { FACET_ORDER } from "@/lib/resonance/traits";

const whole = (s: string) => { assert.match(s, /^[A-Z].*\.$/); assert.doesNotMatch(s, /[\u2013\u2014]|undefined| {2}|\.\./, s); };

test("all 96 archetypes have their own short wording, in whole sentences", () => {
  assert.equal(ARCHETYPES.length, 96);
  const lines = new Set<string>();
  for (const a of ARCHETYPES) {
    const t = shortText(a.id);
    assert.ok(t, a.id);
    whole(t.line); whole(t.means);
    assert.equal(t.life.length, 4);
    for (const l of t.life) { whole(l.text); assert.ok(l.title && !l.title.endsWith("."), l.title); }
    lines.add(t.line);
  }
  assert.equal(lines.size, 96, "no two archetypes share a line");
  assert.equal(shortText("arch.nope.nope"), null);
});

test("a second archetype never repeats what the first one already said", () => {
  for (const a of ARCHETYPES) for (const b of ARCHETYPES) {
    const t = behindText(b.id, a.id);
    if (a.id === b.id) { assert.equal(t, null); continue; }
    assert.ok(t); whole(t);
    for (const sentence of t.split(/(?<=\.) /)) assert.ok(!shortText(a.id)!.means.includes(sentence), `${a.id} / ${b.id}: ${sentence}`);
  }
});

test("why a match was chosen names two things for every animal", () => {
  for (const g of ANIMAL_GUIDES) {
    const s = whyMatched(ARCHETYPES[0].traits, g.traits);
    whole(s); assert.match(s, /both about .+, and .+/);
  }
});

test("strongest traits and sides", () => {
  const lines = strongestTraits(ARCHETYPES[0].traits);
  assert.equal(new Set(lines).size, 6);
  lines.forEach(whole);
  FACET_ORDER.forEach((f) => whole(FACET_ABOUT[f]));
  const facets = Object.fromEntries(FACET_ORDER.map((f, i) => [f, i * 10])) as Record<(typeof FACET_ORDER)[number], number>;
  assert.deepEqual(sidesInOrder(facets), [...FACET_ORDER].reverse());
});
