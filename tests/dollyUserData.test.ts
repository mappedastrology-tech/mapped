/**
 * Dolly can answer from everything a person has in Mapped — and only theirs.
 *
 * What this pins:
 *  - Numerology and Human Design (whole tabs of the app) never reached Dolly.
 *    Asked for a life path number she had to work it out herself or decline.
 *  - The synastry Maps already computes, tarot history, rituals, palm
 *    readings, personality matches, reflections and Learn progress didn't
 *    either.
 *  - Every read goes through the caller's own session and filters on their
 *    id, so nothing from another account can reach the prompt.
 *  - The block stays bounded however much someone has saved.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  loadDollyUserData,
  buildDollyUserData,
  buildRelationshipsSection,
  EMPTY_USER_DATA,
  USER_DATA_LIMITS,
  type DollyUserDataRows,
} from "../src/lib/dollyUserData";
import { computeNumerology } from "../src/lib/numerology";
import { AI_SHARED_ITEMS, AI_CONSENT_VERSION } from "../src/lib/aiConsentShared";

const NOW = new Date("2026-12-14T18:00:00Z");
const noLookups = { resonance: () => null, course: () => null };

/** A made-up person — not a real user's data. */
const CHART = {
  name: "Jamie Rivers",
  birth_date: "1990-04-17",
  birth_time: "08:30",
  unknown_time: false,
  latitude: 30.27,
  longitude: -97.74,
  timezone: "America/Chicago",
};

function rows(over: Partial<DollyUserDataRows> = {}): DollyUserDataRows {
  return { ...EMPTY_USER_DATA, chart: CHART, ...over };
}

// ── Whose data ───────────────────────────────────────────────────────────────

/** A stand-in for the Supabase client that records what each query filtered on. */
function recordingClient(result: (table: string) => unknown = () => []) {
  const calls: { table: string; eq: [string, unknown][]; select: string }[] = [];
  const client = {
    from(table: string) {
      const call = { table, eq: [] as [string, unknown][], select: "" };
      calls.push(call);
      const chain: Record<string, unknown> = {};
      const self = () => chain;
      Object.assign(chain, {
        select: (cols: string) => { call.select = cols; return chain; },
        eq: (col: string, val: unknown) => { call.eq.push([col, val]); return chain; },
        gte: self, order: self, limit: self,
        maybeSingle: () => chain,
        then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: result(table), error: null }).then(ok),
      });
      return chain;
    },
  };
  return { client, calls };
}

test("every read is filtered to the signed-in user's own id", async () => {
  const { client, calls } = recordingClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await loadDollyUserData(client as any, "user-A", { needJournal: true, now: NOW });
  assert.ok(calls.length >= 13, `expected the full set of reads, saw ${calls.length}`);
  for (const c of calls) {
    const owner = c.table === "profiles" ? "id" : "user_id";
    assert.ok(
      c.eq.some(([col, val]) => col === owner && val === "user-A"),
      `${c.table} is not filtered to the user (${JSON.stringify(c.eq)})`,
    );
  }
});

test("the journal is read from the account only when the client sent none", async () => {
  const a = recordingClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await loadDollyUserData(a.client as any, "u", { needJournal: false, now: NOW });
  assert.ok(!a.calls.some((c) => c.table === "journal_entries"));
  const b = recordingClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await loadDollyUserData(b.client as any, "u", { needJournal: true, now: NOW });
  assert.ok(b.calls.some((c) => c.table === "journal_entries"));
});

test("billing, devices, usage, location and email are never read", async () => {
  const { client, calls } = recordingClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await loadDollyUserData(client as any, "u", { needJournal: true, now: NOW });
  const tables = calls.map((c) => c.table);
  for (const t of ["purchased_decks", "push_subscriptions", "ai_usage", "bug_reports", "promo_redemptions", "notification_log", "dolly_reports"]) {
    assert.ok(!tables.includes(t), `${t} should not be read for Dolly`);
  }
  const cols = calls.map((c) => c.select).join(",");
  assert.doesNotMatch(cols, /stripe|subscription|location_lat|location_lng|email|endpoint/i);
});

