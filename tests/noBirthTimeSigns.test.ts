/**
 * No birth time: a Sun or Moon that changed sign that day could be either
 * sign, and nothing may state the noon one as fact.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { composeBigThreeReading, composeEitherReading } from "../src/lib/bigThreeReading";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("both readings are given, and what the Moon is is said once", () => {
  const [first, second] = composeEitherReading("moon", ["Sco", "Sag"]);
  assert.equal(first, composeBigThreeReading({ sun: "Sco", moon: "Sco" }).moon);
  assert.match(first, /Moon in Scorpio/);
  assert.match(second, /^With your Moon in Sagittarius/);
  const [sunA, sunB] = composeEitherReading("sun", ["Pis", "Ari"]);
  assert.match(sunA, /^The Sun is/);
  assert.doesNotMatch(sunB, /^The Sun is/);
  assert.ok(sunB.length > 40);
});

test("the birth form starts with no time, and asks for one or a tick", () => {
  const src = read("src/app/chart/new/page.tsx");
  assert.match(src, /const \[birthTime, setBirthTime\] = useState\(""\)/);
  assert.doesNotMatch(src, /"12:00"/, "noon is being offered as a real time again");
  assert.match(src, /\(birthTime \|\| unknownTime\) && location/);
  assert.match(src, /setBirthTime\(data\.unknown_time \? "" : String\(data\.birth_time \|\| ""\)/, "editing shows the noon placeholder as theirs");
});

test("the chart comes with both signs when there is no birth time", () => {
  const src = read("src/app/api/chart/calculate/route.ts");
  assert.match(src, /if \(!data\.unknownTime\) return NextResponse\.json\(result\)/);
  assert.match(src, /previewSun: sunSignRange\(day\), previewMoon: moonSignRange\(day\)/);
});

test("the chart page names both, and gives no Moon degree it can't know", () => {
  const src = read("src/app/chart/result/page.tsx");
  assert.match(src, /signText\(label, sign\)/);
  assert.match(src, /signText\(planet\.name, planet\.sign\)/);
  assert.match(src, /unknownTime && planet\.name === "Moon"/);
  assert.match(src, /Birth time unknown/);
  assert.doesNotMatch(src, /\(approx\)/);
  assert.match(src, /either=\{\{ sun: either\.Sun, moon: either\.Moon \}\}/);
});

test("onboarding names both Sun signs too", () => {
  const src = read("src/app/onboarding/page.tsx");
  assert.match(src, /result\.previewSun = sunSignRange\(/);
  assert.match(src, /The Sun changed sign on the day you were born/);
});
