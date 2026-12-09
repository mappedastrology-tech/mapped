import test from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { chosenNameOf } from "../src/lib/chosenName";

test("a Google account's own name is not used; the typed one is", () => {
  assert.equal(chosenNameOf({ user_metadata: { name: "Taylor", full_name: "Taylor Corbett" }, app_metadata: { provider: "google" } } as never), null);
  assert.equal(chosenNameOf({ user_metadata: { name: "Taylor", preferred_name: "Testy" }, app_metadata: { provider: "google" } } as never), "Testy");
});

test("an email sign-up's name was typed into Mapped, so it counts", () => {
  assert.equal(chosenNameOf({ user_metadata: { name: "Sam" }, app_metadata: { provider: "email" } } as never), "Sam");
});

test("no page reads the provider's name directly any more", () => {
  const hits = execSync(`grep -rln "user_metadata?.full_name\\|user_metadata?.name" "src/app/(tabs)" src/components/web || true`).toString().trim();
  assert.equal(hits, "");
});
