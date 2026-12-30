import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calculateAstrocartography } from "../src/lib/astro/calculateAstrocartography";
import { distanceToLine } from "../src/lib/astro/lineDistance";
import { getEquatorial, greenwichSidereal, julday } from "../src/lib/astro/ephemeris";
import { calculateSolarReturn } from "../src/lib/astro/calculateSolarReturn";
import { WORLD_COUNTRY_PATHS } from "../src/lib/worldPaths";
import { fileWords, generateCSV } from "../src/lib/exportChart";
import { calculateTransits } from "../src/lib/astro/calculateTransits";

/* Connections, tested in depth on Dec 26, 2026. Each of these was wrong on the live site. */

const rad = Math.PI / 180;
const birth = { birthYear: 1990, birthMonth: 6, birthDay: 15, birthHourUtc: 19.5, birthLat: 30.27, birthLng: -97.74 };
type Line = { planet: string; angle: string; points: [number, number][] };

test("every line on the places map is where that planet really was on the horizon or the meridian", () => {
  const { lines } = calculateAstrocartography(birth) as unknown as { lines: Line[] };
  assert.equal(lines.length, 44);
  const jd = julday(1990, 6, 15, 19.5), gst = greenwichSidereal(jd);
  for (const l of lines) {
    const { ra, dec } = getEquatorial(jd, l.planet);
    for (const [lat, lng] of l.points) {
      const h = (((gst + lng - ra + 540) % 360) + 360) % 360 - 180;
      const up = Math.asin(Math.sin(lat * rad) * Math.sin(dec * rad) + Math.cos(lat * rad) * Math.cos(dec * rad) * Math.cos(h * rad)) / rad;
      const off = l.angle === "MC" ? Math.abs(h) : l.angle === "IC" ? 180 - Math.abs(h) : Math.abs(up);
      assert.ok(off < 0.05, `${l.planet} ${l.angle} at ${lat} is ${off.toFixed(2)} degrees off`);
      if (l.angle === "ASC") assert.ok(h < 0.01, "a rising line where it was setting");
      if (l.angle === "DSC") assert.ok(h > -0.01, "a setting line where it was rising");
    }
  }
});

test("Pluto is placed by where it stood in the sky, against Swiss Ephemeris", () => {
  // Swiss Ephemeris, 1990-06-15 19:30 UT: right ascension 227.494, declination -1.253.
  const { ra, dec } = getEquatorial(julday(1990, 6, 15, 19.5), "Pluto");
  assert.ok(Math.abs(ra - PLUTO.ra) < 0.02 && Math.abs(dec - PLUTO.dec) < 0.02, `${ra}, ${dec}`);
});
const PLUTO = { ra: 227.494, dec: -1.253 };

test("crossings are where two lines meet, nearest first", () => {
  const { lines, parans } = calculateAstrocartography({ ...birth, targetLat: 51.5, targetLng: -0.13 }) as unknown as {
    lines: Line[]; parans: { planet1: string; angle1: string; planet2: string; angle2: string; lat: number; lng: number }[];
  };
  assert.ok(parans.length > 15);
  const line = (p: string, a: string) => lines.find((l) => l.planet === p && l.angle === a)!.points;
  let last = 0;
  for (const p of parans) {
    assert.ok(distanceToLine(p.lat, p.lng, line(p.planet1, p.angle1)) < 0.3 && distanceToLine(p.lat, p.lng, line(p.planet2, p.angle2)) < 0.3, JSON.stringify(p));
    const far = distanceToLine(51.5, -0.13, [[p.lat, p.lng]]);
    assert.ok(far >= last - 1e-9); last = far;
  }
});

test("distance to a line crosses the date line, shrinks east to west near the poles, and is to the line itself", () => {
  assert.ok(Math.abs(distanceToLine(-18, 178, [[-20, -179], [-16, -179]]) - 3 * Math.cos(18 * rad)) < 0.01);
  assert.ok(Math.abs(distanceToLine(60, 10, [[58, 14], [62, 14]]) - 2) < 0.01);
  assert.ok(distanceToLine(1, 0.5, [[0, 0], [2, 1]]) < 0.001, "between two points of the line");
});

