/**
 * Where onboarding keeps its place, and how an old saved place is translated.
 *
 * Onboarding used to be eleven screens. After the account step it ran through
 * demographics, Meet Dolly, a deck picker, notifications, a moon-practice
 * prompt and an orientation screen. Taylor cut it to two screens after the
 * account step: Meet Dolly and notifications. The other four now appear the
 * first time someone opens the part of the app they belong to:
 *
 *   demographics  -> an optional "About you" card on Profile (AboutYouCard)
 *   free deck     -> a one-time card on Tarot (FreeDeckPrompt)
 *   moon practice -> a one-time card on Rituals (MoonPracticePrompt)
 *   orientation   -> the "Start with these" card on Home (StartHereCard)
 *
 * The saved step moved to a new key, because the same number means a
 * different screen now. Someone who was part-way through the old flow has
 * their old step translated once by migrateV2Step and the old key removed.
 */

/** The current key. Holds a step number of the seven-screen flow. */
export const ONBOARDING_STEP_KEY = "mapped:onboarding-step-v3";

/** The eleven-screen flow's key. Read once, translated, then removed. */
export const LEGACY_ONBOARDING_STEP_KEY = "mapped:onboarding-step-v2";

export const STEP = {
  welcome: 0,
  birth: 1,
  reveal: 2,
  headlines: 3,
  account: 4,
  dolly: 5,
  notifications: 6,
} as const;

export const TOTAL_STEPS = 7;

/**
 * Old step -> new step.
 *
 * Steps 0 to 4 are the same screens in both flows. Past the account step:
 *   5 demographics  -> Meet Dolly (the next screen that still exists)
 *   6 Meet Dolly    -> Meet Dolly
 *   7 deck picker   -> notifications
 *   8 notifications -> notifications
 *   9 moon practice -> notifications, the last screen; one tap finishes
 *  10 orientation   -> notifications, for the same reason
 *
 * Returns null for anything that is not a step of the old flow.
 */
export function migrateV2Step(old: number): number | null {
  if (!Number.isInteger(old) || old < 0 || old > 10) return null;
  if (old <= STEP.account) return old;
  if (old <= 6) return STEP.dolly;
  return STEP.notifications;
}

/**
 * The saved step, translating an old-flow value if that is all there is.
 * Never throws: a broken or missing value starts from the beginning.
 */
export function readSavedStep(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">): number | null {
  try {
    const current = storage.getItem(ONBOARDING_STEP_KEY);
    if (current !== null) {
      const n = parseInt(current, 10);
      return Number.isInteger(n) && n >= 0 && n < TOTAL_STEPS ? n : null;
    }
    const legacy = storage.getItem(LEGACY_ONBOARDING_STEP_KEY);
    if (legacy === null) return null;
    const migrated = migrateV2Step(parseInt(legacy, 10));
    storage.removeItem(LEGACY_ONBOARDING_STEP_KEY);
    if (migrated === null) return null;
    storage.setItem(ONBOARDING_STEP_KEY, String(migrated));
    return migrated;
  } catch {
    return null;
  }
}
