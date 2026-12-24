import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseJournal, writeJournal, editReading, mergeDetails, defaultName, displayName, kindOf, cardMeaning,
  cardImage, filterReadings, tagsByUse, patterns, normalizeTag, TAROT_HISTORY_LIMIT, detailsOf,
  type JournalReading,
} from "../src/lib/tarotJournal";
import { specialDaysForMonth, bannerPull, parseBirthday, FREE_SPECIAL_KINDS, isFreeSpecialId, type SkySource } from "../src/lib/tarotSpecialDays";

const legacyPhone = { id: "1766500000000", date: "2026-12-23T14:00:00.000Z", deck: "classic-tarot", spreadName: "Daily Pull",
  cards: [{ name: "The Star", keywords: ["hope"], reversed: false, position: "Today" }] };
const legacyDesktop = { id: "web-1766400000000", date: "2026-12-22T16:00:00.000Z", deck: "classic", spreadName: "Past · Present · Future",
  cards: [{ name: "Three of Cups", keywords: ["friendship"], reversed: false, position: "Past" }, { name: "Ten of Swords", reversed: true }] };

test("old readings read back with nothing lost", () => {
  const list = parseJournal(JSON.stringify([legacyDesktop, legacyPhone, { junk: true }]));
  assert.equal(list.length, 2);
  assert.equal(list[0].id, legacyPhone.id); // newest first
  assert.deepEqual(list[1].cards, legacyDesktop.cards);
  assert.equal(list[1].spreadName, legacyDesktop.spreadName);
});

test("more than 50 readings are kept", () => {
  const store = new Map<string, string>();
  const many = Array.from({ length: 300 }, (_, i) => ({ ...legacyPhone, id: String(i), date: new Date(Date.UTC(2026, 0, 1) + i * 3600e3).toISOString() }));
  const kept = writeJournal({ setItem: (k, v) => store.set(k, v) }, "k", many as JournalReading[]);
  assert.equal(kept.length, 300);
  assert.ok(TAROT_HISTORY_LIMIT >= 1000);
});

test("names are made up from the pull and the date", () => {
  const [p, d] = parseJournal(JSON.stringify([legacyPhone, legacyDesktop]));
  assert.equal(kindOf(p), "daily");
  assert.match(defaultName(p), /^Daily pull, December 2[23]$/);
  // A spread's default name says the deck, since the date shows beside it.
  assert.match(defaultName(d), /^Past · Present · Future, /);
  assert.doesNotMatch(defaultName(d), /December/);
  const moon: JournalReading = { ...p, kind: "full-moon", spreadName: "Full moon pull" };
  assert.match(defaultName(moon), /^Full moon, December/);
  const month: JournalReading = { ...p, kind: "monthly", spreadName: "Your January pull", date: "2027-01-02T15:00:00Z" };
  assert.equal(defaultName(month), "January pull");
  assert.equal(displayName({ ...p, name: "Launch check-in" }), "Launch check-in");
});

test("saved cards find their art by name in their own deck", () => {
  assert.equal(cardImage({ name: "The Star" }, "classic-tarot"), "/tarot/classic/major-17.webp");
  assert.equal(cardImage({ name: "The Star" }, "classic"), "/tarot/classic/major-17.webp");
  assert.equal(cardImage({ name: "Nobody's card" }, "classic"), null);
});

test("edits stamp a time and the newer side wins on sync", () => {
  const [p] = parseJournal(JSON.stringify([legacyPhone]));
  const [edited] = editReading([p], p.id, { name: "Morning", tags: ["#Work", "work", "Big Launch"] }, new Date("2026-12-24T01:00:00Z"));
  assert.deepEqual(edited.tags, ["work", "big-launch"]);
  assert.equal(edited.updatedAt, "2026-12-24T01:00:00.000Z");
  const older = mergeDetails(edited, { name: "Old", updatedAt: "2026-12-23T00:00:00Z" });
  assert.equal(older.name, "Morning");
  const newer = mergeDetails(edited, { name: "From phone", updatedAt: "2026-12-25T00:00:00Z" });
  assert.equal(newer.name, "From phone");
  assert.equal(newer.tags, undefined);
  assert.deepEqual(Object.keys(detailsOf(edited)).sort(), ["name", "tags", "updatedAt"]);
});