const ana = {
  natalSunAbsPos: 84.5, birthDate: "1990-06-15", birthTime: "14:30", birthTimezone: "America/Chicago", birthLatitude: 30.27, birthLongitude: -97.74,
  latitude: 30.27, longitude: -97.74,
};
test("a birthday return is never at 20:60", () => {
  for (let year = 1991; year < 2090; year++) {
    const { returnTime } = calculateSolarReturn({ ...ana, year } as Parameters<typeof calculateSolarReturn>[0]) as { returnTime: string };
    assert.match(returnTime, /^([01]\d|2[0-3]):[0-5]\d$/, `${year}: ${returnTime}`);
  }
});

test("someone who uses whole sign houses gets them in the birthday year too", () => {
  const r = calculateSolarReturn({ ...ana, year: 2026, houseSystem: "whole_sign" } as Parameters<typeof calculateSolarReturn>[0]) as unknown as { houses: { absPosition: number }[] };
  assert.ok(r.houses.every((h) => h.absPosition % 30 < 0.01));
  const page = readFileSync("src/app/(tabs)/maps/page.tsx", "utf8");
  assert.equal((page.match(/houseSystem: userChart\??\.houseSystem,/g) ?? []).length, 2, "both birthday-year requests must send it");
});

test("the exact date of a transit is its closest pass, also when it comes three times", () => {
  // Pluto trine this Mercury from 2020 to 2028 is exact in 2024, and was given as May 2023.
  const natal = NATAL;
  const r = calculateTransits({ natalPlanets: natal, natalHouses: [], transitDate: "2026-10-14" } as unknown as Parameters<typeof calculateTransits>[0]) as unknown as {
    transitAspects: { transitPlanet: string; natalPlanet: string; aspect: string; exactDate?: string }[];
  };
  const t = r.transitAspects.find((x) => x.transitPlanet === "Pluto" && x.natalPlanet === "Mercury");
  assert.equal(t?.exactDate?.slice(0, 4), "2024");
});
const NATAL = [{ name: "Mercury", sign: "Gem", absPosition: 60.4185, position: 0.4185, house: null, retrograde: false }];

test("Connections: failed loads, the browser's Back button and edits", () => {
  const page = readFileSync("src/app/(tabs)/maps/page.tsx", "utf8");
  assert.match(page, /if \(connsErr\) \{ setLoadFailed\(true\)/, "a failed load must not look like an empty map");
  assert.match(page, /if \(chartErr\) \{ setLoadFailed\(true\)/);
  assert.match(page, /addEventListener\("popstate", back\)/);
  assert.match(page, /if \(!kept\?\.length\) throw/, "an edit that changed no row must not say it saved");
  assert.match(page, /setTransitPersonId\(null\); setSolarReturnPersonId\(null\); setCompositePersonId\(null\);/, "tabs must not keep the old birth details");
});

test("a saved copy has whole sign names, no empty Rising, and a file name that keeps accented letters", () => {
  const csv = generateCSV({ type: "natal-chart", name: "=Zo\u00eb", bigThree: { sun: "Cap", moon: "Pis", rising: "" }, planets: [{ name: "Sun", sign: "Cap", position: 4 }] });
  assert.match(csv, /Sun,Capricorn/);
  assert.doesNotMatch(csv, /Rising|,Cap,|^Name,=/m);
  assert.equal(fileWords("Zo\u00eb \u0141ukasiewicz-O\u2019Brien"), "zoe-lukasiewicz-obrien");
});

test("no country is drawn straight across the whole map", () => {
  for (const d of WORLD_COUNTRY_PATHS) for (const ring of d.match(/M[^M]+/g) ?? []) {
    const xs = [...ring.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    for (let i = 1; i < xs.length; i++) assert.ok(Math.abs(xs[i][0] - xs[i - 1][0]) < 400 || xs[i][1] > 440, `a jump at ${xs[i]}`);
  }
});
