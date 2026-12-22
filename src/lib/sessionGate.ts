/**
 * What this tab already knows about the signed-in account, so pages don't
 * re-check it behind a spinner every time someone moves between them.
 *
 * On a laptop, signed in, moving from the Account page (outside the tabs) back
 * to Today remounted the tabs layout, which showed its spinner while it asked
 * Supabase for the session and the profile again, then Today showed its own
 * spinner while it asked for the chart again. Each hop flashed something before
 * the right page (Taylor, Dec 17 2026). The answers don't change between pages,
 * so they are remembered here for the life of the tab and the pages start from
 * them; the checks still run in the background and correct anything stale.
 *
 * Everything here is forgotten the moment the signed-in account changes or
 * signs out, so one person's answers never reach another's page.
 *
 * Module state, so a fresh page load starts empty and matches what the server
 * drew; only moves within the tab skip the wait.
 */

import { supabase } from "@/lib/supabase";

let passedFor: string | null = null;
let home: { userId: string; userName: string | null; hasChart: boolean } | null = null;
let listening = false;

function forget(): void {
  passedFor = null;
  home = null;
}

function listen(): void {
  if (listening) return;
  listening = true;
  try {
    supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null;
      if (uid === null || (passedFor !== null && uid !== passedFor)) forget();
    });
  } catch {
    // Supabase not configured: nothing is remembered, so nothing can go stale.
    listening = false;
  }
}

/** True once the tabs layout's sign-in and onboarding check has passed in this tab. */
export function tabsGatePassed(): boolean {
  return passedFor !== null;
}

/** True when that check passed for this account. */
export function tabsGatePassedFor(userId: string): boolean {
  return passedFor === userId;
}

export function markTabsGatePassed(userId: string): void {
  if (passedFor !== userId) home = null;
  passedFor = userId;
  listen();
}

export function resetSessionGate(): void {
  forget();
}

/** Today's greeting name and chart flag, as last loaded for the account the gate passed for. */
export function rememberedHome(): { userName: string | null; hasChart: boolean } | null {
  if (!home || home.userId !== passedFor) return null;
  return { userName: home.userName, hasChart: home.hasChart };
}

export function rememberHome(userId: string, userName: string | null, hasChart: boolean): void {
  home = { userId, userName, hasChart };
  listen();
}