test("search covers names, tags, cards, questions and notes", () => {
  const list = parseJournal(JSON.stringify([
    { ...legacyPhone, name: "Launch check-in", tags: ["launch"], question: "Is it ready?", note: "felt good", mood: "Hopeful" },
    legacyDesktop,
  ]));
  assert.equal(filterReadings(list, { text: "launch" }).length, 1);
  assert.equal(filterReadings(list, { text: "ten swords" }).length, 1);
  assert.equal(filterReadings(list, { text: "ready" }).length, 1);
  assert.equal(filterReadings(list, { text: "felt" }).length, 1);
  assert.equal(filterReadings(list, { tag: "launch" }).length, 1);
  assert.equal(filterReadings(list, { mood: "Hopeful" }).length, 1);
  assert.deepEqual(tagsByUse(list), ["launch"]);
  assert.equal(normalizeTag("  #Big Launch! "), "big-launch");
});

test("patterns count cards, suits, numbers and reversals", () => {
  const list = parseJournal(JSON.stringify([legacyPhone, legacyDesktop,
    { ...legacyDesktop, id: "x", cards: [{ name: "Three of Cups", reversed: true }] }]));
  const r = patterns(list, "2026-12-01", "2026-12-31");
  assert.equal(r.readings, 3);
  assert.equal(r.cards, 4);
  assert.equal(r.topCards[0].label, "Three of Cups");
  assert.equal(r.topSuit?.label, "Cups");
  assert.equal(r.topNumber?.label, "Threes");
  assert.equal(r.reversedPercent, 50);
  assert.equal(patterns(list, "2027-01-01", "2027-01-31").readings, 0);
});

// A fake sky: full moon Dec 24 2026 01:28 UTC is Dec 23 in Central time.
const fakeSky: SkySource = {
  moons: (kind, year) => year !== 2026 ? [] : kind === "full"
    ? [new Date("2026-12-24T01:28:00Z")]
    : [new Date("2026-12-09T00:51:00Z")],
  seasons: (y) => ({ springEquinox: new Date(y, 2, 20, 9), summerSolstice: new Date(y, 5, 21, 9), autumnEquinox: new Date(y, 8, 22, 9), winterSolstice: new Date(y, 11, 21, 9) }),
  eclipses: () => [],
};

test("moon days land on the person's own calendar", () => {
  const days = specialDaysForMonth(2026, 11, fakeSky, { birthday: { month: 12, day: 30 } });
  const full = days.find((d) => d.kind === "full-moon")!;
  const expected = new Date("2026-12-24T01:28:00Z");
  assert.equal(full.key, `2026-12-${String(expected.getDate()).padStart(2, "0")}`);
  assert.ok(days.some((d) => d.kind === "solstice" && d.key === "2026-12-21" && d.title === "Winter solstice"));
  assert.ok(days.some((d) => d.kind === "monthly" && d.key === "2026-12-01"));
  assert.ok(days.some((d) => d.kind === "birthday" && d.key === "2026-12-30"));
});

test("the banner offers an open pull until it is done", () => {
  const full = new Date("2026-12-24T01:28:00Z");
  const today = new Date(full.getFullYear(), full.getMonth(), full.getDate(), 12);
  const b = bannerPull(today, fakeSky, []);
  assert.equal(b.now?.kind, "full-moon");
  assert.equal(b.now?.positions.length, 3);
  assert.ok(b.next);
  const done: JournalReading = { ...parseJournal(JSON.stringify([legacyPhone]))[0], kind: "full-moon", date: today.toISOString() };
  assert.notEqual(bannerPull(today, fakeSky, [done]).now?.kind, "full-moon");
});

