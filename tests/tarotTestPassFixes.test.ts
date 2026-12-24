import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { tarotMeanings } from "../src/lib/tarotMeanings";

/**
 * Three fixes from the Dec 2026 tarot test pass.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const page = read("src/app/(tabs)/tarot/TarotPageContent.tsx");
const sync = read("src/lib/completionSync.ts");

test("phone tarot gives Free the same one-card-a-day limit as desktop", () => {
  // Spreads other than the Daily Pull, and a second pull, go through the paywall.
  assert.match(page, /canAccess\("unlimited_pulls"\)/);
  assert.match(page, /gate\("unlimited_pulls"\)/);
  assert.match(page, /TAROT_TAB_PULL_KEY/);
  assert.match(page, /if \(!allowDraw\(pendingSpreadId\)\) return;/);
  // Reshuffle is a new draw, so it is gated too.
  assert.doesNotMatch(page, /onClick=\{\(\) => handleStartSpread\(selectedSpread\)\}/);
});

test("deleting a saved reading deletes the account copy and it is not pulled back", () => {
  // Deleting goes through the shared readings store (Readings list and save panel).
  assert.match(read("src/components/tarot/journalStore.ts"), /deleteReadingFromSupabase\(id\)/);
  assert.match(sync, /export async function deleteReadingFromSupabase/);
  assert.match(sync, /\.filter\(\(r\) => !deleted\.has\(r\.id as string\)\)/);
});

test("Classic Tarot opening lines describe Mapped's own card art, not the old pictures", () => {
  // Mapped's Classic deck is still-life art with no people in it, so the first
  // sentence of each reading must not describe a person or scene from the
  // Rider-Waite-Smith pictures.
  const people = /\b(figure(?! eight)|angel|woman|women|man|men|child|children|rider|knight rides|throne|blindfold|people|person|hand from a cloud)\b/i;
  for (const [id, m] of Object.entries(tarotMeanings)) {
    const first = m.upright.split(/(?<=\.)\s/)[0].replace("The Hanged Man", "");
    assert.doesNotMatch(first, people, `${id}: ${first}`);
    // The spiritual line may speak about people in general ("a choice two
    // people make together"), so it is checked for the old scenes only.
    const spiritualFirst = m.spiritual.split(/(?<=\.)\s/)[0];
    assert.doesNotMatch(spiritualFirst, /\b(figure|angel|woman|rider|charioteer|sphinx|throne|blindfold|dancer|juggler|merchant|farmer|craftsman|falcon|rabbit|black cat|little dog)\b/i, `${id} spiritual: ${spiritualFirst}`);
  }
});
