/** The eight shorter topics, Crystals to Runes: something to play in nearly every lesson, with art that exists. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { getCourse, getLesson, courseLessons } from "../src/lib/learn/registry";
import { fillsCard } from "../src/lib/learn/cardArt";

const COURSES = ["crystals", "chakras", "herbalism", "essential-oils", "almanac", "meditation", "dreams", "runes"].map((d) => getCourse(`${d}-foundations`)!);
const GAMES = ["flip", "sort", "match", "explore"];

test("nearly every lesson has something to play, and it comes after the teaching", () => {
  for (const c of COURSES) {
    const without = courseLessons(c).filter((l) => !l.blocks.some((b) => GAMES.includes(b.kind)));
    assert.ok(without.length <= 2, `${c.id}: nothing to play in ${without.map((l) => l.id).join(", ")}`);
    for (const l of courseLessons(c)) {
      // A flip teaches, so it can open a lesson. A sort or a match tests, so it can't.
      assert.ok(!["sort", "match"].includes(l.blocks[0].kind), `${c.id} ${l.id} opens with a test`);
    }
  }
});

test("a game never has two right places for one thing, and every picture exists", () => {
  const pics: string[] = [];
  for (const c of COURSES) for (const l of courseLessons(c)) for (const b of l.blocks) {
    const where = `${c.id} ${l.id}`;
    if (b.kind === "sort") {
      const items = b.groups.flatMap((g) => g.items);
      assert.equal(new Set(items).size, items.length, where);
      assert.ok(b.groups.every((g) => g.img) || b.groups.every((g) => !g.img), `${where}: pictures on all the groups or none`);
      pics.push(...b.groups.flatMap((g) => g.img ?? []));
    } else if (b.kind === "match") {
      assert.equal(new Set(b.pairs.map((p) => p.cue)).size, b.pairs.length, where);
      assert.equal(new Set(b.pairs.map((p) => p.match)).size, b.pairs.length, where);
      pics.push(...b.pairs.flatMap((p) => p.img ?? []));
    } else if (b.kind === "flip") pics.push(...b.cards.map((x) => x.img));
    else if (b.kind === "explore") pics.push(...b.items.flatMap((x) => x.img ?? []));
  }
  for (const c of COURSES) pics.push(...c.finalTest!.flatMap((q) => q.cards?.map((x) => x.img) ?? []));
  assert.ok(pics.length > 30);
  for (const p of pics) assert.ok(existsSync(`public${p}`), p);
});

test("the art is shown whole, and tarot cards still fill their frame", () => {
  assert.equal(fillsCard("/images/tarot/major-0.webp"), true);
  assert.equal(fillsCard("/images/learn/zodiac-leo.webp"), true);
  assert.equal(fillsCard("/images/learn/chakra-root.webp"), false);
});

test("the games agree with the safety notes", () => {
  const sortOf = (course: string, lesson: string) => {
    const b = getLesson(getCourse(`${course}-foundations`)!, lesson)!.blocks.find((x) => x.kind === "sort");
    assert.ok(b?.kind === "sort");
    return new Map(b.groups.flatMap((g) => g.items.map((i) => [i, g.name] as const)));
  };
  for (const s of ["Cinnabar", "Galena", "Malachite", "Pyrite"]) assert.match(sortOf("crystals", "l10-toxic-crystals").get(s)!, /dry/);
  assert.match(sortOf("herbalism", "l8-pregnancy").get("Pennyroyal")!, /away/);
  assert.match(sortOf("herbalism", "l9-clinician").get("Chest pain")!, /help now/);
  assert.match(sortOf("essential-oils", "l8-pets").get("Tea tree on an itchy spot")!, /Not safe/);
  assert.match(sortOf("essential-oils", "l6-phototoxicity").get("Pressed bergamot")!, /covered/);
  assert.match(sortOf("almanac", "l2-eclipses").get("You need eclipse glasses")!, /Sun/);
  for (const s of ["In the pool", "In the bath", "Behind the wheel"]) assert.match(sortOf("meditation", "l11-safety-habit").get(s)!, /Never/);
  for (const s of ["You're pregnant", "You have epilepsy"]) assert.match(sortOf("meditation", "l11-safety-habit").get(s)!, /doctor/);
  assert.match(sortOf("meditation", "l15-when-hard").get("Panic that keeps coming back")!, /help/);
  assert.match(sortOf("dreams", "l9-lucid").get("Practicing when life feels unreal")!, /Leave/);
});

test("each rune and each moon is the picture it says it is", () => {
  let checked = 0;
  for (const l of courseLessons(getCourse("runes-foundations")!)) for (const b of l.blocks) {
    const shown = b.kind === "explore" ? b.items.map((x) => [x.name, x.img] as const) : b.kind === "match" ? b.pairs.map((x) => [x.cue, x.img] as const) : [];
    for (const [name, img] of shown) if (img) { assert.equal(img, `/images/learn/rune-${name.toLowerCase()}.webp`); checked++; }
  }
  for (const l of courseLessons(getCourse("almanac-foundations")!)) for (const b of l.blocks) {
    const shown = b.kind === "explore" ? b.items.map((x) => [x.name, x.img] as const) : b.kind === "match" ? b.pairs.map((x) => [x.cue, x.img] as const) : [];
    for (const [name, img] of shown) if (img?.startsWith("/moons/")) {
      assert.equal(img, `/moons/${name.toLowerCase().replace("last quarter", "third-quarter").replace(" ", "-")}.webp`); checked++;
    }
  }
  assert.ok(checked >= 48, String(checked));
});
