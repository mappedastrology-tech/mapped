/**
 * A deck refunded in full locks again; anything still paid for, or held another
 * way, stays open. Run in full against a pretend Stripe; these keep the rules.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";

process.env.STRIPE_SECRET_KEY ||= "sk_test_unit";

type Row = { id: string; user_id: string; deck_id: string; source: string; stripe_payment_intent: string | null };
type Pay = { id: string; back: boolean };

async function setUp(pays: Pay[] | Error) {
  const { stripe } = await import("../src/lib/stripe");
  const pi = (p: Pay) => ({ id: p.id, latest_charge: { id: "ch_" + p.id, refunded: p.back } });
  const s = stripe as unknown as { paymentIntents: Record<string, unknown> };
  s.paymentIntents.retrieve = async (id: string) => {
    if (pays instanceof Error) throw pays;
    return pi(pays.find((p) => p.id === id)!);
  };
  s.paymentIntents.search = async () => {
    if (pays instanceof Error) throw pays;
    return { data: pays.map(pi) };
  };
  return import("../src/lib/deckRefund");
}

/** Just enough of the database: one table, equality filters. */
function table(rows: Row[], fail = false) {
  const admin = {
    from() {
      const where: [string, unknown][] = [];
      let act: "read" | "delete" | Partial<Row> = "read";
      const hit = () => rows.filter((r) => where.every(([k, v]) => r[k as keyof Row] === v));
      const run = () => {
        if (fail) return { data: null, error: { message: "down" } };
        const h = hit();
        if (act === "delete") for (const r of h) rows.splice(rows.indexOf(r), 1);
        else if (act !== "read") for (const r of h) Object.assign(r, act);
        return { data: h[0] ?? null, error: null };
      };
      const q = {
        select: () => q,
        delete: () => ((act = "delete"), q),
        update: (x: Partial<Row>) => ((act = x), q),
        eq: (k: string, v: unknown) => (where.push([k, v]), q),
        maybeSingle: async () => run(),
        then: (ok: (v: unknown) => unknown) => Promise.resolve(run()).then(ok),
      };
      return q;
    },
  };
  return admin as unknown as SupabaseClient;
}
const row = (x: Partial<Row> = {}): Row => ({ id: "r1", user_id: "me", deck_id: "bird", source: "purchase", stripe_payment_intent: "pi_1", ...x });
const charge = (x: object = {}) => ({ id: "ch_1", refunded: true, payment_intent: "pi_1", ...x }) as unknown as Stripe.Charge;

test("a full refund locks that deck and no other", async () => {
  const { lockRefundedDeck } = await setUp([{ id: "pi_1", back: true }]);
  const rows = [row(), row({ id: "r2", deck_id: "city", stripe_payment_intent: "pi_2" }), row({ id: "r3", user_id: "you", stripe_payment_intent: "pi_3" })];
  await lockRefundedDeck(table(rows), charge());
  assert.deepEqual(rows.map((r) => r.id), ["r2", "r3"]);
});

test("a partial refund keeps the deck", async () => {
  const { lockRefundedDeck } = await setUp([{ id: "pi_1", back: false }]);
  const rows = [row()];
  await lockRefundedDeck(table(rows), charge({ refunded: false, amount_refunded: 200 }));
  assert.equal(rows.length, 1);
});

test("a free pick or an app store deck is never taken away", async () => {
  const { lockRefundedDeck } = await setUp([{ id: "pi_1", back: true }]);
  for (const source of ["free_pick", "store"]) {
    const rows = [row({ source })];
    await lockRefundedDeck(table(rows), charge());
    assert.equal(rows.length, 1, source);
  }
});

test("paid twice, one returned: still theirs. Both returned: locked", async () => {
  const pays = [{ id: "pi_1", back: true }, { id: "pi_2", back: false }];
  const { lockRefundedDeck } = await setUp(pays);
  const rows = [row()];
  await lockRefundedDeck(table(rows), charge());
  assert.equal(rows[0]?.stripe_payment_intent, "pi_2");
  pays[1].back = true;
  await lockRefundedDeck(table(rows), charge({ payment_intent: "pi_2" }));
  assert.equal(rows.length, 0);
});

test("a refund of something else changes nothing", async () => {
  const { lockRefundedDeck } = await setUp([]);
  const rows = [row()];
  await lockRefundedDeck(table(rows), charge({ payment_intent: "pi_plan" }));
  await lockRefundedDeck(table(rows), charge({ payment_intent: null }));
  assert.equal(rows.length, 1);
});

test("when a read fails, Stripe is told to send the refund again and the deck stays", async () => {
  const down = await setUp(new Error("outage"));
  const rows = [row()];
  await assert.rejects(down.lockRefundedDeck(table(rows), charge()));
  await assert.rejects(down.lockRefundedDeck(table(rows, true), charge()));
  assert.equal(rows.length, 1);
});

test("a payment message that comes after the refund doesn't reopen the deck, and an outage never keeps a buyer out", async () => {
  assert.equal(await (await setUp([{ id: "pi_1", back: true }])).deckPaymentRefunded("pi_1"), true);
  assert.equal(await (await setUp([{ id: "pi_1", back: false }])).deckPaymentRefunded("pi_1"), false);
  assert.equal(await (await setUp(new Error("outage"))).deckPaymentRefunded("pi_1"), false);
  const hook = readFileSync("src/app/api/stripe/webhook/route.ts", "utf8");
  assert.ok(hook.indexOf("deckPaymentRefunded(paymentIntent)") < hook.indexOf('from("purchased_decks").upsert'));
  assert.match(hook, /case "charge\.refunded":\s+await lockRefundedDeck/);
  assert.match(readFileSync("src/app/api/stripe/checkout-deck/route.ts", "utf8"), /payment_intent_data: \{\s+metadata: \{ supabase_user_id: user\.id, deck_id: deck\.id \}/);
});
