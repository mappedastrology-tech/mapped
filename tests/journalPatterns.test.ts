/** Your Patterns in the Journal: what it says must be true of the entries. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { autoTag, type JournalEntry } from "../src/lib/journal";
import { journalPatterns, hidePattern, showHiddenPatterns } from "../src/lib/journalPatterns";

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k),
};
const NOW = new Date(2026, 11, 29, 12);
let n = 0;
const entry = (at: Date, text = "a few words", moon = "waxing-crescent"): JournalEntry =>
  ({ id: `e${n++}`, user_id: null, created_at: at.toISOString(), date: "", text, content: text, tags: autoTag(text, at, moon, null, []) }) as unknown as JournalEntry;
const daysAgo = (d: number, hour = 9) => new Date(2026, 11, 29 - d, hour);
const say = (list: JournalEntry[], now = NOW) => { store.clear(); return journalPatterns(list, now).shown; };
const kind = (list: JournalEntry[], k: string) => say(list).find((p) => p.kind === k);

test("four entries say nothing, five can", () => {
  const list = [1, 2, 3, 4, 5].map((d) => entry(daysAgo(d)));
  assert.equal(say(list.slice(0, 4)).length, 0);
  const time = kind(list, "time")!;
  assert.equal(time.title, "In the morning");
  assert.equal(time.text, "You wrote 5 of your 5 entries between 5 AM and noon.");
  assert.deepEqual(time.bars!.map((b) => b.n), [5, 0, 0, 0]);
});

test("the writing day is named as a weekday, with its planet, and a tie names none", () => {
  const sundays = [2, 9, 16, 23].map((d) => entry(daysAgo(d)));
  const day = kind([...sundays, entry(daysAgo(1))], "day")!;
  assert.equal(day.title, "Sunday");
  assert.equal(day.planet, "Sun");
  assert.match(day.text, /^You wrote 4 of your 5 entries on a Sunday\. Sunday is the Sun’s day/);
  assert.deepEqual(day.bars!.map((b) => b.n), [4, 1, 0, 0, 0, 0, 0]);
  const tie = kind([...sundays, ...[1, 8, 15, 22].map((d) => entry(daysAgo(d)))], "day")!;
  assert.equal(tie.title, "Any day of the week");
  assert.ok(tie.bars!.every((b) => !b.on) && !tie.planet);
});

test("two times of day that are level aren't a habit", () => {
  const list = [1, 2, 3].flatMap((d) => [entry(daysAgo(d, 9)), entry(daysAgo(d, 23))]);
  assert.equal(kind(list, "time")!.title, "At all hours");
  assert.equal(kind([...list, entry(daysAgo(4, 23))], "time")!.title, "Late at night");
});

test("writing every day for a year isn't called a full moon habit", () => {
  const list = Array.from({ length: 360 }, (_, d) => entry(daysAgo(d, 6 + (d % 16)), "same length each day", d % 30 === 0 ? "full" : "waning-gibbous"));
  assert.equal(kind(list, "moon"), undefined);
});

test("longer full moon pages are counted from the words as they are now", () => {
  const long = Array.from({ length: 60 }, () => "word").join(" ");
  const list = [entry(daysAgo(5), long, "full"), entry(daysAgo(35), long, "full"), entry(daysAgo(64), long, "full"), ...[1, 2, 3].map((d) => entry(daysAgo(d), "one two three"))];
  assert.deepEqual(kind(list, "moon")!.bars!.map((b) => b.n), [60, 3]);
  list.slice(0, 3).forEach((e) => { e.text = e.content = "cut short"; });
  assert.equal(kind(list, "moon")!.bars, undefined);
});

test("a year ago: the real date, the closest entry, and never one written in danger", () => {
  const recent = [1, 2, 3, 4, 5].map((d) => entry(daysAgo(d)));
  const near = entry(new Date(2025, 11, 30, 9), "We drove home in the snow"), far = entry(new Date(2025, 11, 27, 9), "Packing boxes");
  const found = kind([...recent, far, near], "year")!;
  assert.deepEqual([found.title, found.text, found.entryId], ["December 30, 2025", "“We drove home in the snow”", near.id]);
  assert.equal(kind([...recent, entry(new Date(2025, 11, 29, 9), "I want to kill myself")], "year"), undefined);
});

test("hiding one leaves the others, can be undone, and doesn't hide next year's memory", () => {
  const list = [...[1, 2, 3, 4, 5].map((d) => entry(daysAgo(d))), entry(new Date(2025, 11, 29, 9), "Snow")];
  const before = say(list), memory = before.find((p) => p.kind === "year")!;
  hidePattern(memory.id);
  const after = journalPatterns(list, NOW);
  assert.deepEqual([after.shown.map((p) => p.id), after.hidden], [before.map((p) => p.id).filter((id) => id !== memory.id), 1]);
  assert.equal(journalPatterns(list, new Date(2027, 11, 28, 12)).shown.find((p) => p.kind === "year")?.title, "December 28, 2026");
  showHiddenPatterns();
  assert.equal(journalPatterns(list, NOW).hidden, 0);
});

test("the Journal's row leads to it, on paid plans only", () => {
  const page = readFileSync("src/app/(tabs)/journal/JournalClient.tsx", "utf8");
  assert.match(page, /const paid = !tierLoading && tier !== "free";/);
  assert.equal(page.match(/<JournalHeader [^>]*patterns=\{paid\}/g)?.length, 3);
});
