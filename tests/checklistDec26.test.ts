import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addressWithoutEmail } from "../src/lib/startEmail";

const read = (p: string) => readFileSync(p, "utf8");

test("an email address never travels in a page address", () => {
  assert.equal(addressWithoutEmail("https://x.test/onboarding?email=a%40b.co&from=hero"), "https://x.test/onboarding?from=hero");
  assert.equal(addressWithoutEmail("https://x.test/p?q=a%40b.co"), "https://x.test/p");
  assert.equal(addressWithoutEmail("https://x.test/p?utm_source=ig"), "https://x.test/p?utm_source=ig");
  assert.doesNotMatch(read("src/components/home/HomeDemos.tsx"), /onboarding\?email=/);
  assert.doesNotMatch(read("src/components/Tracking.tsx"), /page_location: location\.href/);
});

test("a failed write in the payment webhook is thrown, so Stripe tries again", () => {
  const src = read("src/app/api/stripe/webhook/route.ts");
  // Every update or upsert goes through saved().
  assert.doesNotMatch(src, /await supabaseAdmin\s*(?:\.from\("[a-z_]+"\)\s*)\.(?:update|upsert)\(/);
  assert.match(src, /if \(error\) throw/);
});

test("tick boxes are drawn", () => {
  assert.match(read("src/app/globals.css"), /input\[type="checkbox"\], input\[type="radio"\] \{\s*-webkit-appearance: auto/);
});

test("the journal never calls an entry a bright day", () => {
  assert.doesNotMatch(read("src/app/(tabs)/journal/JournalClient.tsx"), /leaned toward the light/);
});
