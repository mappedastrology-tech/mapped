import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CALCULATOR_BIRTH_KEY, keepBirthForSignup, takeBirthForSignup } from "@/lib/calculators/handoff";

const store = new Map<string, string>();
(globalThis as { sessionStorage?: unknown }).sessionStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

test("the birthday typed in a calculator is handed to sign-up once, then gone", () => {
  const b = { from: "zodiac" as const, birthDate: "1997-02-11", birthTime: "09:20", place: { display_name: "Nashville, Tennessee, United States", lat: "36.16", lon: "-86.78" } };
  keepBirthForSignup(b);
  assert.deepEqual(takeBirthForSignup(), b);
  assert.equal(takeBirthForSignup(), null);
});

test("anything unreadable is ignored", () => {
  store.set(CALCULATOR_BIRTH_KEY, "not json");
  assert.equal(takeBirthForSignup(), null);
  store.set(CALCULATOR_BIRTH_KEY, JSON.stringify({ from: "zodiac", birthDate: "soon", birthTime: null }));
  assert.equal(takeBirthForSignup(), null);
});

test("sign-up reads it after the saved step, and never turns numerology's missing time into “Don’t know”", () => {
  const src = readFileSync("src/app/onboarding/page.tsx", "utf8");
  assert.ok(src.indexOf("takeBirthForSignup()") > src.indexOf("const parsed = readSavedStep(localStorage)"));
  assert.match(src, /b\.from !== "numerology"/);
});
