/**
 * Dolly knows the whole app and its subjects (Dec 2026).
 *
 * What this pins:
 *  - Her reference search finds the right thing for questions across every
 *    subject Mapped covers. The old any-word database search answered "what
 *    does the Tower card mean" with Zen passages and "how do I cast a
 *    protection spell" with plant folklore; the app's own tarot, numerology,
 *    Human Design, ritual and Learn content never reached her.
 *  - Weak matches are dropped rather than padding the prompt, and the block
 *    stays inside its size budget.
 *  - The books stay unnamed: Dolly speaks from Mapped's own knowledge.
 *  - Her app guide names screens and menu items that really exist, and every
 *    link it offers her is one the reply parser accepts.
 *  - The practice safety rules (fire, ingesting herbs and oils, harm to
 *    others) are in her prompt.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { searchKnowledge, buildKnowledgeBlock, knowledgeStats, tokenize } from "../src/lib/dolly/knowledgeIndex";
import { retrieveDollyKnowledge, knowledgeQuery } from "../src/lib/dollyKnowledge";
import { DOLLY_APP_GUIDE, DOLLY_APP_MAP } from "../src/lib/dolly/appGuide";
import { DOLLY_ROUTES } from "../src/lib/dollyReply";
import { PRACTICE_NOTES } from "../src/lib/dolly/practiceKnowledge";
import bookPassages from "../src/lib/dolly/bookPassages.json";

/** Question → a phrase the best (or one of the best two) hits' titles must contain. */
const CASES: [string, RegExp][] = [
  // astrology
  ["what does my saturn return mean", /saturn return/i],
  ["what is a yod", /yod/i],
  ["what is a profection year", /profection/i],
  ["what does mercury retrograde mean for me", /mercury retrograde|retrograde/i],
  ["what is a progressed moon", /progress/i],
  ["what's synastry", /synastry/i],
  ["what does the 12th house mean", /12th house|twelfth house|house 12/i],
  // tarot
  ["what does the tower card mean", /^the tower/i],
  ["what does the three of cups reversed mean", /three of cups/i],
  ["how do I cleanse my tarot deck", /deck/i],
  ["what's the difference between tarot and oracle", /tarot|oracle/i],
  // numerology
  ["life path 7", /life path 7/i],
  ["what is a karmic debt 13", /13/],
  ["how do I calculate my life path number", /calculat|life path/i],
  ["what does 444 mean", /angel number|repeating/i],
  // human design
  ["what is a manifesting generator in human design", /manifesting generator|type/i],
  ["what is emotional authority", /authority/i],
  ["what is gate 34", /gate 34/i],
  ["what does an open sacral center mean", /sacral/i],
  // palmistry
  ["what does my heart line mean", /heart line/i],
  ["what is the mount of venus in palmistry", /mount/i],
  // rituals and witchcraft
  ["how do I do a full moon ritual", /full moon|moon/i],
  ["how do I cast a protection spell", /protection|spell/i],
  ["what herbs are good for a money spell", /money|herb/i],
  ["what's a honey jar", /honey jar/i],
  ["when is samhain", /wheel of the year|samhain/i],
  ["how do I make a sigil", /sigil/i],
  ["what is wicca", /wicca/i],
  ["what color candle for self love", /candle/i],
  ["what does Friday mean in magic", /friday|days/i],
  // the rest of the library
  ["what does rune fehu mean", /fehu/i],
  ["what does dreaming of teeth falling out mean", /teeth/i],
  ["what is the sacral chakra", /sacral/i],
  ["is lavender oil safe for dogs", /lavender|toxic/i],
  ["what is my chinese zodiac dragon", /dragon/i],
];

test("the search finds the right topic across every subject", () => {
  const misses: string[] = [];
  for (const [q, want] of CASES) {
    const hits = searchKnowledge(q);
    const titles = hits.slice(0, 2).map((h) => h.doc.title);
    if (!titles.some((t) => want.test(t))) misses.push(`${q} → ${titles.join(" | ") || "(nothing)"}`);
  }
  assert.deepEqual(misses, []);
});

