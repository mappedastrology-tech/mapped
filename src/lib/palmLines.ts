import type { Hand, PalmReading, ReadingSection } from "@/lib/palmistry";

/**
 * Where each part of a reading sits on Mapped's painted hand
 * (/images/hand-cutout.webp, 1254 × 1254). The painting shows a left palm, with
 * the thumb on the left, so the right hand is the mirrored one.
 */
export type LineKey = "heartLine" | "headLine" | "lifeLine" | "fateLine";

export const LINE_KEYS: LineKey[] = ["heartLine", "headLine", "fateLine", "lifeLine"];

export const LINES: Record<LineKey, { name: string; short: string; about: string; where: string; path: string; color: string }> = {
  heartLine: {
    name: "Heart line", short: "Heart", about: "Love and feelings",
    where: "The top line, under your fingers. It’s about love and feelings.",
    path: "M930 705 C880 690,800 665,740 645 C680 620,640 570,612 508", color: "#b0522f",
  },
  headLine: {
    name: "Head line", short: "Head", about: "How you think",
    where: "The middle line, across your palm. It’s about how you think.",
    path: "M470 605 C540 600,600 625,660 668 C710 705,750 745,800 785", color: "#5b4796",
  },
  fateLine: {
    name: "Fate line", short: "Fate", about: "Your direction",
    where: "Runs up the middle of your palm. It’s about direction and work.",
    path: "M688 985 C690 880,702 780,692 680 C684 610,668 550,652 495", color: "#2f5c8f",
  },
  lifeLine: {
    name: "Life line", short: "Life", about: "Your energy",
    where: "Curves around your thumb. It’s about energy, not how long you’ll live.",
    path: "M474 612 C560 616,615 660,640 730 C668 800,676 870,662 930 C652 965,630 990,602 1002", color: "#8a6712",
  },
};

export const isLine = (key: string): key is LineKey => key in LINES;

/** The parts of a reading that aren't a line. */
export const PARTS: Record<string, { name: string; what: string }> = {
  handShape: { name: "Hand shape", what: "Your palm and your fingers, compared. It’s about how you do things." },
  mounts: { name: "The mounts", what: "The soft pads on your palm. A full one is read as a stronger trait. Under your fingers, from the thumb side, they’re named for Jupiter ♃, Saturn ♄, the Sun ☉ and Mercury ☿." },
};

/** The pads of the palm, on the same painting. */
export const MOUNTS: { name: string; sign?: string; x: number; y: number; rx: number; ry: number }[] = [
  { name: "Jupiter", sign: "♃", x: 522, y: 556, rx: 54, ry: 44 },
  { name: "Saturn", sign: "♄", x: 654, y: 528, rx: 50, ry: 40 },
  { name: "Sun", sign: "☉", x: 776, y: 556, rx: 50, ry: 42 },
  { name: "Mercury", sign: "☿", x: 876, y: 618, rx: 48, ry: 42 },
  { name: "Venus", x: 512, y: 830, rx: 104, ry: 120 },
  { name: "Moon", x: 826, y: 878, rx: 76, ry: 100 },
];

/** Where a point on the painting lands for this hand. */
export const handX = (x: number, hand: Hand) => (hand === "right" ? 1254 - x : x);

/** What to show first: the heart line, or whatever this reading does have. */
export function firstPart(reading: PalmReading): string {
  const has = (k: string) => reading.sections.some((s) => s.key === k);
  return LINE_KEYS.find(has) ?? reading.sections[0]?.key ?? "";
}

export const partName = (s: Pick<ReadingSection, "key" | "title">): string =>
  isLine(s.key) ? LINES[s.key].name : PARTS[s.key]?.name ?? s.title;

/** Only true short tags become chips; long phrases are dropped. */
export const shortTags = (s: ReadingSection): string[] =>
  (s.keywords || []).map((k) => k.trim()).filter((k) => k && k.length <= 16 && k.split(/\s+/).length <= 2).slice(0, 3);
