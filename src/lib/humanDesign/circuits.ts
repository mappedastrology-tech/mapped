/**
 * Circuits: the families the 36 channels belong to. Four independent lists,
 * the founding school's among them, place every channel the same way
 * (sources: docs/dolly-knowledge-sources.md).
 *
 * The page calls them families and Dolly knows both names.
 */

export type CircuitGroup = "Individual" | "Collective" | "Tribal" | "Integration";

export interface Circuit {
  name: string;
  group: CircuitGroup;
  about: string;
  channels: [number, number][];
}

/** What each family is for. `about` finishes the sentence "This is about…". */
export const CIRCUIT_GROUPS: Record<CircuitGroup, { keynote: string; about: string }> = {
  Individual: { keynote: "empowerment", about: "being yourself, and showing other people that they can be themselves too" },
  Collective: { keynote: "sharing", about: "sharing what you learn with everyone, not only the people close to you" },
  Tribal: { keynote: "support", about: "looking after your own people, and keeping the promises you make each other" },
  Integration: { keynote: "self-empowerment", about: "standing on your own feet and trusting yourself in the moment" },
};

export const CIRCUITS: Circuit[] = [
  { name: "Knowing", group: "Individual", about: "sudden insight, moods, creativity and change that comes in bursts",
    channels: [[1, 8], [2, 14], [3, 60], [12, 22], [20, 57], [23, 43], [24, 61], [28, 38], [39, 55]] },
  { name: "Centering", group: "Individual", about: "strength that comes from being true to yourself",
    channels: [[10, 34], [25, 51]] },
  { name: "Understanding (Logic)", group: "Collective", about: "spotting patterns, testing them and sharing what holds up in the future",
    channels: [[4, 63], [5, 15], [7, 31], [9, 52], [16, 48], [17, 62], [18, 58]] },
  { name: "Sensing (Abstract)", group: "Collective", about: "living through experiences and passing on what they taught you",
    channels: [[11, 56], [13, 33], [29, 46], [30, 41], [35, 36], [42, 53], [47, 64]] },
  { name: "Ego", group: "Tribal", about: "work, money, promises and fair exchange",
    channels: [[19, 49], [21, 45], [26, 44], [32, 54], [37, 40]] },
  { name: "Defense", group: "Tribal", about: "closeness, caring for people and raising the next generation",
    channels: [[6, 59], [27, 50]] },
  { name: "Integration", group: "Integration", about: "looking after yourself so you can act in the moment",
    channels: [[10, 20], [10, 57], [20, 34], [34, 57]] },
];

/** The circuit a channel belongs to. The gates can come in either order. */
export function circuitOf(a: number, b: number): Circuit {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  return CIRCUITS.find((c) => c.channels.some(([x, y]) => x === lo && y === hi))!;
}
