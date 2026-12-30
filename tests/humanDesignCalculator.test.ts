import { test } from "node:test";
import assert from "node:assert/strict";
import { humanDesignFor, type HdPublicResult } from "@/lib/calculators/humanDesign";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import HumanDesignResult from "@/components/calculators/HumanDesignResult";
import { showResult } from "@/components/calculators/shared";
import { AUTHORITY_COPY, HD_QUESTIONS, HD_TYPES, LINE_COPY, TYPE_COPY, leadingType } from "@/lib/calculators/humanDesignCopy";
import { calculatorAddressFor } from "@/lib/calculators/shortAddresses";
import { computeHumanDesign } from "@/lib/humanDesign/engine";
import { TYPE_INFO, TYPE_SHARE_PERCENT } from "@/lib/humanDesign/data";
import { realDate, clock24, dateProblem } from "@/components/calculators/BirthForm";

const HOUSTON = { latitude: 29.7604, longitude: -95.3698, timezone: "America/Chicago" };

test("matches the official calculator, all 26 gates and lines", () => {
  // jovianarchive.com, July 4 1990 14:30 Houston, read Dec 23 2026 (a made-up birthday).
  const r = humanDesignFor({ birthDate: "1990-07-04", birthTime: "14:30", ...HOUSTON })!;
  assert.equal(r.kind, "exact");
  if (r.kind !== "exact") return;
  const show = (a: { gate: number; line: number }[]) => a.map((x) => `${x.gate}.${x.line}`).join(" ");
  assert.equal(show(r.profile.design), "21.6 48.6 13.2 7.2 33.4 3.5 30.4 13.5 15.6 61.5 38.1 38.6 1.5");
  assert.equal(show(r.profile.personality), "39.4 38.4 41.6 31.6 9.1 39.6 35.1 42.5 53.6 61.3 58.4 38.4 1.2");
  assert.deepEqual([r.profile.type, r.profile.authority, r.profile.profile, r.profile.definition], ["Generator", "emotional", "4/6", 2]);
});

