import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { completionFromCheckin } from "../src/lib/checkinSave";
import { isSyncableCompletion } from "../src/lib/completionSync";
import { MOOD_PALETTE } from "../src/lib/feedback";
import type { CompletionRecord } from "../src/lib/feedback";

/**
 * Every way out of the ritual check-in saves the completion with whatever
 * was answered. The corner "Skip" used to discard it while the "Skip" under
 * the journal saved it.
 */

const base = {
  ritualId: "r1", ritualTitle: "Ritual", moonPhase: "full", zodiacSeason: "Leo",
  wasRecommendation: false, wasOverride: false, wasUserSearched: false,
};
const asRecord = (r: ReturnType<typeof completionFromCheckin>): CompletionRecord =>
  ({ ...r, id: "x", completedAt: "2026-01-01T00:00:00Z", dayOfWeek: "Thursday", timeOfDay: "evening" });

test("skipped at step 1: saved with no answers, kept on this device", () => {
  const r = completionFromCheckin({ ...base, mood: null, fit: null, journal: "" });
  assert.equal(r.ritualId, "r1");
  assert.equal(r.moodWord, "");
  assert.equal(r.fitRating, undefined);
  assert.equal(r.journalEntry, undefined);
  // The table requires both answers, so this one does not sync.
  assert.equal(isSyncableCompletion(asRecord(r)), false);
});

test("skipped at step 2: the mood word is kept", () => {
  const r = completionFromCheckin({ ...base, mood: MOOD_PALETTE[0], fit: null, journal: "" });
  assert.equal(r.moodWord, MOOD_PALETTE[0].word);
  assert.equal(r.moodCategory, MOOD_PALETTE[0].category);
  assert.equal(isSyncableCompletion(asRecord(r)), false);
});

test("saved at step 3, with or without a note, syncs", () => {
  const bare = completionFromCheckin({ ...base, mood: MOOD_PALETTE[1], fit: "yes", journal: "   " });
  assert.equal(bare.journalEntry, undefined);
  assert.equal(isSyncableCompletion(asRecord(bare)), true);
  const noted = completionFromCheckin({ ...base, mood: MOOD_PALETTE[1], fit: "some", journal: " felt lighter " });
  assert.equal(noted.journalEntry, "felt lighter");
  assert.equal(noted.fitRating, "some");
});

test("both Skip and Save go through the one save path; one Save button", () => {
  const src = readFileSync("src/components/RitualCompletionCheckin.tsx", "utf8").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
  assert.equal((src.match(/onClick=\{finish\}/g) ?? []).length, 2);
  assert.doesNotMatch(src, /onClick=\{onClose\}/, "a way out that discards the completion is back");
  assert.doesNotMatch(src, /Save & close/);
  assert.match(src, /skipBtnRef\.current\?\.click\(\)/, "Escape should save like Skip");
});
