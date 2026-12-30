import { test } from "node:test";
import assert from "node:assert/strict";
import { eveningOf, moonName, moonPull, moonShape, noticeMost, signLines, step } from "../src/lib/blog/moon";
import { checkDraft } from "../scripts/blog-check";

const NEW = "2027-01-07T20:25:06Z", FULL = "2027-01-22T12:17:00Z";

test("the Moon beside each date has the shape it has that evening", () => {
  assert.equal(moonShape(NEW), 0);
  assert.equal(moonShape(FULL), 4);
  assert.equal(moonShape(eveningOf("2027-01-10")), 1);
  assert.equal(moonShape(eveningOf("2027-01-15")), 2);
  assert.equal(moonName(moonShape("2027-01-29T10:56:00Z")), "Last quarter Moon");
});

test("the tarot invitation says what a free account really gets", () => {
  assert.deepEqual(moonPull(NEW, 0), { name: "New Moon", cards: ["What to start", "What will help it grow", "What to watch for"], from: "January 6", to: "January 8" });
  assert.equal(moonPull(FULL, 4)?.cards.length, 3);
  assert.equal(moonPull("2027-01-15T20:35:00Z", 2), null);
});

test("steps and signs come out of the saved words", () => {
  assert.deepEqual(step("Get quiet. Sit down."), { name: "Get quiet", text: "Sit down." });
  const lines = signLines({ heading: "h", body: "Read yours.\n\n- Aries: Career. Plant a title.\n- Taurus: Travel. Plan a trip.\n- Capricorn: You. Rest." });
  assert.equal(lines.length, 3);
  assert.deepEqual(noticeMost(lines, "Capricorn").most.map((l) => l.sign), ["Capricorn", "Aries"]);
});

test("a moon draft needs its moment, its ritual and all twelve signs", () => {
  const { fix } = checkDraft({ kind: "article", category: "moon", title: "t", dek: "d", answer: "a", explainer_sections: [{ heading: "When?", body: "b", role: "when" }] }, new Set());
  for (const want of ["needs moon", '"ritual"', '"signs"']) assert.ok(fix.some((f) => f.includes(want)), want);
});
