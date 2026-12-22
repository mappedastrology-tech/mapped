/**
 * Before 1970, US towns chose for themselves whether to use daylight saving
 * time, and the time-zone database only records each zone's reference city
 * (America/Chicago = Chicago). These pin when Mapped says so and offers the
 * "My town was on standard time" switch, and when it must stay quiet.
 * Rules and sources: src/lib/astro/localDaylightTime.ts.
 *
 * The Arizona tests at the foot pin the coordinate lookup: most of the state
 * never changes its clocks, and the Navajo Nation does.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localDaylightNote, distanceKm, METRO_RADIUS_KM, ZONE_REFERENCE_CITY } from "../src/lib/astro/localDaylightTime";
import { resolveBirthOffset } from "../src/lib/astro/birthTimezone";
import { lookupTimezone } from "../src/lib/astro/geoTimezone";
import { getTimezoneForCoords } from "../src/lib/astro/timezone";

const DES_MOINES = { latitude: 41.5868, longitude: -93.625 };
const EVANSTON = { latitude: 42.0451, longitude: -87.6877 }; // Chicago's own metro
const ALBANY = { latitude: 42.6526, longitude: -73.7562 };
const LUBBOCK = { latitude: 33.5779, longitude: -101.8552 };
const note = (place: { latitude: number; longitude: number }, timezone: string | null, birthDate: string, birthTime: string | null, unknownTime = false) =>
  localDaylightNote({ ...place, timezone, birthDate, birthTime, unknownTime });

test("a 1955 summer birth outside the reference city gets the note and the switch", () => {
  assert.deepEqual(note(DES_MOINES, "America/Chicago", "1955-07-04", "08:15"),
    { state: "assumed-daylight", city: "Chicago", standardZone: "UTC-06:00" });
  assert.deepEqual(note(ALBANY, "America/New_York", "1950-07-04", "08:15"),
    { state: "assumed-daylight", city: "New York City", standardZone: "UTC-05:00" });
});

test("the switch is the manual offset one hour behind, and it moves the chart one hour", () => {
  const before = resolveBirthOffset("America/Chicago", DES_MOINES.latitude, DES_MOINES.longitude, 1955, 7, 4, 8.25);
  const after = resolveBirthOffset("UTC-06:00", DES_MOINES.latitude, DES_MOINES.longitude, 1955, 7, 4, 8.25);
  assert.equal(before.offsetHours, -5);
  assert.equal(after.offsetHours, -6);
  assert.equal(after.source, "manual");
});

test("after the switch the note offers Undo, and only for that exact offset", () => {
  assert.deepEqual(note(DES_MOINES, "UTC-06:00", "1955-07-04", "08:15"), { state: "standard-chosen", city: "Chicago" });
  // Any other manual offset is the person's own choice; nothing to undo.
  assert.equal(note(DES_MOINES, "UTC-05:00", "1955-07-04", "08:15"), null);
  assert.equal(note(DES_MOINES, "UTC-07:00", "1955-07-04", "08:15"), null);
  assert.equal(note(DES_MOINES, "LMT", "1955-07-04", "08:15"), null);
});

test("an unresolved zone is estimated from the map and still gets the note", () => {
  assert.equal(note(DES_MOINES, null, "1955-07-04", "08:15")?.state, "assumed-daylight");
  assert.equal(note(DES_MOINES, "UTC", "1955-07-04", "08:15")?.state, "assumed-daylight");
});

test("never from 1970 on", () => {
  assert.equal(note(DES_MOINES, "America/Chicago", "1970-07-04", "08:15"), null);
  assert.equal(note(DES_MOINES, "America/Chicago", "1988-07-04", "08:15"), null);
  // The last summer it can show.
  assert.equal(note(DES_MOINES, "America/Chicago", "1969-07-04", "08:15")?.state, "assumed-daylight");
  // A 1975 manual offset is never mistaken for the switch.
  assert.equal(note(DES_MOINES, "UTC-06:00", "1975-07-04", "08:15"), null);
});

test("never for an untimed birth", () => {
  assert.equal(note(DES_MOINES, "America/Chicago", "1955-07-04", null), null);
  assert.equal(note(DES_MOINES, "America/Chicago", "1955-07-04", "12:00", true), null);
});

test("never inside the reference city's own metro area", () => {
  assert.equal(note(EVANSTON, "America/Chicago", "1955-07-04", "08:15"), null);
  const chi = ZONE_REFERENCE_CITY["America/Chicago"];
  assert.ok(distanceKm(EVANSTON.latitude, EVANSTON.longitude, chi.lat, chi.lon) < METRO_RADIUS_KM);
  assert.ok(distanceKm(DES_MOINES.latitude, DES_MOINES.longitude, chi.lat, chi.lon) > METRO_RADIUS_KM);
  assert.equal(note({ latitude: 40.7128, longitude: -74.006 }, "America/New_York", "1950-07-04", "08:15"), null);
});

test("never when the zone was on standard time that day", () => {
  assert.equal(note(DES_MOINES, "America/Chicago", "1955-01-15", "08:15"), null);
});

test("never during nationwide daylight time: War Time and 1918 to 1919", () => {
  assert.equal(note(DES_MOINES, "America/Chicago", "1943-07-04", "08:15"), null);
  assert.equal(note(DES_MOINES, "America/Chicago", "1944-01-10", "08:15"), null);
  assert.equal(note(DES_MOINES, "America/Chicago", "1918-07-04", "08:15"), null);
  assert.equal(note(DES_MOINES, "America/Chicago", "1919-07-04", "08:15"), null);
  assert.equal(note(ALBANY, "America/New_York", "1943-07-04", "08:15"), null);
  // The summer after War Time ended is local choice again.
  assert.equal(note(DES_MOINES, "America/Chicago", "1946-07-04", "08:15")?.state, "assumed-daylight");
});

test("Texas keeps its own rule and gets no second note", () => {
  const r = resolveBirthOffset("America/Chicago", LUBBOCK.latitude, LUBBOCK.longitude, 1959, 7, 4, 8.25);
  assert.equal(r.regionalRule, "texas-standard-time");
  assert.equal(r.offsetHours, -6);
  assert.equal(note(LUBBOCK, "America/Chicago", "1959-07-04", "08:15"), null);
});

test("zones outside the list say nothing rather than guess", () => {
  assert.equal(note({ latitude: 51.5, longitude: -0.12 }, "Europe/London", "1955-07-04", "08:15"), null);
});

test("the note is on the chart page and the onboarding reveal, with the switch and an undo", () => {
  const you = readFileSync("src/app/(tabs)/you/page.tsx", "utf8");
  const onboarding = readFileSync("src/app/onboarding/page.tsx", "utf8");
  const ui = readFileSync("src/components/LocalDaylightNote.tsx", "utf8");
  assert.match(you, /<LocalDaylightNote note=\{note\} onSwitch=\{changeBirthZone\}/);
  assert.match(onboarding, /<LocalDaylightNote note=\{daylightNote\} onSwitch=\{switchBirthZone\}/);
  assert.match(ui, /My town was on standard time/);
  assert.match(ui, /Undo/);
  assert.match(ui, /Clocks weren&rsquo;t standardized where and when you were born/);
  // Both screens skip it for an untimed chart before the rule is even asked.
  assert.match(you, /unknownTime \? null : localDaylightNote\(/);
  assert.match(onboarding, /!chartData\.unknownTime\s*\? localDaylightNote\(/);
});

/* ─── Arizona ─── */

