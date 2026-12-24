/**
 * Nothing someone writes in the journal disappears without a word.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/** A device's storage, with a limit like a real one. */
const box = { data: new Map<string, string>(), room: Infinity };
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => box.data.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (v.length > box.room) throw new DOMException("full", "QuotaExceededError");
    box.data.set(k, v);
  },
  removeItem: (k: string) => { box.data.delete(k); },
};
const reset = () => { box.data.clear(); box.room = Infinity; };

const src = readFileSync(new URL("../src/app/(tabs)/journal/JournalClient.tsx", import.meta.url), "utf8");
const load = () => import("../src/lib/journal");
const entry = (id: string, text: string, image?: string) => ({
  id, user_id: "local", date: "2026-12-24", text, content: text, prompt_id: null, prompt_text: null, image,
  is_burn: false, is_voice: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
// eslint-disable-next-line @typescript-eslint/no-explicit-any
}) as any;

test("a draft comes back as it was left", async () => {
  reset();
  const j = await load();
  j.writeDraft({ text: "Half a thought", title: "Tonight", moods: ["Calm"], prompt: { id: "p1", text: "What stayed?" }, hadPhoto: true });
  assert.deepEqual(j.readDraft(), { text: "Half a thought", title: "Tonight", moods: ["Calm"], prompt: { id: "p1", text: "What stayed?" }, hadPhoto: true });
  j.clearDraft();
  assert.equal(j.readDraft(), null);
});

test("an empty or damaged draft is ignored", async () => {
  reset();
  const j = await load();
  j.writeDraft({ text: "   ", title: "", moods: [], prompt: null, hadPhoto: false });
  assert.equal(j.readDraft(), null);
  box.data.set("mapped:journal-draft", "{not json");
  assert.equal(j.readDraft(), null);
});

test("the draft belongs to the account and goes on sign-out", async () => {
  const { personalKeys } = await import("../src/lib/accountIsolation");
  assert.deepEqual(personalKeys(["mapped:journal-draft"]), ["mapped:journal-draft"]);
});

test("a full device says so, and the older entries are untouched", async () => {
  reset();
  const j = await load();
  assert.equal(j.addEntry(entry("a", "First")), true);
  box.room = 2000;
  assert.equal(j.addEntry(entry("b", "Second", "x".repeat(5000))), false);
  assert.deepEqual(j.getLocalEntries().map((e) => e.id), ["a"]);
  assert.equal(j.updateEntry("a", "y".repeat(5000)), false);
  assert.equal(j.getLocalEntries()[0].text, "First");
  assert.equal(j.updateEntry("a", "Changed"), true);
  j.writeDraft({ text: "z".repeat(5000), title: "", moods: [], prompt: null, hadPhoto: false }); // must not throw
});

test("a failed save keeps the page open with the writing on it", () => {
  const save = src.slice(src.indexOf("async function saveEntry()"), src.indexOf("function resetBurn()"));
  const fail = save.indexOf("if (!addEntry(entry))");
  assert.ok(fail > 0);
  assert.ok(save.indexOf("setSaveError(", fail) < save.indexOf("return;", fail));
  assert.ok(save.indexOf("return;", fail) < save.indexOf("clearDraft()"), "the draft goes before the entry is safe");
});

test("Burn mode never leaves a draft behind", () => {
  const keep = src.slice(src.indexOf("// Keep what they're writing"), src.indexOf("// Every way into the writing screen"));
  assert.ok(keep.indexOf("if (isBurn) { clearDraft(); return; }") > 0);
  assert.ok(keep.indexOf("if (isBurn)") < keep.indexOf("writeDraft("));
});

test("throwing away a draft takes two taps", () => {
  assert.match(src, /draftBack\.confirming \? startFresh\(\) : setDraftBack/);
});
