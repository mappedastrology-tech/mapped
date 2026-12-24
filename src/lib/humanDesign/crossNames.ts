/**
 * Incarnation Cross names, by the gate of the conscious Sun.
 *
 * Dec 24 2026: each of the 192 names was read in at least two independent
 * lists (sources: docs/dolly-knowledge-sources.md). Some lists number the
 * versions of one cross ("Sphinx 4"); the number adds nothing for a reader, so
 * it is left out. tests/humanDesign.test.ts also checks the list against the
 * wheel itself: the four gates of a Right Angle cross must share one name, and
 * so must the two opposite gates of a Left Angle cross.
 */

import type { HumanDesignProfile } from "./engine";

type Angle = HumanDesignProfile["incarnationCross"]["angle"];

/** Right Angle: one name for all four gates of the cross. */
const RIGHT: Record<string, number[]> = {
  "Consciousness": [5, 35, 63, 64],
  "Contagion": [8, 14, 29, 30],
  "Eden": [6, 11, 12, 36],
  "Explanation": [4, 23, 43, 49],
  "Laws": [3, 50, 56, 60],
  "Maya": [32, 42, 61, 62],
  "Penetration": [51, 53, 54, 57],
  "Planning": [9, 16, 37, 40],
  "Rulership": [22, 26, 45, 47],
  "Service": [17, 18, 52, 58],
  "Tension": [21, 38, 39, 48],
  "the Four Ways": [19, 24, 33, 44],
  "the Sleeping Phoenix": [20, 34, 55, 59],
  "the Sphinx": [1, 2, 7, 13],
  "the Unexpected": [27, 28, 31, 41],
  "the Vessel of Love": [10, 15, 25, 46],
};

/** Left Angle: one name for a gate and the gate opposite it. */
const LEFT: Record<string, number[]> = {
  "Alignment": [27, 28], "the Alpha": [31, 41], "the Clarion": [51, 57], "Confrontation": [26, 45],
  "Cycles": [53, 54], "Dedication": [23, 43], "Defiance": [1, 2], "Demands": [52, 58],
  "Distraction": [56, 60], "Dominion": [63, 64], "Duality": [20, 34], "Education": [11, 12],
  "Endeavor": [21, 48], "Healing": [25, 46], "Identification": [9, 16], "Incarnation": [24, 44],
  "Individualism": [38, 39], "Industry": [29, 30], "Informing": [22, 47], "Limitation": [32, 42],
  "Masks": [7, 13], "Migration": [37, 40], "Obscuration": [61, 62], "the Plane": [6, 36],
  "Prevention": [10, 15], "Refinement": [19, 33], "Revolution": [4, 49], "Separation": [5, 35],
  "Spirit": [55, 59], "Uncertainty": [8, 14], "Upheaval": [17, 18], "Wishes": [3, 50],
};

/** Juxtaposition: one name for each gate, 1 to 64. */
const JUXTAPOSITION = [
  "Self-Expression", "the Driver", "Mutation", "Formulization", "Habits", "Conflict", "Interaction", "Contribution",
  "Focus", "Behavior", "Ideas", "Articulation", "Listening", "Empowering", "Extremes", "Experimentation",
  "Opinions", "Correction", "Need", "the Now", "Control", "Grace", "Assimilation", "Rationalization",
  "Innocence", "the Trickster", "Caring", "Risks", "Commitment", "Fates", "Influence", "Conservation",
  "Retreat", "Power", "Experience", "Crisis", "Bargains", "Opposition", "Provocation", "Denial",
  "Fantasy", "Completion", "Insight", "Alertness", "Possession", "Serendipity", "Oppression", "Depth",
  "Principles", "Values", "Shock", "Stillness", "Beginnings", "Ambition", "Moods", "Stimulation",
  "Intuition", "Vitality", "Strategy", "Limitation", "Thinking", "Detail", "Doubts", "Confusion",
];

const byGate = (names: Record<string, number[]>) =>
  Object.fromEntries(Object.entries(names).flatMap(([name, gates]) => gates.map((g) => [g, name]))) as Record<number, string>;

const NAMES: Record<Angle, Record<number, string>> = {
  "Right Angle": byGate(RIGHT),
  "Left Angle": byGate(LEFT),
  Juxtaposition: Object.fromEntries(JUXTAPOSITION.map((name, i) => [i + 1, name])),
};

/** "Cross of the Sphinx", from the angle and the conscious Sun's gate. */
export function crossName(angle: Angle, consciousSunGate: number): string {
  return `Cross of ${NAMES[angle][consciousSunGate]}`;
}

/** Every named cross once, with the conscious Sun gates that give it. */
export const ALL_CROSSES: { angle: Angle; name: string; sunGates: number[] }[] = [
  ...Object.entries(RIGHT).map(([n, sunGates]) => ({ angle: "Right Angle" as const, name: `Cross of ${n}`, sunGates })),
  ...Object.entries(LEFT).map(([n, sunGates]) => ({ angle: "Left Angle" as const, name: `Cross of ${n}`, sunGates })),
  ...JUXTAPOSITION.map((n, i) => ({ angle: "Juxtaposition" as const, name: `Cross of ${n}`, sunGates: [i + 1] })),
];
