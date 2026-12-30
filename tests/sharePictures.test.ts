import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import sharp from "sharp";
import { STARTER_TERMS, termSlug } from "@/lib/blog/explainers";
import { GLOSSARY_GROUPS } from "@/lib/blog/paper";
import { drawShare, splitTitle } from "@/lib/share/draw";
import { SHARE_PAGES } from "@/lib/share/pages";
import { allPlates, holidayPlate, lessonPlate, plateFile, weekPlate, wordPlate } from "@/lib/share/plates";
import { SHARE_IMAGE, shareAs } from "@/lib/shareImage";

const words = [
  ...STARTER_TERMS.map((t) => ({ slug: termSlug(t.term), term: t.term, category: t.category as string })),
  ...GLOSSARY_GROUPS.flatMap((g) => g.slugs).map((slug) => ({ slug, term: slug.replace(/-/g, " "), category: "basics" })),
];

test("every page that can be shared has its picture drawn", () => {
  const have = new Set(readdirSync("assets/share/plates"));
  for (const p of [...allPlates(words), ...Object.values(SHARE_PAGES).map((s) => s.plate)]) assert.ok(have.has(plateFile(p)), plateFile(p));
  assert.ok(existsSync(`public${SHARE_IMAGE.url}`));
});

test("the night sky is for planets, the Moon and the week, and paper is for the rest", () => {
  const word = (slug: string) => wordPlate(words.find((w) => w.slug === slug)!).style;
  for (const s of ["full-moon", "mercury-retrograde", "venus-sign", "transits"]) assert.equal(word(s), "sky", s);
  for (const s of ["rising-sign", "houses", "synastry", "chinese-zodiac"]) assert.equal(word(s), "paper", s);
  assert.equal(lessonPlate("Marriage").style, "paper");
  assert.equal(plateFile(holidayPlate("yule-2026")), "paper-almanac-yule.jpg");
  assert.equal(plateFile(weekPlate("/moons/full-moon.webp")), "sky-full-moon.jpg");
  assert.equal(plateFile(weekPlate("https://example.com/x.png")), "sky-saturn.jpg");
});

test("the subject of a title is set in italics, whole word and all", () => {
  assert.deepEqual(splitTitle("What in your birth chart shows marriage?", "Marriage"), ["What in your birth chart shows ", "marriage?", ""]);
  assert.deepEqual(splitTitle("What do eclipses mean in astrology?", "Eclipse"), ["What do ", "eclipses", " mean in astrology?"]);
  assert.deepEqual(splitTitle("What are cardinal, fixed and mutable signs?", "Modalities"), ["What are cardinal, fixed and mutable ", "signs?", ""]);
  assert.deepEqual(splitTitle("What is a transit in astrology?", "Transits"), ["What is a ", "transit", " in astrology?"]);
  assert.deepEqual(splitTitle("Yule"), ["", "Yule", ""]);
});

test("a picture is the size apps expect and light enough to send, however long the title", async () => {
  for (const title of ["Trine", "Salt & <light>: a week", "Yule 2026: what the winter solstice means, and three simple rituals", "word ".repeat(60)]) {
    const picture = await drawShare(holidayPlate("yule-2026"), title, "Yule");
    const { width, height, format } = await sharp(picture).metadata();
    assert.deepEqual([width, height, format], [1200, 630, "jpeg"]);
    assert.ok(picture.length < 300_000, `${title}: ${picture.length}`);
  }
});

test("a shared page carries its own title everywhere, and a new picture after an edit", () => {
  const a = shareAs("word", "trine", "What is a trine?", "…", "2026-12-29T00:00:00Z"), b = shareAs("word", "trine", "What is a trine?", "…", "2026-12-30T00:00:00Z");
  assert.equal(a.openGraph?.title, "What is a trine?");
  assert.equal(a.twitter?.title, "What is a trine?");
  assert.notDeepEqual(a.openGraph?.images, b.openGraph?.images);
});
