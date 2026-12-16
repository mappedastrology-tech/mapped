import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getCustomRituals, saveCustomRitual, deleteCustomRitual, customRitualToCard, parseWizardOutput, previewWizardStream, stripMarkdown } from "../src/lib/customRituals";

/**
 * "My rituals": rituals saved from the builder are listed, open like library
 * rituals, and can be deleted. The builder used to save to localStorage and
 * nothing read the list back, so a saved ritual vanished.
 */

const map = new Map<string, string>();
const storage = {
  getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
  setItem: (k: string, v: string) => void map.set(k, String(v)),
  removeItem: (k: string) => void map.delete(k),
  clear: () => map.clear(),
  key: (i: number) => Array.from(map.keys())[i] ?? null,
  get length() { return map.size; },
};
(globalThis as Record<string, unknown>).window = { localStorage: storage };
(globalThis as Record<string, unknown>).localStorage = storage;


const inputs = { intentionText: "money", bodyLevel: "both" as const, tools: ["candle"], minutes: 15, timing: "tonight" };

const RAW = [
  "**TITLE:** The Friday *Money* Draw",
  "TIME: 15 minutes · green candle, paper, a coin",
  "WHY: *You don't have a candle on hand?* Any small light works.",
  "STEPS:",
  "1. **Light** the candle.",
  "2. Write the number you need on the paper.",
  "AFFIRMATION: \"I can ask for what I'm owed.\"",
  "ASTRO: Venus rules Fridays.",
].join("\n");

test("builder output is saved without markdown", () => {
  const r = parseWizardOutput(RAW, inputs)!;
  assert.equal(r.title, "The Friday Money Draw");
  assert.equal(r.whyThisForYou, "You don't have a candle on hand? Any small light works.");
  assert.deepEqual(r.steps, ["Light the candle.", "Write the number you need on the paper."]);
  for (const v of [r.title, r.whyThisForYou, ...r.steps, r.affirmation, r.astroFootnote]) assert.doesNotMatch(v, /\*/);
});

test("the streaming preview hides labels and half-arrived markdown", () => {
  const partial = "TITLE: The Friday Money Draw\nTIME: 15 minutes\nWHY: *You don't have a candle\nSTE";
  const p = previewWizardStream(partial);
  assert.equal(p.title, "The Friday Money Draw");
  assert.equal(p.why, "You don't have a candle");
  assert.deepEqual(p.steps, []);
  const later = previewWizardStream(RAW);
  assert.equal(later.steps.length, 2);
  assert.equal(previewWizardStream("CRISIS: please reach out").title, "");
  assert.equal(stripMarkdown("## *Hello* __there__ `x`"), "Hello there x");
  assert.equal(stripMarkdown("a snake_case_name stays"), "a snake_case_name stays");
});

test("saved rituals are listed newest first and can be deleted", () => {
  storage.clear();
  const a = parseWizardOutput(RAW, inputs)!;
  const b = { ...parseWizardOutput(RAW, inputs)!, id: "wizard-b", title: "Second" };
  saveCustomRitual(a);
  saveCustomRitual(b);
  assert.deepEqual(getCustomRituals().map((r) => r.id), ["wizard-b", a.id]);
  deleteCustomRitual(a.id);
  assert.deepEqual(getCustomRituals().map((r) => r.id), ["wizard-b"]);
  deleteCustomRitual("wizard-b");
  assert.deepEqual(getCustomRituals(), []);
});

test("a saved ritual opens in the library's card shape", () => {
  const r = parseWizardOutput(RAW, inputs)!;
  const card = customRitualToCard(r);
  assert.equal(card.id, r.id);
  assert.equal(card.title, "The Friday Money Draw");
  assert.equal(card.description, r.whyThisForYou);
  assert.deepEqual(card.steps, r.steps);
  assert.deepEqual(card.toolsNeeded, ["green candle", "paper", "a coin"]);
  assert.equal(card.isCustom, true);
  assert.equal(card.mood, "", "a custom ritual must not render an empty mood pill");
  // Old saves made before markdown was stripped still read clean.
  const old = customRitualToCard({ ...r, title: "*Old* one", steps: ["**Do** it"] });
  assert.equal(old.title, "Old one");
  assert.deepEqual(old.steps, ["Do it"]);
});

test("the rituals page lists, opens and deletes My rituals", () => {
  const src = readFileSync("src/app/(tabs)/learn/RitualPageContent.tsx", "utf8");
  assert.match(src, /getCustomRituals\(\)/);
  assert.match(src, /My rituals/);
  assert.match(src, /setOpenRitual\(\{ ritual: card, customId: r\.id \}\)/);
  assert.match(src, /deleteCustomRitual\(customId\)/);
  // Desktop renders the same page.
  assert.match(readFileSync("src/components/web/WebRitual.tsx", "utf8"), /<RitualPageContent \/>/);
});

test("Suggest another opens its pick whatever is on screen", () => {
  const src = readFileSync("src/app/(tabs)/learn/RitualPageContent.tsx", "utf8");
  const sheet = src.slice(src.indexOf("<RefreshModal"), src.indexOf("onClose={() => setShowRefresh(false)}"));
  assert.match(sheet, /setOpenRitual\(\{ ritual \}\)/);
  assert.doesNotMatch(sheet, /setExpandedRitual\(ritual\.id\)/);
});

test("the wizard prompt asks for plain text", () => {
  const route = readFileSync("src/app/api/wizard/route.ts", "utf8");
  assert.match(route, /Plain text only\. No markdown/);
});
