/** Mapped is for adults. The sign-up birth date is checked against this. */
export const MIN_AGE = 18;
/** Older than anyone living, so the year was mistyped. */
const OLDEST = 120;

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

/** Said to someone under MIN_AGE, on every screen that can make an account. */
export const UNDER_AGE_MESSAGE =
  `Mapped is made for adults ${MIN_AGE} and over, so we can\u2019t set up an account with this birth date. If the date is a typo, fix it and try again.`;

/**
 * Why this birth date can't open an account, or null when it can.
 *
 * One check for every sign-up form. The Terms and the Privacy Policy both say
 * sign-up asks for a birth date and refuses anyone under MIN_AGE; only
 * onboarding used to do it.
 */
export function signupAgeError(birthDate: string, today: Date = new Date()): string | null {
  const age = ageOn(birthDate, today);
  if (age === null) return "Please add your birth date.";
  // 1890 for 1990: it used to make a chart for someone 136 years old.
  if (age > OLDEST) return "That birth year looks like a typo. Check it and try again.";
  return age < MIN_AGE ? UNDER_AGE_MESSAGE : null;
}
