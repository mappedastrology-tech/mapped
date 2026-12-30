/**
 * Carries the details someone typed into a free calculator over to sign-up,
 * so they don't type them twice.
 *
 * Kept in sessionStorage only: it stays in this browser tab, is gone when the
 * tab closes, and nothing is sent to Mapped until they make an account.
 */

export const CALCULATOR_BIRTH_KEY = "mapped:calculatorBirth";

export interface CalculatorBirth {
  from: "birth-chart" | "human-design" | "numerology" | "zodiac" | "chinese-zodiac" | "astrocartography" | "compatibility-chart" | "composite-chart"
    | "vedic-birth-chart" | "solar-return" | "transit-chart" | "birth-moon-phase" | "find-birth-time";
  name?: string;
  /** YYYY-MM-DD */
  birthDate: string;
  /** HH:MM, or null when they don't know it */
  birthTime: string | null;
  place?: { display_name: string; lat: string; lon: string };
}

export function keepBirthForSignup(b: CalculatorBirth): void {
  try { sessionStorage.setItem(CALCULATOR_BIRTH_KEY, JSON.stringify(b)); } catch { /* sign-up just asks again */ }
}

/** Read once by the sign-up form (app/onboarding), then cleared. */
export function takeBirthForSignup(): CalculatorBirth | null {
  try {
    const raw = sessionStorage.getItem(CALCULATOR_BIRTH_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(CALCULATOR_BIRTH_KEY);
    const b = JSON.parse(raw) as CalculatorBirth;
    return /^\d{4}-\d{2}-\d{2}$/.test(b.birthDate) ? b : null;
  } catch { return null; }
}
