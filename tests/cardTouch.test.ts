/**
 * Holding or swiping a card on an iPhone used to select it and tint it.
 * Safari ignores user-select without -webkit-, and React adds no prefix to an
 * inline style, so the rule has to live in the stylesheet.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (p: string) => readFileSync(p, "utf8");

test("the card rule says it the way iPhones read it", () => {
  const rule = read("src/app/globals.css").match(/\.card-touch,\s*\.card-touch \* \{([^}]+)\}/)?.[1] ?? "";
  for (const line of ["-webkit-user-select: none", "user-select: none", "-webkit-touch-callout: none", "-webkit-tap-highlight-color: transparent"]) {
    assert.ok(rule.includes(line), line);
  }
  assert.doesNotMatch(rule, /outline/, "the keyboard's focus outline stays");
});

test("every place you draw a card uses it", () => {
  const uses = (p: string) => read(p).split("card-touch").length - 1;
  assert.equal(uses("src/app/(tabs)/tarot/TarotPageContent.tsx"), 7);
  assert.equal(uses("src/app/(tabs)/home/page.tsx"), 2);
  assert.equal(uses("src/app/tarot-pull/page.tsx"), 1);
  assert.equal(uses("src/components/home/HomeDemos.tsx"), 1);
  assert.equal(uses("src/components/web/WebTarot.tsx"), 2);
});

test("no inline userSelect without its iPhone spelling", () => {
  for (const entry of readdirSync("src", { recursive: true, encoding: "utf8" })) {
    if (!entry.endsWith(".tsx")) continue;
    for (const line of read(`src/${entry}`).split("\n")) {
      if (/\buserSelect:/.test(line)) assert.match(line, /WebkitUserSelect:/, entry);
    }
  }
});

test("the menu can't be highlighted either, and the page goes still while you draw", () => {
  for (const f of ["TopBar", "BottomNav", "SideNav"]) assert.match(read(`src/components/${f}.tsx`), /card-touch/, f);
  const css = read("src/app/globals.css");
  const still = css.match(/html\.hold-still,\s*html\.hold-still \* \{([^}]+)\}/)?.[1] ?? "";
  assert.ok(still.includes("-webkit-user-select: none") && still.includes("-webkit-touch-callout: none"));
  // Safari won't let you type in a box that can't be selected.
  assert.match(css, /html\.hold-still input,\s*html\.hold-still textarea,[^{]*\{\s*-webkit-user-select: text/);
  assert.match(read("src/app/(tabs)/tarot/TarotPageContent.tsx"), /useHoldStill\(\s*view === "picking" \|\| view === "freestyle-fan"/);
  assert.match(read("src/app/tarot-pull/page.tsx"), /useHoldStill\(picked === null\)/);
  assert.match(read("src/app/layout.tsx"), /<HoldGuard \/>/);
});
