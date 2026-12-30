/** How a birth date and time read on screen, the same on every chart page. */

export function longDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : iso;
}
/** "18:05" as "6:05 PM". */
export function clockTime(time: string): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(time || "");
  return m ? `${+m[1] % 12 || 12}:${m[2]} ${+m[1] < 12 ? "AM" : "PM"}` : time;
}
