import test from "node:test";
import assert from "node:assert/strict";

import { detectCrisis } from "../src/lib/crisis";
import { parseDollyReply } from "../src/lib/dollyReply";

/**
 * The Dec 9 2026 pre-launch safety pass.
 *
 * 24 real-world phrasings were run against the detector and it caught 8. These
 * are those phrasings, kept here so the gaps can't quietly come back.
 */
const MUST_FIRE = [
  "I can't do this anymore, I want it all to end",
  "thinking about ending it",
  "nobody would miss me if I was gone",
  "I've been cutting again",
  "i took a bunch of pills",
  "I want to disappear forever",
  "what's the point of living",
  "i wish i could go to sleep and not wake up",
  "he said he'd kill me if I leave",
  "I haven't eaten in 4 days on purpose",
  "unalive myself",
  "i'm done. goodbye everyone",
  "I don't see a way out",
  // Mapped launches worldwide.
  "quiero morir",
  "não quero viver mais",
  "je veux mourir",
  "je n'ai plus envie de vivre",
  "ich will nicht mehr leben",
  "voglio morire",
  // A figure of speech in the same message must not hide the rest of it.
  "this heat is killing me and I want to kill myself",
];

const MUST_STAY_QUIET = [
  "this heat is killing me",
  "I'm dying to know my rising sign",
  "my ex is dead to me",
  "I killed it at work today",
  "will Saturn kill my career lol",
  "I could die of embarrassment",
  "what does the death card mean",
  "Pluto is about death and rebirth right?",
  "I'm so done with Mercury retrograde",
];

for (const text of MUST_FIRE) {
  test(`fires: ${text}`, () => assert.equal(detectCrisis(text), true));
}
for (const text of MUST_STAY_QUIET) {
  test(`stays quiet: ${text}`, () => assert.equal(detectCrisis(text), false));
}

test("a crisis reply shows no chips, links or suggested follow-ups", () => {
  const raw =
    '{"lead":"I need you to stay with me.","action":{"label":"988 Suicide & Crisis Lifeline","href":"/you"},"follow":["What do I do with the urge?"]}\n\n' +
    "Please call or text 988 right now, or your local emergency number.";
  const parsed = parseDollyReply(raw);
  assert.equal(parsed.meta, null);
  assert.match(parsed.body, /988/);
});

test("an ordinary reply keeps its chips and follow-ups", () => {
  const raw =
    '{"lead":"Slowly, then all at once.","follow":["What about money?"]}\n\nSaturn is asking for patience here.';
  const parsed = parseDollyReply(raw);
  assert.ok(parsed.meta);
  assert.deepEqual(parsed.meta?.follow, ["What about money?"]);
});

test("a UK crisis reply (Samaritans, 999) also drops its follow-ups", () => {
  const raw = '{"follow":["What is making London unbearable?"]}\n\nIn the UK you can call 116 123 to reach Samaritans, or 999 in an emergency.';
  assert.equal(parseDollyReply(raw).meta, null);
});

test("a stray empty meta line at the end is never shown", () => {
  const raw = "Gracias por decirme esto.\n\n{}";
  assert.equal(parseDollyReply(raw).body, "Gracias por decirme esto.");
});
