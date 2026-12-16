/**
 * Pre-1967 Texas births are read on Central Standard Time, not on Chicago's
 * local daylight time (see src/lib/astro/texasStandardTime.ts for sources).
 * Linda's chart, 1959-07-04 08:15 Lubbock, was computed as CDT (UTC−5).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { resolveBirthOffset, describeBirthOffset, describeRegionalRule } from "../src/lib/astro/birthTimezone";
import { inTexas } from "../src/lib/astro/texasStandardTime";

const CHI = "America/Chicago";
const off = (lat: number, lon: number, y: number, m: number, d: number, h: number, tz: string | null = CHI) =>
  resolveBirthOffset(tz, lat, lon, y, m, d, h);
const LUBBOCK = [33.5779, -101.8552] as const;
const HOUSTON = [29.7604, -95.3698] as const;

test("Linda: 1959-07-04 08:15 in Lubbock is CST, UTC−6", () => {
  const r = off(...LUBBOCK, 1959, 7, 4, 8.25);
  assert.equal(r.offsetHours, -6);
  assert.equal(r.dst, false);
  assert.equal(r.abbreviation, "CST");
  assert.equal(r.regionalRule, "texas-standard-time");
  assert.equal(r.zone, CHI, "the stored zone is unchanged");
  assert.equal(describeBirthOffset(r), "America/Chicago (CST, UTC−6)");
  assert.match(describeRegionalRule(r) ?? "", /did not use daylight saving time before 1967/);
});

test("the rule covers 1920–1941 and 1946 to April 1967 only", () => {
  assert.equal(off(...HOUSTON, 1936, 7, 1, 12).offsetHours, -6, "Houston 1936 (tz list: no DST)");
  assert.equal(off(...HOUSTON, 1960, 7, 1, 12).offsetHours, -6, "Houston 1960 (Shanks: no DST)");
  assert.equal(off(...HOUSTON, 1967, 4, 29, 12).offsetHours, -6, "the day before the Uniform Time Act");
  // National clock changes were kept in Texas too, so the tz history stands.
  assert.equal(off(...HOUSTON, 1944, 7, 1, 12).offsetHours, -5, "War Time");
  assert.equal(off(...HOUSTON, 1918, 7, 1, 12).offsetHours, -5, "1918 federal DST");
  assert.equal(off(...HOUSTON, 1967, 7, 1, 12).offsetHours, -5, "Uniform Time Act summer");
  assert.equal(off(...LUBBOCK, 1988, 7, 1, 12).offsetHours, -5);
  assert.equal(off(...LUBBOCK, 1959, 1, 15, 12).offsetHours, -6, "winter was standard time anyway");
  assert.equal(off(...LUBBOCK, 1959, 1, 15, 12).regionalRule, "texas-standard-time");
  assert.equal(off(...LUBBOCK, 1975, 1, 15, 12).regionalRule, undefined);
});

test("Chicago and the neighbouring states keep the tz history", () => {
  assert.equal(off(41.8781, -87.6298, 1959, 7, 4, 8.25).offsetHours, -5, "Chicago itself");
  assert.equal(off(35.4676, -97.5164, 1959, 7, 4, 8.25).regionalRule, undefined, "Oklahoma City");
  assert.equal(off(32.5252, -93.7502, 1959, 7, 4, 8.25).regionalRule, undefined, "Shreveport");
  assert.equal(off(...LUBBOCK, 1959, 7, 4, 8.25, "America/Denver").regionalRule, undefined, "only the Chicago zone");
});

test("a manual offset always wins", () => {
  assert.equal(off(...LUBBOCK, 1959, 7, 4, 8.25, "UTC-05:00").offsetHours, -5);
  assert.equal(off(...LUBBOCK, 1959, 7, 4, 8.25, "UTC-05:00").regionalRule, undefined);
});

test("no clock-change ambiguity is reported for a Texas birth on Chicago's change night", () => {
  // Chicago sprang forward 26 Apr 1959 at 02:00; Texas clocks did not move.
  const r = off(...HOUSTON, 1959, 4, 26, 2.5);
  assert.equal(r.offsetHours, -6);
  assert.equal(r.ambiguity, null);
});

test("the Texas outline puts cities on the right side of the line", () => {
  const inside: [string, number, number][] = [
    ["Lubbock", 33.5779, -101.8552], ["Amarillo", 35.222, -101.8313], ["Dallas", 32.7767, -96.797],
    ["Houston", 29.7604, -95.3698], ["San Antonio", 29.4241, -98.4936], ["Austin", 30.2672, -97.7431],
    ["Brownsville", 25.9017, -97.4975], ["Beaumont", 30.0802, -94.1266], ["Denison", 33.7557, -96.5367],
    ["Wichita Falls", 33.9137, -98.4934], ["Texarkana TX", 33.4251, -94.0477], ["Midland", 31.9973, -102.0779],
    ["Medina", 29.7966, -99.2464], ["Del Rio", 29.3709, -100.8959],
  ];
  const outside: [string, number, number][] = [
    ["Oklahoma City", 35.4676, -97.5164], ["Durant OK", 33.9939, -96.3708], ["Lawton OK", 34.6036, -98.3959],
    ["Shreveport", 32.5252, -93.7502], ["Lake Charles", 30.2266, -93.2174], ["Little Rock", 34.7465, -92.2896],
    ["Clovis NM", 34.4048, -103.2052], ["Chicago", 41.8781, -87.6298], ["Guymon OK", 36.6828, -101.4816],
  ];
  for (const [n, la, lo] of inside) assert.ok(inTexas(la, lo), `${n} should be in Texas`);
  for (const [n, la, lo] of outside) assert.ok(!inTexas(la, lo), `${n} should not be in Texas`);
});
