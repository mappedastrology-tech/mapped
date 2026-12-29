import { test } from "node:test";
import assert from "node:assert/strict";
import { getOnThisDay } from "../src/lib/onThisDay";
import { readSky, sunSigns } from "../src/lib/onThisDaySky";

test("a sky note reads as a sentence", () => {
  assert.equal(readSky("Sun in Capricorn, Mars in Libra").line, "Mars, the planet of drive, was in Libra.");
  assert.equal(readSky("Sun in Libra, Moon in Cancer").line, "The Moon, which stands for feelings, was in Cancer.");
});

test("every event all year has a planet, a sentence and a Sun sign, with two signs at most", () => {
  let split = 0;
  for (let i = 0; i < 366; i++) {
    const day = new Date(2028, 0, 1 + i, 12);
    const events = getOnThisDay(day);
    for (const e of events) {
      const sky = readSky(e.astroNote);
      assert.ok(sky.sun && sky.planet && sky.line, `${day.toDateString()} ${e.year}: ${e.astroNote}`);
    }
    const suns = sunSigns(events);
    assert.ok(suns.length === 1 || suns.length === 2, `${day.toDateString()}: ${suns}`);
    if (suns.length === 2) split++;
  }
  assert.ok(split > 12);
});
