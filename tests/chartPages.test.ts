/**
 * What all of the chart pages share: every one is listed everywhere it has to
 * be, answers its questions in full, and keeps to the wording rules.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { FREE_CHARTS } from "../src/components/calculators/MoreCharts";
import { CALCULATOR_ADDRESSES, calculatorAddressFor } from "../src/lib/calculators/shortAddresses";
import { SHARE_PAGES } from "../src/lib/share/pages";
import { sitePageFor } from "../src/lib/siteUrl";
import { isPublicPath } from "../src/lib/tracking";
import { STARTER_TERMS, termSlug } from "../src/lib/blog/explainers";
import { GLOSSARY_GROUPS } from "../src/lib/blog/paper";

const read = (p: string) => readFileSync(p, "utf8");
const NEW: Record<string, [parts: string, copy: string]> = {
  "/chinese-zodiac": ["ChineseZodiac", "chineseZodiacCopy"], "/compatibility-chart": ["Compatibility", "compatibilityCopy"], "/composite-chart": ["Composite", "compositeCopy"],
  "/vedic-birth-chart": ["Vedic", "vedicCopy"], "/solar-return": ["SolarReturn", "solarReturnCopy"], "/transit-chart": ["Transit", "transitCopy"], "/astrocartography": ["Places", "placesCopy"],
  "/numerology-chart": ["NumerologyChart", "nameNumbersCopy"], "/birth-moon-phase": ["MoonPhase", "moonPhaseCopy"], "/find-birth-time": ["FindTime", "findTimeCopy"],
};

test("every chart page is listed everywhere it has to be", () => {
  const sitemap = read("src/app/sitemap.ts"), llms = read("src/app/llms.txt/route.ts"), app = read("scripts/build-app.mjs"), robots = read("src/app/robots.ts");
  assert.deepEqual([...CALCULATOR_ADDRESSES].sort(), FREE_CHARTS.map((c) => c.href).sort());
  for (const { href, art } of FREE_CHARTS) {
    assert.ok(existsSync(`src/app${href}/page.tsx`), href);
    assert.ok(existsSync(`public${art}`), art);
    assert.ok(sitemap.includes(`\${SITE_URL}${href}\``), `sitemap ${href}`);
    assert.ok(llms.includes(`\${SITE_URL}${href})`), `llms.txt ${href}`);
    assert.ok(app.includes(`"src/app${href}"`), `app build ${href}`);
    assert.ok(SHARE_PAGES[href.slice(1) as keyof typeof SHARE_PAGES], `share picture ${href}`);
    assert.ok(isPublicPath(href), `tracking ${href}`);
    assert.ok(sitePageFor(new URL(`https://x.test${href}`)), `site page ${href}`);
    // robots.txt blocks by the start of the address.
    for (const [, block] of robots.matchAll(/"(\/[a-z-]+)\/?"/g)) if (!FREE_CHARTS.some((c) => c.href === block)) assert.ok(!href.startsWith(block) || block === "/", `${block} would block ${href}`);
    assert.equal(calculatorAddressFor(href.replace(/-/g, "").toUpperCase()), href);
  }
});

test("every page carries its own title, description, structured data and pinned links that lead somewhere", () => {
  const titles = new Set<string>(), descriptions = new Set<string>();
  for (const [href, [parts]] of Object.entries(NEW)) {
    const page = read(`src/app${href}/page.tsx`), guide = read(`src/components/calculators/${parts}Guide.tsx`) + read("src/components/calculators/GuideParts.tsx");
    const title = /const TITLE = "([^"]+)"/.exec(page)![1], description = /const DESCRIPTION = "([^"]+)"/.exec(page)![1];
    assert.ok(title.length <= 60, `${href} title ${title.length}`);
    assert.ok(description.length >= 120 && description.length <= 160, `${href} description ${description.length}`);
    titles.add(title); descriptions.add(description);
    assert.match(page, new RegExp(`canonical: "${href}"`));
    assert.match(page, /chartPageData\(/);
    for (const [, id] of page.matchAll(/href: "#([a-z-]+)"/g)) {
      if (id === "calculator" || id === "questions") continue;
      assert.ok(guide.includes(`id="${id}"`) || (id === "read" && guide.includes("<Steps")), `${href} #${id}`);
    }
    assert.match(guide, new RegExp(`<MoreCharts here="${href}"`));
    assert.match(guide, /<FreeFold /);
  }
  assert.equal(titles.size, 10); assert.equal(descriptions.size, 10);
});

test("the words keep to the rules", async () => {
  const asked = new Set<string>();
  for (const [href, [parts, copy]] of Object.entries(NEW)) {
    const words = await import(`../src/lib/calculators/${copy}`) as Record<string, unknown>;
    const answer = Object.entries(words).find(([k]) => k.endsWith("_ANSWER"))![1] as string, questions = Object.entries(words).find(([k]) => k.endsWith("_QUESTIONS"))![1] as { q: string; a: string }[];
    assert.ok(answer.split(" ").length >= 40 && answer.split(" ").length <= 75, `${href} answer is ${answer.split(" ").length} words`);
    assert.equal(questions.length, 7, href);
    for (const { q, a } of questions) {
      assert.match(q, /\?$/); assert.match(a, /[.]$/); assert.ok(a.split(" ").length >= 20, `${href}: ${q}`);
      assert.ok(!asked.has(q), `asked twice: ${q}`); asked.add(q);
    }
    for (const file of ["Guide", "Result", "Calculator"].map((x) => `src/components/calculators/${parts}${x}.tsx`).concat(`src/lib/calculators/${copy}.ts`, `src/app${href}/page.tsx`)) {
      const code = read(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      assert.doesNotMatch(code, /—|plain words/i, file);
    }
  }
});

test("every glossary link leads to a page that exists", () => {
  const have = new Set([...STARTER_TERMS.map((t) => termSlug(t.term)), ...GLOSSARY_GROUPS.flatMap((g) => g.slugs)]);
  for (const [parts] of Object.values(NEW)) {
    const guide = read(`src/components/calculators/${parts}Guide.tsx`);
    for (const m of guide.matchAll(/\/glossary\/([a-z-]+)|\["([a-z-]+)", "[A-Z][^"]*"\]/g)) if (m[1] ?? m[2]) assert.ok(have.has(m[1] ?? m[2]), `${parts}: ${m[1] ?? m[2]}`);
  }
});

test("a result never promises what the account doesn't open", () => {
  // These two are paid in the app, so their pages have to say so.
  for (const f of ["PlacesResult", "PlacesGuide", "FindTimeResult", "FindTimeGuide"]) assert.match(read(`src/components/calculators/${f}.tsx`), /Mapped\+/, f);
  assert.match(read("src/lib/tier.ts"), /key: "astrocartography", minTier: "mid"/);
  assert.match(read("src/lib/tier.ts"), /key: "birth_time_rectification", minTier: "mid"/);
  assert.match(read("src/lib/tier.ts"), /TRIAL_DAYS = 7/);
  assert.match(read("src/lib/tier.ts"), /name: "Mapped\+", price: 11\.11/);
});
