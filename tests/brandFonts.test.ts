import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const css = readFileSync("src/app/globals.css", "utf8");
const layout = readFileSync("src/app/layout.tsx", "utf8");

test("the app no longer loads fonts it doesn't use", () => {
  assert.doesNotMatch(layout, /Playfair\+Display|DM\+Mono/);
  assert.doesNotMatch(layout, /0,6\.\.96,800|0,6\.\.96,900/);
  assert.doesNotMatch(css, /Playfair Display|'DM Mono'|font-family: 'Ahsing'/);
  assert.ok(!existsSync("public/fonts/ahsing-regular.woff2"));
});

test("headlines are Instrument Serif and actually load", () => {
  assert.match(css, /@font-face \{ font-family: 'Instrument Serif'; src: url\('\/fonts\/instrument-serif-400\.woff2'\)/);
  assert.match(css, /--font-display: 'Instrument Serif'/);
  assert.match(css, /--font-serif: 'Instrument Serif'/);
});

test("the home greeting keeps the faces Taylor chose", () => {
  assert.match(css, /--font-greeting: 'JS Chanok'/);
  assert.match(layout, /js-chanok-normal\.woff2/);
});

test("moon and solstice headlines and journal prompts use the reading serif, not Georgia or Bodoni", () => {
  for (const f of ["src/components/MoonEventScreen.tsx", "src/components/SolarEventScreen.tsx", "src/app/not-found.tsx"]) {
    assert.doesNotMatch(readFileSync(f, "utf8"), /fontFamily: "Georgia, serif"/, f);
  }
  assert.doesNotMatch(readFileSync("src/app/(tabs)/journal/JournalClient.tsx", "utf8"), /'Bodoni Moda'/);
});
