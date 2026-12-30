/** /solar-return, /transit-chart, /astrocartography, /birth-moon-phase, /numerology-chart and /find-birth-time: the engines and every count they print. */
import test from "node:test";
import assert from "node:assert/strict";
import { yearChartFor, yearNow } from "../src/lib/calculators/birthdayYear";
import { RETURN_DAY } from "../src/lib/calculators/solarReturnCopy";
import { touchesFor } from "../src/lib/calculators/chartToday";
import { TOUCH_CHECK } from "../src/lib/calculators/transitCopy";
import { placesFor } from "../src/lib/calculators/places";
import { moonFor } from "../src/lib/calculators/moonBirth";
import { PHASE_CHECK, PHASE_COPY } from "../src/lib/calculators/moonPhaseCopy";
import { nameChartFor } from "../src/lib/calculators/nameNumbers";
import { EXAMPLE_DATE, EXAMPLE_NAME, EXPRESSION_LINE, LETTERS, MASTER_CHECK, PERSONALITY_OPENING, SOUL_OPENING } from "../src/lib/calculators/nameNumbersCopy";
import { clockWord, lengthWord, risingOn } from "../src/lib/calculators/birthTime";
import { RISING_MINUTES } from "../src/lib/calculators/findTimeCopy";
import { lifePathFor } from "../src/lib/calculators/numerology";
import { birthPhaseForAngle } from "../src/lib/astro/birthMoonPhase";
import { moonPhaseRange } from "../src/lib/astro/moonRange";
import { nameParts, pythagoreanValue } from "../src/lib/numerology";
import { SIGN_FULL } from "../src/lib/knowledge";

const CHICAGO = { latitude: 41.88, longitude: -87.63, timezone: "America/Chicago" };
const BORN = { birthDate: "1990-07-04", birthTime: "09:05", ...CHICAGO };
/** The same made-up birthdays every time. */
function births(seed: number) {
  let s = seed;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, two = (n: number) => String(n).padStart(2, "0");
  return { r, next: () => ({ birthDate: new Date(Date.UTC(1960, 0, 1) + Math.floor(r() * 18263) * 864e5).toISOString().slice(0, 10), birthTime: `${two(Math.floor(r() * 24))}:${two(Math.floor(r() * 60))}`, ...CHICAGO }) };
}

test("which day the Sun really comes back", () => {
  const { next } = births(11), tally: Record<string, number> = {};
  let checked = 0;
  for (let i = 0; i < RETURN_DAY.checked; i++) {
    const b = next();
    if (b.birthDate.endsWith("02-29")) continue;
    const year = 2020 + (i % 10), day = new Date(yearChartFor(b, year)!.at).toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
    const off = Math.round((Date.parse(day) - Date.parse(`${year}${b.birthDate.slice(4)}`)) / 864e5);
    tally[off] = (tally[off] ?? 0) + 1; checked++;
  }
  const pct = (n: number) => Math.round(((tally[n] ?? 0) / checked) * 100);
  assert.deepEqual([checked, pct(0), pct(-1), pct(1)], [RETURN_DAY.checked, RETURN_DAY.onDay, RETURN_DAY.before, RETURN_DAY.after]);
});

test("a birthday year starts on the birthday", () => {
  assert.equal(yearNow("1990-07-04", new Date(2026, 6, 3)), 2025);
  assert.equal(yearNow("1990-07-04", new Date(2026, 6, 4)), 2026);
  assert.equal(yearChartFor({ ...BORN, birthTime: null }, 2026), null);
  assert.equal(yearChartFor(BORN, 2026)!.at.slice(0, 10), "2026-07-04");
});

