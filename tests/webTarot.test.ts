import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ALL_CARDS, getCardImagePath } from "../src/lib/tarot";

/**
 * Desktop tarot draws from the same 78-card deck as mobile.
 *
 * WebTarot used to carry its own 22-card list, so every desktop pull was a
 * major arcana ("on desktop every card I pull in tarot is a major arcana").
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

test("the desktop classic deck is built from ALL_CARDS, not a local list", () => {
  const src = strip(read("src/components/web/WebTarot.tsx"));
  assert.match(src, /CLASSIC_CARDS: UCard\[\] = ALL_CARDS\.map/);
  assert.doesNotMatch(src, /major-\$\{/, "a majors-only image path is back");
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

/**
 * Desktop tarot follows the phone's reading rules (Dec 2026).
 *
 * The desktop screen had no reversed cards, no question, no Yes or No and no
 * past readings, and it wrote every draw into the person's reading history
 * (which then synced to their account) without being asked.
 */

import { ORACLE_DECKS } from "../src/lib/oracleDecks";
import {
  WEB_SPREADS, DAILY_SPREAD, YES_NO_SPREAD, webSpreadAvailable, resolveWebSpread, webDrawReversed,
  cardFace, buildSavedReading, addReadingToHistory, parseHistory, dollyContextForReading,
  type ReadingCardText, type SavedReading,
} from "../src/lib/webTarotReading";

const fool: ReadingCardText = {
  name: "The Fool", keyword: "beginnings", meaning: "Upright text.", keywords: ["beginnings", "trust"],
  reversedKeywords: ["recklessness"], reversedMeaning: "Reversed text.",
};
const uprightOnly: ReadingCardText = { name: "Otter", keyword: "play", meaning: "Play text.", keywords: ["play"] };

test("only decks with reversed meanings reverse, and only they offer Yes or No", () => {
  const always = () => 0; // a roll that reverses whenever reversing is allowed
  assert.equal(WEB_SPREADS[YES_NO_SPREAD].id, "yes-no");
  assert.equal(webDrawReversed(0, "classic", always), true);
  assert.equal(webDrawReversed(0, "bird", always), true);
  assert.equal(webSpreadAvailable(YES_NO_SPREAD, "classic"), true);
  assert.equal(webSpreadAvailable(YES_NO_SPREAD, "bird"), true);
  for (const id of ["stitched-animal", "ordinary-dogs"]) {
    assert.ok(ORACLE_DECKS.some((d) => d.id === id), `deck ${id} is not in the registry`);
    assert.equal(webDrawReversed(0, id, always), false, `${id} drew a reversed card`);
    assert.equal(webSpreadAvailable(YES_NO_SPREAD, id), false, `${id} offers Yes or No`);
    assert.equal(resolveWebSpread(YES_NO_SPREAD, id), 0);
    assert.equal(resolveWebSpread(3, id), 3, "Year Ahead stays available");
  }
});

test("Yes or No is a fair coin; other spreads reverse about a third of the time; the daily card is upright", () => {
  const roll = (v: number) => () => v;
  assert.equal(webDrawReversed(YES_NO_SPREAD, "classic", roll(0.49)), true);
  assert.equal(webDrawReversed(YES_NO_SPREAD, "classic", roll(0.5)), false);
  assert.equal(webDrawReversed(2, "classic", roll(0.34)), true);
  assert.equal(webDrawReversed(2, "classic", roll(0.36)), false);
  assert.equal(webDrawReversed(DAILY_SPREAD, "classic", roll(0)), false);
});

test("a reversed card shows its reversed words, and a card without them stays upright", () => {
  assert.deepEqual(cardFace(fool, true), { reversed: true, keyword: "recklessness", keywords: ["recklessness"], meaning: "Reversed text." });
  assert.equal(cardFace(fool, false).meaning, "Upright text.");
  assert.equal(cardFace(uprightOnly, true).reversed, false);
  assert.equal(cardFace(uprightOnly, true).meaning, "Play text.");
});

