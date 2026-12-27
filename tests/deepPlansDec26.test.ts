/**
 * Money and account settings, from the deep test of Dec 26. Run in full against
 * a pretend Stripe; these keep the rules that came out of it.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

process.env.STRIPE_SECRET_KEY ||= "sk_test_unit";
process.env.STRIPE_PRICE_ID ||= "price_m";
process.env.STRIPE_PRICE_ID_MAX ||= "price_x";

const src = (p: string) => readFileSync(`src/${p}`, "utf8");

async function withStripe(customers: { id: string; email: string }[], subs: Record<string, unknown>[]) {
  const { stripe } = await import("../src/lib/stripe");
  const s = stripe as unknown as { customers: { list: unknown }; subscriptions: { list: unknown } };
  s.customers.list = async ({ email }: { email: string }) => ({ data: customers.filter((c) => c.email === email) });
  s.subscriptions.list = async ({ customer }: { customer: string }) => ({ data: subs.filter((x) => x.customer === customer) });
  return (await import("../src/lib/stripeCustomer")).findSubscriptions;
}
const sub = (id: string, customer: string, status: string, price: string, owner?: string) =>
  ({ id, customer, status, metadata: owner ? { supabase_user_id: owner } : {}, items: { data: [{ price: { id: price } }] } });

test("a plan is found even when the message that records it never arrived", async () => {
  const find = await withStripe([{ id: "cus_1", email: "a@x.com" }], [sub("s1", "cus_1", "active", "price_m", "me")]);
  const r = await find({ id: "me", email: "a@x.com", customerId: null });
  assert.equal(r.best?.id, "s1");
  assert.equal(r.customerId, "cus_1");
});

test("a failed card still counts as a plan; a cancelled one doesn't; the bigger plan wins", async () => {
  const find = await withStripe([], [
    sub("dead", "cus_1", "canceled", "price_x"), sub("late", "cus_1", "past_due", "price_m"), sub("big", "cus_1", "active", "price_x"),
  ]);
  const r = await find({ id: "me", customerId: "cus_1" });
  assert.deepEqual(r.live.map((s) => s.id), ["late", "big"]);
  assert.equal(r.best?.id, "big");
});

test("a plan sold to another account is never touched, even with the same email on it", async () => {
  const find = await withStripe([{ id: "cus_2", email: "a@x.com" }], [sub("theirs", "cus_2", "active", "price_m", "someone-else")]);
  assert.equal((await find({ id: "me", email: "a@x.com" })).all.length, 0);
});

test("a plan found by email that names no account is left alone: an address proves nothing", async () => {
  const find = await withStripe([{ id: "cus_3", email: "a@x.com" }], [sub("unnamed", "cus_3", "active", "price_m")]);
  assert.equal((await find({ id: "me", email: "a@x.com" })).all.length, 0);
});

test("checkout, sync and delete all ask Stripe, not just the profile", () => {
  for (const p of ["app/api/stripe/checkout/route.ts", "app/api/stripe/sync/route.ts", "app/api/account/delete/route.ts"]) {
    assert.match(src(p), /findSubscriptions\(/, p);
  }
  assert.match(src("app/api/stripe/checkout/route.ts"), /status: 409/, "an App Store plan isn't sold again on the web");
});

test("a late message about an old plan can't take away the new one", () => {
  const hook = src("app/api/stripe/webhook/route.ts");
  const gone = hook.slice(hook.indexOf('case "customer.subscription.deleted"'));
  assert.match(gone.slice(0, 2500), /\.eq\("stripe_subscription_id"/);
});

test("someone whose account can't be read is not shown as Free", () => {
  const t = src("components/TierProvider.tsx");
  assert.match(t, /rememberedTier\(signedInAs\) \?\? "mid"/);
  assert.match(src("app/account/page.tsx"), /loadFailed/);
});

test("a chart system that can't be read is an error, never 'Western'", () => {
  const f = src("lib/chartSystemSync.ts");
  const fn = f.slice(f.indexOf("export async function loadChartSystemPreference"), f.indexOf("/** Save the preference on the profile"));
  assert.match(fn, /if \(error\) throw/);
  assert.match(src("app/account/page.tsx"), /setSystemFailed\(true\)/);
});

test("a location that can't be read keeps the last one, not the birthplace", () => {
  assert.match(src("lib/userLocation.ts"), /if \(error\) return getCachedLocation\(userId\)/);
});

test("nobody is shown the browser's own words for no internet", () => {
  const page = src("app/account/page.tsx");
  assert.doesNotMatch(page, /err\.message : "Failed to (update|delete)/);
  assert.match(page, /error=\{deleteError\}/, "and the delete error is in the dialog, not at the bottom of the page behind it");
});
