/** Mapped is for adults. The sign-up birth date is checked against this. */
export const MIN_AGE = 18;

/**
 * Whole years between a YYYY-MM-DD birth date and `today`, or null when the
 * date can't be read. Compares calendar parts, not milliseconds, so a
 * birthday counts from the start of that day in the person's own time zone.
 */
export function ageOn(birthDate: string, today: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let age = today.getFullYear() - y;
  const beforeBirthday =
    today.getMonth() + 1 < mo || (today.getMonth() + 1 === mo && today.getDate() < d);
  if (beforeBirthday) age -= 1;
  return age;
}

/** The latest birth date someone can enter and still be MIN_AGE today. */
export function latestAdultBirthDate(today: Date = new Date()): string {
  const y = today.getFullYear() - MIN_AGE;
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  return `${y}-${mm}-${dd}`;
}
