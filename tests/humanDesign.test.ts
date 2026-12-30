import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { longitudeToGate, computeHumanDesign } from "@/lib/humanDesign/engine";
import {
  CENTER_GATES, CHANNELS, GATE_TO_CENTER, GATE_WHEEL, CENTER_ORDER, TYPE_INFO, TYPE_SHARE_PERCENT, HD_BODIES,
} from "@/lib/humanDesign/data";
import { DECIDING_STEP, HD_INTRO, STRATEGY_STEP, TYPE_IN_ONE_LINE } from "@/lib/humanDesign/howToUse";
import { PRACTICE_NOTES } from "@/lib/dolly/practiceKnowledge";
import { buildHumanDesignSection } from "@/lib/dollyUserData";
import { ALL_CROSSES, crossName } from "@/lib/humanDesign/crossNames";
import { CIRCUITS } from "@/lib/humanDesign/circuits";
import { getCenter } from "@/lib/humanDesign/content";
import { searchKnowledge } from "@/lib/dolly/knowledgeIndex";
import researchNotes from "@/lib/dolly/researchNotes.json";

test("gate wheel maps known validation longitudes", () => {
  // Anchor: Gate 41 begins at 302° (2° Aquarius).
  assert.equal(longitudeToGate(302).gate, 41);
  assert.equal(longitudeToGate(302).line, 1);
  // Published chart (hdkit): Personality Sun 182.3706° → Gate 46 Line 5.
  const p = longitudeToGate(182.3706);
  assert.equal(p.gate, 46, "Personality Sun gate 46");
  assert.equal(p.line, 5, "Personality Sun line 5");
  // Design Sun 94.3306° → Gate 52 Line 1.
  const d = longitudeToGate(94.3306);
  assert.equal(d.gate, 52, "Design Sun gate 52");
  assert.equal(d.line, 1, "Design Sun line 1");
  // Cross-check: 12° Aries → Gate 21 Line 3.
  assert.equal(longitudeToGate(12).gate, 21);
  assert.equal(longitudeToGate(12).line, 3);
});

test("gate wheel and center maps are complete and consistent", () => {
  assert.equal(GATE_WHEEL.length, 64, "64 gates on the wheel");
  assert.equal(new Set(GATE_WHEEL).size, 64, "no duplicate gates");
  // All 64 gates assigned to exactly one center.
  const assigned = CENTER_ORDER.flatMap((c) => CENTER_GATES[c]);
  assert.equal(assigned.length, 64, "64 gate→center assignments");
  assert.equal(new Set(assigned).size, 64, "each gate assigned once");
  for (let g = 1; g <= 64; g++) assert.ok(GATE_TO_CENTER[g], `gate ${g} has a center`);
});

test("all 36 channels connect gates whose centers match the declared centers", () => {
  assert.equal(CHANNELS.length, 36, "36 channels");
  for (const ch of CHANNELS) {
    assert.equal(GATE_TO_CENTER[ch.gates[0]], ch.centers[0], `channel ${ch.gates.join("-")} gate A center`);
    assert.equal(GATE_TO_CENTER[ch.gates[1]], ch.centers[1], `channel ${ch.gates.join("-")} gate B center`);
  }
});

test("full pipeline reproduces the published Jonah Dempcy chart", () => {
  // Sep 25 1983, 20:48 local (EDT), Malden, MA (~42.4251, -71.0662).
  const hd = computeHumanDesign({
    birthDate: "1983-09-25",
    birthTime: "20:48",
    latitude: 42.4251,
    longitude: -71.0662,
  })!;
  assert.ok(hd, "chart computed");
  const persSun = hd.personality.find((a) => a.body === "Sun")!;
  const desSun = hd.design.find((a) => a.body === "Sun")!;
  assert.equal(persSun.gate, 46, "Personality Sun gate 46");
  assert.equal(persSun.line, 5, "Personality Sun line 5");
  assert.equal(desSun.gate, 52, "Design Sun gate 52");
  assert.equal(desSun.line, 1, "Design Sun line 1");
  // Earth is always the wheel-opposite of the Sun.
  const persEarth = hd.personality.find((a) => a.body === "Earth")!;
  assert.equal(Math.round((((persEarth.longitude - persSun.longitude) % 360) + 360) % 360), 180);
  // Profile first number = Personality Sun line.
  assert.equal(hd.profileLines[0], 5);
});

test("design moment is ~88–89 days before birth", () => {
  const hd = computeHumanDesign({
    birthDate: "1990-07-04",
    birthTime: "14:30",
    latitude: 29.76,
    longitude: -95.37,
  })!;
  const gap = hd.birthJd - hd.designJd;
  assert.ok(gap > 86 && gap < 92, `design gap ${gap} days is ~88`);
});