test("birthdays are read from the chart's birth date", () => {
  assert.deepEqual(parseBirthday("1993-11-12"), { month: 11, day: 12 });
  assert.deepEqual(parseBirthday("11/12/1993"), { month: 11, day: 12 });
  assert.equal(parseBirthday(""), null);
});

import { readFileSync } from "node:fs";
test("moon pulls are free once per moon; other special pulls need Mapped+", () => {
  const phone = readFileSync("src/app/(tabs)/tarot/TarotPageContent.tsx", "utf8");
  const desk = readFileSync("src/components/web/WebTarot.tsx", "utf8");
  assert.deepEqual(FREE_SPECIAL_KINDS, ["full-moon", "new-moon"]);
  assert.ok(isFreeSpecialId("special-full-moon") && isFreeSpecialId("special-new-moon"));
  assert.ok(!isFreeSpecialId("special-monthly") && !isFreeSpecialId("single"));
  // Phone: a moon pull opens for Free and never counts the free daily card.
  assert.match(phone, /spreadId === "single" \|\| isFreeSpecialId\(spreadId\)\) return true;/);
  assert.match(phone, /if \(isFreeSpecialId\(spreadId\)\) \{\n\s+const done = !!specialPull && pullDone\(specialPull, loadReadings\(currentUserId\)\);\n\s+return done \? !gate\("unlimited_pulls"\) : true;\n\s+\}\n\s+if \(spreadId !== "single"\)/);
  // Desktop: other special pulls show the Mapped+ note; a moon pull skips the daily-card claim.
  assert.match(desk, /if \(!unlimited && !isFreeSpecialKind\(pull\.kind\)\) \{/);
  assert.match(desk, /const limited = !unlimited && !freeMoon;/);
  assert.match(desk, /if \(limited\) \{\n\s+if \(!daily \|\| pending\.current/);
  // A reading saves only once every card is drawn.
  assert.match(desk, /if \(s\.some\(\(ci\) => ci == null\)\) return;/);
  assert.match(phone, /=== selectedSpread\.cardCount;/);
});

test("a saved card's meaning can be read again", () => {
  const up = cardMeaning({ name: "The Fool" }, "classic-tarot");
  const down = cardMeaning({ name: "The Fool", reversed: true }, "classic-tarot");
  assert.ok(up && up.length > 40);
  assert.ok(down && down.startsWith("Reversed"));
  assert.equal(cardMeaning({ name: "Not a card" }, "classic-tarot"), null);
});

test("usability fixes stay in place", () => {
  const hub = readFileSync("src/components/tarot/ReadingsHub.tsx", "utf8");
  const phone = readFileSync("src/app/(tabs)/tarot/TarotPageContent.tsx", "utf8");
  const desk = readFileSync("src/components/web/WebTarot.tsx", "utf8");
  assert.match(hub, /if \(tag && !tags\.includes\(tag\)\) setTag\(null\)/);
  assert.match(hub, /topCard && topCard\.count > 1/);
  assert.match(phone, /stickyTop="var\(--rj-bar, 69px\)"/);
  assert.doesNotMatch(phone, /if \(view === "decks"\) \{\n\s+return \(\n\s+(\/\/[^\n]*\n\s+)*<main className="[^"]*overflow-y-auto/);
  assert.match(phone, /Go to your saved readings/);
  assert.match(desk, /: today\.toDateString\(\);/);
  const ui = readFileSync("src/components/tarot/readingsUi.tsx", "utf8");
  // Cards line up along their tops, so a two-line label doesn't lift one card.
  assert.match(ui, /\.rj-cards\{[^}]*align-items:flex-start/);
  assert.match(ui, /\.rj-scroll\{[^}]*mask-image/);
});
