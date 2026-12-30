/**
 * The ritual tools someone has (candles, salt, a tarot deck…), chosen on the
 * Rituals page or in Account. Kept on the device for speed and in the account
 * so the choice follows them; it used to stay on the one device, and signing
 * out cleared it.
 */
import { supabase } from "./supabase";
import { fetchSetting, saveSetting } from "./syncedSettings";

const KEY = "mapped:my-tools";
const SETTING = "ritual-tools";
export type RitualTools = Record<string, boolean>;

function parse(raw: string | null): RitualTools | null {
  try {
    const v: unknown = JSON.parse(raw || "null");
    return v && typeof v === "object" && !Array.isArray(v) ? (v as RitualTools) : null;
  } catch {
    return null;
  }
}

async function userId(): Promise<string | null> {
  try {
    return (await supabase.auth.getSession()).data.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

/** What this device has, at once. */
export function localRitualTools(): RitualTools {
  try { return parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; }
}

/** The account's choice, or null when it has none (this device's is sent up). */
export async function accountRitualTools(): Promise<RitualTools | null> {
  const uid = await userId();
  if (!uid) return null;
  const theirs = parse(await fetchSetting(uid, SETTING));
  if (theirs) {
    try { localStorage.setItem(KEY, JSON.stringify(theirs)); } catch { /* storage unavailable */ }
    return theirs;
  }
  const mine = localRitualTools();
  if (Object.keys(mine).length) void saveSetting(uid, SETTING, JSON.stringify(mine));
  return null;
}

/** Throws when the device refuses it, so the page can say so. */
export function storeRitualTools(next: RitualTools): void {
  localStorage.setItem(KEY, JSON.stringify(next));
  void userId().then((uid) => { if (uid) return saveSetting(uid, SETTING, JSON.stringify(next)); });
}
