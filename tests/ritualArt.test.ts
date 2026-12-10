import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { RITUAL_ART_IDS, ritualArtSrc } from "../src/lib/ritualArt";
import { ALL_RITUALS } from "../src/lib/ritualCatalog";

test("every ritual picture has a file and a matching ritual", () => {
  const ids = new Set(ALL_RITUALS.map((r) => r.id));
  for (const id of RITUAL_ART_IDS) {
    assert.ok(ids.has(id), `${id} is not a ritual in the catalog`);
    assert.ok(existsSync(`public/rituals/${id}.webp`), `missing public/rituals/${id}.webp`);
  }
});

test("rituals without a picture fall back to their icon", () => {
  assert.equal(ritualArtSrc("tier1-bay-leaf-wish"), "/rituals/tier1-bay-leaf-wish.webp");
  assert.equal(ritualArtSrc("not-a-ritual"), null);
  assert.equal(ritualArtSrc(undefined), null);
});
