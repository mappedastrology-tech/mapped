import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ALL_CARDS, TAROT_REFLECTION_NOTE } from "../src/lib/tarot";
import { tarotMeanings } from "../src/lib/tarotMeanings";
import { getGlossaryEntry } from "../src/lib/glossary";

/**
 * Tarot and glossary accuracy pass (Dec 2026).
 *
 * Reading text describes themes to reflect on. It does not forecast pregnancy,
 * job loss, breakups, debt or disaster, and Death is never read as a literal death.
 * Every life-marker type the chart can show has a glossary tooltip.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

function allReadingText(): string[] {
  const out: string[] = [];
  for (const c of ALL_CARDS) out.push(c.uprightMeaning, c.reversedMeaning);
  for (const m of Object.values(tarotMeanings)) out.push(m.upright, m.reversed, m.love, m.career, m.spiritual, m.advice);
  return out;
}

test("tarot readings make no pregnancy, job-loss, breakup or disaster forecasts", () => {
  const banned = [/pregnan/i, /actual children/i, /literal birth/i, /fertility issues/i, /job loss/i, /a breakup/i, /disaster is coming/i, /fall from grace is coming/i, /didn't kill you/i, /depress/i];
  for (const text of allReadingText()) {
    for (const re of banned) assert.doesNotMatch(text, re, `reading text matches ${re}: ${text.slice(0, 80)}`);
  }
});

test("Death says plainly that it is not about physical death", () => {
  const death = ALL_CARDS.find((c) => c.name === "Death")!;
  assert.match(death.uprightMeaning, /not a prediction of anyone's physical death/);
  assert.match(tarotMeanings["major-13"].upright, /not a prediction of anyone's physical death/);
});

test("each card has one upright and one reversed meaning, shared by every screen", () => {
  assert.equal(Object.keys(tarotMeanings).length, 78);
  for (const c of ALL_CARDS) {
    const m = tarotMeanings[c.id];
    assert.ok(m, c.id);
    assert.equal(c.uprightMeaning, m.upright, `${c.id} upright`);
    assert.equal(c.reversedMeaning, m.reversed, `${c.id} reversed`);
  }
});

test("Two of Swords reversed reads the same way in its core, love and career lines", () => {
  const m = tarotMeanings["swords-2"];
  assert.match(m.reversed, /stalemate breaking/);
  assert.match(m.love, /Reversed suggests making the choice or gaining clarity/);
  assert.match(m.career, /Reversed suggests clarity/);
});

test("Justice and the Four of Cups don't blame or scold the reader", () => {
  const text = [tarotMeanings["major-11"], tarotMeanings["cups-4"]].flatMap((m) => Object.values(m)).join(" ");
  assert.doesNotMatch(text, /exactly what you've earned|getting what you deserve|sulking/i);
  assert.doesNotMatch(allReadingText().join(" "), /\bkarma\b|soulmate/i);
});

test("spiritual and advice lines are written per card, not shared filler", () => {
  for (const field of ["spiritual", "advice"] as const) {
    const values = Object.values(tarotMeanings).map((m) => m[field]);
    assert.equal(new Set(values).size, values.length, `duplicate ${field} line`);
  }
});

test("Golden Dawn attributions on the majors", () => {
  const expect: Record<string, string> = {
    "The Magician": "Mercury", "The High Priestess": "Moon", "The Empress": "Venus", "The Emperor": "Aries",
    "The Hierophant": "Taurus", "The Lovers": "Gemini", "The Chariot": "Cancer", "Strength": "Leo",
    "The Hermit": "Virgo", "Wheel of Fortune": "Jupiter", "Justice": "Libra", "Death": "Scorpio",
    "Temperance": "Sagittarius", "The Devil": "Capricorn", "The Tower": "Mars", "The Star": "Aquarius",
    "The Moon": "Pisces", "The Sun": "Sun", "The World": "Saturn",
  };
  for (const [name, attr] of Object.entries(expect)) {
    const c = ALL_CARDS.find((x) => x.name === name)!;
    assert.equal(c.zodiac ?? c.planet, attr, name);
  }
  assert.equal(ALL_CARDS.find((c) => c.name === "Strength")!.number, 8, "RWS order: Strength is 8");
  assert.equal(ALL_CARDS.find((c) => c.name === "Justice")!.number, 11, "RWS order: Justice is 11");
});

test("every finished reading carries the reflection note, mobile and desktop", () => {
  assert.match(TAROT_REFLECTION_NOTE, /reflection/);
  // Twice: the tarot reading and the oracle-deck reading (Bird, Stitched Animal).
  const notes = read("src/app/(tabs)/tarot/TarotPageContent.tsx").match(/\{TAROT_REFLECTION_NOTE\}/g) ?? [];
  assert.equal(notes.length, 2, "both the tarot and the oracle reading end with the reflection note");
  // Desktop tarot is the mobile page inside the web shell (#57), so the note
  // reaches desktop through TarotPageContent.
  assert.match(read("src/components/web/WebTarot.tsx"), /<TarotPageContent \/>/);
});

test("every life-marker type in the knowledge base has a glossary tooltip", () => {
  const seed = read("supabase/seed_life_markers.sql");
  const types = new Set([...seed.matchAll(/^\('([a-z]+)',/gm)].map((m) => m[1]));
  assert.ok(types.size >= 8);
  for (const t of types) {
    const term = `${t.charAt(0).toUpperCase()}${t.slice(1)} Marker`;
    assert.ok(getGlossaryEntry(term), `no glossary entry for ${term}`);
  }
});

test("glossary terms the chart screens look up all exist", () => {
  for (const term of ["Sign", "House", "Retrograde", "Stellium", "Domicile", "Exalted", "Detriment", "In Fall", "Orb", "Chart System"]) {
    assert.ok(getGlossaryEntry(term), term);
  }
});

test("glossary orb limits match the shared orb table", async () => {
  const { ASPECTS } = await import("../src/lib/astro/constants");
  const orb = getGlossaryEntry("Orb")!.full;
  const byName = Object.fromEntries(ASPECTS.map(([n, , o]) => [n, o]));
  assert.match(orb, new RegExp(`within ${byName.conjunction}° for conjunctions and oppositions`));
  assert.equal(byName.conjunction, byName.opposition);
  assert.match(orb, new RegExp(`${byName.trine}° for trines and squares`));
  assert.equal(byName.trine, byName.square);
  assert.match(orb, new RegExp(`${byName.sextile}° for sextiles`));
});
