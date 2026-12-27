import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localDay } from "../src/lib/localDay";
import { readEvents } from "../src/lib/eventStream";
import { authLinkMessage, readAuthLink } from "../src/lib/authLink";

const read = (p: string) => readFileSync(p, "utf8");

test("the day is the person's own, not London's", () => {
  // 9 PM on Dec 26 wherever this runs.
  assert.equal(localDay(new Date(2026, 11, 26, 21, 0)), "2026-12-26");
  assert.equal(localDay(new Date(2026, 0, 5, 0, 5)), "2026-01-05");
});

test("a reply split mid-line keeps every word", async () => {
  const pieces = ['data: {"text":"Hel', 'lo "}\n\nda', 'ta: {"text":"there"}\n', "\ndata: [DONE]\n\n"];
  const body = new ReadableStream<Uint8Array>({
    start(c) { for (const p of pieces) c.enqueue(new TextEncoder().encode(p)); c.close(); },
  });
  let said = "";
  for await (const e of readEvents(body)) said += (e as { text?: string }).text ?? "";
  assert.equal(said, "Hello there");
});

test("an expired email link says so", () => {
  assert.equal(readAuthLink("", "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid"), "expired");
  assert.equal(readAuthLink("?error=server_error", ""), "failed");
  assert.equal(readAuthLink("?type=recovery&linkError=expired", ""), "expired");
  assert.equal(readAuthLink("?token_hash=x&type=signup", ""), "ok");
  assert.equal(readAuthLink("", "#message=Confirmation+link+accepted.+Please+proceed+to+confirm+link+sent+to+the+other+email"), "one-more-step");
  assert.equal(authLinkMessage("ok", "reset"), null);
  assert.match(authLinkMessage("expired", "email") ?? "", /hasn’t changed/);
});

test("turning notifications off keeps them off", () => {
  const lib = read("src/lib/notifications.ts");
  const init = lib.slice(lib.indexOf("export async function initPushNotifications"));
  assert.ok(init.indexOf("pushTurnedOff()") > 0 && init.indexOf("pushTurnedOff()") < init.indexOf("subscribeToPush"));
  assert.match(read("src/app/account/page.tsx"), /permissionState === "granted" && !turnedOff/);
});

test("a chart that failed to load is never taken for no chart", () => {
  for (const p of ["home/page.tsx", "you/page.tsx", "numerology/NumerologyPageContent.tsx", "profile/ProfilePageContent.tsx"]) {
    assert.match(read(`src/app/(tabs)/${p}`), /chartFailed\) return <ChartDidNotLoad \/>/, p);
  }
  assert.match(read("src/app/(tabs)/home/page.tsx"), /!hasChart && !chartFailed\) router\.replace\("\/onboarding"\)/);
});

test("every place someone can write a note looks for words of crisis", () => {
  for (const p of [
    "src/app/(tabs)/home/page.tsx", "src/app/(tabs)/tarot/TarotPageContent.tsx", "src/components/tarot/SavedPanel.tsx",
    "src/components/tarot/ReadingsHub.tsx", "src/components/RitualCompletionCheckin.tsx",
  ]) assert.match(read(p), /offerSupport\(/, p);
  assert.match(read("src/app/(tabs)/layout.tsx"), /<SupportCard \/>/);
});

test("the phone app build leaves the tests out", () => {
  assert.match(read("next.config.ts"), /tsconfigPath: "tsconfig\.app\.json"/);
  assert.ok(JSON.parse(read("tsconfig.app.json")).exclude.includes("tests"));
});
