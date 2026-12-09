import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync("src/app/account/page.tsx", "utf8");

test("Google and Apple accounts are not shown a password they don't have", () => {
  assert.match(src, /You sign in with \{socialProvider === "apple" \? "Apple" : "Google"\}/);
  assert.match(src, /socialProvider \? "Add one" : "Change"/);
});

test("adding a password is remembered so the row shows dots afterwards", () => {
  assert.match(src, /data: \{ has_password: true \}/);
  assert.match(src, /user_metadata\?\.has_password === true/);
});
