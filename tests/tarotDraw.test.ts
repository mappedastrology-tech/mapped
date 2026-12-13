import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { drawReversed, spreadAvailableForDeck, yesNoVerdict, REVERSAL_RATE, YES_NO_REVERSAL_RATE } from "../src/lib/tarotDraw";
import { deckHasReversals, getOracleDeck } from "../src/lib/oracleDecks";

/** A deterministic stand-in for Math.random. */
function seq(values: number[]) { let i = 0; return () => values[i++ % values.length]; }

test("Yes/No is only offered for decks that reverse", () => {
  assert.equal(deckHasReversals("classic-tarot"), true);
  assert.equal(deckHasReversals("bird"), true);
  assert.equal(deckHasReversals("stitched-animal"), false);
  assert.equal(spreadAvailableForDeck("yes-no", deckHasReversals("stitched-animal")), false);
  assert.equal(spreadAvailableForDeck("yes-no", deckHasReversals("bird")), true);
  assert.equal(spreadAvailableForDeck("celtic-cross", false), true);
});

test("Yes/No draws are a fair coin; other spreads use the house rate", () => {
  assert.equal(YES_NO_REVERSAL_RATE, 0.5);
  assert.ok(REVERSAL_RATE < 0.5);
  // 0.4 is reversed for Yes/No (< 0.5) but upright elsewhere (>= 0.35).
  assert.equal(drawReversed("yes-no", true, seq([0.4])), true);
  assert.equal(drawReversed("three-card", true, seq([0.4])), false);
  // An upright-only deck never reverses.
  assert.equal(drawReversed("yes-no", false, seq([0])), false);
});

test("over many three-card Yes/No draws, no comes up about half the time", () => {
  let s = 12345;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  let no = 0;
  const N = 20000;
  for (let i = 0; i < N; i++) {
    const r = [0, 1, 2].map(() => drawReversed("yes-no", true, rand));
    if (yesNoVerdict(r).answer === "no") no++;
  }
  assert.ok(Math.abs(no / N - 0.5) < 0.02, `no came up ${(100 * no / N).toFixed(1)}% of the time`);
});

test("the verdict is the majority", () => {
  assert.equal(yesNoVerdict([false, false, true]).answer, "yes");
  assert.equal(yesNoVerdict([true, true, false]).answer, "no");
  assert.equal(yesNoVerdict([false]).answer, "yes");
});

test("Bird Oracle keeps its reversed meanings", () => {
  const bird = getOracleDeck("bird")!;
  assert.ok(bird.hasReversals);
  assert.ok(bird.cards.every((c) => typeof c.reversed === "string" && c.reversed.length > 20));
});

test("the 35% rate is not described as how real shuffling works", () => {
  const tarot = readFileSync("src/lib/tarot.ts", "utf8");
  const page = readFileSync("src/app/(tabs)/tarot/TarotPageContent.tsx", "utf8");
  assert.doesNotMatch(tarot, /similar to real shuffling/);
  assert.doesNotMatch(page, /Math\.random\(\) < 0\.35/);
});