test("one broken table does not cost the rest", async () => {
  const client = {
    from(table: string) {
      if (table === "tarot_readings") throw new Error("relation does not exist");
      return recordingClient(() => (table === "charts" ? CHART : [])).client.from(table);
    },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = await loadDollyUserData(client as any, "u", { needJournal: false, now: NOW });
  assert.deepEqual(r.tarot, []);
  assert.equal(r.chart?.birth_date, CHART.birth_date);
});

test("the route reads through the caller's session, never the service key", () => {
  const lib = readFileSync("src/lib/dollyUserData.ts", "utf8");
  assert.doesNotMatch(lib, /SERVICE_ROLE/);
  assert.doesNotMatch(lib, /createClient\(/);
  const route = readFileSync("src/app/api/dolly/route.ts", "utf8");
  assert.match(route, /const \{ userId: uid, supabase \} = authCtx/);
  assert.match(route, /loadDollyUserData\(supabase, uid,/);
  // The short parts always travel, cached. The long ones go when a question
  // needs them (lib/dolly/contextPlan), and she can open any of them herself.
  assert.match(route, /stableParts\.push\(mine\.core\)/);
  assert.match(route, /stableParts\.push\(buildOnFileList\(onFile\)\)/);
});

// ── What she gets ────────────────────────────────────────────────────────────

test("numerology reaches her, with the same numbers the Numerology tab shows", async () => {
  const out = await buildDollyUserData(rows({ numerologyName: CHART.name }), { now: NOW, lookups: noLookups });
  const n = computeNumerology(CHART.name, CHART.birth_date, { now: NOW })!;
  assert.match(out.stable, new RegExp(`Life Path: ${n.lifePath.value}\\b`));
  assert.match(out.stable, new RegExp(`Expression \\(Destiny\\): ${n.expression.value}\\b`));
  assert.match(out.stable, new RegExp(`Soul Urge \\(Heart's Desire\\): ${n.soulUrge.value}\\b`));
  // The day's cycle moves, so it lives in the volatile half.
  assert.ok(out.volatile.some((v) => v.includes(`Personal Day ${n.personalDay}`)));
  assert.doesNotMatch(out.stable, /Personal Day/);
});

test("without the full birth name she is given no name numbers, as on the page", async () => {
  const out = await buildDollyUserData(rows(), { now: NOW, lookups: noLookups });
  assert.match(out.stable, /Life Path: \d/);
  assert.doesNotMatch(out.stable, /Expression \(Destiny\)|Soul Urge \(Heart|Hidden Passion: \d|Karmic Lessons \(/);
  assert.match(out.stable, /not known\. They need the full birth name/);
});

test("their saved numerology name wins over the chart name", async () => {
  const out = await buildDollyUserData(rows({ numerologyName: "Jamie Lynn Rivers" }), { now: NOW, lookups: noLookups });
  assert.match(out.stable, /from the name "Jamie Lynn Rivers"/);
});

test("Human Design and Chinese zodiac reach her when the birth time is known", async () => {
  const out = await buildDollyUserData(rows(), { now: NOW, lookups: noLookups });
  assert.match(out.stable, /### Human Design\n- Type: (Generator|Manifesting Generator|Projector|Manifestor|Reflector)\./);
  assert.match(out.stable, /Authority: /);
  assert.match(out.stable, /Profile: \d\/\d/);
  assert.match(out.stable, /### Chinese zodiac\n- (Yang|Yin) Metal Horse/);
});

test("with no birth time, she is told Human Design is unavailable instead of given a guess", async () => {
  const out = await buildDollyUserData(rows({ chart: { ...CHART, unknown_time: true } }), { now: NOW, lookups: noLookups });
  assert.match(out.stable, /Human Design\nNot available: Human Design needs an exact birth time/);
  assert.doesNotMatch(out.stable, /Type: /);
  assert.doesNotMatch(out.stable, /secret \(hour\) animal/);
});

test("synastry is labelled so the user's planet and the other person's are never swapped", () => {
  const text = buildRelationshipsSection([{
    name: "Sam", relationship: "partner", unknown_time: true,
    synastry: {
      harmony: 7, tension: 3,
      crossAspects: [
        { p1Name: "Venus", p1Sign: "Taurus", p2Name: "Mars", p2Sign: "Scorpio", aspect: "opposition", orb: 0.4 },
        ...Array.from({ length: 20 }, (_, i) => ({ p1Name: "Sun", p2Name: "Moon", aspect: "trine", orb: 1 + i })),
      ],
      themes: [{ title: "Magnetic pull", score: 9, summary: "Strong attraction." }],
    },
  }]);
  assert.match(text, /synastry between THE USER and each person/);
  assert.match(text, /your Venus in Taurus opposition their Mars in Scorpio \(0\.4° orb\)/);
  assert.match(text, /Their birth time is unknown/);
  const aspectLines = text.split("\n").filter((l) => l.startsWith("  - your"));
  assert.equal(aspectLines.length, USER_DATA_LIMITS.aspectsPerPerson);
});

test("tarot history, rituals, palm, matches, reflections and Learn all reach her", async () => {
  const out = await buildDollyUserData(rows({
    tarot: [{ read_at: "2026-12-12T10:00:00Z", spread_name: "Three Card", deck: "tarot", cards: [{ name: "The Tower", position: "Past", reversed: true }] }],
    rituals: [{ ritual_title: "Full Moon Release", completed_at: "2026-12-04T03:00:00Z", mood_word: "lighter", fit_rating: "perfect" }],
    customRituals: [{ data: { title: "Sunday reset" } }],
    palms: [
      { is_self: true, hand: "right", reading: { summary: "A steady, practical hand.", sections: [{ title: "Heart Line", headline: "Loyal and slow to trust" }] } },
      { is_self: false, person_name: "Sam", reading: { summary: "Restless and curious." } },
    ],
    resonance: [{ library: "animal", primary_id: "animal.owl" }],
    reflections: [{ cadence: "weekly", period_start: "2026-12-01", period_end: "2026-12-07", content: "You wrote a lot about rest this week." }],
    courses: [{ course_id: "tarot-foundations", completed_lesson_ids: ["a", "b"], completed_at: null }],
    certificates: [{ course_title: "Astrology Foundations" }],
  }), {
    now: NOW,
    lookups: { resonance: (lib, id) => (lib === "animal" && id === "animal.owl" ? "The Owl — sees in the dark" : null), course: () => null },
  });
  const s = out.stable;
  assert.match(s, /2026-12-12, Three Card: Past: The Tower \(reversed\)/);
  assert.match(s, /2026-12-04 Full Moon Release \(felt lighter, fit: perfect\)/);
  assert.match(s, /- Sunday reset/);
  assert.match(s, /Their own right hand: A steady, practical hand\./);
  assert.match(s, /Heart Line: Loyal and slow to trust/);
  assert.match(s, /Sam's hand \(someone else's, read by the user\)/);
  assert.match(s, /- animal: The Owl — sees in the dark/);
  assert.match(s, /weekly 2026-12-01 to 2026-12-07: You wrote a lot about rest/);
  assert.match(s, /In progress: Tarot Foundations \(2 lessons done\)/);
  assert.match(s, /Certificates earned: Astrology Foundations/);
});

test("today's horoscope goes in the volatile half", async () => {
  const out = await buildDollyUserData(rows({
    horoscope: { date: "2026-12-14", response: { headline: "Say the quiet part", horoscope: "Mercury asks for honesty.", vibes: ["candor"], avoid: ["overbooking"] } },
  }), { now: NOW, lookups: noLookups });
  assert.ok(out.volatile.some((v) => /Headline: Say the quiet part/.test(v)));
  assert.doesNotMatch(out.stable, /Say the quiet part/);
});

test("the server journal is used only when asked, and never sends burned entries", async () => {
  const journal = [
    { date: "2026-12-10", created_at: "2026-12-10T09:00:00Z", content: "Kept entry about the move.", mood: "hopeful" },
    { date: "2026-12-11", created_at: "2026-12-11T09:00:00Z", content: "Burned words.", is_burn: true },
  ];
  const off = await buildDollyUserData(rows({ journal }), { now: NOW, lookups: noLookups });
  assert.equal(off.journal, "");
  const on = await buildDollyUserData(rows({ journal }), { now: NOW, includeServerJournal: true, lookups: noLookups });
  assert.match(on.journal, /Kept entry about the move/);
  assert.doesNotMatch(on.journal, /Burned words/);
  // And the route sends it through the same block, with the same rules.
  const route = readFileSync("src/app/api/dolly/route.ts", "utf8");
  assert.match(route, /journalContext\?\.trim\(\) \? journalContext : \(\(await userDataPromise\)\?\.journal/);
});

test("a person with nothing saved gets nothing extra, not empty headings", async () => {
  const out = await buildDollyUserData({ ...EMPTY_USER_DATA }, { now: NOW, lookups: noLookups });
  assert.equal(out.stable, "");
  assert.deepEqual(out.volatile, []);
});

test("the block stays bounded however much someone has saved", async () => {
  const big = "x".repeat(5_000);
  const out = await buildDollyUserData(rows({
    tarot: Array.from({ length: 50 }, () => ({ read_at: "2026-12-01", cards: Array.from({ length: 10 }, () => ({ name: big })) })),
    rituals: Array.from({ length: 50 }, () => ({ ritual_title: big, completed_at: "2026-12-01" })),
    reflections: Array.from({ length: 10 }, () => ({ content: big, period_start: "2026-11-01", period_end: "2026-11-07" })),
    connections: Array.from({ length: 30 }, (_, i) => ({
      name: `P${i}`, synastry: { crossAspects: Array.from({ length: 30 }, () => ({ p1Name: "Sun", p2Name: "Moon", aspect: "trine", orb: 1 })), themes: [{ title: big, summary: big }] },
    })),
  }), { now: NOW, lookups: noLookups });
  assert.ok(out.stable.length <= USER_DATA_LIMITS.stableTotal + 100, `stable block is ${out.stable.length} chars`);
});

// ── Disclosure ───────────────────────────────────────────────────────────────

test("the consent screen says this goes to the AI, and everyone is asked again", () => {
  assert.ok(AI_CONSENT_VERSION >= 5, "new kinds of data reach the provider; the version must move");
  const line = AI_SHARED_ITEMS.find((i) => /numerology/i.test(i));
  assert.ok(line, "no consent item names the rest of their app data");
  for (const word of [/every message/i, /human design/i, /compatibility/i, /tarot pulls/i, /rituals/i, /palm/i, /reflections/i, /learn/i, /horoscope/i]) {
    assert.match(line!, word);
  }
  assert.match(line!, /never your payments, devices, location or email/i);
  const privacy = readFileSync("src/app/privacy/page.tsx", "utf8");
  assert.match(privacy, /The rest of what you have in Mapped, when you talk to Dolly/);
});

test("who is most alike is ranked for her, everyone included", () => {
  const syn = (harmony: number, tension: number) => ({ harmony, tension, crossAspects: [{ p1Name: "Sun", p2Name: "Moon", aspect: "trine", orb: 1 }], themes: [{ title: "T", summary: "x".repeat(150) }] });
  const rows = [["Ana", 7, 3], ["Dov", 10, 5], ["Gus", 10, 8], ["Hal", 4, 10]].map(([name, h, t]) => ({ name, relationship: "friend", unknown_time: false, synastry: syn(h as number, t as number) }));
  const text = buildRelationshipsSection(rows as never);
  assert.match(text, /Dov 10 easy and 5 tense; Gus 10 easy and 8 tense; Ana 7 easy and 3 tense; Hal 4 easy and 10 tense\./);
  assert.doesNotMatch(buildRelationshipsSection(rows.slice(0, 1) as never), /Everyone, from/);
});
