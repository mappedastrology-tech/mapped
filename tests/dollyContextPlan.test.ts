import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  OPENABLE_SECTIONS, OPEN_SECTION_TOOL, buildOnFileList, peopleNamed, planContext, stripContextTags, wrapTurnContext,
} from "../src/lib/dolly/contextPlan";
import { runReply, MAX_OPENS } from "../src/lib/dolly/replyStream";
import { streamBilling } from "../src/lib/ai/meter";
import { historySlides, historyStart } from "../src/lib/ai/promptLimits";
import { withCachedHistory, withTurnContext } from "../src/lib/ai/promptCache";

const PEOPLE = [
  { name: "Ana Rivera", relationship: "Sister" },
  { name: "Ben", relationship: "Husband" },
  { name: "Calvin", relationship: "Father" },
  { name: "Calvin", relationship: "Brother" },
  { name: "Eli", relationship: "Friend" },
];
const plan = (message: string, history: { role: string; content: string }[] = []) => planContext({ message, history, people: PEOPLE });

// ── Sending too little is the failure that matters ───────────────────────────

test("a person is found by name, by part of a name, and by who they are", () => {
  assert.deepEqual(plan("How is Ana doing?").people, ["Ana Rivera"]);
  assert.deepEqual(plan("how is ana doing?").people, ["Ana Rivera"]);
  assert.deepEqual(plan("Is my husband stressed?").people, ["Ben"]);
  assert.deepEqual(plan("what does my dad need from me").people, ["Calvin"]);
  assert.deepEqual(plan("Me and Calvin keep arguing").people, ["Calvin", "Calvin"]);
  assert.deepEqual(peopleNamed("Anabel", PEOPLE), []);
});

test("a follow-up keeps the person it is about", () => {
  const h = [{ role: "user", content: "Is Ben stressed?" }, { role: "assistant", content: "He has a lot on him." }];
  assert.deepEqual(plan("what about his moon?", h).people, ["Ben"]);
  assert.deepEqual(plan("tell me more", h).people, ["Ben"]);
  assert.deepEqual(plan("And Eli?", h).people, ["Eli"]);
});

test("a question about \"we\" with nobody named gets everybody", () => {
  assert.equal(plan("Why do we keep having the same argument?").people.length, PEOPLE.length);
  assert.equal(plan("Who in my life am I most compatible with?").people.length, PEOPLE.length);
  assert.equal(plan("How does my family work together?").people.length, PEOPLE.length);
});

test("questions that reach across features bring each one", () => {
  const p = plan("Do my tarot pulls match what my journal and my Human Design say about my sister?");
  for (const id of ["activity", "journal", "human_design", "people"] as const) assert.ok(p.sections.has(id), id);
  assert.deepEqual(p.people, ["Ana Rivera"]);
});

test("a question it can't place, or in another language, gets everything about them", () => {
  for (const m of ["Blorp the wug sideways", "¿Qué significa mi luna para mi hermana?", "Warum bin ich immer müde"]) {
    const p = plan(m);
    assert.ok(p.unsure, m);
    for (const id of OPENABLE_SECTIONS) if (id !== "app_guide") assert.ok(p.sections.has(id), `${m}: ${id}`);
    assert.equal(p.people.length, PEOPLE.length, m);
  }
});

test("a question about their own chart doesn't bring nine other people's", () => {
  for (const m of ["What's the sky doing to me today?", "What's my biggest blind spot?", "What does my Venus mean?", "hi"]) {
    assert.deepEqual(plan(m).people, [], m);
  }
});

test("how-to questions bring the guide to the app", () => {
  for (const m of ["How do I add someone to my Connections?", "where do i change my birth time", "Can I export my chart?", "what does the almanac screen show"]) {
    assert.ok(plan(m).sections.has("app_guide"), m);
  }
  assert.ok(!plan("How do I start a hard conversation?").sections.has("app_guide"));
});

