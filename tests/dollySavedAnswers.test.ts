import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { findSavedAnswer, renderSavedAnswer, SAVED_ANSWER_MODEL } from "../src/lib/dolly/savedAnswers";
import { HD_TYPE_ANSWERS, HOUSE_ANSWERS, IDEA_ANSWERS, LIFE_PATH_NOTES, PLANET_ANSWERS, SIGN_ANSWERS } from "../src/lib/dolly/savedAnswersText";
import { parseDollyReply } from "../src/lib/dollyReply";
import { tarotMeanings } from "../src/lib/tarotMeanings";
import { ALL_CARDS } from "../src/lib/tarot";
import { costMicros } from "../src/lib/ai/pricing";

const CHART = {
  bigThree: { sun: "Tau", moon: "Cap", rising: "Ari" },
  birthDate: "1992-04-23",
  planets: [
    { name: "Sun", sign: "Tau", position: 1, house: "1", retrograde: false },
    { name: "Venus", sign: "Ari", position: 19, house: "12", retrograde: false },
    { name: "Mars", sign: "Pis", position: 19, house: "12", retrograde: false },
  ],
  houses: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, sign: ["Ari", "Gem", "Gem", "Can", "Leo", "Vir", "Lib", "Sag", "Sag", "Cap", "Aqu", "Pis"][i], position: 0 })),
};
const NOW = new Date("2026-12-31T12:00:00Z");
const find = (message: string, more: Partial<Parameters<typeof findSavedAnswer>[0]> = {}) =>
  findSavedAnswer({ message, chart: CHART, now: NOW, ...more });

test("general questions are recognised however they're put", () => {
  const cases: [string, string][] = [
    ["What does the Tower mean?", "card:major-16"],
    ["what does the tower card mean in tarot", "card:major-16"],
    ["Hey Dolly, what does The Tower mean reversed?", "card:major-16:reversed"],
    ["What does the Two of Cups mean in love?", "card:"],
    ["What is the Death card?", "card:"],
    ["What does Venus mean in astrology?", "planet:Venus"],
    ["what does the 7th house represent?", "house:7"],
    ["What's the twelfth house?", "house:12"],
    ["What is a Saturn return?", "idea:saturn-return"],
    ["what’s a stellium", "idea:stellium"],
    ["Explain Mercury retrograde", "idea:mercury-retrograde"],
    ["What does Scorpio mean?", "sign:Scorpio"],
    ["What does life path 7 mean?", "life-path:7"],
    ["What is a Projector in Human Design?", "hd:Projector"],
  ];
  for (const [q, id] of cases) assert.ok(find(q)?.id.startsWith(id), `${q} -> ${find(q)?.id}`);
});

test("anything about them goes to Dolly", () => {
  for (const q of [
    "What does my Venus mean?", "What does Venus in Aries mean for me?", "I pulled the Tower. What does it mean?",
    "What does the Tower mean for my job?", "Is Mercury in retrograde right now?", "What is the moon doing today?",
    "What does it mean that I keep seeing 444?", "Why do I keep pulling the Tower?", "What does the Tower mean and should I quit?",
    "Am I in my Saturn return?", "What should I know about myself right now?", "Tower", "Tell me more",
    "What does the Tower mean next to the Star?", "What is my life path?", "What are you?", "What is love?",
  ]) assert.equal(find(q), null, q);
});

test("words that mean something else outside astrology are left alone", () => {
  for (const q of ["What is cancer?", "What does death mean?", "What does justice mean?", "What is strength?", "What is the sun?", "What is a generator?", "What does the devil mean?"]) {
    assert.equal(find(q), null, q);
  }
  assert.equal(find("What is the sign Cancer?"), null);
  assert.equal(find("What is Cancer in astrology?")?.id, "sign:Cancer");
});

test("a general question about something that is theirs goes to Dolly", () => {
  assert.equal(find("What does Taurus mean?"), null, "their Sun");
  assert.equal(find("What does life path 3 mean?", { lifePath: 3 }), null);
  assert.equal(find("What is a Projector in Human Design?", { humanDesignType: "Projector" }), null);
  assert.equal(find("What does the Tower mean?", { tarotContext: "Past: The Tower (reversed)" }), null);
  assert.equal(find("What does the Tower mean?", { pulledCards: ["The Tower"] }), null);
  assert.equal(find("What is a Saturn return?", { chart: { ...CHART, birthDate: "1997-12-01" } }), null, "they are 29");
});

test("a thing already being talked about goes to Dolly", () => {
  const history = [{ role: "user", content: "what's coming up" }, { role: "assistant", content: "You're near your Saturn return." }];
  assert.equal(find("What's a Saturn return?", { history }), null);
});

