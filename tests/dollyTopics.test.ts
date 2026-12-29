/**
 * Dolly's chats sort themselves into folders. These pin what lands where, what
 * can never be overridden, and what a month recap is allowed to look back at.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  asFolder, folderLabel, folderOf, moveTo, ownFolder, personIn, readTitleReply, recapMonths, recapNotes, topicFromWords,
  type TopicMessage,
} from "../src/lib/dollyTopics";
import { PROMPT_LIMITS } from "../src/lib/ai/promptLimits";

const ask = (q: string, a = "Here is what I see.", tags = ""): TopicMessage[] => [
  { role: "user", content: q },
  { role: "assistant", content: tags ? `{"tags":[${tags}]}\n\n${a}` : a },
];
const PEOPLE = ["Nora Park", "Theo Lane", "Will Ito", "A"];

test("a chat goes where its first question points", () => {
  const cases: [string, string][] = [
    ["What was the Star card trying to tell me?", "tarot"],
    ["I pulled the Ten of Swords reversed, should I worry?", "tarot"],
    ["How do I talk to my sister about the holidays?", "connections"],
    ["Why do Theo and I argue about plans?", "connections"],
    ["Why does my partner go quiet?", "connections"],
    ["What's the sky doing to me today?", "sky"],
    ["Is Mercury retrograde right now?", "sky"],
    ["What does the next full moon mean for me?", "sky"],
    ["What's my biggest blind spot?", "chart"],
    ["What should I know about myself right now?", "chart"],
    ["What patterns do I keep repeating?", "chart"],
    ["What does my moon in Scorpio mean?", "chart"],
    ["Should I take the job in Denver?", "other"],
    ["¿Qué debo hacer?", "other"],
  ];
  for (const [q, want] of cases) assert.equal(topicFromWords(ask(q), PEOPLE), want, q);
});

test("a stray mention later on does not move a chat", () => {
  const msgs = [...ask("Walk me through my three card spread"), ...ask("Could it be about my sister?")];
  assert.equal(topicFromWords(msgs, PEOPLE), "tarot");
});

test("her citing the chart in every answer does not make every chat about the chart", () => {
  const tag = '{"label":"Moon in Leo","kind":"chart"}';
  assert.equal(topicFromWords(ask("How do I talk to my mom?", "Gently.", [tag, tag, tag].join(","))), "connections");
});

test("people are found by first name, as a whole word, with its capital", () => {
  assert.equal(personIn(ask("Is Nora upset with me?"), PEOPLE), "Nora");
  assert.equal(personIn(ask("will it get easier?"), PEOPLE), null, '"will" is not Will');
  assert.equal(personIn(ask("Tell me about Theodore"), PEOPLE), null);
  assert.equal(personIn(ask("A friend asked"), PEOPLE), null, "a one letter name matches everything");
  assert.equal(personIn(ask("Hi", "Nora sounds tired."), PEOPLE), null, "only the reader's own words count");
});

test("where the reader puts a chat beats everything else", () => {
  const msgs = ask("What was the Star card trying to tell me?");
  assert.equal(folderOf(msgs, "sky"), "sky", "the title call beats the words");
  assert.equal(folderOf(msgs, "nonsense"), "tarot");
  assert.equal(folderOf(msgs, "recaps"), "tarot", "only a real recap is filed as one");
  const moved = moveTo(msgs, "connections");
  assert.equal(folderOf(moved, "sky"), "connections");
  assert.equal(msgs[0].folder, undefined, "moving must not change the original");
  assert.equal(moved[1], msgs[1], "only the first message carries the folder");
});

test("the reader's own folders", () => {
  assert.equal(ownFolder("  New   job "), "own:New job");
  assert.equal(folderLabel(ownFolder("New job")!), "New job");
  assert.equal(ownFolder("   "), null);
  assert.equal(ownFolder("tarot"), "tarot", "typing a folder that exists means that folder");
  assert.equal(asFolder("own:"), null);
  assert.equal(asFolder(`own:${"x".repeat(99)}`), null);
  assert.equal(asFolder("toString"), null);
  assert.equal(asFolder(4), null);
});

test("the title call's one line is read, and anything else is just a title", () => {
  assert.deepEqual(readTitleReply("tarot | The Star and hope"), { topic: "tarot", summary: "The Star and hope" });
  assert.deepEqual(readTitleReply('Sky | "Full moon at home."'), { topic: "sky", summary: "Full moon at home" });
  assert.deepEqual(readTitleReply("Money and the second house"), { topic: null, summary: "Money and the second house" });
  assert.deepEqual(readTitleReply("love | Two of Cups"), { topic: null, summary: "love | Two of Cups" });
  assert.deepEqual(readTitleReply(""), { topic: null, summary: "" });
  const route = readFileSync("src/app/api/dolly/summarize/route.ts", "utf8");
  assert.equal(route.match(/messages\.create\(/g)?.length, 1, "sorting must not cost a second AI call");
});

const chat = (id: string, day: string, messages: TopicMessage[]) => ({ id, day, messages });

test("a month's recap waits for its last day, and is made once", () => {
  const chats = [
    chat("d", "2026-12-20", ask("Why am I tired?")),
    chat("n", "2026-11-03", ask("What now?")),
    chat("r", "2026-12-01", [{ role: "user", content: "Look back at my November with me.", recap: "2026-11" }]),
  ];
  const [dec, nov] = recapMonths(chats, "2026-12-29");
  assert.deepEqual(dec, { month: "2026-12", chats: 1, early: true, chatId: null });
  assert.deepEqual(nov, { month: "2026-11", chats: 1, early: false, chatId: "r" });
  assert.equal(recapMonths(chats, "2026-12-31")[0].early, false);
  assert.equal(recapMonths([chat("f", "2027-02-02", ask("hi"))], "2027-02-28")[0].early, false);
  assert.deepEqual(recapMonths([], "2026-12-29"), []);
});

test("a recap never brings up a moment that needed the support card", () => {
  const notes = recapNotes("2026-12", [
    chat("a", "2026-12-02", ask("Why am I tired?")),
    chat("b", "2026-12-03", [{ role: "user", content: "SECRET hard night" }, { role: "assistant", content: "", crisis: true }]),
    chat("c", "2026-11-30", ask("November question")),
  ]);
  assert.match(notes, /Why am I tired/);
  assert.doesNotMatch(notes, /SECRET|November question/);
});

test("a busy month still fits in one message", () => {
  const many = Array.from({ length: 60 }, (_, i) => chat(`x${i}`, `2026-12-${String((i % 28) + 1).padStart(2, "0")}`, ask("word ".repeat(200), "reply ".repeat(400))));
  assert.ok(recapNotes("2026-12", many).length < PROMPT_LIMITS.message);
});

test("the page needs no new database column for any of this", () => {
  const page = readFileSync("src/app/(tabs)/dolly/page.tsx", "utf8");
  assert.match(page, /const row: PastConversation = \{ \.\.\.chat, messages: msgs, updated_at:/);
  assert.match(page, /moveTo\(convo\.messages, folder\)/);
});
