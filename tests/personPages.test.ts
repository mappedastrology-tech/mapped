/** Someone's page in Connections: every line there is, and where each link lands. */
import test from "node:test";
import assert from "node:assert/strict";
import { SIGN_KEYS, SELF, TRAIT } from "../src/lib/astro/person/signs";
import { ALL_OVERVIEW_COPY, designText, inOneLine, numberText } from "../src/lib/astro/person/overview";
import { ALL_CHART_COPY, chartLinkAstrology, chartLinkMeaning, distinctChartLinks, groupChartLinks } from "../src/lib/astro/person/chartLinks";
import * as together from "../src/lib/astro/person/together";
import * as year from "../src/lib/astro/person/year";
import { ALL_TRANSIT_SIGNS, strengthWord, waysItShows } from "../src/lib/astro/person/transitSigns";
import { ALL_TRANSIT_COPY, transitAstrology, transitReading } from "../src/lib/astro/person/transits";
import { ALL_AREA_COPY, buildAreas, inTwoLines, linkAngle, linkCounts, linkSky, linkText, splitLead, themeText } from "../src/lib/astro/person/areas";
import { ALL_FULLER_COPY } from "../src/lib/astro/person/fuller";
import { aboutPerson, helpsThem } from "../src/lib/astro/person/aboutPerson";
import { fillNames, hasCopy } from "../src/lib/astro/connectionCopy";
import { distinctLinks, type ReadingLink } from "../src/lib/astro/connectionReading";
import { constellation, CONSTELLATIONS } from "../src/app/(tabs)/maps/person/art";

const PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const POINTS = ["North Node", "Chiron", "Lilith", "Vertex"];
const ASPECTS = ["conjunction", "sextile", "square", "trine", "opposition", "quincunx"];
const strings = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(strings) : []);
const copy = strings([SELF, TRAIT, ALL_OVERVIEW_COPY, ALL_CHART_COPY, { ...together }, { ...year }, ALL_TRANSIT_COPY, ALL_TRANSIT_SIGNS, ALL_AREA_COPY, ALL_FULLER_COPY]);

test("no line has a dash, a phrase the app avoids, or a pronoun nobody gave", () => {
  assert.ok(copy.length > 900, `${copy.length} lines`);
  for (const s of copy) {
    assert.doesNotMatch(s, /[—–]|plain words|universe|soulmate|\b(he|she|his|her|hers|him)\b/i, s);
    assert.doesNotMatch(s, /  |\s[.,]|\.\.|undefined/, s);
  }
});

test("nothing predicts an illness, a pregnancy, a loss or a breakup", () => {
  for (const s of strings([ALL_TRANSIT_COPY, ALL_TRANSIT_SIGNS, { ...year }, ALL_OVERVIEW_COPY, ALL_FULLER_COPY])) {
    assert.doesNotMatch(s, /pregnan|depress|illness|\bsick|death|\bdie[sd]?\b|divorce|break ?up|affair|cheat|accident|lawsuit|fired|weight gain|insomnia|anxiety|will (?:leave|lose|end)/i, s);
  }
});

