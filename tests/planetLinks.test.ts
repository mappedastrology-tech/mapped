/** What a link between two planets means, and which planets help or ask the most (asked for on Dec 28 2026). */
import test from "node:test";
import assert from "node:assert/strict";
import { calculateChart } from "../src/lib/astro/calculateChart";
import { getSectLight } from "../src/lib/rulers";
import { LINK_BY_AGE, YOUR_LINKS, asksTheMost, helpsYouMost, linksFor } from "../src/lib/chartWheel/links";
import { PLANET_IS } from "../src/lib/chartWheel/words";
import { SIGN_ORDER } from "../src/lib/chartWheel/geometry";

const PLANETS = Object.keys(PLANET_IS), SLOW = ["Uranus", "Neptune", "Pluto"];
const every = Object.values(YOUR_LINKS).flat();
const said = PLANETS.flatMap((p) => [true, false].flatMap((day) => SIGN_ORDER.flatMap((sign) => [null, 1, 6, 8, 12].flatMap((house) =>
  [helpsYouMost(p, day, { sign, signName: "Leo", house }), asksTheMost(p, day, { sign, signName: "Leo", house })]))));

test("every pair of planets has its own two lines, and no two are the same", () => {
  for (const [i, a] of PLANETS.entries()) for (const b of PLANETS.slice(i + 1)) {
    const has = !!YOUR_LINKS[[a, b].sort().join("|")];
    assert.equal(has, !(SLOW.includes(a) && SLOW.includes(b)), `${a} and ${b}`);
  }
  assert.equal(new Set(every).size, every.length);
});

test("the wording is safe and easy: no predictions, no unexplained astrology words, no dashes", () => {
  for (const t of [...every, ...said, LINK_BY_AGE]) {
    assert.doesNotMatch(t, /pregnan|illness|\bsick|disease|divorce|break ?up|affair|\bdeath|\bdie\b|accident|therapy|depress|addict|abuse/i, t);
    assert.doesNotMatch(t, /\b(sect|natal|aspect|trine|sextile|square|opposition|conjunct|orb|benefic|malefic|luminar)/i, t);
    assert.doesNotMatch(t, /—|–|plain words|undefined|null|\s\s|\.\./, t);
    assert.match(t, /\.$/, t);
  }
});

test("a planet's links say the same thing from either side, closest first, and leave out what isn't a planet", () => {
  const links = [
    { p1Name: "Mars", p2Name: "Sun", aspect: "square", orbit: 5 }, { p1Name: "Sun", p2Name: "Moon", aspect: "Trine", orbit: 1 },
    { p1Name: "Sun", p2Name: "Saturn", aspect: "conjunction", orbit: 3 }, { p1Name: "Sun", p2Name: "Chiron", aspect: "trine", orbit: 0 },
    { p1Name: "Sun", p2Name: "Venus", aspect: "quincunx", orbit: 0 }, { p1Name: "Uranus", p2Name: "Pluto", aspect: "sextile", orbit: 2 },
  ];
  const sun = linksFor("Sun", links);
  assert.deepEqual(sun.map((l) => [l.other, l.kind]), [["Moon", "easy"], ["Saturn", "beside"], ["Mars", "pulls"]]);
  assert.equal(sun[0].text, YOUR_LINKS["Moon|Sun"][0]);
  assert.equal(sun[1].text, YOUR_LINKS["Saturn|Sun"][1], "the Sun beside Saturn asks for effort");
  assert.equal(linksFor("Mars", links)[0].text, sun[2].text);
  assert.equal(linksFor("Pluto", links)[0].text, LINK_BY_AGE);
  assert.deepEqual(linksFor("Chiron", links), []);
});

test("Jupiter helps and Mars asks by day, Venus helps and Saturn asks at night, and nobody is told without a birth time", () => {
  const at = (birthTime: string, over = {}) => {
    const c = calculateChart({ name: "Test", birthDate: "1994-06-15", birthTime, latitude: 29.7604, longitude: -95.3698, timezone: "America/Chicago", ...over } as never) as unknown as { planets: never[]; houses: never[]; ascendant?: { absPosition: number } };
    return getSectLight(c.planets, c.houses, c.ascendant?.absPosition);
  };
  const day = at("15:20")!, night = at("02:55")!;
  assert.deepEqual([day.sect, day.benefic, day.malefic], ["day", "Jupiter", "Mars"]);
  assert.deepEqual([night.sect, night.benefic, night.malefic], ["night", "Venus", "Saturn"]);
  assert.match(helpsYouMost("Jupiter", true, { sign: "Sco", signName: "Scorpio", house: 1 }), /born during the day.*in Scorpio.*how you come across/);
  assert.match(asksTheMost("Saturn", false, { sign: "Pis", signName: "Pisces", house: null }), /born at night.*heavier.*in Pisces/);
  assert.doesNotMatch(asksTheMost("Mars", true, { sign: "Tau", signName: "Taurus", house: 7, unsure: true }), /Taurus/);
  assert.equal(at("12:00", { unknownTime: true }), null);
});
