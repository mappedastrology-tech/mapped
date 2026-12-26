/**
 * The address typed into the homepage's "Make your free chart" box, handed to
 * sign-up so nobody types it twice.
 *
 * It used to travel as /onboarding?email=…, and page addresses go to Google
 * Analytics (components/Tracking.tsx), so people's email addresses went too.
 */
const KEY = "mapped:startEmail";

export function keepStartEmail(email: string): void {
  try { sessionStorage.setItem(KEY, email.trim().slice(0, 254)); } catch { /* they can type it again */ }
}

/** Reads the address once and forgets it. */
export function takeStartEmail(): string {
  try {
    const v = sessionStorage.getItem(KEY) || "";
    sessionStorage.removeItem(KEY);
    return v.trim().slice(0, 254);
  } catch { return ""; }
}

/** A page address with anything that could identify a person taken out. */
export function addressWithoutEmail(href: string): string {
  try {
    const u = new URL(href);
    for (const [k, v] of [...u.searchParams]) if (/email/i.test(k) || v.includes("@")) u.searchParams.delete(k);
    return u.toString();
  } catch { return href; }
}
