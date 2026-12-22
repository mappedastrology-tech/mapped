import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  migrateV2Step, readSavedStep, STEP, TOTAL_STEPS,
  ONBOARDING_STEP_KEY, LEGACY_ONBOARDING_STEP_KEY,
} from "../src/lib/onboardingSteps";
import { moonSignRange } from "../src/lib/astro/moonRange";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");

function memoryStorage(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => { m.set(k, v); },
    removeItem: (k: string) => { m.delete(k); },
    dump: () => Object.fromEntries(m),
  };
}

/* ─── Two screens after the account step ─── */

test("onboarding has seven screens: account, then Meet Dolly, then notifications", () => {
  assert.equal(TOTAL_STEPS, 7);
  assert.equal(STEP.account, 4);
  assert.equal(STEP.dolly, 5);
  assert.equal(STEP.notifications, 6);
  const src = strip(read("src/app/onboarding/page.tsx"));
  for (const gone of ["Tell us about you", "Pick your free deck", "Moon practice", "You&apos;re set up."]) {
    assert.ok(!src.includes(gone), `onboarding still shows "${gone}"`);
  }
  assert.match(src, /Meet Dolly/);
  assert.match(src, /Stay in the loop/);
});

test("the notifications screen finishes onboarding", () => {
  const src = read("src/app/onboarding/page.tsx");
  const from = src.indexOf("Screen 6: Notifications");
  const screen = src.slice(from);
  assert.ok(from > 0);
  assert.match(screen, /await finishOnboarding\(\)/, "Allow notifications should finish");
  assert.match(screen, /void finishOnboarding\(\)/, "Not now should finish");
  assert.doesNotMatch(screen, /goNext/);
});

/* ─── People part-way through the old eleven-screen flow ─── */

test("old steps translate to the screen that now stands in their place", () => {
  const expected: Record<number, number> = {
    0: 0, 1: 1, 2: 2, 3: 3, 4: 4,        // unchanged
    5: STEP.dolly, 6: STEP.dolly,        // demographics, Meet Dolly
    7: STEP.notifications, 8: STEP.notifications,  // deck, notifications
    9: STEP.notifications, 10: STEP.notifications, // moon practice, orientation
  };
  for (const [old, now] of Object.entries(expected)) {
    assert.equal(migrateV2Step(Number(old)), now, `old step ${old}`);
  }
  assert.equal(migrateV2Step(11), null);
  assert.equal(migrateV2Step(-1), null);
  assert.equal(migrateV2Step(NaN), null);
});

test("an old saved step is translated once, moved to the new key, and the old key removed", () => {
  const store = memoryStorage({ [LEGACY_ONBOARDING_STEP_KEY]: "7" });
  assert.equal(readSavedStep(store), STEP.notifications);
  assert.deepEqual(store.dump(), { [ONBOARDING_STEP_KEY]: String(STEP.notifications) });
  // A second read uses the new key and does not translate again.
  assert.equal(readSavedStep(store), STEP.notifications);
});

test("the new key wins, and junk starts from the beginning", () => {
  assert.equal(readSavedStep(memoryStorage({ [ONBOARDING_STEP_KEY]: "5", [LEGACY_ONBOARDING_STEP_KEY]: "9" })), 5);
  assert.equal(readSavedStep(memoryStorage({ [ONBOARDING_STEP_KEY]: "42" })), null);
  assert.equal(readSavedStep(memoryStorage({ [LEGACY_ONBOARDING_STEP_KEY]: "nope" })), null);
  assert.equal(readSavedStep(memoryStorage()), null);
});

test("welcome hands over to onboarding on the key onboarding actually reads", () => {
  // It wrote "mapped:onboarding-step" while onboarding read "-v2", so the
  // skip-the-greeting handover never happened.
  const src = read("src/app/welcome/page.tsx");
  assert.match(src, /import \{ ONBOARDING_STEP_KEY, STEP \} from "@\/lib\/onboardingSteps"/);
  assert.doesNotMatch(strip(src), /"mapped:onboarding-step"/);
});

/* ─── Where the moved screens went ─── */

test("each moved screen has a home in the app", () => {
  assert.match(read("src/app/(tabs)/profile/ProfilePageContent.tsx"), /<AboutYouCard \/>/);
  // The card stays hidden when its answers cannot be read, so nobody fills
  // in a form that has nowhere to save.
  assert.match(read("src/components/firstVisit/AboutYouCard.tsx"), /if \(error \|\| !data \|\| cancelled\) return;\s+setUserId\(uid\);/);
  assert.match(read("src/app/(tabs)/tarot/TarotPageContent.tsx"), /<FreeDeckPrompt \/>/);
  assert.match(read("src/components/web/WebTarot.tsx"), /<FreeDeckPrompt \/>/);
  assert.match(read("src/app/(tabs)/learn/RitualPageContent.tsx"), /<MoonPracticePrompt \/>/);
  // Same storage as the old screens.
  assert.match(read("src/components/firstVisit/MoonPracticePrompt.tsx"), /wants_moon_practice: true/);
  assert.match(read("src/components/firstVisit/FreeDeckPrompt.tsx"), /claimFreeDeck\(choice\)/);
  // Orientation is the Home card, and onboarding now finishes on Home.
  assert.match(read("src/app/onboarding/page.tsx"), /router\.replace\("\/home"\)/);
});

