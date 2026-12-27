/**
 * The front page shows three sample readings. Their scores were left behind
 * when the Connections scoring changed, so they are worked out again here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { READINGS, READING_BIRTHS } from "@/components/home/homeExamples";
import { calculateChart } from "@/lib/astro/calculateChart";
import { calculateSynastry } from "@/lib/astro/calculateSynastry";
import { linkMeaning } from "@/lib/astro/connectionCopy";
import { buildConnectionReading, type Relationship } from "@/lib/astro/connectionReading";
import { aboutPerson } from "@/lib/astro/person/aboutPerson";

const chart = ([birthDate, birthTime]: readonly [string, string]) =>
  calculateChart({ name: "Sample", birthDate, birthTime, latitude: 30.27, longitude: -97.74, timezone: "America/Chicago" });

const REL: Record<string, Relationship> = { Jordan: "partner", Sam: "friend", Mom: "family" };

test("the front page's sample readings are what Connections says today", () => {
  const you = chart(READING_BIRTHS.you);
  assert.equal(READINGS.length, 3);
  for (const shown of READINGS) {
    const rel = REL[shown.who];
    const syn = calculateSynastry(you as never, chart(READING_BIRTHS[shown.who as "Jordan"]) as never, rel);
    const real = buildConnectionReading(syn, shown.who, rel);
    const say = (l: (typeof real.all)[number]) => linkMeaning(l, shown.who, rel === "partner");
    assert.deepEqual([shown.score, shown.label, shown.easy, shown.hard], [real.score, real.label, syn.harmony, syn.tension], shown.who);
    assert.deepEqual(shown.strengths, real.strengths.slice(0, 2).map(say), shown.who);
    assert.equal(shown.growth, say(real.growth[0]), shown.who);
  }
});

test("every planet in Libra and Aquarius opens with whole sentences, for you and for someone else", () => {
  for (const sign of ["libra", "aquarius"]) {
    const sql = readFileSync(`supabase/seed_planet_in_sign_v2_${sign}.sql`, "utf8");
    const rows = [...sql.matchAll(/\(\s*'(\w+)'\s*,\s*'\w+'\s*,\s*'((?:[^']|'')*)'/g)];
    assert.equal(rows.length, 10, sign);
    for (const [, planet, raw] of rows) {
      const text = raw.replace(/''/g, "'");
      assert.ok(text.length > 200, `${planet} in ${sign} is only ${text.length} letters`);
      assert.match(text, /\.$/);
      if (process.env.SHOW) console.log(planet, sign, "|", aboutPerson(text));
      assert.doesNotMatch(aboutPerson(text), /\b(you|your|yours|yourself)\b/i, planet);
      // Retold about someone else, "you" has to turn into the right one of "they" and "them".
      assert.doesNotMatch(aboutPerson(text), /\b(between|teach|help|for|with|of|to|around) they\b|\b(before|when|if|that|because|as) them\b/i, planet);
    }
  }
});