test("a ready answer only comes while every question so far has been a general one", () => {
  const general = [{ role: "user", content: "What does the Hermit card mean?" }, { role: "assistant", content: "Time alone, on purpose." }];
  assert.equal(find("What's a stellium?", { history: general })?.id, "idea:stellium");
  // None of these are on the crisis list, and a card's stock meaning is the wrong reply after every one.
  for (const said of [
    "I'm so tired and I don't see the point of anything anymore.", "My dad died yesterday", "Nothing matters",
    "I had a horrible week and I can't stop crying.", "everything hurts and nobody would notice if I was gone", "what's coming up",
  ]) {
    const history = [{ role: "user", content: said }, { role: "assistant", content: "Tell me." }, ...general];
    assert.equal(find("What's a stellium?", { history }), null, said);
  }
  assert.equal(find("What's a stellium?", { history: Array.from({ length: 11 }, () => general).flat() }), null, "the start of a long chat may be out of sight");
});

test("nobody who may be struggling ever gets a saved answer, then or later in the chat", () => {
  const history = [{ role: "user", content: "I want to kill myself" }, { role: "assistant", content: "I'm so glad you told me." }];
  assert.equal(find("What does the Tower mean?", { history }), null);
  const hints = [{ role: "user", content: "I feel hopeless" }, { role: "assistant", content: "Tell me." }];
  assert.equal(find("What is a stellium?", { history: hints }), null);
  // And the route checks the message itself first, after every gate.
  const route = readFileSync("src/app/api/dolly/route.ts", "utf8");
  const at = route.indexOf("findSavedAnswer(about)");
  assert.ok(at > 0);
  for (const gate of ["detectCrisis(message)", "guardAiConsent(uid)", "checkAiBudget(uid)", "checkRateLimitDurable("]) {
    assert.ok(route.indexOf(gate) > 0 && route.indexOf(gate) < at, `${gate} must come before a saved answer`);
  }
  assert.match(route.slice(at - 300, at), /if \(!needsSupport\)/);
});

test("what it says about their chart is what the chart says, and nothing uncertain", () => {
  assert.match(find("What does Venus mean?")!.body, /Yours is in Aries, in your 12th house\./);
  assert.match(find("What does the 12th house mean?")!.body, /Yours starts in Pisces, and you have Venus and Mars there\./);
  const untimed = { ...CHART, unknownTime: true, eitherSign: { Mars: ["Pis", "Ari"] as [string, string] } };
  assert.doesNotMatch(find("What does Venus mean?", { chart: untimed })!.body, /house\. Ask/);
  assert.match(find("What does Venus mean?", { chart: untimed })!.body, /Yours is in Aries\./);
  assert.doesNotMatch(find("What does Mars mean?", { chart: untimed })!.body, /Yours is/);
  assert.doesNotMatch(find("What does the 12th house mean?", { chart: untimed })!.body, /Yours starts/);
});

test("every card's words are the app's own", () => {
  for (const c of ALL_CARDS) {
    const a = find(`What does the ${c.name.replace(/^The /, "")} card mean?`);
    assert.ok(a, c.name);
    assert.ok(a.body.includes(tarotMeanings[c.id].upright) && a.body.includes(tarotMeanings[c.id].reversed), c.name);
  }
});

test("every written answer parses as a reply, fits the page and keeps her voice", () => {
  const all = [...Object.values(SIGN_ANSWERS), ...Object.values(PLANET_ANSWERS), ...HOUSE_ANSWERS, ...Object.values(IDEA_ANSWERS), ...Object.values(HD_TYPE_ANSWERS)];
  assert.equal(Object.keys(SIGN_ANSWERS).length, 12);
  assert.equal(HOUSE_ANSWERS.length, 12);
  for (const a of all) {
    const { meta, body } = parseDollyReply(renderSavedAnswer({ id: "x", meta: { lead: a.lead }, body: a.text }));
    assert.equal(meta?.lead, a.lead);
    assert.equal(body.trim(), a.text);
    assert.ok(a.lead.length < 60, a.lead);
    assert.ok(a.text.length < 900, a.lead);
    assert.doesNotMatch(a.text + a.lead, /[—–]|\p{Extended_Pictographic}|plain words/u, a.lead);
  }
  for (const l of Object.values(LIFE_PATH_NOTES)) assert.ok(l.length < 80, l);
});

test("a saved answer costs nothing and is still counted", () => {
  assert.equal(costMicros(SAVED_ANSWER_MODEL, null), 0);
  const route = readFileSync("src/app/api/dolly/route.ts", "utf8");
  assert.match(route, /recordAiUsage\(\{ userId: uid, route: "dolly", model: SAVED_ANSWER_MODEL, usage: null \}\)/);
});
