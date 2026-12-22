/**
 * The birthday banner on Home: is today the person's birthday, and what does
 * the banner say.
 *
 * "Today" is the person's own calendar day on their device, never UTC, so the
 * banner doesn't appear at 6 PM the evening before for someone in Texas. A
 * February 29 birthday is greeted on February 28 in a year without one.
 *
 * The second sentence names the solar return: the moment the Sun gets back to
 * the exact degree it held at birth. That moment can fall the day before or
 * the day after the calendar birthday, so the copy says which, with the clock
 * time on the person's device. Without a birth time the return is only known
 * to within half a day, so the copy says "around today" and gives no time.
 */

export interface BirthdayCopy {
  eyebrow: string;
  title: string;
  body: string;
  signoff: string;
}

function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

/** The parts of a date on the calendar of `timeZone` (the device's when omitted). */
function localParts(date: Date, timeZone?: string): { y: number; m: number; d: number } {
  const s = date.toLocaleDateString("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const [y, m, d] = s.split("-").map(Number);
  return { y, m, d };
}

/**
 * Whole days since the most recent birthday on the local calendar (0 on the
 * day itself), or null for no birthday yet. Feb 29 counts on Feb 28 in other
 * years, as isBirthdayToday does.
 */
export function daysSinceBirthday(birthDate: string | null | undefined, now: Date = new Date(), timeZone?: string): number | null {
  if (!birthDate) return null;
  const [by, bm, bd] = birthDate.split("-").map(Number);
  if (!by || !bm || !bd) return null;
  const t = localParts(now, timeZone);
  const on = (y: number) => Date.UTC(y, bm - 1, bm === 2 && bd === 29 && !isLeapYear(y) ? 28 : bd);
  const today = Date.UTC(t.y, t.m - 1, t.d);
  let y = t.y;
  if (on(y) > today) y -= 1;
  if (y <= by) return null;
  return Math.round((today - on(y)) / 86400000);
}

/** True when `birthDate` ("YYYY-MM-DD") falls on today's local calendar date. */
export function isBirthdayToday(birthDate: string | null | undefined, now: Date = new Date(), timeZone?: string): boolean {
  if (!birthDate) return false;
  const [by, bm, bd] = birthDate.split("-").map(Number);
  if (!by || !bm || !bd) return false;
  const t = localParts(now, timeZone);
  // Born today: that's a birth, not a birthday.
  if (t.y <= by) return false;
  if (bm === 2 && bd === 29 && !isLeapYear(t.y)) return t.m === 2 && t.d === 28;
  return t.m === bm && t.d === bd;
}

export type ReturnDay = "yesterday" | "today" | "tomorrow";

/** Which local day the return instant falls on, relative to `now`; null if it's further away. */
export function returnDay(instant: Date, now: Date = new Date(), timeZone?: string): ReturnDay | null {
  const a = localParts(instant, timeZone);
  const b = localParts(now, timeZone);
  const diff = Math.round((Date.UTC(a.y, a.m - 1, a.d) - Date.UTC(b.y, b.m - 1, b.d)) / 86400000);
  if (diff === -1) return "yesterday";
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  return null;
}

/** "3:12 PM" on the device's clock (or `timeZone`'s). */
export function returnClock(instant: Date, timeZone?: string): string {
  return instant.toLocaleTimeString("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
}

/**
 * The banner's words. `returnInstant` is null when the birth time is unknown.
 */
export function birthdayCopy(
  firstName: string | null,
  returnInstant: Date | null,
  now: Date = new Date(),
  timeZone?: string,
): BirthdayCopy {
  const title = firstName ? `Happy birthday, ${firstName}.` : "Happy birthday.";
  const day = returnInstant ? returnDay(returnInstant, now, timeZone) : null;
  let body: string;
  if (returnInstant && day) {
    const time = returnClock(returnInstant, timeZone);
    if (day === "today") {
      body = `At ${time} today, the Sun gets back to the exact spot it held when you were born. That moment is your solar return, and it starts your new year.`;
    } else if (day === "yesterday") {
      body = `At ${time} yesterday, the Sun got back to the exact spot it held when you were born. That moment was your solar return, so your new year has already started.`;
    } else {
      body = `At ${time} tomorrow, the Sun gets back to the exact spot it held when you were born. That moment is your solar return, and your new year starts then.`;
    }
  } else {
    body = "Around today, the Sun gets back to the exact spot it held when you were born. Astrologers call that your solar return, and it starts your new year.";
  }
  return {
    eyebrow: "Your solar return",
    title,
    body,
    signoff: "The cake counts as a ritual today.",
  };
}

/** localStorage key that hides the banner for the rest of this birthday. */
export function birthdayDismissKey(userId: string | null, now: Date = new Date()): string {
  return `mapped:birthday-dismissed-${userId ?? "local"}-${now.getFullYear()}`;
}
