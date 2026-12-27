import { test } from "node:test";
import assert from "node:assert/strict";
process.env.TZ = "America/Chicago";

test("the week puts each Moon event on the day it really happens", async () => {
  const { getWeekData } = await import("../src/lib/almanacData");
  const list = (iso: string) => getWeekData(new Date(iso)).moments.map((m) => `${m.date} ${m.title}`);
  // Checked against a second ephemeris: Gemini Dec 21 4:29 PM, Cancer Dec 23 3:59 PM, Full Moon Dec 23 7:28 PM, Leo Dec 25 3:14 PM.
  const a = list("2026-12-26T12:00:00-06:00");
  for (const x of ["Dec 21 Moon enters Gemini", "Dec 23 Moon enters Cancer", "Dec 23 Full Moon in Cancer", "Dec 25 Moon enters Leo"]) assert.ok(a.includes(x), x);
  // Virgo Dec 27 4:14 PM, Libra Dec 29 8:29 PM, Scorpio Jan 1 4:19 AM.
  const b = list("2026-12-29T12:00:00-06:00");
  for (const x of ["Dec 27 Moon enters Virgo", "Dec 29 Moon enters Libra", "Jan 1 Moon enters Scorpio"]) assert.ok(b.includes(x), x);
  assert.equal(b.filter((x) => /Void/.test(x)).length, 3, "a pause that runs past midnight is told once");
});

test("a day's Moon sign says when it changes", async () => {
  const { moonSignOnDay } = await import("../src/lib/almanacData");
  const day = (iso: string, now?: string) => { const r = moonSignOnDay(new Date(iso), now ? new Date(now) : undefined); return [r.sign, r.change?.sign ?? null]; };
  assert.deepEqual(day("2026-12-26T00:00:00-06:00"), ["Leo", null]);
  assert.deepEqual(day("2026-12-27T00:00:00-06:00"), ["Leo", "Virgo"]);
  assert.deepEqual(day("2026-12-27T00:00:00-06:00", "2026-12-27T18:00:00-06:00"), ["Virgo", "Virgo"]);
  assert.deepEqual(day("2027-01-01T00:00:00-06:00"), ["Scorpio", "Scorpio"], "changed before noon");
});

test("the week and month never point at the wrong day", async () => {
  const { getWeekData, getMonthData } = await import("../src/lib/almanacData");
  const { moments, reading } = getWeekData(new Date("2026-12-26T12:00:00-06:00"));
  assert.ok(moments.every((m) => !/yesterday|tomorrow/.test(m.title)), "a list read on another day");
  assert.ok(!/each night/.test(reading.body), "the light turns round in a Full Moon week");
  // August 2027 has six events before its second New Moon, which used to be cut.
  const aug = getMonthData(2027, 7, undefined, new Date("2026-12-26T12:00:00-06:00")).moments;
  assert.ok(aug.some((m) => m.date === "Aug 31" && m.title === "New Moon in Virgo"));
});

test("every sentence about the week names the sign the strip shows", async () => {
  const { getWeekData, moonSignOnDay } = await import("../src/lib/almanacData");
  const now = getWeekData(new Date("2026-12-26T12:00:00-06:00"));
  assert.match(now.gentle.note, /moves from Cancer into Leo/);
  assert.match(now.reading.body, /On Wednesday the Moon moves into Cancer/);
  for (let i = 0; i < 53; i++) {
    const week = getWeekData(new Date(2027, 0, 3 + i * 7, 12));
    const wed = moonSignOnDay(week.days[3].date);
    assert.ok(week.reading.body.includes(wed.change ? `moves into ${wed.change.sign}` : `is in ${wed.sign}`), week.rangeLabel);
    const from = week.days.findIndex((d) => d.date.getTime() === week.gentle.date.getTime());
    for (const d of week.days.slice(from, from + 2)) assert.ok(week.gentle.note.includes(moonSignOnDay(d.date).sign), `${week.rangeLabel} ${week.gentle.note}`);
  }
});