/* ─── Screen 0 and untimed births ─── */

test("the welcome screen says what is different, in one plain sentence", () => {
  const src = strip(read("src/app/onboarding/page.tsx"));
  assert.doesNotMatch(src, /We do something different/);
  assert.doesNotMatch(src, /Most astrology apps/);
  assert.match(src, /Dolly, our AI guide, answers/);
});

test("nothing says the Sun and Moon barely move in a day", () => {
  // The Moon moves about 13° a day.
  for (const f of ["src/app/onboarding/page.tsx", "src/app/welcome/page.tsx"]) {
    assert.doesNotMatch(strip(read(f)), /barely move/, f);
  }
});

test("the reveal shows both Moon signs when the Moon changed sign that day", () => {
  const src = read("src/app/onboarding/page.tsx");
  assert.match(src, /moonSignRange\(/);
  // The range is worked out when the chart is built (previewMoon, added on
  // main), and the reveal and the no-time reading both read it from there.
  assert.match(src, /previewMoon = moonSignRange\(/);
  assert.match(src, /\$\{fullSign\(range\.start\)\} or \$\{fullSign\(range\.end\)\}/);
  assert.match(src, /composeBigThreeReading\(/);
});

test("moonSignRange finds a real sign change (sanity check of what the reveal relies on)", () => {
  // 2000-01-01 in London: the Moon crossed from Scorpio into Sagittarius
  // during the day. If this stops holding, the reveal's "or" never shows.
  const days = ["2000-01-01", "2000-01-02", "2000-01-03", "2000-01-04"].map((birthDate) =>
    moonSignRange({ birthDate, latitude: 51.5, longitude: -0.12 }),
  );
  assert.ok(days.some((r) => r?.changesSign), "expected a sign change in four consecutive days");
  assert.ok(days.some((r) => r && !r.changesSign), "and a day with none");
});

/* ─── Navigation ─── */

test("users never see the word Maps as a label", () => {
  const files = [
    "src/components/BottomNav.tsx", "src/components/SideNav.tsx", "src/components/TopBar.tsx",
    "src/components/web/WebShell.tsx", "src/components/web/WebLanding.tsx",
    "src/app/(tabs)/maps/NightSky.tsx", "src/components/AppTour.tsx",
    "src/components/StartHereCard.tsx", "src/app/onboarding/page.tsx",
  ];
  for (const f of files) {
    const src = strip(read(f));
    assert.doesNotMatch(src, /(name|label|title): "Maps"/, f);
    assert.doesNotMatch(src, />Your Map</, f);
  }
  assert.match(read("src/components/BottomNav.tsx"), /\{ name: "Connections", href: "\/maps"/);
  assert.match(read("src/components/web/WebShell.tsx"), /\{ label: "Connections", href: "\/maps"/);
});

test("Learn is the courses and Library is the reference, on every surface", () => {
  const top = read("src/components/TopBar.tsx");
  assert.match(top, /label: "Learn",\s*href: "\/library",/);
  assert.match(top, /label: "Library",\s*href: "\/library\/reference",/);
  assert.match(top, /label: "Rituals",\s*href: "\/learn",/);
  const side = read("src/components/SideNav.tsx");
  assert.match(side, /\{ name: "Learn", href: "\/library"/);
  assert.match(side, /\{ name: "Library", href: "\/library\/reference"/);
  const web = read("src/components/web/WebShell.tsx");
  assert.match(web, /\{ label: "Learn", href: "\/library", key: "library" \}/);
  assert.doesNotMatch(web, /\{ label: "Library", href: "\/library" \}/);
});

test("the secondary systems are grouped under More systems", () => {
  const top = read("src/components/TopBar.tsx");
  const primary = top.slice(top.indexOf("const MENU_ITEMS"), top.indexOf("const MORE_SYSTEMS"));
  const more = top.slice(top.indexOf("const MORE_SYSTEMS"), top.indexOf("export default function TopBar"));
  for (const name of ["Palmistry", "Human Design", "Numerology"]) {
    assert.ok(!primary.includes(`label: "${name}"`), `${name} is still in the main drawer list`);
    assert.ok(more.includes(`label: "${name}"`), `${name} is missing from More systems`);
  }
  assert.match(top, /aria-expanded=\{systemsOpen\}/);
  assert.match(read("src/components/SideNav.tsx"), /More systems/);
  assert.match(read("src/components/web/WebShell.tsx"), /More systems/);
});
