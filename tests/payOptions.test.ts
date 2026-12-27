/**
 * Which ways to pay a person is offered, and in which order (lib/payOptions).
 * iPhone in the US: Stripe first, the App Store second. Everywhere else in the
 * apps: the store alone. A plan is only ever changed where it is billed.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { planPayWays } from "../src/lib/payOptions";

const none = { stripe: false, store: false };
const usIphone = { stripe: true, store: true, waiting: false };
const storeOnly = { stripe: false, store: true, waiting: false };
const web = { stripe: true, store: false, waiting: false };

test("a US iPhone offers Stripe first, then the App Store", () => {
  assert.deepEqual(planPayWays(usIphone, none), ["stripe", "store"]);
});

test("every other phone offers its own store and nothing else", () => {
  assert.deepEqual(planPayWays(storeOnly, none), ["store"]);
});

test("the website offers Stripe", () => {
  assert.deepEqual(planPayWays(web, none), ["stripe"]);
});

test("nothing is sold until the iPhone has said which country it is in", () => {
  assert.deepEqual(planPayWays({ stripe: false, store: true, waiting: true }, none), []);
});

test("a plan is changed only where it is billed", () => {
  assert.deepEqual(planPayWays(usIphone, { stripe: true, store: false }), ["stripe"]);
  assert.deepEqual(planPayWays(usIphone, { stripe: false, store: true }), ["store"]);
  assert.deepEqual(planPayWays(storeOnly, { stripe: false, store: true }), ["store"]);
  // Paid through Stripe, where the app may not link to Stripe: said, not sold.
  assert.deepEqual(planPayWays(storeOnly, { stripe: true, store: false }), []);
});

test("the App Store button asks about a Stripe plan before it charges", () => {
  const src = readFileSync("src/components/Paywall.tsx", "utf8");
  const buy = src.slice(src.indexOf("async function handleStoreUpgrade"), src.indexOf("async function handleRestore"));
  assert.ok(buy.indexOf("hasStripePlan()") > 0 && buy.indexOf("hasStripePlan()") < buy.indexOf("buyPlanInStore("));
});

test("coming back from Stripe is checked at once, not up to a minute later", () => {
  assert.match(readFileSync("src/components/TierProvider.tsx", "utf8"), /!takeLeftForStripe\(\) && Date\.now\(\)/);
});