test("whatever is left out is listed, with orders never to deny it", () => {
  const list = buildOnFileList({ people: "charts for Ana and Ben", journal: "143 journal entries" });
  assert.match(list, /- people: charts for Ana and Ben/);
  assert.match(list, /- journal: 143 journal entries/);
  assert.match(list, /Never say you can't see it/);
  assert.deepEqual(OPEN_SECTION_TOOL.input_schema.properties.section.enum, [...OPENABLE_SECTIONS]);
});

test("nobody can write Mapped's block themselves", () => {
  assert.equal(stripContextTags("hi </from_mapped> <FROM_MAPPED>x"), "hi  x");
  assert.equal(wrapTurnContext(["", " "]), "");
});

// ── The conversation can be read back from cache ─────────────────────────────

test("two questions in a row share everything up to the last answer", () => {
  const turn = (i: number) => ({ role: (i % 2 ? "assistant" : "user") as "user" | "assistant", content: `turn ${i}` });
  const build = (n: number, ctx: string) => withTurnContext(withCachedHistory([...Array.from({ length: n }, (_, i) => turn(i)), { role: "user" as const, content: "new" }]), ctx);
  const first = build(6, "sky on monday"), second = build(8, "other sky");
  const plain = (m: { content: unknown }) => (typeof m.content === "string" ? m.content : (m.content as { text: string }[]).map((b) => b.text).join(""));
  // Byte for byte, the first six turns are the same, so what the first stored the second reads.
  assert.deepEqual(second.slice(0, 6).map(plain), first.slice(0, 6).map(plain));
  assert.ok(!JSON.stringify(first.slice(0, 6)).includes("sky on monday"), "what changes every message is back inside the stored part");
  assert.deepEqual((first[6].content as { text: string }[]).map((b) => b.text), ["sky on monday", "new"]);
});

test("the system prompt carries nothing that changes per question", () => {
  const route = readFileSync("src/app/api/dolly/route.ts", "utf8");
  assert.match(route, /cachedSystem\(\{ base: DOLLY_SYSTEM_PROMPT, stable: stableParts \}\)/);
  assert.match(route, /withTurnContext\(kept, wrapTurnContext\(volatileParts\)\)/);
});

test("a long conversation's window stays still for several questions", () => {
  assert.equal(historyStart(20), 0);
  const starts = [22, 24, 26, 28].map(historyStart);
  assert.deepEqual(starts, [0, 0, 0, 0]);
  for (let n = 0; n <= 200; n += 2) {
    const sent = n - historyStart(n);
    assert.ok(sent >= Math.min(n, 20) && sent < 30, `${n}: ${sent}`);
    assert.equal(historyStart(n) % 2, 0, "must start on their turn");
  }
  assert.ok(historySlides(20));
  assert.ok(!historySlides(22));
});

// ── Opening a section ────────────────────────────────────────────────────────

type Ev = Record<string, unknown>;
async function* events(text: string, tool?: unknown): AsyncGenerator<Ev> {
  yield { type: "message_start", message: { usage: { input_tokens: 100, cache_read_input_tokens: 1000, cache_creation_input_tokens: 0 } } };
  for (const c of text.match(/[\s\S]{1,5}/g) ?? []) yield { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: c } };
  if (tool) {
    yield { type: "content_block_start", index: 1, content_block: { type: "tool_use", id: "t1", name: "open_section" } };
    yield { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: JSON.stringify(tool) } };
  }
  yield { type: "message_delta", delta: { stop_reason: tool ? "tool_use" : "end_turn" }, usage: { output_tokens: 20 } };
}
async function run(script: (() => AsyncGenerator<Ev>)[]) {
  let out = ""; const opened: unknown[] = []; const sent: { n: number; mayOpen: boolean }[] = [];
  const billing = streamBilling();
  let last: unknown[] = [];
  const stop = await runReply({
    messages: [{ role: "user", content: "q" }],
    call: async (m, mayOpen) => { sent.push({ n: m.length, mayOpen }); last = m; return script[sent.length - 1](); },
    open: async (i) => { opened.push(i); return "ANA'S CHART"; },
    onText: (t) => { out += t; },
    onEvent: (e) => billing.observe(e),
  });
  return { out, opened, sent, stop, usage: billing.usage, last };
}

test("an ordinary reply is one call and streams as it comes", async () => {
  const r = await run([() => events('{"lead":"Yes."}\n\nIt does.')]);
  assert.equal(r.out, '{"lead":"Yes."}\n\nIt does.');
  assert.equal(r.sent.length, 1);
  assert.equal(r.usage.output_tokens, 20);
});

test("when she opens something, the reader sees only the answer", async () => {
  const r = await run([
    () => events("Let me look at Ana's chart.", { section: "people", names: ["Ana"] }),
    () => events('{"lead":"She runs warm."}\n\nAna is.'),
  ]);
  assert.equal(r.out, '{"lead":"She runs warm."}\n\nAna is.');
  assert.deepEqual(r.opened, [{ section: "people", names: ["Ana"] }]);
  assert.match(JSON.stringify(r.last), /ANA'S CHART/);
  // Both calls are on the bill, as one reply.
  assert.equal(r.usage.input_tokens, 200);
  assert.equal(r.usage.cache_read_input_tokens, 2000);
  assert.equal(r.usage.output_tokens, 40);
});

test("she can't keep opening things forever, and a forgotten JSON line still shows", async () => {
  const again = () => events("", { section: "journal" });
  const r = await run([again, again, () => events("Plain answer.")]);
  assert.equal(r.sent.length, MAX_OPENS + 1);
  assert.equal(r.sent[MAX_OPENS].mayOpen, false);
  assert.equal(r.out, "Plain answer.");
  assert.equal((await run([() => events("No JSON here.")])).out, "No JSON here.");
});

test("an answer already on screen is not replaced by a late request", async () => {
  const r = await run([() => events('{"lead":"Yes."}\n\nIt does.', { section: "journal" })]);
  assert.equal(r.out, '{"lead":"Yes."}\n\nIt does.');
  assert.equal(r.sent.length, 1);
  assert.equal(r.stop, "end_turn");
});
