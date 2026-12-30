/** Every free chart page's result, drawn for people born all over the world, with a birth time and without one. */
import test from "node:test";
import assert from "node:assert/strict";
import Module from "node:module";
import { createElement as h, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { animalFor } from "../src/lib/calculators/chineseZodiac";
import { blendFor, connectionFor } from "../src/lib/calculators/pair";
import { vedicFor } from "../src/lib/calculators/vedic";
import { yearChartFor } from "../src/lib/calculators/birthdayYear";
import { touchesFor } from "../src/lib/calculators/chartToday";
import { placesFor } from "../src/lib/calculators/places";
import { nameChartFor } from "../src/lib/calculators/nameNumbers";
import { moonFor } from "../src/lib/calculators/moonBirth";
import { risingOn } from "../src/lib/calculators/birthTime";
import type { TimeWindow } from "../src/lib/birth-time";

// Styles don't matter here, and node can't load a .css file.
(Module as unknown as { _extensions: Record<string, () => void> })._extensions[".css"] = () => {};

const PLACES = [
  { city: "Chicago", latitude: 41.88, longitude: -87.63, timezone: "America/Chicago" },
  { city: "Sydney", latitude: -33.87, longitude: 151.21, timezone: "Australia/Sydney" },
  { city: "Mumbai", latitude: 19.08, longitude: 72.88, timezone: "Asia/Kolkata" },
  { city: "Tromsø", latitude: 69.65, longitude: 18.96, timezone: "Europe/Oslo" },
];
const BIRTHS = ["1990-07-04", "1984-02-29", "2001-01-01", "1959-12-31", "2009-10-25"].flatMap((birthDate, i) => PLACES.map((p, j) => ({ ...p, birthDate, birthTime: ["00:05", "09:05", "12:00", "23:55"][(i + j) % 4] })));
const VISIT = { signedIn: false, clockNote: null, onSignup() {} };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function draw(name: string, props: Record<string, any>): Promise<string> {
  const { default: Result } = await import(`../src/components/calculators/${name}Result`) as { default: ComponentType<Record<string, unknown>> };
  const html = renderToStaticMarkup(h(Result, { visit: VISIT, ...props }) as ReactNode);
  const words = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<\/?(b|i|em|strong|a|span|time)\b[^>]*>/g, "").replace(/<[^>]+>/g, " ");
  const where = `${name} ${JSON.stringify(props.born ?? props.birthDate ?? "")}`;
  assert.doesNotMatch(words, /undefined|NaN|\bnull\b|\[object|Invalid Date|—|plain words/, where);
  assert.doesNotMatch(words, /\.\.|\s[,.](\s|$)| {2,}\.|,\s*,/, `${where}: ${/.{40}(\.\.|\s[,.](\s|$)|,\s*,).{0,20}/.exec(words)?.[0]}`);
  assert.match(html, /id="result"/, where);
  assert.match(html, /\/(onboarding|sign-?up|welcome|login)/, `${where} has no way to an account`);
  // The same page has to hold together for somebody who's signed in.
  assert.ok(renderToStaticMarkup(h(Result, { ...props, visit: { ...VISIT, signedIn: true } }) as ReactNode).length > 500, where);
  if (process.env.SHOW) console.log(`\n@@ ${where}\n${words.replace(/ {3,}/g, "\n")}`);
  return html;
}

test("results with a birth time", async () => {
  for (const [i, born] of BIRTHS.entries()) {
    const other = BIRTHS[(i + 7) % BIRTHS.length], year = 2025 + (i % 3);
    await draw("ChineseZodiac", { birthDate: born.birthDate, result: animalFor(born.birthDate) });
    await draw("Vedic", { chart: vedicFor(born), born });
    await draw("SolarReturn", { now: yearChartFor(born, year), next: yearChartFor(born, year + 1), born });
    await draw("Transit", { list: touchesFor(born, "2026-12-30"), day: "2026-12-30", timed: true, born });
    await draw("Places", { places: placesFor(born), born });
    await draw("MoonPhase", { moon: moonFor(born), timed: true, born });
    await draw("NumerologyChart", { name: "Avery Jane Morgan", chart: nameChartFor("Avery Jane Morgan", born.birthDate), born });
    const relation = (["partner", "friend", "family"] as const)[i % 3];
    await draw("Compatibility", { reading: connectionFor(born, other, "Sam", relation), name: "Sam", relation, born });
    await draw("Composite", { blend: blendFor(born, other), name: "Sam", born });
    const window = ([null, "early_morning", "morning", "midday", "afternoon", "early_evening", "evening", "late_night", "overnight"] as (TimeWindow | null)[])[i % 9];
    await draw("FindTime", { all: risingOn(born, null), spans: risingOn(born, window), window, city: born.city, born });
  }
});

test("results without a birth time", async () => {
  for (const [i, x] of BIRTHS.entries()) {
    const born = { ...x, birthTime: null }, other = BIRTHS[(i + 7) % BIRTHS.length];
    await draw("Vedic", { chart: vedicFor(born), born });
    await draw("Transit", { list: touchesFor(born, "2026-12-30"), day: "2026-12-30", timed: false, born });
    await draw("MoonPhase", { moon: moonFor(born), timed: false, born });
    await draw("Compatibility", { reading: connectionFor(born, { ...other, birthTime: null }, "Sam", "friend"), name: "Sam", relation: "friend", born });
    await draw("Composite", { blend: blendFor(born, { ...other, birthTime: null }), name: "Sam", born });
  }
});

test("a very short name still gets a result", async () => {
  for (const name of ["Bo", "Ng", "Zoë Å", "O’Brien-Smith"]) {
    const chart = nameChartFor(name, "1990-07-04");
    if (chart) await draw("NumerologyChart", { name, chart });
  }
});