test("it no longer answers tarot and spell questions with unrelated book passages", () => {
  const tower = searchKnowledge("what does the tower card mean");
  assert.equal(tower[0].doc.domain, "tarot");
  const spell = searchKnowledge("how do I cast a protection spell");
  assert.ok(spell.every((h) => h.doc.domain === "witchcraft" || h.doc.domain === "rituals"), spell.map((h) => h.doc.title).join(" | "));
});

test("every subject Mapped covers has documents behind it", () => {
  const stats = knowledgeStats();
  for (const d of ["astrology", "tarot", "numerology", "human-design", "palmistry", "witchcraft", "rituals",
    "crystals", "herbalism", "essential-oils", "chakras", "runes", "dreams", "meditation", "almanac", "chinese-zodiac", "vedic-astrology"]) {
    assert.ok((stats[d] ?? 0) > 0, `no documents for ${d}`);
  }
  assert.equal(stats.tarot >= 78, true, "all 78 cards");
  assert.ok(stats["human-design"] >= 64, "every gate");
});

test("all of the book passages are searchable", () => {
  assert.equal((bookPassages as unknown[]).length, 562);
  const hit = searchKnowledge("sade sati saturn seven and a half years");
  assert.match(hit[0].doc.title, /sade sati/i);
});

test("a question with nothing relevant gets nothing, not padding", () => {
  assert.deepEqual(searchKnowledge("hello"), []);
  assert.deepEqual(searchKnowledge(""), []);
  assert.equal(retrieveDollyKnowledge("thanks!"), "");
});

test("named things don't drag their neighbours in", () => {
  const hits = searchKnowledge("life path 7");
  assert.ok(hits.every((h) => !/life path (?!7)\d/i.test(h.doc.title)), hits.map((h) => h.doc.title).join(" | "));
});

test("the knowledge block stays inside its budget and doesn't name its sources", () => {
  for (const [q] of CASES) {
    const block = buildKnowledgeBlock(q);
    assert.ok(block.length < 5200, `${q}: ${block.length}`);
    assert.doesNotMatch(block, /Woolfolk|Kozminsky|Folkard|Alice A\. Bailey|Svoboda|Alan Watts|Schele de Vere/);
  }
  const block = buildKnowledgeBlock("what does the tower card mean");
  assert.match(block, /Never cite books/);
});

test("the exported passages carry no book titles or authors", () => {
  const raw = readFileSync("src/lib/dolly/bookPassages.json", "utf8");
  assert.doesNotMatch(raw, /source_title|source_author/);
});

test("a short follow-up is searched together with the question before it", () => {
  const q = knowledgeQuery("and reversed?", [
    { role: "user", content: "what does the Three of Cups mean" },
    { role: "assistant", content: "…" },
  ]);
  assert.match(q, /three of cups/i);
  assert.match(retrieveDollyKnowledge("and reversed?", [{ role: "user", content: "what does the Three of Cups mean" }]), /Three of Cups/);
});

