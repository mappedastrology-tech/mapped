import test from "node:test";
import assert from "node:assert/strict";
import { SPREADS } from "../src/lib/tarot";
import { layoutSpread, rectsOverlap, hasCustomLayout } from "../src/lib/spreadLayout";

/**
 * Spreads at phone width: every card and label visible and tappable.
 *
 * QA at 390px found the Celtic Cross's right column overlapping itself with
 * labels printed over cards, The Cross's "What Crosses You" covering "The
 * Heart", and the Horseshoe's top labels running together. The only overlap
 * allowed is the Celtic Cross's Challenge, laid sideways across the Present
 * card on purpose — and even then most of the Present card must stay clear.
 */

// 390px phone, minus the page's 20px side padding.
const WIDTHS = [350, 320, 472];

for (const spread of SPREADS) {
  for (const width of WIDTHS) {
    test(`${spread.name} at ${width}px: no collisions, all inside the board`, () => {
      const l = layoutSpread(spread.id, spread.cardCount, width);
      assert.equal(l.cards.length, spread.cardCount);
      assert.ok(hasCustomLayout(spread.id), `${spread.id} has no phone layout`);

      for (const c of l.cards) {
        for (const r of [c.rect, c.label]) {
          assert.ok(r.x >= -0.5 && r.x + r.w <= width + 0.5, `${spread.positions[c.index].name} runs off the side`);
          assert.ok(r.y >= 0 && r.y + r.h <= l.height + 0.5, `${spread.positions[c.index].name} runs off the bottom`);
        }
      }

      for (let i = 0; i < l.cards.length; i++) {
        for (let j = i + 1; j < l.cards.length; j++) {
          const a = l.cards[i];
          const b = l.cards[j];
          const crossingPair = a.crosses === b.index || b.crosses === a.index;
          const na = spread.positions[a.index].name;
          const nb = spread.positions[b.index].name;
          if (!crossingPair) assert.ok(!rectsOverlap(a.rect, b.rect), `${na} overlaps ${nb}`);
          assert.ok(!rectsOverlap(a.label, b.label), `labels ${na} / ${nb} collide`);
          assert.ok(!rectsOverlap(a.label, b.rect), `label ${na} sits on card ${nb}`);
          assert.ok(!rectsOverlap(b.label, a.rect), `label ${nb} sits on card ${na}`);
        }
      }

      // Cards big enough to tap.
      assert.ok(l.cardW >= 44, `cards are only ${l.cardW}px wide`);
    });
  }
}

test("Celtic Cross: the Challenge crosses the Present card sideways and leaves its top clear", () => {
  const spread = SPREADS.find((s) => s.id === "celtic-cross")!;
  const l = layoutSpread(spread.id, spread.cardCount, 350);
  const present = l.cards[spread.positions.findIndex((p) => p.name === "The Present")];
  const challenge = l.cards[spread.positions.findIndex((p) => p.name === "The Challenge")];
  assert.equal(challenge.rotated, true);
  assert.equal(challenge.crosses, present.index);
  assert.ok(challenge.rect.w > challenge.rect.h, "the Challenge is not sideways");
  assert.ok(rectsOverlap(challenge.rect, present.rect), "the Challenge does not cross the Present");
  const clearTop = challenge.rect.y - present.rect.y;
  assert.ok(clearTop >= 36, `only ${clearTop}px of the Present card is clear to tap`);
});

test("The Cross: The Heart is not covered", () => {
  const spread = SPREADS.find((s) => s.id === "five-card-cross")!;
  const l = layoutSpread(spread.id, spread.cardCount, 350);
  const heart = l.cards[0];
  for (const c of l.cards.slice(1)) assert.ok(!rectsOverlap(c.rect, heart.rect));
});
