import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Tapping a star on the Connections tree opens that person's page.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const tree = () => strip(read("src/app/(tabs)/maps/ConnectionsTree.tsx"));
const page = () => strip(read("src/app/(tabs)/maps/page.tsx"));

test("one tap on a person's star opens their page, by id", () => {
  const src = tree();
  assert.match(src, /onClick=\{\(\) => onSelectPerson\(n\.id\)\}/);
  assert.doesNotMatch(src, /More about this connection/, "a person's star needs a second tap again");
  assert.match(page(), /onSelectPerson=\{openPerson\}/);
  assert.match(page(), /const openPerson = \(id: string\) => \{ setSelectedId\(id\)/);
});

test("You lead the tree, one tap from your transits, your year and your places", () => {
  const src = tree();
  assert.match(src, /onClick=\{you\.hasChart \? onSelectSelf : onEditChart\}/);
  assert.match(src, /onClick=\{onSelectSelf\}[^\n]*>Your transits</);
  assert.match(src, /onClick=\{onOpenYear\}[^\n]*>Year</);
  assert.match(src, /onClick=\{onOpenPlaces\}[^\n]*>Places</);
  assert.ok(src.indexOf("ref={headRef}") < src.indexOf("{layout && ("), "a keyboard should reach You before anyone else");
});

test("the star's name and meaning moved to the person's page", () => {
  assert.match(read("src/app/(tabs)/maps/person/OverviewTab.tsx"), /SIGN_STARS\[p\.sun\]/);
  const lines = [...read("src/app/(tabs)/maps/ConnectionsTree.tsx").matchAll(/star: "[^"]+", line: "([^"]+)"/g)].map((m) => m[1]);
  assert.equal(lines.length, 12);
  for (const l of lines) assert.match(l, /^The .+\.$/);
});

test("a touch never lights a star up on the way past", () => {
  assert.match(tree(), /if \(e\.pointerType === "mouse"\) setLit\(n\.id\)/);
});
