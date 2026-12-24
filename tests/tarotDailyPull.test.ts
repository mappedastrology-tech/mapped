/**
 * The Free daily card counted by the server: the deck names line up between
 * phone and computer, and the database file keeps writes behind the claim
 * function.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pullDeckId, sameDeck } from "../src/lib/tarotDailyPullIds";

test("Classic Tarot has one name on phone and computer", () => {
  assert.equal(pullDeckId("classic-tarot"), "classic");
  assert.equal(pullDeckId("classic"), "classic");
  assert.equal(pullDeckId("bird"), "bird");
  assert.ok(sameDeck("classic", "classic-tarot"));
  assert.ok(sameDeck("classic-tarot", "classic"));
  assert.ok(!sameDeck("bird", "dog"));
  assert.ok(!sameDeck(null, "classic"));
});

test("the pulls table can only be written through the claim function", () => {
  const sql = readFileSync("supabase/migrations/20261224_tarot_daily_pulls.sql", "utf8");
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke insert, update, delete, truncate on public\.tarot_daily_pulls from anon, authenticated/);
  assert.doesNotMatch(sql, /for (insert|update|delete|all) to/);
  assert.match(sql, /primary key \(user_id, day\)/);
  assert.match(sql, /on conflict \(user_id, day\) do nothing/);
  // The day comes from the server clock and the saved time zone, not the device.
  assert.match(sql, /now\(\) at time zone tz/);
});

test("both tarot pages ask the server before a Free daily card", () => {
  const phone = readFileSync("src/app/(tabs)/tarot/TarotPageContent.tsx", "utf8");
  const desktop = readFileSync("src/components/web/WebTarot.tsx", "utf8");
  for (const src of [phone, desktop]) {
    assert.match(src, /getDailyPull\(\)/);
    assert.match(src, /claimDailyPull\(/);
  }
  // Moon pulls never go through the daily card.
  assert.match(phone, /isFreeSpecialId\(spreadId\)/);
});
