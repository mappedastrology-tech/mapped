import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Comments stripped, so an old explanation that quotes code can't pass for it.
const page = readFileSync(join(process.cwd(), "src/app/onboarding/page.tsx"), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^\s*\/\/.*$/gm, "");

// The birth data screen (step 1) runs from its opening marker to the next
// screen's marker.
function birthStep(): string {
  const start = page.indexOf("step === 1 && (");
  const end = page.indexOf("step === 4 && (", start);
  assert.ok(start > 0 && end > start, "could not find the birth data screen");
  return page.slice(start, end);
}

test("birth data screen: 'Already have an account? Sign in' goes to the sign-in screen", () => {
  // It used to set hasAccount and focus #signup-email, a field that only
  // exists on the account step, so pressing it did nothing visible.
  const screen = birthStep();
  assert.match(screen, /Already have an account\?/);
  assert.match(screen, /router\.push\("\/welcome\?mode=signin"\)/);
});

test("birth data screen never focuses a field that lives on another screen", () => {
  const screen = birthStep();
  const focused = [...screen.matchAll(/getElementById\("([^"]+)"\)/g)].map((m) => m[1]);
  for (const id of focused) {
    assert.ok(screen.includes(`id="${id}"`), `step 1 focuses #${id}, which is not on that screen`);
  }
});
