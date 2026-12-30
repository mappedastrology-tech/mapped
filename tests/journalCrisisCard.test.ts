import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The journal's support card must be on screen the moment a crisis entry is
 * saved or burnt. It used to live inside the writing view, so Save (which
 * moves to the home view) hid it until the next new entry, and the burn
 * screen (z-[80]) covered it (z-50).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const journal = read("src/app/(tabs)/journal/JournalClient.tsx");
const dialog = read("src/components/journal/JournalCrisisDialog.tsx");

test("the support card is drawn above every journal view, not inside one", () => {
  // Every view is rendered through renderView(), and the card sits beside it.
  assert.match(journal, /\{renderView\(\)\}\s*\{crisisDialog\}/);
  // It is not drawn inside the writing view any more.
  const compose = journal.slice(journal.indexOf("// ─── Compose View"), journal.indexOf('if (view === "entry"'));
  assert.doesNotMatch(compose, /showCrisisModal &&|<JournalCrisisDialog|<CrisisCard/);
});

test("Save still saves a crisis entry and shows the card", () => {
  const save = journal.slice(journal.indexOf("async function saveEntry()"), journal.indexOf("function resetBurn()"));
  assert.match(save, /const crisis = detectCrisisContent\(composeText\);\s*if \(crisis\) setShowCrisisModal\(true\);/);
  // Nothing about what is stored changes: a kept entry is still added.
  assert.match(save, /if \(!isBurn\) \{\s*(\/\/[^\n]*\s*)*if \(!addEntry\(entry\)\)/);
});

test("Burn waits for the card to be closed before the ceremony starts", () => {
  const save = journal.slice(journal.indexOf("async function saveEntry()"), journal.indexOf("function resetBurn()"));
  assert.match(save, /if \(crisis\) burnAfterCrisisRef\.current = true;\s*else setBurnStage\("burning"\);/);
  assert.match(journal, /const closeCrisis = \(\) => \{[\s\S]{0,200}if \(burnAfterCrisisRef\.current\) \{[\s\S]{0,80}setBurnStage\("burning"\);/);
  // And the card would sit above the burn screens in any case.
  assert.match(dialog, /z-\[90\]/);
  assert.match(journal, /z-\[80\]/);
});

test("editing an entry runs the same check", () => {
  const edit = journal.slice(journal.indexOf("function handleSaveEdit()"), journal.indexOf("function handleSaveEdit()") + 400);
  assert.match(edit, /detectCrisisContent\(editText\)[\s\S]{0,40}setShowCrisisModal\(true\)/);
});

test("the card takes focus, keeps Tab inside, and closes with Escape or its buttons", () => {
  assert.match(dialog, /role="dialog"/);
  assert.match(dialog, /aria-modal="true"/);
  assert.match(dialog, /firstButtonRef\.current\?\.focus\(\)/);
  assert.match(dialog, /e\.key === "Escape"/);
  assert.match(dialog, /e\.key !== "Tab"/);
  assert.match(dialog, /type="button"\s*onClick=\{onClose\}/);
  // Focus goes back where it was.
  assert.match(dialog, /before\.focus\(\)/);
});
