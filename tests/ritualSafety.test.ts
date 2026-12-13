/**
 * Ritual safety pass (Dec 2026). Every ritual was read before launch; these
 * pin what was found so it cannot come back.
 *
 * The people using these rituals have pets, live on rural land, are sometimes
 * pregnant, and are often having a hard week. A ritual step is an instruction
 * someone follows with a lit match in their hand.
 */
import "./helpers/supabaseEnv";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  ALL_RITUALS,
  RITUAL_CATALOG,
  SUGGESTABLE_RITUALS,
  isEventBound,
  getDailySuggestedRitual,
  PERSON_DIRECTED_RITUAL_IDS,
  RITUAL_ID_ALIASES,
  findRitual,
} from "../src/lib/ritualCatalog";
import { RITUAL_ART_IDS } from "../src/lib/ritualArt";
import { CRISIS_RESOURCES } from "../src/lib/crisis";
import { getDailyRituals } from "../src/lib/rituals";
import { getCelestialEvents } from "../src/lib/celestialCalendar";
import { isCrisisReply, stripCrisisMarker, parseWizardOutput } from "../src/lib/customRituals";

const PHASES = [
  "new", "waxing-crescent", "first-quarter", "waxing-gibbous",
  "full", "waning-gibbous", "last-quarter", "waning-crescent",
] as const;
const ALL_TOOLS = { candle: true, crystals: true, oils: true, chakra: true, rune: true, flowers: true, tarot: true, colors: true };

/** Every word a user can read in a catalog ritual. */
function catalogText(): { id: string; text: string }[] {
  return ALL_RITUALS.map((r) => ({
    id: r.id,
    text: [r.title, r.description, ...r.steps, r.affirmation, r.afterInstructions, r.bestTiming, ...(r.toolsNeeded ?? [])]
      .filter(Boolean)
      .join("\n"),
  }));
}

/** Every moon-phase ritual with every tool switched on, over a full lunar cycle. */
function moonRitualText(): string {
  const out: string[] = [];
  for (let d = 0; d < 32; d++) {
    const r = getDailyRituals(new Date(2026, 0, 1 + d), undefined, ALL_TOOLS);
    out.push(...r.moonRitual.steps, ...r.dayRitual.steps, ...r.seasonRitual.steps, r.nakshatraInsight.suggestion);
  }
  // Each step carries one tool at most, so also walk one tool at a time.
  for (const tool of Object.keys(ALL_TOOLS)) {
    for (let d = 0; d < 32; d++) {
      out.push(...getDailyRituals(new Date(2026, 0, 1 + d), undefined, { [tool]: true }).moonRitual.steps);
    }
  }
  return out.join("\n");
}

const UNSAFE: [RegExp, string][] = [
  [/under the candle\b(?! holder)|paper under/i, "paper under a lit candle"],
  [/burn (it )?down completely|let (the|it) .*burn (down|fully)|burn fully/i, "candle left to burn out unattended"],
  [/\bdiffuse\b/i, "diffusing oils (cats, dogs, birds)"],
  [/\banoint (your )?(wrists|temples|pulse)/i, "essential oil neat on skin"],
  [/oil between your palms/i, "essential oil neat on skin"],
  [/mugwort|passionflower/i, "herb to drink that is unsafe in pregnancy / with sedatives"],
  [/any evergreen/i, "yew and holly are evergreens"],
  [/dunk your head/i, "head under in a hot bath"],
  [/burn (garden )?sage or thyme as you move|burn cedar tips/i, "walking around with burning herbs"],
  [/\bjump over\b/i, "jumping a fire"],
  [/better than therapy|than therapy has/i, "ritual framed as better than professional care"],
  [/\binvest\b|financial moves?/i, "money advice"],
  [/alternative approaches work/i, "medical framing"],
];

const INTERNAL_NOTES = /\bthe user\b|\busers\b|Tag with|Serve when|Never serve|Recommend pairing|your astrology app could/i;

test("no catalog ritual carries an unsafe instruction", () => {
  const hits: string[] = [];
  for (const { id, text } of catalogText()) {
    for (const [re, why] of UNSAFE) if (re.test(text)) hits.push(`${id}: ${why}`);
  }
  assert.deepEqual(hits, []);
});

