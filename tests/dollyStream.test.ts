/**
 * Dolly's stream on its way out: the metadata line checked against the chart,
 * and a reply that hits the token cap ending on a whole sentence.
 *
 * Seen Dec 13 2026: a header saying "Venus rules you" over a body that
 * correctly said Mercury (Virgo rising), and a long answer ending "not ch".
 */

import test from "node:test";
import assert from "node:assert/strict";
import { checkMetaLine, rulerClaim } from "../src/lib/dollyMetaCheck";
import { createDollyStreamShaper, CUT_OFF_NOTE } from "../src/lib/dollyStream";
import { parseDollyReply } from "../src/lib/dollyReply";
import type { ChartContext } from "../src/lib/dollyContext";

const VIRGO: ChartContext = {
  bigThree: { sun: "Leo", moon: "Pis", rising: "Vir" },
  ascendant: { sign: "Vir", position: 12 },
  planets: [
    { name: "Mercury", sign: "Leo", position: 28, house: "12", retrograde: false },
    { name: "Venus", sign: "Can", position: 20, house: "11", retrograde: false },
    { name: "Saturn", sign: "Cap", position: 19, house: "5", retrograde: true },
  ],
};

/* ─── the check itself ─── */

test("recognises chart-ruler claims in the usual phrasings", () => {
  assert.equal(rulerClaim("Venus rules you"), "Venus");
  assert.equal(rulerClaim("Your chart ruler is Mercury"), "Mercury");
  assert.equal(rulerClaim("Mercury, your chart ruler, in the 12th"), "Mercury");
  assert.equal(rulerClaim("A chart ruled by Venus"), "Venus");
  assert.equal(rulerClaim("Saturn in Aries is testing you"), null);
});

test("drops a lead that names the wrong chart ruler, keeps the rest", () => {
  const line = '{"lead":"Venus rules you","tags":[{"label":"Virgo rising","kind":"chart"}],"follow":["What about love?"]}';
  const out = JSON.parse(checkMetaLine(line, VIRGO));
  assert.equal(out.lead, undefined);
  assert.deepEqual(out.tags, [{ label: "Virgo rising", kind: "chart" }]);
  assert.deepEqual(out.follow, ["What about love?"]);
});

test("keeps a lead that names the right ruler, byte for byte", () => {
  const line = '{"lead":"Mercury rules you, from the 12th","tags":[{"label":"Mercury in Leo","kind":"chart"}]}';
  assert.equal(checkMetaLine(line, VIRGO), line);
});

test("drops a chart chip whose sign or house contradicts the natal data", () => {
  const line = '{"tags":[{"label":"Venus in Leo","kind":"chart"},{"label":"Saturn in the 10th","kind":"chart"},{"label":"Saturn in the 5th","kind":"chart"}]}';
  const out = JSON.parse(checkMetaLine(line, VIRGO));
  assert.deepEqual(out.tags, [{ label: "Saturn in the 5th", kind: "chart" }]);
});

test("leaves sky chips alone — transits are not natal placements", () => {
  const line = '{"tags":[{"label":"Saturn in Aries","kind":"sky"}]}';
  assert.equal(checkMetaLine(line, VIRGO), line);
});

test("on an untimed chart, either possible Moon sign is fine and a house chip is not", () => {
  const untimed: ChartContext = {
    ...VIRGO, unknownTime: true, ascendant: null,
    bigThree: { sun: "Sco", moon: "Pis", rising: "" },
    moonRange: { start: "Pis", end: "Ari", changesSign: true },
    planets: [{ name: "Moon", sign: "Pis", position: 26, house: null, retrograde: false }],
  };
  const line = '{"tags":[{"label":"Moon in Aries","kind":"chart"},{"label":"Moon in Taurus","kind":"chart"},{"label":"Moon in the 4th","kind":"chart"}]}';
  assert.deepEqual(JSON.parse(checkMetaLine(line, untimed)).tags, [{ label: "Moon in Aries", kind: "chart" }]);
});

test("non-JSON and non-object lines pass through untouched", () => {
  assert.equal(checkMetaLine("not json", VIRGO), "not json");
  assert.equal(checkMetaLine("[1,2]", VIRGO), "[1,2]");
  assert.equal(checkMetaLine("{}", VIRGO), "{}");
});

/* ─── through the stream ─── */

function run(chunks: string[], stop: string | null, maxTokens = 1500): string {
  const s = createDollyStreamShaper({ chart: VIRGO, maxTokens });
  let out = "";
  for (const c of chunks) out += s.push(c);
  return out + s.finish(stop);
}

test("a wrong-ruler header streamed in pieces reaches the client without its lead, and still parses", () => {
  const out = run(['{"lead":"Ven', 'us rules you","tags":[]}', "\n\nWith Virgo rising, Mercury is your chart ruler."], "end_turn");
  const parsed = parseDollyReply(out);
  assert.equal(parsed.meta, null, "an empty header is no header");
  assert.equal(parsed.body, "With Virgo rising, Mercury is your chart ruler.");
});

test("nothing of the meta line is released before its newline", () => {
  const s = createDollyStreamShaper({ chart: VIRGO, maxTokens: 1500 });
  assert.equal(s.push('{"lead":"Mercury rules'), "");
  assert.equal(s.push(' you"}'), "");
  assert.equal(s.push("\n\nHi."), '{"lead":"Mercury rules you"}\n\nHi.');
});

test("plain prose streams straight through, unchanged", () => {
  const s = createDollyStreamShaper({ chart: VIRGO, maxTokens: 1500 });
  assert.equal(s.push("Hello"), "Hello");
  assert.equal(s.push(" there"), " there");
  assert.equal(s.finish("end_turn"), "");
});

test("a reply cut off at the cap ends on a whole sentence plus a note, not mid-word", () => {
  // Small cap so the guard engages: 100 tokens ≈ 240 chars before holding back.
  const long = "This is a sentence about your chart. ".repeat(8);
  const out = run(["{}\n\n", long, "And this one is not ch"], "max_tokens", 100);
  assert.ok(!out.includes("not ch"), "the fragment is dropped");
  assert.ok(out.trimEnd().endsWith(CUT_OFF_NOTE));
  const body = parseDollyReply(out).body.replace(CUT_OFF_NOTE, "").trimEnd();
  assert.match(body, /\.$/);
});

test("a long reply that finishes normally loses nothing", () => {
  const long = "This is a sentence about your chart. ".repeat(8) + "Last words without a period";
  const out = run(["{}\n\n", long], "end_turn", 100);
  assert.equal(parseDollyReply(out).body, long);
});

test("a JSON line at the end of a reply never reaches the reader, however it is cut up", () => {
  const prose = "I'm glad you told me.\n\nHow are you today?";
  const endings = ['\n\n{}', '\n\n{"tags":[{"label":"The Hermit","kind":"card"}],"lead":"Quiet."}', '\n{"lead":"x"}\n'];
  for (const end of endings) {
    for (const size of [1, 3, 7, 500]) {
      const s = createDollyStreamShaper({ maxTokens: 1500 });
      let out = "";
      for (let i = 0; i < (prose + end).length; i += size) out += s.push((prose + end).slice(i, i + size));
      out += s.finish("end_turn");
      assert.equal(out.trimEnd(), prose, `${JSON.stringify(end)} in ${size}s`);
    }
  }
  // A brace that is part of the answer stays.
  const s = createDollyStreamShaper({ maxTokens: 1500 });
  const odd = "Here:\n{not json at all\nand more.\n{still not";
  assert.equal(s.push(odd) + s.finish("end_turn"), odd);
});
