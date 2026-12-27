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
  // Desktop Today is now the phone's own Home page inside the web shell.
  assert.match(read("src/components/web/WebToday.tsx"), /import\("@\/app\/\(tabs\)\/home\/page"\)[\s\S]*<HomePage \/>/);
  assert.ok(!/fetch\("\/api\/horoscope"|authedFetch\("\/api\/horoscope"/.test(read("src/app/(tabs)/home/page.tsx")), "Home no longer has its own copy");
  const hook = read("src/lib/useDailyHoroscope.ts");
  assert.match(hook, /horoscope-v4-\$\{currentUserId\}-\$\{todayLocal\}/, "same day cache key as before");
  assert.match(hook, /tier === "free"/, "free accounts still never call the AI route");
});

test("desktop greets by first name", () => {
  // Same page as the phone (above), so the phone's greeting is the desktop's.
  const home = read("src/app/(tabs)/home/page.tsx");
  assert.match(home, /const firstName = userName\?\.split\(" "\)\[0\]/);
  assert.match(home, /\{greeting\}\.[\s\S]{0,120}\{firstName && \(/);
});

test("desktop sun times read the saved location, falling back like the Almanac", () => {
  // The desktop Almanac is the phone's Almanac in the web shell, so it can't differ.
  assert.match(read("src/components/web/WebAlmanac.tsx"), /AlmanacPageContent/);
  assert.match(read("src/app/(tabs)/almanac/AlmanacPageContent.tsx"), /userLocation \? \{ lat: userLocation\.lat, lng: userLocation\.lng \} : DEFAULT_COORDS/);
});

test("the location changes the answer, so sharing it matters", () => {
  const day = new Date(2026, 11, 13, 12);
  const austin = getTodaySky(day, DEFAULT_COORDS);
  const seattle = getTodaySky(day, { lat: 47.61, lng: -122.33 });
  assert.notEqual(austin.sunrise, seattle.sunrise);
});