test("matches four more official charts, node gates included", () => {
  // jovianarchive.com, made-up birthdays, read by the human design review on Dec 23 2026.
  // Nodes are personality north and south, then design north and south.
  const NYC = { latitude: 40.7128, longitude: -74.006, timezone: "America/New_York" };
  const LONDON = { latitude: 51.5074, longitude: -0.1278, timezone: "Europe/London" };
  const CHICAGO = { latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago" };
  const charts = [
    ["1996-09-04", "14:46", LONDON, "Generator", "sacral", "18.5 17.5 57.1 51.1"],
    ["1992-01-08", "20:42", CHICAGO, "Projector", "emotional", "38.1 39.1 38.5 39.5"],
    ["1993-09-13", "00:29", NYC, "Reflector", null, "9.1 16.1"],
    ["1995-10-29", "01:30", NYC, "Generator", "sacral", "50.1 3.1 50.4 3.4"], // the hour that happens twice
  ] as const;
  for (const [birthDate, birthTime, place, type, authority, nodes] of charts) {
    const r = humanDesignFor({ birthDate, birthTime, ...place })!;
    assert.equal(r.kind, "exact");
    if (r.kind !== "exact") continue;
    const at = (a: { body: string; gate: number; line: number }[], b: string) => { const x = a.find((y) => y.body === b)!; return `${x.gate}.${x.line}`; };
    const { personality: p, design: d } = r.profile;
    const got = [at(p, "North Node"), at(p, "South Node"), at(d, "North Node"), at(d, "South Node")].join(" ");
    assert.equal(r.profile.type, type, birthDate);
    if (authority) assert.equal(r.profile.authority, authority, birthDate);
    assert.ok(got.startsWith(nodes), `${birthDate}: ${got}`);
  }
});

test("with no birth time, the types cover the whole day and nothing is claimed as exact", () => {
  for (const birthDate of ["1990-07-04", "1985-03-21", "1998-04-05"]) {
    const r = humanDesignFor({ birthDate, birthTime: null, ...HOUSTON })!;
    assert.equal(r.kind, "day");
    if (r.kind === "day") assert.equal(r.types.reduce((a, t) => a + t.hours, 0), 24);
  }
});

test("every type, authority and line has words", () => {
  assert.equal(HD_TYPES.length, 5);
  for (const t of HD_TYPES) for (const v of Object.values(TYPE_COPY[t])) assert.ok(v.length > 3);
  assert.equal(Object.keys(AUTHORITY_COPY).length, 7);
  for (let i = 1; i <= 6; i++) assert.ok(LINE_COPY[i].self && LINE_COPY[i].seen);
});

test("copy rules: no em dashes, no “plain words”", () => {
  const all = JSON.stringify([TYPE_COPY, AUTHORITY_COPY, LINE_COPY, HD_QUESTIONS]);
  assert.ok(!/—|plain words/i.test(all));
});

test("the address works however it is typed, and leaves the app's page alone", () => {
  for (const p of ["/HumanDesign", "/HUMANDESIGN", "/Human%20Design", "/human_design"]) assert.equal(calculatorAddressFor(p), "/humandesign");
  assert.equal(calculatorAddressFor("/humandesign"), null);
  assert.equal(calculatorAddressFor("/blog"), null);
});

test("a date that can't be right gets its own message", () => {
  assert.match(dateProblem("1997", "2", "30"), /February 1997 has 28 days/);
  assert.match(dateProblem("1997", "", "3"), /add the month/);
  assert.match(dateProblem("1850", "2", "3"), /from 1900 on/);
  assert.match(dateProblem("2090", "1", "1"), /hasn’t happened yet/);
});

test("dates and times are checked", () => {
  assert.equal(realDate("1992", "2", "29"), "1992-02-29");
  assert.equal(realDate("1993", "2", "29"), null);
  assert.equal(realDate("2090", "1", "1"), null);
  assert.equal(clock24("12", "05", "AM"), "00:05");
  assert.equal(clock24("12", "05", "PM"), "12:05");
  assert.equal(clock24("13", "05", "PM"), null);
});

test("the calculator says what the signed-in page says, for made-up births", () => {
  // The page calls computeHumanDesign on the saved birthday; the calculator goes through humanDesignFor.
  const births = [
    ["1996-09-04", "14:46", 51.5074, -0.1278, "Europe/London", "Generator"],
    ["1994-04-16", "23:40", 41.8781, -87.6298, "America/Chicago", "Manifesting Generator"],
    ["1997-02-11", "09:20", 36.1627, -86.7816, "America/Chicago", "Projector"],
    ["1981-10-06", "02:51", 41.8781, -87.6298, "America/Chicago", "Manifestor"],
    ["1993-09-13", "00:29", 40.7128, -74.006, "America/New_York", "Reflector"],
  ] as const;
  for (const [birthDate, birthTime, latitude, longitude, timezone, type] of births) {
    const b = { birthDate, birthTime, latitude, longitude, timezone };
    const calc = humanDesignFor(b)!;
    assert.equal(calc.kind, "exact");
    if (calc.kind !== "exact") continue;
    const page = computeHumanDesign(b)!;
    assert.equal(page.type, type, birthDate);
    assert.deepEqual([calc.profile.type, calc.profile.authority, calc.profile.profile, calc.profile.activeGates], [page.type, page.authority, page.profile, page.activeGates]);
  }
});

test("shares and warning signs match the signed-in page's", () => {
  assert.deepEqual(TYPE_SHARE_PERCENT, { Generator: 37, "Manifesting Generator": 33, Projector: 20, Manifestor: 9, Reflector: 1 });
  for (const t of HD_TYPES) assert.ok(TYPE_INFO[t].notSelf.startsWith(TYPE_COPY[t].offWord), t);
});

const page = (result: HdPublicResult) => renderToStaticMarkup(createElement(HumanDesignResult, { result, signedIn: false }));

test("no type is called “probably” yours unless it fills more than half the day", () => {
  // Made-up birthdays in Houston, with no birth time.
  const day = (birthDate: string) => humanDesignFor({ birthDate, birthTime: null, ...HOUSTON })!;
  const heading = (r: HdPublicResult) => /<h2>(.*?)<\/h2>/.exec(page(r))![1];

  assert.equal(heading(day("1991-01-09")), "You’re probably a Generator."); // 17 of 24 hours
  assert.equal(heading(day("1991-01-05")), "You’re almost certainly a Projector."); // all day

  for (const birthDate of ["1991-01-27", "1991-03-20"]) { // 12 hours exactly, then 9
    const r = day(birthDate);
    const html = page(r);
    assert.equal(heading(r), "You could be one of these types.", birthDate);
    assert.ok(!html.includes("probably"), birthDate);
    assert.ok(r.kind === "day" && r.types.length === 3 && r.types.every((t) => html.includes(`<h3>${t.type}</h3>`)), birthDate);
  }

  const split = day("1991-01-09");
  if (split.kind !== "day") return assert.fail();
  assert.equal(heading({ ...split, types: [{ type: "Projector", hours: 12 }, { type: "Generator", hours: 12 }] }), "You could be a Projector or a Generator.");
  assert.equal(leadingType([{ type: "Projector", hours: 12 }]), null);
  assert.equal(leadingType([{ type: "Projector", hours: 12.5 }]), "Projector");
});

test("an account is only said to have the whole design when there is a birth time", () => {
  const b = { birthDate: "1991-01-09", ...HOUSTON };
  assert.match(page(humanDesignFor({ ...b, birthTime: "09:20" })!), /Read your whole design for free/);
  const without = page(humanDesignFor({ ...b, birthTime: null })!);
  assert.ok(!without.includes("Read your whole design for free"));
  assert.ok(!without.includes("Keep reading"));
  assert.match(without, /needs your birth time before it shows your type/);
});

test("the page moves to the result even when it is drawn a few frames late", () => {
  const g = globalThis as Record<string, unknown>;
  const before = { raf: g.requestAnimationFrame, doc: g.document, win: g.window };
  const did: string[] = [];
  let frame = 0;
  g.requestAnimationFrame = (f: () => void) => { frame++; f(); };
  g.window = { matchMedia: () => ({ matches: true }) };
  g.document = { getElementById: () => (frame < 4 ? null : { focus: () => did.push("focus"), scrollIntoView: () => did.push("scroll") }) };
  try {
    showResult();
    assert.deepEqual(did, ["focus", "scroll"]);
    did.length = 0;
    g.document = { getElementById: () => null };
    showResult(); // gives up quietly when there is nothing to show
    assert.deepEqual(did, []);
  } finally { g.requestAnimationFrame = before.raf; g.document = before.doc; g.window = before.win; }
});
