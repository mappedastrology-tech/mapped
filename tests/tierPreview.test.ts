import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  applyTierPreview,
  canPreviewTier,
  isTierPreviewOn,
  parseTierPreview,
  TIER_PREVIEW_USER_IDS,
} from "../src/lib/tierPreview";
import { ADMIN_USER_IDS } from "../src/lib/admin";
import { readTierPreview } from "../src/lib/tierPreviewServer";

const TESTER = "9239cff5-0089-4f9d-aa69-c9092e0512ff";
const STRANGER = "00000000-0000-0000-0000-000000000000";

test("only listed accounts may preview, and every admin is listed", () => {
  assert.equal(canPreviewTier(TESTER), true);
  assert.equal(canPreviewTier(STRANGER), false);
  assert.equal(canPreviewTier(null), false);
  assert.equal(canPreviewTier(""), false);
  for (const id of ADMIN_USER_IDS) assert.ok(TIER_PREVIEW_USER_IDS.has(id));
});

test("a test account on Complete can see each tier", () => {
  assert.equal(applyTierPreview("max", "free", TESTER), "free");
  assert.equal(applyTierPreview("max", "mid", TESTER), "mid");
  assert.equal(applyTierPreview("max", "max", TESTER), "max");
  assert.equal(applyTierPreview("max", null, TESTER), "max");
});

test("a preview can never raise a tier", () => {
  assert.equal(applyTierPreview("free", "max", TESTER), "free");
  assert.equal(applyTierPreview("free", "mid", TESTER), "free");
  assert.equal(applyTierPreview("mid", "max", TESTER), "mid");
});

test("an account not on the list is never changed, whatever it stored", () => {
  for (const real of ["free", "mid", "max"] as const) {
    for (const stored of ["free", "mid", "max", "garbage", null]) {
      assert.equal(applyTierPreview(real, stored, STRANGER), real);
    }
  }
  assert.equal(isTierPreviewOn("free", STRANGER), false);
});

test("stored values are read strictly", () => {
  assert.equal(parseTierPreview("free"), "free");
  assert.equal(parseTierPreview("FREE"), null);
  assert.equal(parseTierPreview(" mid"), null);
  assert.equal(parseTierPreview(1), null);
  assert.equal(parseTierPreview(undefined), null);
  assert.equal(applyTierPreview("max", "premium", TESTER), "max");
});

/** A stand-in for the service-role client: records whether it was queried. */
function fakeDb(value: unknown, opts: { error?: boolean } = {}) {
  const calls: string[] = [];
  const chain = {
    select() { return chain; },
    eq(col: string, v: string) { calls.push(`${col}=${v}`); return chain; },
    async maybeSingle() {
      return opts.error ? { data: null, error: { message: "boom" } } : { data: value === undefined ? null : { value }, error: null };
    },
  };
  return { calls, db: { from(table: string) { calls.push(`from:${table}`); return chain; } } };
}

test("the server reads the preview for test accounts only", async () => {
  const t = fakeDb("free");
  assert.equal(await readTierPreview(t.db as never, TESTER), "free");
  assert.ok(t.calls.includes("from:user_settings"));
  assert.ok(t.calls.includes("key=tier-preview"));

  const s = fakeDb("free");
  assert.equal(await readTierPreview(s.db as never, STRANGER), null);
  assert.equal(s.calls.length, 0, "no query for accounts not on the list");
});

test("a failed or empty read means no preview", async () => {
  assert.equal(await readTierPreview(fakeDb("free", { error: true }).db as never, TESTER), null);
  assert.equal(await readTierPreview(fakeDb(undefined).db as never, TESTER), null);
  assert.equal(await readTierPreview(fakeDb("nonsense").db as never, TESTER), null);
});

test("both Stripe checkout routes refuse while a preview is on", () => {
  for (const route of ["src/app/api/stripe/checkout/route.ts", "src/app/api/stripe/checkout-deck/route.ts"]) {
    const src = readFileSync(route, "utf8");
    const guard = src.indexOf("readTierPreview(supabaseAdmin, user.id)");
    const session = src.indexOf("checkout.sessions.create");
    assert.ok(guard > 0, `${route} checks the preview`);
    assert.ok(session < 0 || guard < session, `${route} checks before creating a Stripe session`);
  }
});

test("the AI budget applies the preview", () => {
  const src = readFileSync("src/lib/ai/budget.ts", "utf8");
  assert.match(src, /applyTierPreview\(realTier, await readTierPreview\(db, userId\), userId\)/);
});

test("the phone tarot screen reads decks the same way as desktop", () => {
  const src = readFileSync("src/app/(tabs)/tarot/TarotPageContent.tsx", "utf8");
  assert.match(src, /fetchDeckEntitlements\(\)/);
  assert.doesNotMatch(src, /from\("purchased_decks"\)/, "a direct purchased_decks read skips decks lent by Mapped Complete");
});
