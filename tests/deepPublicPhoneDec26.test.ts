/**
 * Dec 26 2026, the website's public pages and the phone app itself. Each test
 * holds a fault found by running them (deep/11 in the checklist folder).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

test("the page keeps one wrapper from the first render, so it isn't built twice", () => {
  const s = code("src/components/ThemeProvider.tsx");
  assert.doesNotMatch(s, /mounted/);
  assert.equal((s.match(/\{children\}/g) ?? []).length, 1, "children are rendered in one place only");
});

test("website-only and legal links open the website from inside the app; the app's own screens don't", async () => {
  const { sitePageFor } = await import("../src/lib/siteUrl");
  const at = (p: string) => sitePageFor(new URL(p, "https://localhost"));
  for (const p of ["/terms", "/privacy", "/blog", "/glossary/rising-sign", "/holidays/yule-2026", "/tarot-pull"]) assert.match(at(p) ?? "", new RegExp(`^https://(?!localhost).*${p}$`));
  for (const p of ["/home", "/almanac", "/account", "/tarot", "/delete-account", "/privacyx"]) assert.equal(at(p), null, p);
});

test("every page the app build leaves out is one the app sends to the website", async () => {
  const { sitePageFor } = await import("../src/lib/siteUrl");
  const list = read("scripts/build-app.mjs").match(/SERVER_ONLY = \[([^\]]+)\]/)![1].match(/src\/app\/[\w/.-]+/g)!;
  for (const p of list.map((x) => x.replace("src/app", "")).filter((x) => !/^\/(api|auth|llms)/.test(x))) {
    assert.ok(sitePageFor(new URL(p, "https://localhost")), `${p} would be a dead link in the app`);
  }
});

test("a link or notification that opens the app can only go to a page of the app", () => {
  const s = code("src/components/NativeAuthBridge.tsx");
  assert.match(s, /router\.replace\(safeNext\(/);
  assert.match(s, /safeNext\(typeof url === "string"/);
  assert.match(code("src/components/home/AppFrontDoor.tsx"), /if \(!openedByLink\(\)\) router\.replace/);
});

test("a screen that reloads itself in the app comes back to itself", () => {
  assert.match(code("src/components/home/AppFrontDoor.tsx"), /pathname !== "\/"[\s\S]{0,80}router\.replace\(`\$\{pathname\}/);
});

test("Android saves and shares through the phone's share sheet", () => {
  const s = code("src/lib/saveFile.ts");
  assert.match(s, /if \(isNativeApp\(\)\) return shareFromPhone/);
  for (const p of ["share", "filesystem"]) {
    assert.ok(JSON.parse(read("package.json")).dependencies[`@capacitor/${p}`]);
    assert.match(read("android/capacitor.settings.gradle"), new RegExp(`capacitor-${p}'`));
    assert.match(read("ios/App/CapApp-SPM/Package.swift"), new RegExp(`@capacitor/${p}`));
  }
  assert.match(read("ios/App/App/PrivacyInfo.xcprivacy"), /FileTimestamp[\s\S]{0,200}C617\.1/);
});

test("this phone's alerts are saved by the server, so a second person on it can take them over", () => {
  assert.match(code("src/lib/notifications.ts"), /\/api\/notifications\/device/);
  const s = code("src/app/api/notifications/device/route.ts");
  assert.match(s, /getAuthedUserId/);
  assert.match(s, /user_id: userId/);
  assert.doesNotMatch(s, /user_id: .*body|token\.user/);
});

test("opening a weekly-email link changes nothing until the page itself asks", () => {
  for (const r of ["confirm", "unsubscribe"]) {
    const s = code(`src/app/api/newsletter/${r}/route.ts`);
    const get = s.slice(s.indexOf("export async function GET"), s.indexOf("export async function GET") + 700);
    assert.doesNotMatch(get.split("export async function POST")[0], /serviceDb|await unsubscribe\(/, r);
    assert.match(s, /export async function POST/);
  }
});

test("a weekly email that failed is tried again, and a retry can't arrive twice", () => {
  const s = code("src/lib/newsletter/weekly.ts");
  assert.match(s, /r\.status !== "failed"/);
  assert.match(s, /idempotencyKey: `week-/);
  assert.match(code("src/lib/newsletter/send.ts"), /AbortSignal\.timeout/);
});

test("every page with its own share text names a picture, and an address of its own", () => {
  const walk = (d: string): string[] => readdirSync(join(root, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : /page\.tsx|layout\.tsx/.test(e.name) ? [`${d}/${e.name}`] : []);
  for (const f of walk("src/app")) {
    for (const m of read(f).matchAll(/openGraph: \{[^\n]*/g)) if (!/openGraph: \{$/.test(m[0])) assert.match(m[0], /images/, f);
  }
  for (const f of ["privacy/page", "terms/page", "delete-account/page", "newsletter/layout", "tarot-pull/layout"]) assert.match(read(`src/app/${f}.tsx`), /canonical/, f);
  assert.ok(existsSync(join(root, "public/icon-512.png")));
});

