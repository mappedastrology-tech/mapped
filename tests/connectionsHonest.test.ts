/**
 * Connections: nothing is invented for someone with no birth time, and
 * nothing looks saved, changed or removed unless it was.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/app/(tabs)/maps/page.tsx", import.meta.url), "utf8");
const between = (a: string, b: string) => {
  const i = src.indexOf(a);
  const j = src.indexOf(b, i);
  assert.ok(i > 0 && j > i, `can't find ${a}`);
  return src.slice(i, j);
};
const add = between("const handleAddPerson = ", "// ─── Remove a connection ───");
const remove = between("const handleRemoveConnection = ", "// ─── Edit person ───");
const edit = between("const handleEditPerson = ", "// ─── Recalc synastry ───");

test("adding and editing say when the birth time is unknown", () => {
  for (const [name, part] of [["add", add], ["edit", edit]]) {
    const call = part.slice(part.indexOf('fetch("/api/chart/calculate"'), part.indexOf('fetch("/api/synastry"'));
    assert.match(call, /unknownTime: formUnknownTime \|\| !formBirthTime/, `${name} asks for a noon rising sign`);
  }
});

test("people already on the map lose the invented rising sign too", () => {
  const load = between("const recalculated = zoned.map(", "setConnections(recalculated)");
  assert.doesNotMatch(load, /!conn\.birth_time \|\| conn\.latitude/, "people with no birth time are skipped");
  assert.match(load, /unknownTime: timeMissing\(conn\)/);
});

test("the new partner is saved before the old one is removed", () => {
  assert.ok(add.indexOf(".insert(") > 0 && add.indexOf(".insert(") < add.indexOf(".delete("));
  assert.ok(add.indexOf("throw new Error(notSaved") < add.indexOf(".delete("), "a failed save still removes the old partner");
  assert.match(src, /This replaces \$\{currentPartner\.name\}/);
});

test("changing partner doesn't count the one being replaced", () => {
  assert.match(add, /addingPartner \? connections\.filter\(\(c\) => c\.category !== "partner"\) : connections/);
  assert.match(add, /staying\.length >= limits\.synastryPartners/);
});

test("a refused save, edit or removal is said, and the screen stays as it was", () => {
  for (const part of [add, edit]) {
    const fail = part.indexOf("throw new Error(notSaved");
    assert.ok(fail > 0 && fail < part.indexOf("setConnections(updated)"));
  }
  const stop = remove.indexOf("return;");
  assert.ok(remove.indexOf("setRemoveError({") > 0 && stop > 0 && stop < remove.indexOf("setConnections(updated)"));
  assert.match(src, /removeError=\{removeError\?\.id === selected\.id/);
});

test("a city that was typed but never picked can't keep the old place", () => {
  assert.match(src, /if \(val !== pickedCity\.current\) \{ setFormLat\(null\); setFormLng\(null\); \}/);
  assert.equal(src.match(/onChange=\{changeFormCity\}/g)?.length, 2);
  assert.equal(src.match(/pickedCity\.current = loc\.display_name/g)?.length, 2);
});
