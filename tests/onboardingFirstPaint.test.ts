import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Comments stripped, so an old explanation that quotes code can't pass for it.
const page = readFileSync(join(process.cwd(), "src/app/onboarding/page.tsx"), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^\s*\/\/.*$/gm, "");

// Dec 17 2026: refreshing the birthday screen on a laptop flashed the phone's
// welcome screen, because the first frame can only draw screen 0 in the phone
// layout. The page now draws nothing until the saved step and the laptop check
// are known, and never draws the welcome screen on a laptop.

test("setup holds its first paint until the saved step is restored", () => {
  const restore = page.indexOf("readSavedStep(localStorage)");
  const flag = page.indexOf("useEffect(() => { setRestored(true); }, [])");
  assert.ok(restore > 0 && flag > restore, "the restored flag must be set after the restore effect");
  assert.match(page, /const holdFirstPaint = !restored \|\| \(isDesktop && step === STEP\.welcome && !awaitingConfirm\);/);
});

test("the held paint comes before the real page", () => {
  const hold = page.indexOf("if (holdFirstPaint) {");
  const main = page.indexOf('className="fixed inset-0 flex flex-col lg:flex-row overflow-hidden"');
  assert.ok(hold > 0 && main > hold);
});
