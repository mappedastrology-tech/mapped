/**
 * Desktop Today and mobile Home showed different things for one account: no
 * name in the desktop greeting, no horoscope, and sunrise/sunset for Austin
 * (getTodaySky with no coordinates) while the mobile Almanac used the saved
 * location. These pin the shared sources.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getTodaySky } from "../src/lib/almanacData";
import { DEFAULT_COORDS } from "../src/lib/celestialMechanics";

const read = (f: string) => readFileSync(f, "utf8");

test("one horoscope source for mobile Home and desktop Today", () => {
  assert.match(read("src/app/(tabs)/home/page.tsx"), /useDailyHoroscope\(/);
  assert.match(read("src/components/web/WebToday.tsx"), /useDailyHoroscope\(/);
  assert.ok(!/fetch\("\/api\/horoscope"|authedFetch\("\/api\/horoscope"/.test(read("src/app/(tabs)/home/page.tsx")), "Home no longer has its own copy");
  const hook = read("src/lib/useDailyHoroscope.ts");
  assert.match(hook, /horoscope-v4-\$\{currentUserId\}-\$\{todayLocal\}/, "same day cache key as before");
  assert.match(hook, /tier === "free"/, "free accounts still never call the AI route");
});

test("desktop greets by first name", () => {
  // The greeting arrived on main with #67 and was restyled in #76.
  assert.match(read("src/components/web/WebToday.tsx"), /\{greeting\}\{chart\.status !== "loading" && chart\.firstName \?/);
});

test("desktop sun times read the saved location, falling back like the Almanac", () => {
  const src = read("src/components/web/useLiveSky.ts");
  assert.match(src, /useSavedLocation\(\)/);
  assert.match(src, /getTodaySky\(d, lat != null && lng != null \? \{ lat, lng \} : DEFAULT_COORDS\)/);
  assert.match(read("src/app/(tabs)/almanac/AlmanacPageContent.tsx"), /userLocation \? \{ lat: userLocation\.lat, lng: userLocation\.lng \} : DEFAULT_COORDS/);
});

test("the location changes the answer, so sharing it matters", () => {
  const day = new Date(2026, 11, 13, 12);
  const austin = getTodaySky(day, DEFAULT_COORDS);
  const seattle = getTodaySky(day, { lat: 47.61, lng: -122.33 });
  assert.notEqual(austin.sunrise, seattle.sunrise);
});
