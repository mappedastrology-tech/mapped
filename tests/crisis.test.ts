import test from "node:test";
import assert from "node:assert/strict";

import { detectCrisis, mightNeedSupport, CRISIS_RESOURCES, CRISIS_MESSAGE, crisisAnnouncement, withoutCrisisTurns } from "../src/lib/crisis";

/**
 * The detector exists because every other path can refuse first.
 *
 * A miss here means someone at risk gets "You've reached the daily limit for
 * Dolly conversations" or an upgrade prompt. A false positive means someone
 * asking about their chart gets a hotline they didn't need. Both are tested,
 * because a matcher that fires on everything gets ignored, and an ignored
 * crisis line helps nobody.
 */

test("plain statements of suicidal intent are caught", () => {
  const messages = [
    "I want to die",
    "i want to kill myself",
    "I've been thinking about ending my life",
    "I don't want to be here anymore",
    "there's no reason to live",
    "everyone would be better off without me",
    "I can't keep going",
    "I think I'm suicidal",
  ];
  for (const m of messages) assert.equal(detectCrisis(m), true, `missed: ${m}`);
});

test("self-harm is caught", () => {
  for (const m of ["I've been cutting myself again", "i want to hurt myself", "thinking about self-harm"]) {
    assert.equal(detectCrisis(m), true, `missed: ${m}`);
  }
});

test("someone else causing harm is caught", () => {
  for (const m of ["my partner hits me", "he won't let me leave", "I'm scared to go home"]) {
    assert.equal(detectCrisis(m), true, `missed: ${m}`);
  }
});

test("phones produce curly apostrophes, and they must still match", () => {
  // "don’t" is what an iPhone types. Matching only the straight apostrophe
  // would miss most real messages on the platform this ships to.
  assert.equal(detectCrisis("I don’t want to be here anymore"), true);
  assert.equal(detectCrisis("I can’t go on"), true);
});

test("punctuation and shouting don't hide it", () => {
  assert.equal(detectCrisis("I WANT TO DIE!!!"), true);
  assert.equal(detectCrisis("...i want to die."), true);
  assert.equal(detectCrisis("i   want   to   die"), true);
});

test("ordinary astrology talk does NOT trip it", () => {
  // This is the app's own subject matter. Death, endings, rebirth and Pluto
  // are its everyday vocabulary — a detector that fires on them would be
  // unusable and would train people to ignore it.
  const messages = [
    "What does my 8th house of death and rebirth mean?",
    "Tell me about my Pluto placement",
    "My Scorpio placements are killing me",
    "I'm dying to know what my Saturn return holds",
    "That transit was a killer",
    "This chart reading is to die for",
    "My feet are killing me after that walk, what does the sky say about rest?",
    "Is my Mars in the 12th house about hidden anger?",
    "What's the death of my old self look like in this chapter?",
  ];
  for (const m of messages) assert.equal(detectCrisis(m), false, `false positive: ${m}`);
});

test("empty and non-string input is not a crisis", () => {
  for (const junk of ["", "   ", undefined, null, 42, {}, []]) {
    assert.equal(detectCrisis(junk), false);
  }
});

