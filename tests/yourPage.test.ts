import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ALL_YOUR_COPY, VISITS, forYou, yourAdvice, yourAstrology, yourHouse, yourTransit, yourWays, yourYear } from "../src/lib/astro/person/forYou";
import { ALL_TRANSIT_SIGNS } from "../src/lib/astro/person/transitSigns";
import { YEAR_JUPITER, YEAR_MOON, YEAR_RISING, YEAR_SATURN, YEAR_SUN } from "../src/lib/astro/person/year";
import { YEAR_MARS, YEAR_MOON_HOUSE, YEAR_MOON_MORE, YEAR_RISING_MORE, YEAR_SUN_MORE, YEAR_VENUS } from "../src/lib/astro/person/fuller";
import { chartLinkMeaning } from "../src/lib/astro/person/chartLinks";

/**
 * Your own page in Connections says to you what a person's page says about
 * them. Every line it can show is read here.
 */

const SKY = ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const YOU = [...SKY, "Moon"];
const ASPECTS = ["conjunction", "sextile", "square", "trine", "opposition", "quincunx"];
const texts = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(texts) : []);

function every(): string[] {
  const out: string[] = [];
  for (const a of SKY) for (const b of YOU) for (const aspect of ASPECTS) {
    const t = { transitPlanet: a, natalPlanet: b, aspect, transitSign: "Ari", natalSign: "Can" }, r = yourTransit(t);
    if (!r) continue;
    out.push(r.title, r.text, r.idea, yourAstrology(t));
    for (let h = 0; h <= 12; h++) for (const easy of [true, false]) out.push(...yourWays({ ...t, transitHouse: h }, easy, new Set()));
  }
  // The second and third choices only show when the first is already on the page.
  out.push(...texts(ALL_TRANSIT_SIGNS).map((s) => (ALL_YOUR_COPY.YOUR_SIGNS[s] ?? forYou(s))));
  for (let h = 1; h <= 12; h++) out.push(yourHouse(h));
  for (const by of [YEAR_RISING, YEAR_MOON]) out.push(...Object.values(by).map((l) => yourYear(l[0])));
  for (const by of [YEAR_SUN, YEAR_JUPITER, YEAR_SATURN]) out.push(...Object.values(by).map((l) => yourYear(l[1])));
  for (const by of [YEAR_RISING_MORE, YEAR_MOON_MORE, YEAR_SUN_MORE, YEAR_MOON_HOUSE, YEAR_VENUS, YEAR_MARS]) out.push(...texts(by).map(yourYear));
  const bodies = [...YOU, "Ascendant", "Midheaven", "North Node", "Chiron"];
  for (const a of bodies) for (const b of bodies) if (a !== b) for (const aspect of ASPECTS) out.push(yourYear(chartLinkMeaning({ p1Name: a, p2Name: b, aspect }, "year", "{n}")));
  out.push(...texts(ALL_YOUR_COPY.TRY), ...texts(ALL_YOUR_COPY.ADVICE), ...Object.values(VISITS));
  return [...new Set(out)].filter(Boolean);
}
const lines = every();

test("nothing on your page still talks about somebody else", () => {
  assert.ok(lines.length > 900, `only ${lines.length} lines were read`);
  for (const l of lines) {
    assert.doesNotMatch(l, /\{n|themsel|\btheir own\b/, l);
    assert.doesNotMatch(l, /\bfrom you is|check in often|so suggest|be patient with|encourage you|help you\b.*\bpick/i, l);
  }
});

test("the verbs agree with you", () => {
  for (const l of lines) assert.doesNotMatch(l, /\b[Yy]ou (is|was|has|does|goes|wants|needs|feels|asks|hopes|stands|matters|mentions|wishes|expects|likes|comes|owns|looks|means|says|thinks|lives|tends|seems|sounds|asked for if|ued)\b/, l);
});

test("a line starts with a capital and ends with a full stop", () => {
  for (const l of lines.filter((x) => /[.!?]$/.test(x))) assert.match(l, /^[A-Z]/, l);
  for (const l of lines) assert.doesNotMatch(l, /[.!?] you\b/, l);
});

test("no line predicts something upsetting, and none uses a dash for a pause", () => {
  for (const l of lines) {
    assert.doesNotMatch(l, /pregnan|breakup|break up|divorce|death|\bdie\b|\bdying|illness|accident|surgery|fired|lose your job|affair|betray|abus/i, l);
    assert.doesNotMatch(l, /[—–]|plain words/i, l);
  }
  // The old readings on this page did both.
  const page = readFileSync(join(process.cwd(), "src/app/(tabs)/maps/page.tsx"), "utf8");
  assert.doesNotMatch(page, /Possible pregnancy|Sudden breakup|TRANSIT_PAIR_MANIFESTS/);
});

test("every planet has a reading for every part of you, with something to try", () => {
  for (const a of SKY) for (const b of YOU) for (const aspect of ["trine", "square"]) {
    const r = yourTransit({ transitPlanet: a, natalPlanet: b, aspect });
    assert.ok(r?.title && r.text && r.idea, `${a} ${aspect} ${b}`);
  }
});

test("a birthday year has its own advice for all twelve signs and houses", () => {
  for (const s of ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"]) for (const b of ["Rising", "Moon"] as const) assert.ok(yourAdvice(b, s), `${b} ${s}`);
  for (let h = 1; h <= 12; h++) for (const b of ["Sun", "Jupiter", "Saturn"] as const) assert.ok(yourAdvice(b, h), `${b} ${h}`);
});

test("each planet has its picture and its color", () => {
  const css = readFileSync(join(process.cwd(), "src/app/(tabs)/maps/person/person.css"), "utf8");
  for (const x of SKY) {
    if (x !== "Sun") assert.ok(existsSync(join(process.cwd(), `public/planets/${x.toLowerCase()}.webp`)), x);
    assert.equal(css.split(`.pp-z-${x.toLowerCase()} {`).length, 3, `${x} needs a light and a dark color`);
  }
});

test("the words on a reading are explained on the page, where they show", () => {
  const src = readFileSync(join(process.cwd(), "src/app/(tabs)/maps/person/YourTransits.tsx"), "utf8");
  assert.match(src, /i === 0 && t\.transitRetrograde && <p>\{backward\(planet\)\}<\/p>/);
  assert.match(src, /id === firstLed && lead && <p>/);
  assert.match(readFileSync(join(process.cwd(), "src/app/(tabs)/maps/person/TransitsTab.tsx"), "utf8"), /is retrograde, which means it looks like it's moving backward/);
  for (const l of lines) assert.doesNotMatch(l, /older than you|slam a door|exaggerate/, l);
});
