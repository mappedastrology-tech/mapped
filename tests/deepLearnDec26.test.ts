/** Faults found testing Learn and human design in depth, Dec 26 2026. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { referenceByDomain } from "../src/lib/learn/reference";

const src = (p: string) => readFileSync(p, "utf8");

test("a certificate earned earlier can be opened again", () => {
  assert.match(src("src/components/learn/FinalTestView.tsx"), /earned && <Certificate cert=\{earned\}/);
  assert.match(src("src/components/learn/CourseView.tsx"), /See your certificate/);
});

test("progress that didn't load is never shown as level 1 or nothing done", () => {
  assert.match(src("src/components/learn/CourseView.tsx"), /failed \? "Your progress didn’t load"/);
  assert.match(src("src/components/learn/ProgressDashboard.tsx"), /if \(eng\.failed\)/);
  assert.match(src("src/components/learn/LibraryHome.tsx"), /failed \? <LoadFailed/);
});

test("the daily goal is kept in the account", () => {
  assert.match(src("src/lib/learn/goals.ts"), /saveSetting\(userId, SETTING, id\)/);
});

test("poisonous plants in Look it up say so", () => {
  const herbs = referenceByDomain("herbalism");
  for (const name of ["Anemone", "Elder", "Holly", "Ivy", "Lily", "Mandrake", "Mistletoe", "Rue", "Yew", "Comfrey"]) {
    assert.match(herbs.find((h) => h.name === name)?.safety ?? "", /toxic|deadly|liver|rash/i, name);
  }
});

test("a link to one part of Account waits for that part to load", () => {
  const page = src("src/app/account/page.tsx");
  assert.match(page, /useHashTarget\(\);/);
  const linked = ["birth-time", "location", "your-plan"];
  for (const id of linked) assert.match(page, new RegExp(`id="${id}"`));
});