test("no moon, weekday, season or nakshatra ritual carries an unsafe instruction", () => {
  const text = moonRitualText();
  for (const [re, why] of UNSAFE) assert.doesNotMatch(text, re, why);
});

test("developer notes never reach the screen", () => {
  const hits = catalogText().filter(({ text }) => INTERNAL_NOTES.test(text)).map(({ id }) => id);
  assert.deepEqual(hits, []);
});

test("every step that burns paper or a leaf says where and how", () => {
  const misses: string[] = [];
  for (const r of ALL_RITUALS) {
    for (const step of r.steps) {
      if (/\bburn (it\b|the (paper|first|list|letter)|paper)|light the leaf/i.test(step) && !/sink/i.test(step)) {
        misses.push(`${r.id}: ${step.slice(0, 60)}`);
      }
    }
  }
  assert.deepEqual(misses, []);
});

test("the rain ritual keeps people out of lightning, and rainwater is not for drinking", () => {
  const rain = ALL_RITUALS.find((r) => r.id === "tier1-rain-ritual")!;
  assert.match(rain.steps.join(" "), /lightning/i);
  assert.match(rain.steps.join(" "), /don't drink/i);
});

test("the walking ritual does not send someone out alone without a phone", () => {
  const walk = ALL_RITUALS.find((r) => r.id === "tier0-walking-release")!;
  assert.doesNotMatch(walk.steps.join(" "), /No phone\./);
});

test("event rituals are never handed out on an arbitrary day", () => {
  assert.ok(ALL_RITUALS.some(isEventBound), "solstice / retrograde rituals still exist");
  assert.ok(RITUAL_CATALOG.some(isEventBound), "and are still browsable");
  assert.deepEqual(SUGGESTABLE_RITUALS.filter(isEventBound).map((r) => r.id), []);
  for (const phase of PHASES) {
    const pick = getDailySuggestedRitual(phase);
    assert.equal(isEventBound(pick), false, `${phase} suggested ${pick.id}`);
  }
  // The moon templates are timed by bestPhases and stay suggestable.
  assert.ok(SUGGESTABLE_RITUALS.some((r) => r.id === "time-new-moon-intention"));
});

test("the grief meditation is opt-in, as its own notes always said", () => {
  const returning = ALL_RITUALS.find((r) => r.id === "meditation-the-returning")!;
  assert.ok(returning.contentTags?.length);
  assert.ok(!RITUAL_CATALOG.some((r) => r.id === "meditation-the-returning"));
});

test("Venus colours match the correspondence table", () => {
  const venus = ALL_RITUALS.find((r) => r.id === "time-venus-retrograde")!;
  assert.doesNotMatch(venus.steps.join(" "), /\bred\b/i, "red is Mars, not Venus");
});

test("event ritual hints do not send anyone over a fire or out to a crossroads at night", () => {
  for (const e of getCelestialEvents(2026)) {
    assert.doesNotMatch(e.ritualHint, /jump over|toss them into a flame|visit a threshold or crossroads/i, e.id);
  }
});

test("a crisis reply is caught even with a leading newline or bold marker", () => {
  for (const raw of ["CRISIS: You deserve help.", "\nCRISIS: You deserve help.", "**CRISIS:** You deserve help.", "  CRISIS:You deserve help."]) {
    assert.equal(isCrisisReply(raw), true, JSON.stringify(raw));
    assert.equal(stripCrisisMarker(raw), raw.includes("CRISIS:You") ? "You deserve help." : "You deserve help.");
    assert.equal(parseWizardOutput(raw, { intentionText: "grief", bodyLevel: "both", tools: [], minutes: 5, timing: "now" }), null);
  }
  assert.equal(isCrisisReply("TITLE: The Friday Money Draw"), false);
});

test("the wizard prompt carries the fire, ingestion, oils, consent and no-promise rules", () => {
  const route = readFileSync("src/app/api/wizard/route.ts", "utf8");
  for (const re of [
    /put out before the person leaves the room/i,
    /Paper is never under a candle/i,
    /No bonfires/i,
    /never tell anyone to drink, eat or put in their mouth/i,
    /selenite, malachite, pyrite/i,
    /Never diffuse/i,
    /binds, curses/i,
    /Never say or imply it will bring money/i,
    /never an instruction/i,
    /comfort and reflection alongside care, never treatment/i,
    /next_new_moon/,
  ]) assert.match(route, re);
  assert.doesNotMatch(route, /allow to burn or snuff|drain while standing/);
});

// ── Taylor's content decisions, Dec 2026 ──

test("only the Honey Jar and the Freezer ask for another person's name", () => {
  const NAMES_SOMEONE = /\btheir name\b|\[their name\]|someone's name|name of the person/i;
  const hits = catalogText().filter(({ text }) => NAMES_SOMEONE.test(text)).map(({ id }) => id).sort();
  assert.deepEqual(hits, [...PERSON_DIRECTED_RITUAL_IDS].sort());
  for (const id of PERSON_DIRECTED_RITUAL_IDS) {
    const r = ALL_RITUALS.find((x) => x.id === id)!;
    const text = [r.description, ...r.steps, r.afterInstructions].join(" ");
    assert.doesNotMatch(text, /\bbind|\bcurse|\bhex|forever|will (change|make) them/i, `${id} stays an intention`);
    assert.match(r.afterInstructions!, /helpline/i, `${id} points to real help`);
    assert.ok(!SUGGESTABLE_RITUALS.some((x) => x.id === id), `${id} is chosen, never handed out`);
    assert.ok(RITUAL_CATALOG.some((x) => x.id === id), `${id} stays browsable`);
  }
});

test("the honey jar keeps its candle out from under paper and away from an empty room", () => {
  const jar = ALL_RITUALS.find((r) => r.id === "tier1-honey-jar")!;
  assert.match(jar.afterInstructions!, /never under paper/i);
  assert.match(jar.afterInstructions!, /put it out before you leave the room/i);
});

test("the forgiveness meditation is gone and merged rituals resolve to what replaced them", () => {
  assert.equal(findRitual("meditation-forgiveness"), undefined);
  for (const [old, kept] of Object.entries(RITUAL_ID_ALIASES)) {
    assert.ok(!ALL_RITUALS.some((r) => r.id === old), `${old} was removed`);
    assert.equal(findRitual(old)?.id, kept, `${old} resolves to ${kept}`);
  }
  for (const id of RITUAL_ART_IDS) assert.ok(ALL_RITUALS.some((r) => r.id === id), `picture for missing ritual ${id}`);
});

test("ritual titles are unique", () => {
  const seen = new Map<string, string>();
  for (const r of ALL_RITUALS) {
    assert.ok(!seen.has(r.title), `"${r.title}" used by ${seen.get(r.title)} and ${r.id}`);
    seen.set(r.title, r.id);
  }
  // The moon-phase ritual on the Practice page sits beside catalog rituals, so it can't share a name either.
  for (let d = 0; d < 30; d++) {
    const moon = getDailyRituals(new Date(2026, 0, 1 + d)).moonRitual;
    assert.ok(!seen.has(moon.title), `moon ritual "${moon.title}" shares a name with ${seen.get(moon.title)}`);
  }
});

test("money rituals are intentions, not spells with a dollar figure and a deadline", () => {
  for (const { id, text } of catalogText()) {
    assert.doesNotMatch(text, /\$X|\$\[|by \[date\]/i, id);
  }
  for (const r of ALL_RITUALS.filter((x) => x.category === "wealth")) {
    assert.doesNotMatch(r.title, /spell/i, r.id);
    assert.doesNotMatch([r.affirmation, ...r.steps].join(" "), /abundance flows|money flows in|unexpected sources/i, r.id);
  }
});

test("Permission to Grieve points to real support with the app's own crisis lines", () => {
  const grieve = ALL_RITUALS.find((r) => r.id === "pp-permission-to-grieve")!;
  assert.match(grieve.afterInstructions!, /doctor|therapist/i);
  for (const c of CRISIS_RESOURCES) assert.ok(grieve.afterInstructions!.includes(c.detail), c.label);
});

test("no filler superlatives about the list itself", () => {
  const hits = catalogText()
    .filter(({ text }) => /most powerful practices on this list|most important ritual on this|only an astrology app/i.test(text))
    .map(({ id }) => id);
  assert.deepEqual(hits, []);
});
