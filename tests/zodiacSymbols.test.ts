import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// Ten of these drawings were once saved under each other's names, so charts showed
// Capricorn's symbol on Gemini. Each one was checked by eye against its sign; if a
// drawing is ever replaced, look at it before updating its line here.
const CHECKED: Record<string, string> = {
  aries: "f4532cfcb06b",
  taurus: "0394736b6ef3",
  gemini: "a27e3166f262",
  cancer: "2bcd5ea3d7be",
  leo: "57e09e32e6bd",
  virgo: "72360e6399e4",
  libra: "9c058196114c",
  scorpio: "89d99a68e5cd",
  sagittarius: "1452d0a82634",
  capricorn: "5dda66d51fad",
  aquarius: "2dbc8b41c876",
  pisces: "d74cfc5af2c8",
};

test("each zodiac symbol file holds its own sign's symbol", () => {
  for (const [sign, hash] of Object.entries(CHECKED)) {
    const svg = readFileSync(`public/signs/${sign}.svg`);
    assert.equal(createHash("sha256").update(svg).digest("hex").slice(0, 12), hash, sign);
  }
});

test("the chart wheel asks for each sign's own file", () => {
  const src = readFileSync("src/components/ChartWheel.tsx", "utf8");
  for (const sign of Object.keys(CHECKED)) {
    const short = sign[0].toUpperCase() + sign.slice(1, 3);
    assert.ok(src.includes(`${short}: "/signs/${sign}.svg"`), sign);
  }
});
