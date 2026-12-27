/**
 * Notifications, from the deep test of Dec 26. Each of these was a real fault:
 * found by running the sender for a year for different people, or by sending to
 * pretend phones, and proven on the live code before it was fixed.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { candidatesFor, dueNotification, houseOf, localNow, opensAt } from "../src/app/api/cron/notifications/route";
import { applyAlertAmount, effectivePreferences, type NotificationCategory } from "../src/lib/notifications/catalogue";
import { allRows, allRowsFor } from "../src/lib/db/allRows";
import type { ChartRow } from "../src/lib/notifications/transitPush";

const CHI = "America/Chicago";
const ALL = applyAlertAmount(effectivePreferences({}), "all");
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);
const kinds = (d: Date, chart?: ChartRow, prefs = ALL) => candidatesFor(d, prefs, chart, undefined, CHI).map((c) => c.category);
// Born Nov 12, 1993: Sun at 20.2 Scorpio, or 26.4 Libra in the Lahiri zodiac.
const western: ChartRow = {
  user_id: "u", zodiac_system: "tropical", ayanamsa: "lahiri",
  planets: [{ name: "Sun", sign: "Scorpio", absPosition: 230.24 }],
  houses: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, sign: "", absPosition: (222 + i * 30) % 360 })),
};
const vedic: ChartRow = {
  ...western, zodiac_system: "sidereal",
  planets: [{ name: "Sun", sign: "Libra", absPosition: 206.47 }],
  houses: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, sign: "", absPosition: (180 + i * 30) % 360 })),
};

test("every alert with a switch in Account can really be sent", () => {
  // Five of the thirteen switches had words written for them and nothing that ever sent them.
  const page = readFileSync("src/app/account/page.tsx", "utf8");
  const list = page.slice(page.indexOf("const detail:"), page.indexOf("];", page.indexOf("const detail:")));
  const offered = [...list.matchAll(/key: "(\w+)"/g)].map((m) => m[1] as NotificationCategory);
  assert.equal(offered.length, 13);
  const saturn: ChartRow = { ...western, planets: [...western.planets!, { name: "Moon", sign: "", absPosition: 0 }] };
  const seen = new Set<string>();
  for (let i = 0; i < 365; i++) for (const c of kinds(new Date(2027, 0, 1 + i, 12), western)) seen.add(c);
  // A slow planet reaching a point is a once-in-years event, so put a point where Jupiter will be.
  saturn.planets = [{ name: "Venus", sign: "", absPosition: 150 }];
  for (let i = 0; i < 40; i++) for (const c of kinds(new Date(2027, 6, 5 + i, 12), saturn)) seen.add(c);
  assert.deepEqual(offered.filter((c) => !seen.has(c)), []);
});

test("the half moons and the four-day nudge fall on the right days", () => {
  assert.ok(kinds(day(2027, 1, 15)).includes("quarter_moon"), "first quarter, Jan 15 2027");
  assert.ok(!kinds(day(2027, 1, 16)).includes("quarter_moon"));
  assert.ok(kinds(day(2027, 1, 11)).includes("new_moon_act"), "four days after the Jan 7 new moon");
  assert.ok(!kinds(day(2027, 1, 12)).includes("new_moon_act"));
});

test("a Vedic chart gets its solar return near the birthday, not 24 days early", () => {
  const found = (chart: ChartRow) => {
    for (let i = 0; i < 365; i++) {
      const d = new Date(2027, 0, 1 + i, 12);
      if (kinds(d, chart).includes("solar_return")) return `${d.getMonth() + 1}-${d.getDate()}`;
    }
  };
  assert.equal(found(western), "11-12");
  assert.ok(["11-12", "11-13"].includes(found(vedic)!), `came on ${found(vedic)}`);
});

test("houses for a Vedic chart are looked up in its own zodiac, and no birth time means no house", () => {
  const at = new Date("2027-07-26T12:00:00Z");
  assert.equal(houseOf(vedic, 150, at), "11th", "0 Virgo is about 6 Leo in the Lahiri zodiac");
  assert.equal(houseOf({ ...western, houses: null }, 150, at), null);
  const c = candidatesFor(day(2027, 7, 25), ALL, { ...western, houses: null }, undefined, CHI).find((x) => x.category === "major_ingresses");
  assert.ok(c, "Jupiter enters Virgo that evening in Texas");
  assert.doesNotMatch(c!.body, /your chart|how you come across/);
});

test("a horoscope at 9:30 or 10 PM doesn't cost someone every holiday and transit", () => {
  for (const [h, m] of [[21, 30], [22, 0], [19, 0], [6, 0]] as const) {
    const prefs = { ...ALL, daily_content: true, preferred_hour: h, preferred_minute: m };
    const holiday = [{ category: "witchy_holidays" as const, title: "t", body: "b" }];
    let got = 0;
    const log: { category: NotificationCategory; sent_at: string }[] = [];
    for (let s = 0; s < 48; s++) {
      const now = new Date(Date.UTC(2027, 1, 1, 6) + s * 30 * 60000); // from midnight in Chicago
      const l = localNow(now, CHI);
      const n = dueNotification(now, l, prefs, holiday, log, undefined);
      if (n) log.push({ category: n.category, sent_at: now.toISOString() });
      if (n?.category === "witchy_holidays") { got++; assert.ok(l.hour >= 7 && l.hour < 22, `sent at ${l.hour}`); }
    }
    assert.equal(got, 1, `horoscope at ${h}:${m}`);
  }
});

test("a half moon at breakfast waits for the rarer thing that evening", () => {
  const prefs = { ...ALL, preferred_hour: 19 };
  const two = [
    { category: "major_transits" as const, title: "Saturn", body: "b" },
    { category: "quarter_moon" as const, title: "half", body: "b", atHour: 8 },
  ];
  const at = (h: number) => { const now = new Date(Date.UTC(2027, 1, 1, 6 + h)); return dueNotification(now, localNow(now, CHI), prefs, two, [], undefined)?.category; };
  assert.equal(at(8), undefined);
  assert.equal(at(19), "major_transits");
});

test("an eclipse is always named by its own sign", () => {
  for (const [y, m, d, sign] of [[2027, 2, 20, "Virgo"], [2027, 8, 17, "Aquarius"], [2027, 8, 2, "Leo"]] as const) {
    const e = candidatesFor(day(y, m, d), ALL, undefined, undefined, CHI).find((c) => c.category === "eclipses");
    assert.match(e?.title ?? "none", new RegExp(`in ${sign}$`));
  }
});

test("a tap opens what the message is about", () => {
  assert.equal(opensAt("tarot_reminder"), "/tarot");
  assert.equal(opensAt("full_moon"), "/almanac");
  assert.equal(opensAt("daily_content"), "/home");
});

test("a job that reads everyone gets everyone, and stops if it can't", async () => {
  const people = Array.from({ length: 2345 }, (_, i) => ({ id: i }));
  const got = await allRows<{ id: number }>(async (from, to) => ({ data: people.slice(from, to + 1).slice(0, 1000), error: null }));
  assert.equal(got.length, 2345);
  const asked: number[] = [];
  await allRowsFor(Array.from({ length: 400 }, (_, i) => String(i)), async (some) => { asked.push(some.length); return { data: [], error: null }; });
  assert.deepEqual(asked, [150, 150, 100]);
  await assert.rejects(allRows(async () => ({ data: null, error: { message: "down" } })), /down/);
});

test("the sender writes a message down before sending it, and only sends what it could check", () => {
  const route = readFileSync("src/app/api/cron/notifications/route.ts", "utf8");
  assert.ok(route.indexOf('.insert({ user_id: userId, category: notif.category') < route.indexOf("await sendPush(webpush, sub, payload)"));
  assert.match(route, /if \(!profile\) \{ skipped\+\+; return; \}/);
  assert.match(route, /status: 503/);
});

test("Account saves only the switch that was pressed, on top of what the account holds", () => {
  const page = readFileSync("src/app/account/page.tsx", "utf8");
  assert.match(page, /\.\.\.effectivePreferences\(data\.notification_preferences\), \.\.\.patch/);
  assert.match(page, /setPrefs\(\(p\) => \(\{ \.\.\.p, \.\.\.before \}\)\)/, "and puts the switch back when it can't");
});
