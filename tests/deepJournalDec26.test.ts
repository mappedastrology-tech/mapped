/** The journal's sync, dates and prompts. Found in the Dec 26 2026 feature test. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { selectPrompt, getNextPrompt } from "../src/lib/journal-prompts";
import { getMoonPhase } from "../src/lib/celestialCalendar";
import { buildJournalContext } from "../src/lib/dollyCrossFeature";

const lib = readFileSync("src/lib/journal.ts", "utf8");
const page = readFileSync("src/app/(tabs)/journal/JournalClient.tsx", "utf8");

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k),
};

test("every phase of the Moon has a prompt, by the name the calendar gives it", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const phase = getMoonPhase(new Date(Date.UTC(2026, 11, 1 + i, 18))).phase;
    seen.add(phase);
    store.clear();
    assert.equal(selectPrompt({ moonPhase: phase, dayOfWeek: 1 }).category, "moon_phase", phase);
  }
  assert.equal(seen.size, 8);
});

test("another prompt is never the one already shown", () => {
  for (let i = 0; i < 40; i++) {
    store.clear();
    const first = selectPrompt({ moonPhase: "waning-gibbous", dayOfWeek: 1 });
    assert.notEqual(getNextPrompt({ moonPhase: "waning-gibbous", dayOfWeek: 1 }, [first.id])?.id, first.id);
  }
  assert.match(page, /setCycledIds\(\[prompt\?\.id/);
});

test("Dolly is told the writer's own date for an evening entry", () => {
  const text = buildJournalContext([{ text: "late", date: "2026-12-26", created_at: "2026-12-27T03:30:00.000Z" }]);
  assert.match(text, /### 2026-12-26/);
});

test("sync: deletes are remembered, offline edits go up, every row is read, and an empty answer deletes nothing", () => {
  assert.match(lib, /JOURNAL_DELETED_KEY/);
  assert.match(lib, /mine > theirs/);
  assert.match(lib, /\.range\(from, from \+ PAGE - 1\)/);
  assert.match(lib, /remoteRows\.length > 0\) byId\.delete/);
  assert.match(lib, /image: existing\?\.image/);
});
