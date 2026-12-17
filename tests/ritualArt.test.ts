import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { RITUAL_ART_IDS, RITUAL_ART_BORROWED, ritualArtSrc } from "../src/lib/ritualArt";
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

test("borrowed pictures point at real files and real rituals", () => {
  const ids = new Set(ALL_RITUALS.map((r) => r.id));
  for (const [id, src] of Object.entries(RITUAL_ART_BORROWED)) {
    assert.ok(ids.has(id), `${id} is not a ritual in the catalog`);
    assert.ok(existsSync(`public${src}`), `missing public${src}`);
    assert.equal(ritualArtSrc(id), src);
  }
});
