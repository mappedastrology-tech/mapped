import test from "node:test";
import assert from "node:assert/strict";
import { sunSignRange } from "../src/lib/astro/moonRange";

const LONDON = { latitude: 51.5074, longitude: -0.1278 };

test("the Sun's sign is only certain when it stayed put all day", () => {
  // The 1990 equinox was at 21:19 UT on March 20.
  assert.deepEqual(sunSignRange({ birthDate: "1990-03-20", ...LONDON }), { start: "Pis", end: "Ari", changesSign: true });
  assert.deepEqual(sunSignRange({ birthDate: "1990-03-19", ...LONDON }), { start: "Pis", end: "Pis", changesSign: false });
  assert.deepEqual(sunSignRange({ birthDate: "1990-03-21", ...LONDON }), { start: "Ari", end: "Ari", changesSign: false });
});

test("the day is the birthplace's own", () => {
  // Already March 21 in Sydney when it happened.
  assert.equal(sunSignRange({ birthDate: "1990-03-20", latitude: -33.87, longitude: 151.21 })?.changesSign, false);
  assert.equal(sunSignRange({ birthDate: "1990-03-21", latitude: -33.87, longitude: 151.21 })?.changesSign, true);
});
