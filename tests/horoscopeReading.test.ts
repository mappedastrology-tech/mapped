/**
 * Home asks for permission, and a misshapen reading isn't lost in silence.
 *
 * Dec 30 2026: a new account got the short local horoscope because the server
 * refused without permission and Home had no branch for that. The same week
 * three of eight written readings came back in a shape the route threw away.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HOROSCOPE_FORMAT, HOROSCOPE_MAX_TOKENS, readHoroscope } from "../src/lib/horoscopeReading";

const read = (f: string) => readFileSync(f, "utf8");
const say = (text: string, stop_reason = "end_turn") => readHoroscope({ stop_reason, content: [{ type: "text", text }] });
const good = { headline: "Call your sister.", horoscope: "Two sentences. Here they are.", vibes: ["Rest."], avoid: ["Don't rush."] };

test("a whole reading is read", () => {
  assert.deepEqual(say(JSON.stringify(good)), { reading: good });
});

test("the three shapes that failed in December are named, never quoted", () => {
  const closedEarly = `{"headline":"PRIVATE","horoscope":"PRIVATE"}\n\n{"headline":"PRIVATE","horoscope":"PRIV`;
  const strayBracket = `{"headline":"PRIVATE","horoscope":"PRIVATE"],"vibes":["a"],"avoid":["b"]}`;
  const noAdvice = `{"headline":"PRIVATE","horoscope":"PRIVATE"}`;
  for (const [text, stop, why] of [
    [closedEarly, "max_tokens", /stopped early \(max_tokens\)/],
    [strayBracket, "end_turn", /not valid JSON/],
    [noAdvice, "end_turn", /missing vibes, avoid/],
  ] as const) {
    const got = say(text, stop);
    assert.ok("why" in got);
    assert.match(got.why, why);
    assert.doesNotMatch(got.why, /PRIV/);
  }
  assert.ok("why" in readHoroscope({ stop_reason: "refusal", content: [] }));
  assert.ok("why" in say("null"));
});

test("the request itself requires all four parts, with room to finish", () => {
  assert.deepEqual(HOROSCOPE_FORMAT.schema.required, ["headline", "horoscope", "vibes", "avoid"]);
  assert.equal(HOROSCOPE_FORMAT.schema.additionalProperties, false);
  assert.ok(HOROSCOPE_MAX_TOKENS >= 1000, "512 cut a reading short on Dec 26");
  const route = read("src/app/api/horoscope/route.ts");
  assert.match(route, /output_config: \{ format: HOROSCOPE_FORMAT \}/);
  assert.doesNotMatch(route, /console\.error\([^)]*\.text/, "a person's horoscope must not go in the log");
  assert.match(route, /await setCachedHoroscope/);
});

test("Home asks a new account, and leaves someone who said no alone", () => {
  const hook = read("src/lib/useDailyHoroscope.ts");
  assert.match(hook, /res\.status === 403 && code === "ai_consent_required" && \(await readAiConsent\(\)\) !== "declined"/);
  assert.match(read("src/app/(tabs)/home/page.tsx"), /needsPermission && <HoroscopePermission onAnswered=\{permissionAnswered\}/);
  const ask = read("src/components/home/HoroscopePermission.tsx");
  assert.match(ask, /<AiConsentScreen/, "the full list and both answers, not a yes of its own");
  assert.doesNotMatch(ask, /grantAiConsent/, "nothing is agreed to on the card");
});

test("only the first name goes, as the permission screen says", () => {
  assert.match(read("src/lib/useDailyHoroscope.ts"), /userName: userName\?\.trim\(\)\.split\(\/\\s\+\/\)\[0\] \|\| undefined/);
});
