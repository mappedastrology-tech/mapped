import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { LINES, LINE_KEYS, MOUNTS, PARTS, firstPart, handX, isLine, partName, shortTags } from "../src/lib/palmLines";
import { SECTION_ORDER, type PalmReading, type ReadingSection } from "../src/lib/palmistry";

const sec = (key: string, x: Partial<ReadingSection> = {}): ReadingSection => ({ key, title: `${key} title`, observed: "", meaning: "", ...x });
const reading = (...keys: string[]): PalmReading => ({ summary: "", closing: "", sections: keys.map((k) => sec(k)) });

test("the painting is a left palm, so a right hand is the mirrored one", () => {
  // Thumb on the left of the painting: that's a left palm. The page used to show it as the right.
  const venus = MOUNTS.find((m) => m.name === "Venus")!, moon = MOUNTS.find((m) => m.name === "Moon")!;
  assert.ok(handX(venus.x, "left") < handX(moon.x, "left"), "left palm: thumb side on the left");
  assert.ok(handX(venus.x, "right") > handX(moon.x, "right"), "right palm: thumb side on the right");
  assert.match(readFileSync("src/components/palm/PalmHand.tsx", "utf8"), /hand === "right" \? "translate\(1254 0\) scale\(-1 1\)"/);
});

test("every part a reading can have has a name and an explanation", () => {
  for (const { key } of SECTION_ORDER) assert.ok(isLine(key) ? LINES[key].where && LINES[key].about : PARTS[key]?.what, key);
  assert.equal(LINE_KEYS.length, 4);
  assert.match(LINES.lifeLine.where, /not how long you’ll live/);
});

test("a reading opens on the heart line, or on what it has", () => {
  assert.equal(firstPart(reading("handShape", "fateLine", "heartLine")), "heartLine");
  assert.equal(firstPart(reading("handShape", "fateLine")), "fateLine");
  assert.equal(firstPart(reading("mounts")), "mounts");
  assert.equal(firstPart(reading()), "");
});

test("a part Mapped doesn't know keeps its own title, and long tags are dropped", () => {
  assert.equal(partName(sec("simian")), "simian title");
  assert.equal(partName(sec("headLine")), "Head line");
  assert.deepEqual(shortTags(sec("headLine", { keywords: ["warm ", "", "someone who never forgets", "very loyal", "open", "bold"] })), ["warm", "very loyal", "open"]);
});
