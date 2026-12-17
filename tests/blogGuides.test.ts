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
