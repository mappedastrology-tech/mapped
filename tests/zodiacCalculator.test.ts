import { test } from "node:test";
import assert from "node:assert/strict";
import { bigThreeFor, clock12 } from "@/lib/calculators/bigThree";
import { BIG_THREE_QUESTIONS, SIGNS, SIGN_COPY } from "@/lib/calculators/bigThreeCopy";
import { calculatorAddressFor } from "@/lib/calculators/shortAddresses";

const DALLAS = { latitude: 32.7767, longitude: -96.797, timezone: "America/Chicago" };

test("matches outside charts, on the day the Sun changes sign too", () => {
  // Made-up births. Dallas 3 PM read on astrolibrary.org on Dec 24 2026; all of them checked against the Swiss Ephemeris.
  const cases = [
    ["1991-11-22", "15:00", DALLAS, "Sagittarius", "Gemini", "Aries"],
    ["1993-06-10", "18:20", { latitude: 27.7172, longitude: 85.324, timezone: "Asia/Kathmandu" }, "Gemini", "Pisces", "Sagittarius"],
    ["1995-12-31", "23:50", { latitude: -33.8688, longitude: 151.2093, timezone: "Australia/Sydney" }, "Capricorn", "Taurus", "Virgo"],
  ] as const;
  for (const [birthDate, birthTime, place, sun, moon, rising] of cases) {
    const r = bigThreeFor({ birthDate, birthTime, ...place })!;
    assert.equal(r.kind, "exact");
    if (r.kind === "exact") assert.deepEqual([r.sun, r.moon, r.rising], [sun, moon, rising], birthDate);
  }
  const noon = bigThreeFor({ birthDate: "1991-11-22", birthTime: "12:00", ...DALLAS })!;
  assert.equal(noon.kind === "exact" && noon.sun, "Scorpio");
});

test("without a birth time: no rising sign, and both signs when one changed that day", () => {
  const r = bigThreeFor({ birthDate: "1991-11-22", birthTime: null, ...DALLAS })!;
  assert.deepEqual(r, { kind: "day", sun: { sign: "Scorpio", then: "Sagittarius", at: "1:36 PM" }, moon: { sign: "Gemini" }, venus: "Libra", mars: "Scorpio" });
  assert.ok(!("rising" in r));
});

test("the day answer agrees with every time of that day", () => {
  for (const birthDate of ["1991-11-22", "2000-01-06", "1985-03-21", "1998-04-05"]) {
    const day = bigThreeFor({ birthDate, birthTime: null, ...DALLAS })!;
    if (day.kind !== "day") assert.fail();
    for (let h = 0; h < 24; h++) {
      const e = bigThreeFor({ birthDate, birthTime: `${String(h).padStart(2, "0")}:00`, ...DALLAS })!;
      if (e.kind !== "exact") assert.fail();
      for (const k of ["sun", "moon"] as const) assert.ok("then" in day[k] ? [day[k].sign, day[k].then].includes(e[k]) : day[k].sign === e[k], `${birthDate} ${h} ${k}`);
    }
  }
});

test("words, clock and address", () => {
  for (const s of SIGNS) for (const v of Object.values(SIGN_COPY[s])) assert.ok(v.length > 10);
  assert.ok(!/—|plain words/i.test(JSON.stringify([SIGN_COPY, BIG_THREE_QUESTIONS])));
  assert.deepEqual([clock12(0), clock12(12.5), clock12(23.99)], ["12:00 AM", "12:30 PM", "11:59 PM"]);
  assert.equal(calculatorAddressFor("/Zodiac"), "/zodiac");
});