test("derivations are internally consistent", () => {
  const hd = computeHumanDesign({
    birthDate: "1990-07-04",
    birthTime: "14:30",
    latitude: 29.76,
    longitude: -95.37,
  })!;
  // Every defined center appears because a defined channel touches it.
  const touched = new Set<string>();
  for (const ch of hd.definedChannels) {
    touched.add(ch.centers[0]);
    touched.add(ch.centers[1]);
  }
  assert.deepEqual([...hd.definedCenters].sort(), [...touched].sort());
  // Definition count equals reported definition.
  assert.ok(hd.definition >= 0 && hd.definition <= 4);
  // Type is one of the five.
  assert.ok(["Manifestor", "Generator", "Manifesting Generator", "Projector", "Reflector"].includes(hd.type));
  // Reflector iff no centers defined.
  assert.equal(hd.type === "Reflector", hd.definedCenters.length === 0);
});

// Charts read off the founding school's own calculator (Jovian Archive, "Get
// your chart"), December 2026, for made-up births. Values are gate.line in
// HD_BODIES order: Sun, Earth, North Node, South Node, Moon, Mercury, Venus,
// Mars, Jupiter, Saturn, Uranus, Neptune, Pluto.
const OFFICIAL_CHARTS: {
  label: string;
  birth: Parameters<typeof computeHumanDesign>[0];
  type: string; authority: string; profile?: string; definition?: string;
  personality: Record<string, string>; design: Record<string, string>;
}[] = [
  {
    label: "Generator, London (mean node would say Manifestor)",
    birth: { birthDate: "1996-09-04", birthTime: "14:46", latitude: 51.5074, longitude: -0.1278, timezone: "Europe/London" },
    type: "Generator", authority: "sacral",
    personality: { "North Node": "18.5", "South Node": "17.5" },
    design: { "North Node": "57.1", "South Node": "51.1" },
  },
  {
    label: "Projector, Chicago (mean node would say Generator)",
    birth: { birthDate: "1992-01-08", birthTime: "20:42", latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago" },
    type: "Projector", authority: "emotional",
    personality: { "North Node": "38.1", "South Node": "39.1" },
    design: { "North Node": "38.5", "South Node": "39.5" },
  },
  {
    label: "Reflector, New York",
    birth: { birthDate: "1993-09-13", birthTime: "00:29", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York" },
    type: "Reflector", authority: "lunar",
    personality: { "North Node": "9.1", "South Node": "16.1" },
    design: {},
  },
  {
    label: "Generator, New York, born in the repeated clock-change hour",
    birth: { birthDate: "1995-10-29", birthTime: "01:30", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York" },
    type: "Generator", authority: "sacral",
    personality: { "North Node": "50.1", "South Node": "3.1" },
    design: { "North Node": "50.4", "South Node": "3.4" },
  },
  {
    label: "Manifesting Generator, Chicago, all 26 activations",
    birth: { birthDate: "1994-04-16", birthTime: "23:40", latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago" },
    type: "Manifesting Generator", authority: "sacral", profile: "1/3", definition: "Single Definition",
    personality: chart("3.1 50.1 43.6 23.6 52.1 21.4 23.1 25.4 44.5 37.4 61.6 61.3 14.4"),
    design: chart("60.3 56.3 34.2 20.2 42.2 19.2 60.4 61.3 44.5 30.5 61.3 61.1 14.4"),
  },
  {
    label: "Manifestor, Chicago, all 26 activations",
    birth: { birthDate: "1981-10-06", birthTime: "02:51", latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago" },
    type: "Manifestor", authority: "splenic", profile: "4/6", definition: "Split Definition",
    personality: chart("48.4 21.4 56.3 60.3 38.4 28.2 14.3 4.3 57.5 48.4 14.4 26.6 32.4"),
    design: chart("39.6 38.6 56.6 60.6 6.1 12.5 33.2 45.6 46.5 46.6 14.3 11.1 32.1"),
  },
];

function chart(values: string): Record<string, string> {
  return Object.fromEntries(values.split(" ").map((v, i) => [HD_BODIES[i], v]));
}

for (const c of OFFICIAL_CHARTS) {
  test(`matches the official chart: ${c.label}`, () => {
    const hd = computeHumanDesign(c.birth)!;
    assert.equal(hd.type, c.type);
    assert.equal(hd.authority, c.authority);
    if (c.profile) assert.equal(hd.profile, c.profile);
    if (c.definition) assert.equal(hd.definitionName, c.definition);
    for (const side of ["personality", "design"] as const) {
      for (const [body, expected] of Object.entries(c[side])) {
        const a = hd[side].find((x) => x.body === body)!;
        assert.equal(`${a.gate}.${a.line}`, expected, `${side} ${body}`);
      }
    }
  });
}

test("the page and Dolly give the same share for every type, and the shares add up to 100", () => {
  const dolly = PRACTICE_NOTES.find((k) => k.id === "hd-types-summary")!.text;
  for (const [type, pct] of Object.entries(TYPE_SHARE_PERCENT)) {
    assert.match(dolly, new RegExp(`${type} \\([^)]*about ${pct}%`), `${type} ${pct}%`);
  }
  assert.equal(Object.values(TYPE_SHARE_PERCENT).reduce((a, b) => a + b, 0), 100);
});

test("a Manifesting Generator has the founding school's strategy, signature and not-self theme", () => {
  const { strategy, signature, notSelf } = TYPE_INFO["Manifesting Generator"];
  assert.deepEqual([strategy, signature, notSelf], ["Wait to respond", "Satisfaction", "Frustration"]);
});

test("every type and authority has first-visit wording, in whole sentences", () => {
  const all = [HD_INTRO, ...Object.values(TYPE_IN_ONE_LINE), ...Object.values(STRATEGY_STEP), ...Object.values(DECIDING_STEP)];
  assert.equal(Object.keys(TYPE_IN_ONE_LINE).length, 5);
  assert.equal(Object.keys(DECIDING_STEP).length, 7);
  for (const line of all) {
    assert.match(line, /\.$/, line);
    assert.doesNotMatch(line, /[–—]/, line);
  }
});

test("no birth time means no reading, on the page and from Dolly", () => {
  const page = readFileSync(new URL("../src/app/(tabs)/human-design/HumanDesignPageContent.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(page, /"12:00"/, "no noon stand-in");
  assert.match(page, /if \(!row \|\| row\.unknownTime \|\|/);
  assert.match(buildHumanDesignSection(null, true), /Not available/);
});

test("the cross names agree with the wheel: a cross and its gates always share one name", () => {
  const at = (gate: number, steps: number) => GATE_WHEEL[(GATE_WHEEL.indexOf(gate) + steps + 64) % 64];
  for (const g of GATE_WHEEL) {
    // A quarter turn is 16 gates and 88 degrees is about 15.6, so a Right Angle
    // cross always holds the four gates a quarter turn apart.
    const right = [g, at(g, 16), at(g, 32), at(g, 48)].map((x) => crossName("Right Angle", x));
    assert.equal(new Set(right).size, 1, `gate ${g}: ${right.join(", ")}`);
    assert.equal(crossName("Left Angle", g), crossName("Left Angle", at(g, 32)), `gate ${g}`);
    assert.doesNotMatch(crossName("Juxtaposition", g), /undefined/);
  }
  assert.equal(ALL_CROSSES.length, 16 + 32 + 64);
  for (const angle of ["Right Angle", "Left Angle", "Juxtaposition"]) {
    const gates = ALL_CROSSES.filter((c) => c.angle === angle).flatMap((c) => c.sunGates);
    assert.equal(new Set(gates).size, 64, angle);
    assert.equal(gates.length, 64, angle);
  }
});

test("every channel belongs to exactly one circuit", () => {
  const listed = CIRCUITS.flatMap((c) => c.channels.map((ch) => ch.join("-"))).sort();
  assert.deepEqual(listed, CHANNELS.map((c) => c.gates.join("-")).sort());
});

test("the four quarters Dolly knows are the four stretches of the wheel", () => {
  const text = (researchNotes as { id: string; text: string }[]).find((n) => n.id === "hd-quarters")!.text;
  const lists = [...text.matchAll(/gates ([\d, ]+and \d+)/g)].map((m) => m[1].match(/\d+/g)!.map(Number));
  assert.equal(lists.length, 4);
  const start = GATE_WHEEL.indexOf(13);
  lists.forEach((gates, q) => assert.deepEqual(gates, Array.from({ length: 16 }, (_, i) => GATE_WHEEL[(start + q * 16 + i) % 64])));
});

test("Dolly gets the whole chart the page shows, and nothing it doesn't", () => {
  const hd = computeHumanDesign(OFFICIAL_CHARTS[0].birth)!;
  const text = buildHumanDesignSection(hd, false);
  for (const side of [hd.personality, hd.design]) for (const a of side) assert.ok(text.includes(`${a.body} ${a.gate}.${a.line}`), `${a.body} ${a.gate}.${a.line}`);
  for (const ch of hd.definedChannels) assert.ok(text.includes(ch.gates.join("-")));
  assert.ok(text.includes(hd.incarnationCross.name));
  assert.match(text, /Mapped does not work out the four arrows/);
  assert.doesNotMatch(text, /undefined/);
  assert.ok(text.length < 3000, String(text.length));
});

test("every open center has a question, used by both the page and Dolly", () => {
  const known = searchKnowledge("what is the not-self question for each open center")[0].doc.text;
  for (const id of CENTER_ORDER) {
    const q = getCenter(id)!.openQuestion;
    assert.match(q, /\?$/);
    assert.ok(known.includes(q), id);
  }
});

test("Dolly is told how this person decides, and each channel's centers and family", () => {
  // Asked live on Dec 24 2026, she told someone with Sacral authority to wait a
  // day, put 20-34 in the Collective family and gate 23 in the Ajna.
  const hd = computeHumanDesign(OFFICIAL_CHARTS.map((c) => c.birth).find((b) => computeHumanDesign(b)!.definedChannels.some((c) => c.gates.join("-") === "20-34"))!)!;
  assert.equal(hd.authority, "sacral");
  const text = buildHumanDesignSection(hd, false);
  assert.ok(text.includes(DECIDING_STEP.sacral));
  assert.match(text, /never tell them to wait/);
  assert.match(text, /20-34 Charisma: gate 20 in the Throat, gate 34 in the Sacral\. Integration family/);
  assert.match(text, /gate 23 in the Throat, gate 43 in the Ajna\. Individual family/);
});
