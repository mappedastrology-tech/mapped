/** Small helpers for the daily post (components/blog/DailyArticle). */
import type { GuideDate } from "@/lib/blog/guides";

export const ymdParts = (ymd: string) => ymd.split("-").map(Number) as [number, number, number];

/** The months a post's dates cover, or none when they are too far apart to draw (over four) or written in words. */
export function calendarMonths(dates: GuideDate[]): { y: number; m: number }[] {
  if (dates.some((d) => !d.from)) return [];
  const all = dates.flatMap((d) => [d.from!, d.to ?? d.from!]).sort();
  const [y0, m0] = ymdParts(all[0]), [y1, m1] = ymdParts(all[all.length - 1]);
  const n = (y1 - y0) * 12 + m1 - m0 + 1;
  return n > 4 ? [] : Array.from({ length: n }, (_, i) => ({ y: y0 + Math.floor((m0 - 1 + i) / 12), m: ((m0 - 1 + i) % 12) + 1 }));
}
