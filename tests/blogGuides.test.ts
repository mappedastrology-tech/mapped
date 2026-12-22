import { test } from "node:test";
import assert from "node:assert/strict";
import { HOLIDAYS, upcomingHolidays, holidaySlug, lessonSlug, LESSON_TOPICS } from "../src/lib/blog/guides";
import { whoFeelsIt } from "../src/lib/weekAhead/sky";

test("holiday dates for 2026 and 2027", () => {
  const d = (k: string, y: number) => HOLIDAYS.find((h) => h.key === k)!.dateIn(y);
  assert.equal(d("yule", 2026), "2026-12-21");
  assert.equal(d("imbolc", 2027), "2027-02-01");
  assert.equal(d("ostara", 2027), "2027-03-20");
  assert.equal(d("samhain", 2027), "2027-10-31");
  assert.equal(d("litha", 2027), "2027-06-21");
});

test("upcoming holidays from Dec 17 2026 start with Yule, then Imbolc", () => {
  const next = upcomingHolidays(new Date("2026-12-17T15:00:00Z"), 60);
  assert.deepEqual(next.map((n) => holidaySlug(n.holiday, n.year)), ["yule-2026", "imbolc-2027"]);
  assert.equal(upcomingHolidays(new Date("2026-12-17T15:00:00Z"), 21).length, 1);
});

test("every lesson topic has a distinct slug", () => {
  const slugs = LESSON_TOPICS.map((t) => lessonSlug(t.topic));
  assert.equal(new Set(slugs).size, slugs.length);
  assert.equal(lessonSlug("Marriage"), "marriage-in-your-birth-chart");
});

test("who feels an event most", () => {
  assert.deepEqual(whoFeelsIt({ kind: "ingress", signs: ["Capricorn"] }), ["Aries", "Cancer", "Libra", "Capricorn"]);
  assert.deepEqual(whoFeelsIt({ kind: "full-moon", signs: ["Leo"] }), ["Taurus", "Leo", "Scorpio", "Aquarius"]);
  assert.deepEqual(whoFeelsIt({ kind: "aspect", signs: ["Gemini", "Libra"], detail: "trine" }), ["Gemini", "Libra"]);
  assert.deepEqual(whoFeelsIt({ kind: "aspect", signs: ["Aries", "Cancer"], detail: "square" }), ["Aries", "Cancer", "Libra", "Capricorn"]);
});

// ── Dec 17: the post looks and saved rituals that follow the account ──
import { readFileSync } from "node:fs";
import { holidayFromSlug, holidayMomentCentral, holidayArt, LESSON_TOPICS as TOPICS } from "../src/lib/blog/guides";
import { webRitualId } from "../src/lib/savedRituals";

test("a holiday post's slug names its holiday, year and solstice time", () => {
  const f = holidayFromSlug("yule-2026");
  assert.ok(f);
  assert.equal(f!.holiday.key, "yule");
  assert.equal(f!.year, 2026);
  assert.equal(holidayMomentCentral(f!.holiday, 2026), "2:50 PM");
  assert.equal(holidayMomentCentral(holidayFromSlug("samhain-2026")!.holiday, 2026), null);
  assert.equal(holidayFromSlug("not-a-holiday"), null);
});

test("every painting a post names is in the app", () => {
  const files = [
    ...TOPICS.map((t) => t.art),
    ...["imbolc", "ostara", "beltane", "litha", "lughnasadh", "mabon", "samhain", "yule"].flatMap((k) => {
      const a = holidayArt(holidayFromSlug(`${k}-2027`)!.holiday);
      return [a.hero, ...a.scenes];
    }),
  ];
  for (const f of files) assert.ok(readFileSync(`public${f}`).length > 0, f);
});

test("a ritual saved from a post gets a stable id of its own", () => {
  assert.equal(webRitualId("yule-2026", "What I won't carry into spring"), "web:yule-2026:what-i-won-t-carry-into-spring");
  assert.equal(webRitualId("yule-2026", "A long night by one candle"), webRitualId("yule-2026", "A long night by one candle"));
});

test("saved rituals can only be read and changed by their owner", () => {
  const sql = readFileSync("supabase/migrations/20261217_saved_rituals.sql", "utf8");
  assert.match(sql, /enable row level security/);
  for (const cmd of ["select", "insert", "update", "delete"]) assert.match(sql, new RegExp(`for ${cmd}[^;]*auth\\.uid\\(\\)\\) = user_id`));
});
