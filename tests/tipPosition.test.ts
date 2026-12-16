import test from "node:test";
import assert from "node:assert/strict";
import { placeTip } from "../src/lib/tipPosition";

const PHONE = { width: 390, height: 844 };
const TAB_BAR = 88;

test("a tip near the bottom flips above its button and stays clear of the tab bar", () => {
  const anchor = { top: 720, bottom: 736, left: 300, width: 16 };
  const p = placeTip(anchor, 140, PHONE, { bottomInset: TAB_BAR });
  assert.equal(p.above, true);
  assert.ok(p.top + 140 <= anchor.top, "tip covers its own button");
  assert.ok(p.top + 140 <= PHONE.height - TAB_BAR, "tip runs under the tab bar");
});

test("a tip with room below sits below", () => {
  const p = placeTip({ top: 100, bottom: 116, left: 40, width: 16 }, 140, PHONE, { bottomInset: TAB_BAR });
  assert.equal(p.above, false);
  assert.equal(p.top, 122);
});

test("tips stay inside a 390px screen horizontally", () => {
  for (const left of [0, 4, 180, 370, 386]) {
    const p = placeTip({ top: 300, bottom: 316, left, width: 16 }, 100, PHONE);
    assert.ok(p.left >= 8 && p.left + p.width <= PHONE.width - 8, `left ${left} → ${p.left}`);
  }
  const narrow = placeTip({ top: 300, bottom: 316, left: 10, width: 16 }, 100, { width: 280, height: 600 });
  assert.equal(narrow.width, 264);
});

test("a very tall tip is clamped on screen rather than pushed off it", () => {
  const p = placeTip({ top: 400, bottom: 416, left: 100, width: 16 }, 900, PHONE, { bottomInset: TAB_BAR });
  assert.ok(p.top >= 8);
});
