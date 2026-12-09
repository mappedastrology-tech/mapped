import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { greetingNameSize } from "../src/lib/greeting";

const ruler = readFileSync("src/lib/chartRuler.ts", "utf8");
const advice = [...ruler.matchAll(/advice: "((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
const home = readFileSync("src/app/(tabs)/home/page.tsx", "utf8");

test("chart advice doesn't scold the reader", () => {
  assert.ok(advice.length > 100);
  for (const a of advice) {
    assert.doesNotMatch(a, /^(Stop|Don't) /, a);
    assert.doesNotMatch(a, /fix that immediately|kryptonite|you're so busy|helps nobody|will make you sick/i, a);
  }
});

test("chart advice doesn't shout in capitals", () => {
  for (const a of advice) assert.doesNotMatch(a, /\b(IS|BIG|ONE|WITHOUT)\b/, a);
});

test("chart advice drops the 'it's not X, it's Y' lines that were flagged", () => {
  for (const a of advice) {
    assert.doesNotMatch(a, /it's not distraction|isn't a flaw|isn't a phase|that's not nitpicking|that's not balance|it's not weakness/, a);
  }
});

test("the greeting name shrinks as it gets longer", () => {
  assert.equal(greetingNameSize("Taylor"), 54);
  assert.equal(greetingNameSize("Alexandria"), 46);
  assert.equal(greetingNameSize("Bartholomewss"), 40);
  assert.equal(greetingNameSize("Maximilianacon"), 40);
  assert.equal(greetingNameSize("Wolfeschlegelsteinhausen"), 34);
});

test("the greeting name wraps instead of running off screen, and sits below the greeting", () => {
  assert.match(home, /overflowWrap: "anywhere"/);
  assert.match(home, /fontSize: greetingNameSize\(firstName\)/);
  assert.doesNotMatch(home, /text-\[54px\] leading-\[1\.0\] -mt-1/);
});