test("practice notes are written for tradition, with safety where it matters", () => {
  const ids = new Set(PRACTICE_NOTES.map((n) => n.id));
  assert.equal(ids.size, PRACTICE_NOTES.length, "unique ids");
  const candle = PRACTICE_NOTES.find((n) => n.id === "craft-candle-magic")!;
  assert.match(candle.text, /never leave a flame unattended/i);
  const herbs = PRACTICE_NOTES.find((n) => n.id === "craft-herbs-in-spells")!;
  assert.match(herbs.text, /don't ingest/i);
  const life = PRACTICE_NOTES.find((n) => n.id === "palm-life-line")!;
  assert.match(life.text, /Modern readers have dropped that idea/);
});

test("the app guide names menu items and tabs that really exist", () => {
  const bottom = readFileSync("src/components/BottomNav.tsx", "utf8");
  for (const tab of ["Home", "Almanac", "Chart", "Tarot", "Dolly"]) {
    assert.match(bottom, new RegExp(`name: "${tab}"`));
    assert.ok(DOLLY_APP_GUIDE.includes(tab), tab);
  }
  const top = readFileSync("src/components/TopBar.tsx", "utf8");
  for (const item of ["Learn", "Library", "Journal", "Rituals", "Palmistry", "Human Design", "Numerology", "Account"]) {
    assert.match(top, new RegExp(`label: "${item}"`), item);
    assert.ok(DOLLY_APP_GUIDE.includes(item), item);
  }
});

test("every link the guide offers is one the reply parser accepts", () => {
  const offered = DOLLY_APP_GUIDE.match(/\/[a-z-]+(?:\/[a-z-]+)?(?= \(|,| or |\.)/g) ?? [];
  assert.ok(offered.length >= 10);
  for (const href of offered) assert.ok((DOLLY_ROUTES as readonly string[]).includes(href), href);
  assert.ok((DOLLY_ROUTES as readonly string[]).includes("/library"));
});

test("Dolly's prompt carries the guide, the subjects and the practice safety rules", () => {
  const route = readFileSync("src/app/api/dolly/route.ts", "utf8");
  assert.match(route, /DOLLY_APP_GUIDE/);
  assert.match(route, /Rituals and witchcraft:/);
  assert.match(route, /never leave a flame unattended/i);
  assert.match(route, /Don't tell anyone to ingest an herb, essential oil or crystal elixir/);
  assert.match(route, /don't write a spell or ritual meant to harm, punish, control or coerce a real person/);
  assert.match(route, /retrieveDollyKnowledge\(message, /);
});

test("researched notes answer the questions the books never covered", () => {
  const cases: [string, RegExp][] = [
    ["which tarot card is my sign scorpio", /sign|zodiac|decan|death/i],
    ["what is the thoth tarot", /thoth/i],
    ["what is lenormand", /lenormand/i],
    ["what is an incarnation cross in human design", /incarnation cross/i],
    ["what is chaldean numerology", /chaldean/i],
    ["which chinese zodiac signs are compatible", /san he|compatib|triangle|clash/i],
    ["what does the girdle of venus mean in palmistry", /girdle of venus/i],
    ["how were witches persecuted in the witch trials", /witch trials|trial/i],
    ["what is a jupiter return", /jupiter return|return/i],
  ];
  const misses = cases.filter(([q, want]) => !searchKnowledge(q).slice(0, 3).some((h) => want.test(h.doc.title)))
    .map(([q]) => `${q} → ${searchKnowledge(q).slice(0, 3).map((h) => h.doc.title).join(" | ")}`);
  assert.deepEqual(misses, []);
});

test("researched notes are short, unique and keep their sources out of what Dolly sees", () => {
  const raw = readFileSync("src/lib/dolly/researchNotes.json", "utf8");
  assert.doesNotMatch(raw, /https?:\/\//);
  const notes = JSON.parse(raw) as { id: string; text: string }[];
  assert.ok(notes.length >= 150);
  assert.equal(new Set(notes.map((n) => n.id)).size, notes.length);
  for (const n of notes) assert.ok(n.text.split(/\s+/).length <= 130, n.id);
  assert.ok(readFileSync("docs/dolly-knowledge-sources.md", "utf8").includes("Sources by note"));
});

test("tokenizing treats ordinals and common variants alike", () => {
  assert.deepEqual(tokenize("the Seventh house"), tokenize("7th houses"));
  assert.deepEqual(tokenize("spells"), tokenize("spell"));
});

test("the short app map always points someone with no birth time to the estimate in Account", () => {
  assert.match(DOLLY_APP_MAP, /birth time/i);
  assert.match(DOLLY_APP_MAP, /Account, then Birth Time/);
  const account = readFileSync("src/app/account/page.tsx", "utf8");
  assert.ok(account.includes("Birth Time") && account.includes("/rectification"));
});
