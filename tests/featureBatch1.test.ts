import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const journal = readFileSync("src/app/(tabs)/journal/JournalClient.tsx", "utf8");
const nav = readFileSync("src/components/BottomNav.tsx", "utf8");
const tarot = readFileSync("src/app/(tabs)/tarot/TarotPageContent.tsx", "utf8");

test("free writing is filed as free writing, and prompts aren't called the horoscope", () => {
  assert.match(journal, /if \(pt === "\(free write\)"\) return "heavy";/);
  assert.doesNotMatch(journal, /From your horoscope/);
  assert.doesNotMatch(journal, /Tonight&rsquo;s prompt/);
});

test("bottom nav links are named for screen readers", () => {
  assert.match(nav, /aria-label=\{tab\.name\}/);
  assert.match(nav, /aria-current=\{isActive \? "page" : undefined\}/);
});

test("decks you don't own sit under their own heading", () => {
  assert.match(tarot, /Not in your collection yet/);
});