test("every planet in the sky has something to say about every planet in a chart, easy and hard", () => {
  const titles = new Set<string>();
  for (const a of PLANETS.filter((p) => p !== "Moon")) for (const b of PLANETS) for (const aspect of ["trine", "square"]) {
    const r = transitReading({ transitPlanet: a, natalPlanet: b, aspect }, "June");
    assert.ok(r, `${a} ${b}`);
    for (const s of [r.title, r.text, r.idea]) assert.ok(s && !/[{}]/.test(s), `${a} ${b}: ${s}`);
    assert.match(r.text, /[.!?]$/);
    assert.ok(!titles.has(r.title), `"${r.title}" is used twice`);
    titles.add(r.title);
  }
  assert.equal(transitReading({ transitPlanet: "Ceres", natalPlanet: "Sun", aspect: "trine" }, "June"), null);
  for (const aspect of ASPECTS) assert.match(transitAstrology({ transitPlanet: "Saturn", natalPlanet: "Moon", aspect, transitSign: "Ari", natalSign: "Can" }, "June"), /^Saturn in Aries makes an? \w+ with June's Moon in Cancer, .+\.$/);
});

test("every transit gets everyday examples, and none is given twice on a page", () => {
  const lines = strings(ALL_TRANSIT_SIGNS);
  assert.equal(new Set(lines).size, lines.length);
  for (const easy of [true, false]) {
    const said = new Set<string>();
    for (const a of PLANETS.filter((p) => p !== "Moon")) for (let i = 0; i < 2; i++) {
      const ways = waysItShows({ transitPlanet: a, natalPlanet: PLANETS[i], transitHouse: 1 + i }, easy, "June", said);
      assert.ok(ways.length >= 1, `${a} ${PLANETS[i]}`);
      for (const w of ways) assert.match(w, /^[A-Z"][^{}]*[.!?]$/);
    }
    for (const a of PLANETS.filter((p) => p !== "Moon")) for (const b of PLANETS) for (let h = 0; h <= 12; h++)
      assert.equal(waysItShows({ transitPlanet: a, natalPlanet: b, transitHouse: h }, easy, "June", new Set()).length, h ? 3 : 2);
  }
  assert.deepEqual([80, 60, 40, 25, 12, 3].map(strengthWord), ["At its peak", "Very strong", "Strong", "Moderate", "Subtle", "Faint"]);
});

test("every link inside one chart opens to a meaning, for a person, a pair and a year", () => {
  const all = [...PLANETS, ...POINTS, "Ascendant", "Midheaven"];
  for (const kind of ["self", "together", "year"] as const) for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) for (const aspect of ASPECTS) {
    const l = { p1Name: all[i], p2Name: all[j], aspect, orbit: 1.23 };
    const s = chartLinkMeaning(l, kind, "June");
    assert.ok(s && !/[{}]|undefined/.test(s), `${kind} ${all[i]} ${all[j]}: ${s}`);
    if (kind === "self") assert.match(chartLinkAstrology(l), /^This is an? .+\. It's 1\.2° from exact\.$/);
  }
});

test("each link in a made chart shows once", () => {
  const links = PLANETS.flatMap((a, i) => PLANETS.slice(i + 1).map((b) => ({ p1Name: a, p2Name: b, aspect: "trine" })));
  const { groups, rest } = groupChartLinks(links, [["fit", ["Sun"]], ["home", ["Moon"]], ["tested", ["Saturn"]]]);
  assert.equal(groups.fit.length + groups.home.length + groups.tested.length + rest.length, distinctChartLinks(links).length);
});

const cross = (orb = 2): ReadingLink[] => [...PLANETS, ...POINTS].flatMap((a, i) => [...PLANETS, ...POINTS].map((b, j) => ({ p1Name: a, p2Name: b, aspect: ASPECTS[(i + j) % 5], orb: orb + ((i * 7 + j * 3) % 50) / 10 })));

test("every link between two charts lands in one part of life or the last panel, for partners, relatives and friends", () => {
  const all = distinctLinks(cross()).filter(hasCopy);
  const signs = Object.fromEntries(PLANETS.map((p, i) => [p, SIGN_KEYS[i]]));
  for (const rel of ["partner", "family", "friend"] as const) {
    const { areas, rest } = buildAreas(all, "June", rel, signs, signs);
    const shown = [...areas.flatMap((a) => a.links), ...rest];
    assert.equal(shown.length, all.length);
    assert.equal(new Set(shown).size, all.length);
    for (const a of areas) {
      assert.ok(a.lead && /[.!?]["”]?$/.test(a.lead), a.lead);
      a.links.forEach((l, i) => { assert.ok(linkText(l, a.links.slice(0, i), "June", rel)); assert.match(linkSky(l, a.planet), /This is an? /); });
    }
    if (rel !== "partner") assert.ok(!areas.some((a) => /\blove\b|desire/i.test(a.title + a.about)));
    assert.match(inTwoLines(areas, rel), /^[A-Z].+\.$/);
  }
});

test("a part of life with no links still says something, from the two signs", () => {
  for (const a of SIGN_KEYS) for (const b of SIGN_KEYS) {
    const { areas } = buildAreas([] as ReadingLink[], "June", "friend", { Venus: a }, { Venus: b });
    assert.ok(areas[0].lead && areas[0].more, `${a} ${b}`);
    assert.match(areas[1].lead, /enough birth information/);
  }
});

test("the two circles and the sentence under them agree", () => {
  const v = (verdicts: (0 | 1 | 2)[]) => (["love", "feelings", "talking", "everyday", "conflict"] as const).map((id, i) => ({ id, verdict: verdicts[i] }));
  assert.equal(inTwoLines(v([0, 1, 0, 1, 2]), "partner"), "Love and talking come easily to you two. Handling conflict takes some practice.");
  assert.equal(inTwoLines(v([0, 1, 1, 1, 1]), "family"), "Affection comes easily to you two.");
  assert.match(inTwoLines(v([1, 1, 1, 1, 1]), "friend"), /real mix/);
  assert.deepEqual(splitLead("One thing. Another thing."), ["One thing.", "Another thing."]);
});

test("both people's habits read as whole sentences", () => {
  for (const by of Object.values(TRAIT)) for (const t of Object.values(by)) {
    assert.match(fillNames(t, "June", true), /^You [a-z].+\.$/);
    assert.match(fillNames(t, "June", false), /^June [a-z].+\.$/);
    assert.doesNotMatch(fillNames(t, "June", false), /[{}]|\byou\b/);
  }
});

test("the overview covers every sign, number and design", () => {
  for (const s of SIGN_KEYS) assert.match(inOneLine("June", s, s), /^June is .+, with .+\.$/);
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]) assert.ok(numberText(n, "June"));
  for (const type of ["Manifestor", "Generator", "Manifesting Generator", "Projector", "Reflector"]) for (const authority of ["emotional", "sacral", "splenic", "ego", "selfProjected", "mental", "lunar"]) for (const profile of ["1/3", "2/4", "6/2"]) {
    assert.doesNotMatch(JSON.stringify(designText({ type, authority, profile }, "June")), /[{}]n|\{n\}|null/);
  }
});

test("text written to the reader turns to be about the other person", () => {
  assert.equal(aboutPerson("People trust you because you keep your word."), "People trust them because they keep their word.");
  assert.equal(aboutPerson("You're loyal, and what you need is time for yourself."), "They're loyal, and what they need is time for themselves.");
  assert.equal(aboutPerson("This helps you understand what you want."), "This helps them understand what they want.");
  assert.equal(aboutPerson("Relationships with you are warm."), "Relationships with them are warm.");
  assert.equal(aboutPerson("You think before you act."), "They think before they act.");
  assert.equal(helpsThem("Trust your own pace. Your mind is thorough."), "It helps them to trust their own pace. Their mind is thorough.");
});

test("every constellation fits inside its circle", () => {
  for (const s of SIGN_KEYS) {
    const c = constellation(s, 0, 0, 70);
    assert.ok(c, s);
    for (const l of CONSTELLATIONS[s].lines) for (const k of l.split(" ")) assert.ok(CONSTELLATIONS[s].stars[k], `${s} ${k}`);
    for (const p of Object.values(c.at)) assert.ok(Math.hypot(p.x, p.y) <= 70.01);
  }
  assert.equal(constellation(null, 0, 0, 70), null);
});

test("the longer readings cover every sign and every house, in whole sentences", () => {
  for (const [name, by] of Object.entries(ALL_FULLER_COPY)) {
    const n = Object.keys(by).length;
    if (/HOUSE|VENUS|MARS|JUPITER|YEAR_SUN/.test(name)) assert.equal(n, 12, name);
    else if (/_MORE$/.test(name)) assert.deepEqual(Object.keys(by).sort(), [...SIGN_KEYS].sort(), name);
    if (name !== "HOUSE_SHOWS") for (const s of Object.values(by)) assert.match(s, /^[A-Z{].+\.$/, s);
  }
});

test("a fuller line never repeats the line it follows", () => {
  const seen = new Set<string>();
  for (const s of strings([ALL_FULLER_COPY, { ...together }, { ...year }])) for (const one of s.split(/(?<=\.)\s+/)) if (one.length > 24) {
    assert.ok(!seen.has(one), one);
    seen.add(one);
  }
});

test("every theme a saved reading can hold has its own words and a part of life", () => {
  const pairs = ["Natural Understanding", "Push and Pull Dynamic", "Physical Chemistry", "Frustrated Desire", "Shared Values", "Shared Love Language", "Different Love Languages", "Emotional Safety", "Emotional Awareness", "Emotional Resonance", "Emotional Friction", "Emotional Tension", "Mirror Energy", "Easy Communication", "Communication Style", "Communication Gaps", "Authority Dynamic"];
  for (const t of pairs) assert.ok(themeText(t)?.under, t);
  for (const e of ["Fire", "Earth", "Air", "Water"]) assert.equal(themeText(`Shared ${e} Energy`)?.under, null);
  assert.equal(themeText("Complex Connection"), null);
});

test("the count of links reads as a sentence, and a missing birth time rounds the angle", () => {
  const link = (aspect: string): ReadingLink => ({ p1Name: "Mercury", p2Name: "Saturn", aspect, orb: 1.2 });
  assert.equal(linkCounts([link("trine")]), "You have 1 easy link between you.");
  assert.equal(linkCounts([link("trine"), link("sextile"), link("square")]), "You have 2 easy links between you and 1 that takes care.");
  assert.equal(linkCounts([link("square"), link("opposition")]), "You have 2 links between you that take care.");
  assert.equal(linkAngle(link("trine")), "Trine, 1.2° from exact");
  assert.equal(linkAngle(link("trine"), true), "Trine, within about 2°");
});
