import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const terms = readFileSync("src/app/terms/page.tsx", "utf8");
const privacy = readFileSync("src/app/privacy/page.tsx", "utf8");

test("terms and privacy both say 18+, and nothing says 13", () => {
  assert.match(terms, /at least 18 years old/);
  assert.match(privacy, /adults 18 and over/);
  assert.doesNotMatch(terms + privacy, /at least 13|under 13/);
});

test("store purchases and the free trial are covered", () => {
  assert.match(terms, /Apple\s+\(App Store\) or Google \(Google Play\)/);
  assert.match(terms, /first 7 days of Mapped\+ free/);
});

test("hosting provider is the one actually used", () => {
  assert.match(privacy, /Netlify/);
  assert.doesNotMatch(privacy, /<strong>Vercel<\/strong>/);
});