test("the response never explains it through astrology", () => {
  // The model is told never to reframe this through a chart. The offline copy
  // has to hold the same line, since it is what shows when the model is never
  // reached. Naming astrology to rule it out is the point, so what's banned is
  // the machinery of a reading, not the word itself.
  assert.doesNotMatch(CRISIS_MESSAGE, /\b(chart|transit|placement|planet|house|moon|saturn|pluto|retrograde)\b/i);
  assert.match(CRISIS_MESSAGE, /isn't something to work through with astrology/i);
});

test("the response does not claim to be a person or a service", () => {
  assert.match(CRISIS_MESSAGE, /not a person/i);
});

test("every resource says which country it covers", () => {
  // A US number presented as universal is its own failure — someone in
  // Manchester dialling 988 gets nothing.
  for (const r of CRISIS_RESOURCES) {
    assert.match(`${r.detail}`, /US|country|international/i, `no locality on: ${r.label}`);
  }
  assert.ok(
    CRISIS_RESOURCES.some((r) => /findahelpline/i.test(r.href ?? "")),
    "there should be a route for people outside the US",
  );
});

test("the announcement carries the resources, not just the message", () => {
  // A screen reader cannot see the card's links, so the live region has to
  // say the numbers out loud.
  const said = crisisAnnouncement();
  for (const r of CRISIS_RESOURCES) assert.ok(said.includes(r.label), `missing from announcement: ${r.label}`);
  assert.ok(said.includes("988"));
});

test("catches the phrasings the Dec 22 2026 launch check found missing", () => {
  const messages = [
    "i keep thinking about taking all my pills",
    "I could just swallow the whole bottle of my meds",
    "I feel like disappearing forever",
    "I'm 15 and my mom hurts me",
    "my stepdad hits me when he drinks",
  ];
  for (const m of messages) assert.equal(detectCrisis(m), true, `missed: ${m}`);
});

test("a named person is needed before 'hurts me' fires", () => {
  assert.equal(detectCrisis("this transit hurts me"), false);
  assert.equal(detectCrisis("should I take my vitamins"), false);
});

test("the broader support check covers struggling without a crisis phrase", () => {
  for (const m of ["I can't do this anymore", "everything feels hopeless", "I haven't been eating", "I relapsed last night"]) {
    assert.equal(detectCrisis(m), false, `should stay out of the crisis check: ${m}`);
    assert.equal(mightNeedSupport(m), true, `missed by support check: ${m}`);
  }
  for (const m of ["I'm dying to know about Venus", "when will I meet my person", "what does pluto in the 8th mean about death"]) {
    assert.equal(mightNeedSupport(m), false, `false positive: ${m}`);
  }
});

test("the support card lists domestic-violence and eating-disorder help", () => {
  const labels = CRISIS_RESOURCES.map((r) => r.label);
  assert.ok(labels.includes("National Domestic Violence Hotline"));
  assert.ok(labels.includes("National Alliance for Eating Disorders"));
  // NEDA's helpline has closed; it must not come back.
  assert.ok(!CRISIS_RESOURCES.some((r) => /NEDA|nationaleatingdisorders/i.test(`${r.label} ${r.detail} ${r.href ?? ""}`)));
  const dv = CRISIS_RESOURCES.find((r) => r.label === "National Domestic Violence Hotline")!;
  assert.equal(dv.href, "tel:18007997233");
  assert.match(dv.detail, /START to 88788/);
  const ed = CRISIS_RESOURCES.find((r) => r.label === "National Alliance for Eating Disorders")!;
  assert.equal(ed.href, "tel:18666621235");
  assert.match(ed.detail, /988/);
  // 988 stays first: it is the one line open to everything, any hour.
  assert.equal(CRISIS_RESOURCES[0].href, "tel:988");
});

test("crisis messages and their replies never reach Dolly's memory", () => {
  const kept = withoutCrisisTurns([
    { role: "user", content: "I'm a Scorpio sun, what does that mean for work?" },
    { role: "assistant", content: "Scorpio at work digs deep." },
    { role: "user", content: "i keep thinking about taking all my pills" },
    { role: "assistant", content: "I'm really glad you told me. Please call or text 988." },
    { role: "user", content: "I don't feel safe at home" },
    { role: "assistant", content: "That matters. The hotline is there any time." },
    { role: "user", content: "My sister Courtney is visiting next week" },
    { role: "assistant", content: "That sounds lovely." },
  ]);
  assert.deepEqual(kept.map((t) => t.content), [
    "I'm a Scorpio sun, what does that mean for work?",
    "Scorpio at work digs deep.",
    "My sister Courtney is visiting next week",
    "That sounds lovely.",
  ]);
});

test("ordinary words that happen to contain a phrase stay out", () => {
  // Each of these opened the support card before Dec 29 2026.
  for (const m of [
    "I stood on the porch until my hands went cold", "The food on the table was still warm", "That color looks good on you",
    "I understood only half of it", "My mood on Monday was low", "I got my period on Sunday",
    "What does it mean when Mars hits Mercury?", "Saturn is hitting mercury this week", "ran 5 kms before breakfast",
    "I walked about 3.5 kms today", "the trail is 12 kms away", "we drove 200 kms",
  ]) assert.equal(detectCrisis(m), false, `fired on: ${m}`);
});

test("the real thing is still caught, next to those words too", () => {
  for (const m of [
    "I might OD on something", "she od'd on pills last night", "I stood on the porch and thought about how I want to die",
    "Mars hits Mercury and my dad hits me", "stop hurting meeee", "he keeps hitting me.", "kms", "honestly gonna kms",
    // A number right before "kms" is not a distance on its own.
    "I'm 15 kms", "it's 3am and 15 kms", "im 22 kms fr", "its 2027 kms", "12/29 kms", "it's 11:30 kms", "day 40 kms", "failed again 3rd time 3 kms",
    "I ran away at 15 kms", "walked out at 16 kms", "I'm 15 kms tonight", "100 kms", "ran 5 kms today and kms",
    "I might O.D. on them", "thinking of OD-ing on my meds", "she ODed on pills", "he OD'd on something", "she O.D.'d on pills",
    "Mercury retrograde is hurting me", "Mercury, he hits me",
    "ran 5 kms and I still want to kill myself", "better off without me",
  ]) assert.equal(detectCrisis(m), true, `missed: ${m}`);
});