test("fields on ready-made pages keep what was typed before the page finished loading", () => {
  for (const f of ["src/components/blog/PaperSearch.tsx", "src/components/newsletter/SubscribeForm.tsx", "src/components/home/HomeDemos.tsx"]) assert.match(read(f), /useTypedText\(\)/, f);
  assert.doesNotMatch(read("src/components/home/HomeDemos.tsx"), /type="email" name=/, "an email with a name can end up in the address");
});

test("a birth year over 120 years ago is called a typo; a real age still works", async () => {
  const { signupAgeError } = await import("../src/lib/age");
  const y = new Date().getFullYear();
  assert.match(signupAgeError(`${y - 130}-01-01`) ?? "", /typo/);
  assert.equal(signupAgeError(`${y - 90}-01-01`), null);
  assert.equal(signupAgeError(`${y - 30}-01-01`), null);
  assert.ok(signupAgeError(`${y - 10}-01-01`));
});

test("a palm reading that didn't reach the account is sent again, and an older copy never replaces it", () => {
  const s = code("src/app/(tabs)/palmistry/PalmistryPageContent.tsx");
  assert.match(s, /!here\.synced && Date\.parse\(here\.savedAt\) > Date\.parse\(row\.updated_at\)/);
  assert.match(s, /if \(palm && !palm\.synced\) palm\.synced = await savePalm\(/);
  assert.match(s, /<ConfirmDialog/);
});

test("palm errors never repeat the server's own wording to the person", () => {
  const s = code("src/app/api/palmistry/route.ts");
  assert.doesNotMatch(s, /NextResponse\.json\(\{[^}]*\bdetail\b/);
});

test("a Moon practice yes goes to account settings, not to a profile column that doesn't exist", () => {
  const s = code("src/components/firstVisit/MoonPracticePrompt.tsx");
  assert.doesNotMatch(s, /wants_moon_practice/);
  assert.match(s, /saveSetting\(userId, MOON_PRACTICE_SETTING, "yes"\)/);
  assert.match(code("src/app/(tabs)/layout.tsx"), /sendWaitingSettings\(session\.user\.id\)/);
});

test("Learn's day letters wait for the reader's own day, not the server's", () => {
  const s = code("src/components/learn/LibraryHome.tsx");
  assert.match(s, /ready \? d\.label : "\\u00a0"/);
  assert.match(s, /ready=\{loaded\}/);
});

test("fishing: today has one score, whatever the hour, and the week never looks back", async () => {
  const { getFishingForecast } = await import("../src/lib/fishingForecast");
  for (let d = 0; d < 365; d++) for (const h of [1, 9, 23]) {
    const at = new Date(2027, 0, 1 + d, h);
    const f = getFishingForecast(at, "Lake Travis", { lat: 30.4, lng: -97.9, timeZone: "America/Chicago" })!;
    assert.equal(f.rating, f.weekScores[0].score, at.toString());
    assert.equal(f.weekScores[0].dayNum, at.getDate());
    assert.equal(f.weekScores.length, 7);
    const best = Math.max(...f.weekScores.map((x) => x.score));
    assert.equal(f.weekScores.find((x) => x.isPeak)!.score, best);
  }
});
