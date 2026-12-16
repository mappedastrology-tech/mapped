/**
 * The Chinese zodiac pop-up on the profile.
 *
 * Year boundaries are checked against published Chinese New Year dates
 * (Hong Kong Observatory / Travel China Guide): the Horse year runs
 * 17 Feb 2026 to 5 Feb 2027, the Goat year begins 6 Feb 2027, the Snake
 * year began 29 Jan 2025. The 2026 "offending Tai Sui" list in almanac
 * sources is Horse (own year), Rat (clash), Ox (harm) and Rabbit (break).
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { ZODIAC_ANIMALS, ZODIAC_ELEMENTS } from "../src/lib/chineseZodiac";
import {
  ANIMAL_GUIDE, ELEMENT_GUIDE, POLARITY_GUIDE, BASICS, CAVEAT,
  INNER_ANIMAL_LINE, SECRET_ANIMAL_LINE, SECRET_ANIMAL_NEEDS_TIME,
  currentZodiacYear, relationsToYear, elementToYear, triangleOf, clashOf, secretFriendOf,
  stemBranchName, formatZodiacDate,
} from "../src/lib/chineseZodiacGuide";

test("the current year is the Yang Fire Horse until Chinese New Year 2027", () => {
  const y = currentZodiacYear(new Date("2026-12-15T12:00:00Z"))!;
  assert.equal(y.yearName, "Yang Fire Horse");
  assert.equal(y.chineseName, "Bing Wu");
  assert.equal(y.start, "2026-02-17");
  assert.equal(y.end, "2027-02-05");
  assert.equal(y.next.yearName, "Yin Fire Goat");
  assert.equal(y.next.start, "2027-02-06");
});

test("the year flips at Chinese New Year, not 1 January", () => {
  assert.equal(currentZodiacYear(new Date("2026-01-20T12:00:00Z"))!.animal, "Snake");
  assert.equal(currentZodiacYear(new Date("2026-01-20T12:00:00Z"))!.start, "2025-01-29");
  assert.equal(currentZodiacYear(new Date("2027-02-07T12:00:00Z"))!.animal, "Goat");
});

test("stem-branch names follow the 60-year cycle", () => {
  assert.equal(stemBranchName(1984), "Jia Zi");
  assert.equal(stemBranchName(2016), "Bing Shen");
  assert.equal(stemBranchName(2026), "Bing Wu");
  assert.equal(stemBranchName(2027), "Ding Wei");
});

test("2026 relations match the almanacs' offending-Tai-Sui list", () => {
  const kinds = (a: (typeof ZODIAC_ANIMALS)[number]) => relationsToYear(a, "Horse").map((r) => r.kind);
  assert.deepEqual(kinds("Horse"), ["own"]);
  assert.deepEqual(kinds("Rat"), ["clash"]);
  assert.deepEqual(kinds("Ox"), ["harm"]);
  assert.deepEqual(kinds("Rabbit"), ["break"]);
  assert.deepEqual(kinds("Tiger"), ["triangle"]);
  assert.deepEqual(kinds("Dog"), ["triangle"]);
  assert.deepEqual(kinds("Goat"), ["harmony"]);
  assert.deepEqual(kinds("Rooster"), ["neutral"]);
  // Only those four are "take care" signs in a Horse year.
  const care = ZODIAC_ANIMALS.filter((a) => relationsToYear(a, "Horse").some((r) => r.tone === "care"));
  assert.deepEqual([...care].sort(), ["Horse", "Ox", "Rabbit", "Rat"]);
});

test("punishment pairs are named when nothing else warns (Rat in a Rabbit year, Dog in an Ox year)", () => {
  assert.deepEqual(relationsToYear("Rat", "Rabbit").map((r) => r.kind), ["punishment"]);
  assert.deepEqual(relationsToYear("Dog", "Ox").map((r) => r.kind), ["punishment"]);
});

test("triangles, clashes and secret friends", () => {
  assert.deepEqual(triangleOf("Horse"), ["Tiger", "Horse", "Dog"]);
  assert.deepEqual(triangleOf("Rooster"), ["Ox", "Snake", "Rooster"]);
  assert.equal(clashOf("Rooster"), "Rabbit");
  assert.equal(secretFriendOf("Rooster"), "Dragon");
  assert.equal(secretFriendOf("Ox"), "Rat");
  for (const a of ZODIAC_ANIMALS) assert.equal(secretFriendOf(secretFriendOf(a)), a);
});

test("every element pairing gets a full sentence", () => {
  for (const a of ZODIAC_ELEMENTS) for (const b of ZODIAC_ELEMENTS) {
    const t = elementToYear(a, b);
    assert.ok(t.endsWith("."), t);
    assert.ok(!t.includes("undefined"), t);
    assert.ok(!t.includes(":"), t);
  }
  assert.match(elementToYear("Water", "Fire"), /water puts out fire/);
  assert.match(elementToYear("Wood", "Fire"), /wood feeds fire/);
});

test("copy is plain, complete sentences framed as tradition", () => {
  const all = [
    BASICS, CAVEAT, INNER_ANIMAL_LINE, SECRET_ANIMAL_LINE, SECRET_ANIMAL_NEEDS_TIME,
    ...Object.values(ELEMENT_GUIDE), ...Object.values(POLARITY_GUIDE),
    ...Object.values(ANIMAL_GUIDE).flatMap((g) => [g.summary, g.strengths, g.watchOuts, g.yearTheme]),
    ...ZODIAC_ANIMALS.flatMap((a) => ZODIAC_ANIMALS.flatMap((b) => relationsToYear(a, b).map((r) => r.text))),
  ];
  for (const t of all) {
    assert.ok(/[.!?]$/.test(t.trim()), `ends without a full stop: ${t}`);
    assert.ok(!t.includes("—"), `em dash: ${t}`);
    assert.ok(!/\bwill (happen|meet|marry|get|lose|win)\b/i.test(t), `predicts an event: ${t}`);
  }
  for (const g of Object.values(ANIMAL_GUIDE)) {
    assert.match(g.strengths, /said to/);
    assert.match(g.watchOuts, /^Tradition says/);
    assert.match(g.yearTheme, /traditionally/);
  }
});

test("dates read in words", () => {
  assert.equal(formatZodiacDate("2026-02-17"), "February 17, 2026");
});

test("profile opens the pop-up from both zodiac spots and hides the hour animal without a birth time", () => {
  const src = readFileSync("src/app/(tabs)/profile/ProfilePageContent.tsx", "utf8");
  assert.match(src, /<ChineseZodiacSheet/);
  assert.equal((src.match(/setZodiacOpen\(true\)/g) ?? []).length, 2);
  assert.match(src, /row\?\.unknownTime\s*\?\s*`\$\{zodiac\.yearName\} \\u00B7 \$\{zodiac\.innerAnimal\} month`/);
  const sheet = readFileSync("src/components/ChineseZodiacSheet.tsx", "utf8");
  assert.match(sheet, /unknownTime \? "Needs a birth time" : zodiac\.secretAnimal/);
});

test("sentences that mix in animal names are plain strings, so no spaces get lost when compiled", async () => {
  const { matchesLine, clashLine } = await import("../src/components/ChineseZodiacSheet");
  assert.equal(
    matchesLine(["Ox", "Snake"], "Dragon"),
    "In tradition your closest allies are the Ox and the Snake, because the three of you share a friendly triangle on the zodiac wheel. The Dragon is your “secret friend”, another pairing tradition treats as a good fit.",
  );
  for (const a of ZODIAC_ANIMALS) {
    const tri = triangleOf(a).filter((x) => x !== a);
    const line = matchesLine(tri, secretFriendOf(a));
    assert.match(line, new RegExp(`The ${secretFriendOf(a)} is your`));
    assert.ok(!/[a-z][A-Z]|[A-Za-z]is your/.test(line.replace(/The \w+ is your/, "")), line);
    assert.match(clashLine(clashOf(a)), new RegExp(`^The ${clashOf(a)} sits`));
  }
  // No JSX text runs that sit right against an {expression} in the sheet.
  const sheet = readFileSync("src/components/ChineseZodiacSheet.tsx", "utf8");
  assert.ok(!/&[a-z]+;/.test(sheet), "HTML entities in JSX text");
  assert.ok(!/[A-Za-z,.]\s*\{(zodiac|year|friend|clash|allies|formatZodiacDate|stemBranchName)/.test(sheet.replace(/`[^`]*`/g, "")), "JSX text next to an expression");
});
