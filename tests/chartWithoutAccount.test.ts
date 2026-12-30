/**
 * Someone with no account makes a chart. They should see it.
 *
 * The birth form sent everyone to /home, which needs an account, so signed-out
 * people were passed on to /welcome with their chart made and never shown.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the birth form shows signed-out people their chart", () => {
  const src = read("src/app/chart/new/page.tsx");
  const end = src.slice(src.indexOf("// No save — just store in sessionStorage"));
  assert.match(end, /router\.push\("\/chart\/result"\)/);
  // Someone signed in never gets that far: their chart is saved first.
  assert.ok(src.indexOf("saveChartIfNone(current.user.id") < src.indexOf("// No save — just store in sessionStorage"));
  const waiting = src.slice(src.indexOf("// Email confirmation required"), src.indexOf("if (userId) {"));
  assert.match(waiting, /router\.push\("\/chart\/result"\)/, "an unconfirmed account still goes to a page it can't open");
});

test("the save form sits in the page and leaves focus alone", () => {
  const src = read("src/components/AuthModal.tsx");
  assert.doesNotMatch(src, /\.focus\(\)/, "taking focus scrolls the page past the chart");
  assert.doesNotMatch(src, /aria-modal|role="dialog"/, "it is not a popup");
  assert.doesNotMatch(src, /addEventListener\(["']keydown/, "Tab has to be able to leave the form");
});

test("a saved chart has a way on", () => {
  const src = read("src/app/chart/result/page.tsx");
  const saved = src.slice(src.indexOf("// Success state"), src.indexOf("// Already logged in"));
  assert.match(saved, /href="\/home"/);
});
