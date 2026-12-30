/** Buttons that stop someone say why, and offer the way on. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the journal says the Free limit was reached, and can show the plans", () => {
  const src = read("src/app/(tabs)/journal/JournalClient.tsx");
  const home = src.slice(src.lastIndexOf("Begin writing</button>"));
  assert.match(home, /remaining === 0 && \(/);
  assert.match(home, /\{FREE_MONTHLY_CAP\} of this month/);
  assert.match(home, /\{PaywallModal\}/, "the paywall is opened here but never drawn");
});

test("palmistry and the ritual builder ask for permission instead of failing", () => {
  for (const p of ["src/app/(tabs)/palmistry/PalmistryPageContent.tsx", "src/components/RitualWizard.tsx"]) {
    const src = read(p);
    const refusal = src.indexOf('code === "ai_consent_required"');
    assert.ok(refusal > 0, `${p} doesn't recognise the refusal`);
    assert.ok(refusal < src.indexOf(p.includes("Ritual") ? "throw new Error(errBody.error" : "Please sign in again to get a reading"), `${p} fails before it asks`);
    assert.match(src, /<AiConsentScreen/);
    assert.match(src, /onDeclined=/);
  }
});

test("a yes carries on with what they were doing", () => {
  assert.match(read("src/app/(tabs)/palmistry/PalmistryPageContent.tsx"), /onGranted=\{\(\) => \{ void submit\(\); \}\}/);
  assert.match(read("src/components/RitualWizard.tsx"), /onGranted=\{\(\) => \{ void generateRitual\(\); \}\}/);
});

test("a palm photo isn't sent before permission is given", () => {
  const src = read("src/app/(tabs)/palmistry/PalmistryPageContent.tsx");
  const check = src.indexOf('(await readAiConsent()) !== "granted"');
  assert.ok(check > 0 && check < src.indexOf('authedFetch("/api/palmistry"'));
});
