/**
 * Saved rituals: the heart on a ritual, on the Rituals page and on the
 * website's holiday posts.
 *
 * The device's own storage is the fast copy (the Rituals page reads it the
 * moment it opens); the saved_rituals table is what makes a save follow the
 * person to another device. Signed out, a save lives on this device only, and
 * the first sync after signing in carries it up to the account.
 *
 * Ids: a ritual from the app's library keeps its library id. A ritual saved
 * from a holiday post is "web:<post slug>:<ritual>", and its words travel with
 * it (content), because the library does not have it.
 */
import { supabase } from "./supabase";
import { canonicalRitualId } from "./ritualCatalog";

export interface SavedRitualContent {
  title: string;
  description: string;
  steps: string[];
  duration: string;
  toolsNeeded: string[];
  note?: string;
  /** The post it came from, e.g. { title: "Yule 2026", url: "/holidays/yule-2026" }. */
  from: { title: string; url: string };
}

export const SAVED_RITUALS_KEY = "mapped:saved-rituals";
const CONTENT_KEY = "mapped:saved-ritual-content";
/** The set this device last agreed with the account on, to tell a removal elsewhere from a new save here. */
const SYNCED_KEY = "mapped:saved-rituals-synced";
export const SAVED_RITUALS_EVENT = "mapped:saved-rituals-changed";
const TABLE = "saved_rituals";

const isWeb = (id: string) => id.startsWith("web:");
const norm = (id: string) => (isWeb(id) ? id : canonicalRitualId(id));

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ }
}

export function webRitualId(postSlug: string, ritualName: string): string {
  const name = ritualName.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `web:${postSlug}:${name}`;
}

export function getSavedRitualIds(): string[] {
  const raw = readJson<unknown>(SAVED_RITUALS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is string => typeof x === "string").map(norm))];
}

export function getSavedRitualContent(): Record<string, SavedRitualContent> {
  const raw = readJson<Record<string, SavedRitualContent>>(CONTENT_KEY, {});
  return raw && typeof raw === "object" ? raw : {};
}

function writeLocal(ids: string[], content: Record<string, SavedRitualContent>) {
  writeJson(SAVED_RITUALS_KEY, ids);
  const kept: Record<string, SavedRitualContent> = {};
  for (const id of ids) if (content[id]) kept[id] = content[id];
  writeJson(CONTENT_KEY, kept);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SAVED_RITUALS_EVENT));
}

async function signedInUser(): Promise<string | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.user?.id ?? null;
  } catch {
    return null;
  }
}

/** Save or unsave a ritual. Returns whether it is saved now. */
export async function toggleSavedRitual(rawId: string, content?: SavedRitualContent): Promise<boolean> {
  const id = norm(rawId);
  const ids = getSavedRitualIds();
  const all = getSavedRitualContent();
  const saving = !ids.includes(id);
  const nextIds = saving ? [...ids, id] : ids.filter((x) => x !== id);
  if (saving && content) all[id] = content;
  writeLocal(nextIds, all);

  const userId = await signedInUser();
  if (userId) {
    try {
      if (saving) {
        const { error } = await supabase.from(TABLE).upsert({ user_id: userId, ritual_id: id, content: all[id] ?? null });
        if (error) throw error;
      } else {
        const { error } = await supabase.from(TABLE).delete().eq("user_id", userId).eq("ritual_id", id);
        if (error) throw error;
      }
      const synced = new Set(readJson<string[]>(`${SYNCED_KEY}:${userId}`, []));
      if (saving) synced.add(id); else synced.delete(id);
      writeJson(`${SYNCED_KEY}:${userId}`, [...synced]);
    } catch {
      // Offline or the table is not there yet: the device copy stands, and the next sync carries it up.
    }
  }
  return saving;
}

/**
 * Bring this device and the account into line. A ritual on both stays; one
 * only on the account is pulled down; one only here is pushed up if it was
 * saved here since the last sync, or dropped if it was removed on another
 * device after the last sync.
 */
export async function syncSavedRituals(): Promise<void> {
  const userId = await signedInUser();
  if (!userId) return;
  try {
    const { data, error } = await supabase.from(TABLE).select("ritual_id, content").eq("user_id", userId);
    if (error) throw error;
    const rows = (data ?? []) as { ritual_id: string; content: SavedRitualContent | null }[];
    const remote = new Map(rows.map((r) => [norm(r.ritual_id), r.content]));
    const local = getSavedRitualIds();
    const content = getSavedRitualContent();
    const lastSynced = new Set(readJson<string[]>(`${SYNCED_KEY}:${userId}`, []));

    const keepLocal = local.filter((id) => remote.has(id) || !lastSynced.has(id));
    const toPush = keepLocal.filter((id) => !remote.has(id));
    const merged = [...keepLocal, ...[...remote.keys()].filter((id) => !keepLocal.includes(id))];
    for (const [id, c] of remote) if (c && !content[id]) content[id] = c;

    if (toPush.length) {
      const { error: pushError } = await supabase.from(TABLE).upsert(
        toPush.map((id) => ({ user_id: userId, ritual_id: id, content: content[id] ?? null })),
      );
      if (pushError) throw pushError;
    }
    writeLocal(merged, content);
    writeJson(`${SYNCED_KEY}:${userId}`, merged);
  } catch {
    // Leave the device copy as it is; nothing is lost by waiting for the next sync.
  }
}