test("how many transits there are at once", () => {
  const { r, next } = births(11), slow = new Set(["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]);
  let all = 0, long = 0;
  for (let i = 0; i < 60; i++) {
    const b = next(), t = touchesFor(b, new Date(Date.UTC(2026, 0, 1) + Math.floor(r() * 365) * 864e5).toISOString().slice(0, 10));
    all += t.length; long += t.filter((x) => slow.has(x.transitPlanet)).length;
  }
  assert.ok(Math.abs(all / 60 - TOUCH_CHECK.average) < 1.2, String(all / 60));
  assert.ok(Math.abs(long / 60 - TOUCH_CHECK.slow) < 1.2, String(long / 60));
  assert.ok(touchesFor({ ...BORN, birthTime: null }, "2026-12-30").every((t) => t.natalPlanet !== "Moon"));
});

test("a places map has 44 lines, and the free page shows three", () => {
  const p = placesFor(BORN)!;
  assert.equal(p.total, 44);
  assert.deepEqual(p.picks.map((x) => x.line.planet), ["Sun", "Venus", "Jupiter"]);
  assert.equal(p.picks[2].city.name, "Reykjavík");
  assert.equal(placesFor({ ...BORN, birthTime: null }), null);
});

test("the birth Moon, and how often its phase changes in a day", () => {
  const m = moonFor(BORN, new Date("2026-12-30T18:00:00Z"));
  assert.deepEqual([m.phases, m.signs, m.lit, m.growing, m.again.slice(0, 10)], [["Waxing Gibbous"], ["Sag"], 89, true, "2027-01-19"]);
  assert.deepEqual(moonFor({ ...BORN, birthTime: null }).signs, ["Sco", "Sag"]);
  assert.deepEqual(Object.keys(PHASE_COPY), Array.from({ length: 8 }, (_, i) => birthPhaseForAngle(i * 45 + 1).name));
  let days = 0, changes = 0;
  for (let t = Date.UTC(1960, 0, 1); t < Date.UTC(2010, 0, 1); t += 864e5) { days++; if (moonPhaseRange({ birthDate: new Date(t).toISOString().slice(0, 10), ...CHICAGO })!.changesPhase) changes++; }
  assert.deepEqual([days, Math.round((changes / days) * 100)], [PHASE_CHECK.days, PHASE_CHECK.changes]);
});

test("the name numbers, the letters and what the questions say about Y", () => {
  const c = nameChartFor(EXAMPLE_NAME, EXAMPLE_DATE)!;
  assert.deepEqual(c.numbers, { lifePath: 4, expression: 7, soulUrge: 8, personality: 8, birthday: 5 });
  assert.equal(nameChartFor("Мария Иванова", EXAMPLE_DATE), null);
  for (const [n, letters] of LETTERS) for (const l of letters.split(" ")) assert.equal(pythagoreanValue(l), n, l);
  assert.equal(LETTERS.flatMap(([, l]) => l.split(" ")).length, 26);
  assert.ok(nameParts("Lynn")[0].letters[1].isVowel);
  assert.ok(!nameParts("Yolanda")[0].letters[0].isVowel);
  const ALL = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "11", "22", "33"];
  for (const x of [EXPRESSION_LINE, SOUL_OPENING, PERSONALITY_OPENING]) assert.deepEqual(Object.keys(x), ALL);
  let days = 0, master = 0;
  for (let t = Date.UTC(1960, 0, 1); t < Date.UTC(2010, 0, 1); t += 864e5) { days++; if (lifePathFor(new Date(t).toISOString().slice(0, 10))!.lifePath > 9) master++; }
  assert.equal(Math.round((master / days) * 100), MASTER_CHECK.percent);
});

test("the hours of each rising sign", () => {
  const day = risingOn(BORN, null);
  assert.equal(new Set(day.map((x) => x.sign)).size, 12);
  assert.deepEqual(risingOn(BORN, "morning").map((x) => [x.sign, clockWord(x.from)]), [["Leo", "8:00 AM"], ["Vir", "9:28 AM"]]);
  assert.deepEqual([clockWord(0), clockWord(12), clockWord(13.5), lengthWord(2.55), lengthWord(1)], ["midnight", "noon", "1:30 PM", "2 hours and 33 minutes", "1 hour"]);
  const spans: Record<string, number[]> = {};
  for (let i = 0; i < 365; i += 15) {
    const all = risingOn({ birthDate: new Date(Date.UTC(1990, 0, 1 + i)).toISOString().slice(0, 10), ...CHICAGO }, null);
    all.slice(1, -1).forEach((x) => (spans[SIGN_FULL[x.sign]] ??= []).push(x.to - x.from));
  }
  for (const [sign, minutes] of Object.entries(RISING_MINUTES)) assert.ok(Math.abs((spans[sign].reduce((a, b) => a + b, 0) / spans[sign].length) * 60 - minutes) < 1.5, sign);
});
