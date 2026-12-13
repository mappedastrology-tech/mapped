import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ALL_CARDS, getCardImagePath } from "../src/lib/tarot";

/**
 * Desktop tarot is the mobile tarot page, not a separate screen.
 *
 * WebTarot used to carry its own deck list (every desktop pull was a major
 * arcana) and later its own drag-only three-card spread, which auto-saved,
 * never reversed and had dead tiles. Rendering the mobile page keeps the
 * two identical: the full 78-card deck, every spread, save-on-tap, past
 * readings, the question box and reversals.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

test("desktop tarot renders the mobile tarot page", () => {
  const src = strip(read("src/components/web/WebTarot.tsx"));
  assert.match(src, /import TarotPageContent from "@\/app\/\(tabs\)\/tarot\/TarotPageContent"/);
  assert.match(src, /<TarotPageContent \/>/);
  assert.doesNotMatch(src, /Year Ahead/);
  assert.doesNotMatch(src, /localStorage/, "desktop is writing its own tarot state again");
});

test("the tarot page draws from the full deck and saves only on tap", () => {
  const src = strip(read("src/app/(tabs)/tarot/TarotPageContent.tsx"));
  assert.match(src, /shuffleDeck\(ALL_CARDS\)/);
  assert.match(src, /Save Reading/);
  // saveReading is only ever called from the Save handler.
  assert.equal((src.match(/\bsaveReading\(\)/g) ?? []).length, 1);
});

test("ALL_CARDS is the full deck, and every card has its image", () => {
  assert.equal(ALL_CARDS.length, 78);
  assert.equal(ALL_CARDS.filter((c) => c.arcana === "minor").length, 56);
  for (const c of ALL_CARDS) {
    const img = getCardImagePath(c.id);
    assert.ok(img && existsSync(join(process.cwd(), "public", img)), `no image for ${c.id}`);
    assert.ok(c.uprightKeywords[0] && c.uprightMeaning, `${c.id} is missing copy`);
  }
});
