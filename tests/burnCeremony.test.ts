import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const journal = readFileSync("src/app/(tabs)/journal/JournalClient.tsx", "utf8");
const burn = readFileSync("src/components/journal/BurnCeremony.tsx", "utf8");

test("a burnt entry is never saved", () => {
  // The only save in the file sits first inside "if (!isBurn)".
  assert.match(journal, /if \(!isBurn\) \{\s*(\/\/[^\n]*\s*)*if \(!addEntry\(entry\)\)/);
  assert.equal(journal.match(/addEntry\(/g)?.length, 1);
});

test("the journal uses the new ceremony and clears the words when it ends", () => {
  assert.match(journal, /<BurnCeremony/);
  assert.match(journal, /onBurnt=\{\(\) => \{[\s\S]*?setComposeText\(""\)/);
  assert.doesNotMatch(journal, /\/images\/candle\.webp/);
});

test("burning takes a deliberate press-and-hold, with a keyboard path", () => {
  assert.match(burn, /onPointerDown/);
  assert.match(burn, /onKeyDown=\{\(e\) => \{ if \(\(e\.key === " " \|\| e\.key === "Enter"\)/);
  assert.match(burn, /Press and hold to burn/);
});

test("reduced motion gets a fade, not fire", () => {
  assert.match(burn, /prefers-reduced-motion: reduce/);
});

test("the ceremony stores and sends nothing", () => {
  assert.doesNotMatch(burn, /fetch\(|localStorage|sessionStorage|supabase/);
});