const TUCSON = [32.2226, -110.9747] as const;
const WINDOW_ROCK = [35.6806, -109.0526] as const; // Navajo Nation capital
const KYKOTSMOVI = [35.87, -110.62] as const;      // Hopi Reservation, inside the Navajo Nation

test("Tucson, 30 May 2007, stays on Mountain Standard Time", () => {
  const zone = lookupTimezone(...TUCSON);
  assert.equal(zone, "America/Phoenix");
  const r = resolveBirthOffset(zone, ...TUCSON, 2007, 5, 30, 12);
  assert.equal(r.offsetHours, -7);
  assert.equal(r.dst, false);
  assert.equal(r.abbreviation, "MST");
});

test("Window Rock, Arizona, in July is on Mountain Daylight Time (Navajo Nation)", () => {
  const zone = lookupTimezone(...WINDOW_ROCK);
  assert.equal(zone, "America/Denver");
  const r = resolveBirthOffset(zone, ...WINDOW_ROCK, 2007, 7, 15, 12);
  assert.equal(r.offsetHours, -6);
  assert.equal(r.dst, true);
  assert.equal(r.abbreviation, "MDT");
});

test("the Hopi Reservation inside the Navajo Nation stays on Phoenix time", () => {
  assert.equal(lookupTimezone(...KYKOTSMOVI), "America/Phoenix");
});

test("the fallback estimate (no lookup available) also knows Arizona", () => {
  // This table used to put all of Arizona in America/Denver.
  assert.equal(getTimezoneForCoords(...TUCSON), "America/Phoenix");
  assert.equal(getTimezoneForCoords(33.4484, -112.074), "America/Phoenix");
  assert.equal(getTimezoneForCoords(35.1983, -111.6513), "America/Phoenix", "Flagstaff");
  assert.equal(getTimezoneForCoords(...WINDOW_ROCK), "America/Denver");
  assert.equal(resolveBirthOffset(null, ...TUCSON, 2007, 5, 30, 12).offsetHours, -7);
  assert.equal(resolveBirthOffset(null, ...WINDOW_ROCK, 2007, 7, 15, 12).offsetHours, -6);
  // Neighbours are untouched.
  assert.equal(getTimezoneForCoords(36.17, -115.14), "America/Los_Angeles", "Las Vegas");
  assert.equal(getTimezoneForCoords(35.0844, -106.6504), "America/Denver", "Albuquerque");
  assert.equal(getTimezoneForCoords(39.7392, -104.9903), "America/Denver", "Denver");
});