test("a saved reading carries the question, positions and orientation in the phone's shape", () => {
  const input = { id: "web-1", date: "2026-12-16T12:00:00.000Z", deckId: "classic", deckLabel: "Classic Tarot", spreadTitle: "Yes or No", question: "  Should I go?  " };
  assert.equal(buildSavedReading({ ...input, drawn: [] }), null, "an empty table saved a reading");
  const reading = buildSavedReading({ ...input, drawn: [{ card: fool, reversed: true, position: "Factor 1" }] })!;
  assert.deepEqual(reading, {
    id: "web-1", date: input.date, deck: "classic-tarot", spreadName: "Yes or No", question: "Should I go?",
    cards: [{ name: "The Fool", keywords: ["recklessness"], reversed: true, position: "Factor 1" }],
  });
  const oracle = buildSavedReading({ ...input, deckId: "bird", deckLabel: "Bird Oracle", question: "", drawn: [{ card: uprightOnly, reversed: false, position: "Today" }] })!;
  assert.equal(oracle.spreadName, "Bird Oracle — Yes or No");
  assert.equal("question" in oracle, false);

  const context = dollyContextForReading(reading);
  assert.match(context, /^My question going in was: "Should I go\?"/);
  assert.match(context, /Factor 1: The Fool \(reversed\)/);
});

test("history keeps one entry per reading, newest first, and survives bad storage", () => {
  const r = (id: string): SavedReading => ({ id, date: "2026-12-16T12:00:00.000Z", deck: "classic-tarot", spreadName: "The Cross", cards: [] });
  const twice = addReadingToHistory(addReadingToHistory([r("a")], r("b")), r("a"));
  assert.deepEqual(twice.map((x) => x.id), ["a", "b"]);
  assert.equal(addReadingToHistory(Array.from({ length: 60 }, (_, i) => r(`old-${i}`)), r("new")).length, 50);
  assert.deepEqual(parseHistory("not json"), []);
  assert.deepEqual(parseHistory(null), []);
  assert.deepEqual(parseHistory('{"id":"x"}'), []);
});

test("the desktop screen writes to history only from Save reading", () => {
  const src = strip(read("src/components/web/WebTarot.tsx"));
  assert.doesNotMatch(src, /recordPull/, "drawing a card records the pull again");
  const draw = src.slice(src.indexOf("const drawInto"), src.indexOf("const reshuffle"));
  assert.doesNotMatch(draw, /getTarotHistoryKey|pushReadingToSupabase|addReadingToHistory/, "drawInto writes to the reading history");
  // One place writes the history key and one place pushes to the account: saveReading.
  const save = src.slice(src.indexOf("const saveReading"), src.indexOf("const deleteReading"));
  assert.match(save, /addReadingToHistory/);
  assert.match(save, /pushReadingToSupabase/);
  assert.equal(src.split("pushReadingToSupabase").length - 1, 1);
  assert.match(src, /onClick=\{saveReading\}/);
});

test("the desktop screen keeps what #68 and #69 added and gains the phone's pieces", () => {
  const src = strip(read("src/components/web/WebTarot.tsx"));
  assert.deepEqual(WEB_SPREADS.map((s) => s.title), ["Past · Present · Future", "Card of the Day", "The Cross", "Year Ahead", "Yes or No"]);
  for (const kept of [/hasAccess\("unlimited_pulls"\)/, /hasAccess\("all_decks"\)/, /fetchDeckEntitlements/, /dailyDeck\(/, /canOpenDeck\(/]) {
    assert.match(src, kept);
  }
  for (const gained of [/<QuestionBox /, /<ReadingHeader /, /<PastReadings /, /TAROT_REFLECTION_NOTE/, /aria-label="Draw next card"/, /dolly-context/]) {
    assert.match(src, gained);
  }
  // The phone page and the desktop screen show the same reading header.
  assert.match(read("src/app/(tabs)/tarot/TarotPageContent.tsx"), /import ReadingHeader from "@\/components\/tarot\/ReadingHeader"/);
});

test("desktop Dolly picks up a reading handed over from Tarot", () => {
  const src = strip(read("src/components/web/WebDolly.tsx"));
  assert.match(src, /sessionStorage\.getItem\("dolly-context"\)/);
  assert.match(src, /sessionStorage\.removeItem\("dolly-context"\)/);
});

test("deleting a reading removes the account's copy on both screens", () => {
  assert.match(read("src/lib/completionSync.ts"), /export async function deleteReadingFromSupabase/);
  for (const f of ["src/components/web/WebTarot.tsx", "src/app/(tabs)/tarot/TarotPageContent.tsx"]) {
    assert.match(read(f), /deleteReadingFromSupabase\(id\)/, `${f} deletes only the local copy`);
  }
});
