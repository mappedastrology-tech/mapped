// Account-synced user preferences.
//
// A thin wrapper over the `user_settings` table (user_id, key, value). Values
// are stored as JSON but the app only uses simple strings, so the helpers
// return/accept strings. localStorage remains the synchronous cache and the
// signed-out fallback; the account is the cross-device source of truth.
//
// Keys are the bare suffix (e.g. "oracle-deck"); the matching localStorage key
// is conventionally `mapped:<key>`.

import { supabase } from "@/lib/supabase";

// Changes that didn't reach the account, kept per user until they do. Without
// this the next visit read the account's older value back over a change made
// offline, or during an outage, and the change was gone.
const waitingKey = (userId: string) => `mapped:unsaved-settings:${userId}`;

/** null means "cleared". */
type Waiting = Record<string, string | null>;

function readWaiting(userId: string): Waiting {
  if (typeof window === "undefined") return {};
  try {
    const v = JSON.parse(localStorage.getItem(waitingKey(userId)) || "{}");
    return v && typeof v === "object" ? (v as Waiting) : {};
  } catch {
    return {};
  }
}

function setWaiting(userId: string, key: string, value: string | null | undefined): void {
  if (typeof window === "undefined") return;
  try {
    const all = readWaiting(userId);
    if (value === undefined) {
      if (!(key in all)) return;
      delete all[key];
    } else {
      all[key] = value;
    }
    if (Object.keys(all).length) localStorage.setItem(waitingKey(userId), JSON.stringify(all));
    else localStorage.removeItem(waitingKey(userId));
  } catch {
    // storage full or unavailable
  }
}

/** Write one setting (null clears it). True once the account has it. */
async function push(userId: string, key: string, value: string | null): Promise<boolean> {
  try {
    const { error } = value === null
      ? await supabase.from("user_settings").delete().eq("user_id", userId).eq("key", key)
      : await supabase
          .from("user_settings")
          .upsert(
            { user_id: userId, key, value, updated_at: new Date().toISOString() },
            { onConflict: "user_id,key" }
          );
    return !error;
  } catch {
    return false;
  }
}

async function write(userId: string, key: string, value: string | null): Promise<void> {
  setWaiting(userId, key, value);
  // Only stop waiting if nothing newer was chosen while this was on its way.
  if ((await push(userId, key, value)) && readWaiting(userId)[key] === value) setWaiting(userId, key, undefined);
}

/**
 * Read one account setting, and whether the answer can be trusted. `known` is
 * false when the account couldn't be reached: "nothing saved" and "couldn't
 * look" are different, and only the first may clear this device's copy.
 */
export async function readSetting(userId: string, key: string): Promise<{ known: boolean; value: string | null }> {
  const waiting = readWaiting(userId);
  if (key in waiting) {
    void write(userId, key, waiting[key]);
    return { known: true, value: waiting[key] };
  }
  try {
    const { data, error } = await supabase
      .from("user_settings")
      .select("value")
      .eq("user_id", userId)
      .eq("key", key)
      .maybeSingle();
    if (error) return { known: false, value: null };
    const v = data?.value;
    return { known: true, value: v == null ? null : typeof v === "string" ? v : String(v) };
  } catch {
    return { known: false, value: null };
  }
}

/** Read one account setting. Returns null if unset / offline / signed out. */
export async function fetchSetting(userId: string, key: string): Promise<string | null> {
  return (await readSetting(userId, key)).value;
}

/** Save one account setting; a save that fails is tried again on the next visit. */
export async function saveSetting(userId: string, key: string, value: string): Promise<void> {
  await write(userId, key, value);
}

/** Remove one account setting (e.g. clearing a saved fishing spot). */
export async function clearSetting(userId: string, key: string): Promise<void> {
  await write(userId, key, null);
}

/** Send every change that didn't reach the account, including ones no screen will read again. */
export async function sendWaitingSettings(userId: string): Promise<void> {
  for (const [key, value] of Object.entries(readWaiting(userId))) await write(userId, key, value);
}
