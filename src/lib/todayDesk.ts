/**
 * Helpers for the laptop Today page's quote backdrop (components/home/
 * DeskQuoteBackdrop.tsx), kept free of React so tests can load them.
 */

const MOON_FILE: [RegExp, string][] = [
  [/new/, "new-moon"],
  [/waxing.*crescent/, "waxing-crescent"],
  [/first.*quarter/, "first-quarter"],
  [/waxing.*gibbous/, "waxing-gibbous"],
  [/full/, "full-moon"],
  [/waning.*gibbous/, "waning-gibbous"],
  [/(third|last).*quarter/, "third-quarter"],
  [/waning.*crescent/, "waning-crescent"],
];

export function moonFile(phase: string): string {
  const p = phase.toLowerCase();
  for (const [re, file] of MOON_FILE) if (re.test(p)) return file;
  return "full-moon";
}

export function quoteBackdropIndex(date: Date, count = 5): number {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const now = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const dayOfYear = Math.floor((now - start) / 86_400_000);
  return dayOfYear % count;
}
