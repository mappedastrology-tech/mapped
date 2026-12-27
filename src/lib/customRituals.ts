/**
 * Custom Rituals — storage layer for wizard-generated rituals.
 *
 * Manages: saved custom rituals, rotation toggle, wizard history (last 10).
 * Storage: localStorage is the fast, always-available source of truth;
 * Supabase (custom_rituals table) is the durable backup, synced
 * fire-and-forget on every mutation and merged on login/startup.
 */

import { supabase } from "./supabase";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface CustomRitual {
  id: string;
  title: string;
  duration: string;       // e.g. "15 minutes"
  materials: string;      // e.g. "candle, paper, water"
  whyThisForYou: string;  // the italic preamble
  steps: string[];
  affirmation: string;
  astroFootnote: string;
  // Metadata
  createdAt: string;      // ISO date
  intentionText: string;  // original user input
  bodyLevel: "mostly_body" | "mostly_mind" | "both";
  tools: string[];
  minutes: number;
  timing: string;
  // Rotation
  inRotation: boolean;
  // User-editable
  notes?: string;
  // Tags for rotation matching
  tags?: string[];
}

export interface WizardHistoryEntry {
  id: string;
  ritual: CustomRitual;
  createdAt: string;
  saved: boolean;
}

// ─── Storage keys ──────────────────────────────────────────────────────────────

const CUSTOM_RITUALS_KEY = "mapped:custom-rituals";
const WIZARD_HISTORY_KEY = "mapped:wizard-history";

// ─── Custom Rituals CRUD ───────────────────────────────────────────────────────

export function getCustomRituals(): CustomRitual[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(CUSTOM_RITUALS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveCustomRitual(ritual: CustomRitual): void {
  const rituals = getCustomRituals();
  const existing = rituals.findIndex(r => r.id === ritual.id);
  if (existing >= 0) {
    rituals[existing] = ritual;
  } else {
    rituals.unshift(ritual);
  }
  localStorage.setItem(CUSTOM_RITUALS_KEY, JSON.stringify(rituals));
  pushCustomRitualToSupabase(ritual).catch(() => {});
}

export function updateCustomRitual(id: string, updates: Partial<Pick<CustomRitual, "title" | "notes">>): void {
  const rituals = getCustomRituals();
  const ritual = rituals.find(r => r.id === id);
  if (!ritual) return;
  if (updates.title !== undefined) ritual.title = updates.title;
  if (updates.notes !== undefined) ritual.notes = updates.notes;
  localStorage.setItem(CUSTOM_RITUALS_KEY, JSON.stringify(rituals));
  pushCustomRitualToSupabase(ritual).catch(() => {});
}

export function deleteCustomRitual(id: string): void {
  const rituals = getCustomRituals().filter(r => r.id !== id);
  localStorage.setItem(CUSTOM_RITUALS_KEY, JSON.stringify(rituals));
  deleteCustomRitualFromSupabase(id).catch(() => {});
}

export function toggleRitualRotation(id: string): boolean {
  const rituals = getCustomRituals();
  const ritual = rituals.find(r => r.id === id);
  if (!ritual) return false;
  ritual.inRotation = !ritual.inRotation;
  localStorage.setItem(CUSTOM_RITUALS_KEY, JSON.stringify(rituals));
  pushCustomRitualToSupabase(ritual).catch(() => {});
  return ritual.inRotation;
}

// ─── Supabase Sync (dual-write: localStorage primary, Supabase backup) ────────

const CUSTOM_RITUALS_TABLE = "custom_rituals";

/**
 * Push a single ritual to Supabase (fire-and-forget).
 * No-ops silently when signed out or offline.
 */
export async function pushCustomRitualToSupabase(ritual: CustomRitual): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return; // Not logged in — skip silently

    const { error } = await supabase.from(CUSTOM_RITUALS_TABLE).upsert({
      id: ritual.id,
      user_id: session.user.id,
      data: ritual, // full payload as JSONB
      created_at: ritual.createdAt || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
    if (!error) writeIds(syncedKey(session.user.id), readIds(syncedKey(session.user.id)).add(ritual.id));
  } catch {
    // Network error — local copy is fine, will sync later
  }
}

/**
 * Two small lists per account, as saved tarot readings have: the ids the
 * account is known to have had, and deletes still to reach it. Without them a
 * ritual deleted with no connection came back on the next visit, and one
 * deleted on a phone was put back by the laptop.
 */
const syncedKey = (userId: string) => `mapped:custom-rituals-synced:${userId}`;
const deletedKey = (userId: string) => `mapped:custom-rituals-deleted:${userId}`;

function readIds(key: string): Set<string> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return new Set(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}
function writeIds(key: string, ids: Iterable<string>): void {
  try { localStorage.setItem(key, JSON.stringify([...ids])); } catch { /* storage unavailable */ }
}

/** Delete the account's copy of a ritual; one that can't be reached is finished by the next sync. */
export async function deleteCustomRitualFromSupabase(id: string): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;
    const key = deletedKey(session.user.id);
    writeIds(key, readIds(key).add(id));

    const { error } = await supabase
      .from(CUSTOM_RITUALS_TABLE)
      .delete()
      .eq("id", id)
      .eq("user_id", session.user.id);
    if (!error) {
      const left = readIds(key);
      left.delete(id);
      writeIds(key, left);
    }
  } catch {
    // Offline: it stays on the deleted list.
  }
}

/**
 * Full sync on login or app startup.
 * 1. Finish deletes that didn't reach the account
 * 2. Drop rituals deleted on another device
 * 3. Pull remote-only rituals, push local-only ones
 */
export async function syncCustomRituals(): Promise<{ pushed: number; pulled: number }> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return { pushed: 0, pulled: 0 };

    const userId = session.user.id;
    const waiting = readIds(deletedKey(userId));
    if (waiting.size > 0) {
      const { error: delError } = await supabase.from(CUSTOM_RITUALS_TABLE)
        .delete().eq("user_id", userId).in("id", [...waiting]);
      if (delError) throw delError;
      writeIds(deletedKey(userId), []);
    }

    const { data: remoteRows, error } = await supabase
      .from(CUSTOM_RITUALS_TABLE)
      .select("*")
      .eq("user_id", userId);
    if (error) throw error;

    const deletedNow = readIds(deletedKey(userId));
    const remoteRecords = ((remoteRows || []) as { id: string; data: CustomRitual }[]).filter((r) => !deletedNow.has(r.id));
    const remoteIds = new Set(remoteRecords.map((r) => r.id));
    const synced = readIds(syncedKey(userId));
    const before = getCustomRituals();
    const local = before.filter((r) => remoteIds.has(r.id) || !synced.has(r.id));
    const localIds = new Set(local.map((r) => r.id));

    const toPull = remoteRecords
      .filter((r) => !localIds.has(r.id) && r.data)
      .map((r) => ({ ...r.data, id: r.id }));
    if (toPull.length > 0 || local.length !== before.length) {
      const merged = [...local, ...toPull];
      merged.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
      try {
        localStorage.setItem(CUSTOM_RITUALS_KEY, JSON.stringify(merged));
      } catch {}
    }
    writeIds(syncedKey(userId), remoteIds);

    // Push local-only rituals to Supabase
    const toPush = local.filter((r) => !remoteIds.has(r.id));
    if (toPush.length > 0) {
      const { error: pushError } = await supabase.from(CUSTOM_RITUALS_TABLE).upsert(
        toPush.map((r) => ({
          id: r.id,
          user_id: userId,
          data: r,
          created_at: r.createdAt || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })),
        { onConflict: "id" }
      );
      if (pushError) throw pushError;
      writeIds(syncedKey(userId), [...remoteIds, ...toPush.map((r) => r.id)]);
    }

    return { pushed: toPush.length, pulled: toPull.length };
  } catch {
    return { pushed: 0, pulled: 0 };
  }
}

export function getRotationRituals(): CustomRitual[] {
  return getCustomRituals().filter(r => r.inRotation);
}

// ─── Wizard History ────────────────────────────────────────────────────────────

export function getWizardHistory(): WizardHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(WIZARD_HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function addToWizardHistory(ritual: CustomRitual, saved: boolean): void {
  const history = getWizardHistory();
  // Remove if already exists (re-spin)
  const filtered = history.filter(h => h.id !== ritual.id);
  filtered.unshift({
    id: ritual.id,
    ritual,
    createdAt: new Date().toISOString(),
    saved,
  });
  // Keep last 10
  const trimmed = filtered.slice(0, 10);
  try { localStorage.setItem(WIZARD_HISTORY_KEY, JSON.stringify(trimmed)); } catch { /* full: the ritual itself still shows */ }
}

export function markHistoryAsSaved(id: string): void {
  const history = getWizardHistory();
  const entry = history.find(h => h.id === id);
  if (entry) {
    entry.saved = true;
    localStorage.setItem(WIZARD_HISTORY_KEY, JSON.stringify(history));
  }
}

// ─── Showing a saved ritual like a library one ─────────────────────────────────

/** A saved custom ritual in the shape the ritual page's detail card reads. */
export interface CustomRitualCard {
  id: string;
  title: string;
  description: string;
  steps: string[];
  mood: string;
  element: string;
  duration?: string;
  toolsNeeded: string[];
  affirmation?: string;
  afterInstructions?: string;
  isCustom: true;
}

/**
 * Rituals saved from the builder were written to localStorage and then shown
 * nowhere. This turns one into the card shape the library uses, so "My
 * rituals" opens them exactly like any other ritual.
 */
export function customRitualToCard(r: CustomRitual): CustomRitualCard {
  return {
    id: r.id,
    title: stripMarkdown(r.title || "") || "My ritual",
    description: stripMarkdown(r.whyThisForYou || ""),
    steps: (r.steps || []).map(stripMarkdown),
    mood: "",
    element: "spirit",
    duration: r.duration || (r.minutes ? `${r.minutes} min` : undefined),
    toolsNeeded: (r.materials || "").split(",").map((s) => stripMarkdown(s.trim())).filter(Boolean),
    affirmation: stripMarkdown(r.affirmation || "") || undefined,
    afterInstructions: stripMarkdown(r.astroFootnote || "") || undefined,
    isCustom: true,
  };
}

// ─── Markdown ──────────────────────────────────────────────────────────────────

/**
 * Plain text from a line the model may have dressed in markdown.
 *
 * The builder's output was shown raw, so emphasis arrived as literal
 * asterisks ("*You don't have a candle…*"). Ritual text never needs an
 * asterisk, so any left over after unwrapping emphasis — including a half
 * of a pair still streaming in — is dropped.
 */
export function stripMarkdown(line: string): string {
  return line
    .replace(/^#{1,6}\s+/, "")
    .replace(/^>\s?/, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/(^|[^\w])_(?=\S)(.+?)(?<=\S)_(?!\w)/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * What to show while the builder is still writing: the title, the "why" and
 * the steps so far, with the TITLE:/WHY:/STEPS: labels and any markdown taken
 * out. (They used to scroll past raw behind a "One sec.")
 */
export function previewWizardStream(text: string): { title: string; why: string; steps: string[] } {
  const out = { title: "", why: "", steps: [] as string[] };
  if (isCrisisReply(text)) return out; // same rule as the final check
  let section = "";
  for (const raw of text.split("\n")) {
    const line = stripMarkdown(raw.trim());
    if (!line) continue;
    const m = line.match(/^(TITLE|TIME|WHY|STEPS|AFFIRMATION|ASTRO):\s*(.*)$/);
    if (m) {
      section = m[1];
      if (section === "TITLE") out.title = m[2];
      else if (section === "WHY") out.why = m[2];
      continue;
    }
    // A label that has only half arrived ("STE").
    if (/^[A-Z]{1,12}$/.test(line)) continue;
    if (section === "WHY") out.why = `${out.why} ${line}`.trim();
    else if (section === "STEPS") {
      const step = line.match(/^\d+[.)]\s*(.*)/);
      if (step) out.steps.push(step[1]);
      else if (out.steps.length > 0) out.steps[out.steps.length - 1] += ` ${line}`;
    }
  }
  return out;
}

// ─── Parse wizard output into CustomRitual ─────────────────────────────────────

/**
 * True when the wizard answered with its crisis reply instead of a ritual.
 * The model is told to start with "CRISIS:", but a leading newline or a bold
 * "**CRISIS:**" used to slip past a bare startsWith and get parsed as a
 * ritual titled "Custom Ritual" — the help lines rendered as steps.
 */
export function isCrisisReply(rawText: string): boolean {
  return /^\s*[*_#>\s]*CRISIS:/.test(rawText);
}

/** The crisis reply with its marker removed. */
export function stripCrisisMarker(rawText: string): string {
  return rawText.replace(/^\s*[*_#>\s]*CRISIS:[*_]*\s*/, "").trim();
}

export function parseWizardOutput(
  rawText: string,
  inputs: {
    intentionText: string;
    bodyLevel: "mostly_body" | "mostly_mind" | "both";
    tools: string[];
    minutes: number;
    timing: string;
  },
): CustomRitual | null {
  try {
    // Check for crisis response
    if (isCrisisReply(rawText)) {
      return null; // Signal to show crisis response instead
    }

    // Markdown out first, so "**TITLE:**" still reads as a label and no
    // asterisks reach the saved ritual.
    const lines = rawText.split("\n").map(l => stripMarkdown(l.trim())).filter(Boolean);

    let title = "";
    let duration = "";
    let materials = "";
    let whyThisForYou = "";
    const steps: string[] = [];
    let affirmation = "";
    let astroFootnote = "";

    let section = "";

    for (const line of lines) {
      if (line.startsWith("TITLE:")) {
        title = line.replace("TITLE:", "").trim();
        section = "title";
      } else if (line.startsWith("TIME:")) {
        const timeLine = line.replace("TIME:", "").trim();
        const parts = timeLine.split("·").map(p => p.trim());
        duration = parts[0] || timeLine;
        materials = parts.slice(1).join(", ") || "";
        section = "time";
      } else if (line.startsWith("WHY:")) {
        whyThisForYou = line.replace("WHY:", "").trim();
        section = "why";
      } else if (line.startsWith("STEPS:")) {
        section = "steps";
      } else if (line.startsWith("AFFIRMATION:")) {
        affirmation = line.replace("AFFIRMATION:", "").trim().replace(/^[""]|[""]$/g, "");
        section = "affirmation";
      } else if (line.startsWith("ASTRO:")) {
        astroFootnote = line.replace("ASTRO:", "").trim();
        section = "astro";
      } else {
        // Continuation of current section
        if (section === "why") {
          whyThisForYou += " " + line;
        } else if (section === "steps") {
          // Parse numbered steps
          const stepMatch = line.match(/^\d+\.\s*(.+)/);
          if (stepMatch) {
            steps.push(stepMatch[1]);
          } else if (steps.length > 0) {
            // Continuation of previous step
            steps[steps.length - 1] += " " + line;
          }
        } else if (section === "affirmation") {
          affirmation += " " + line;
          affirmation = affirmation.replace(/^[""]|[""]$/g, "");
        } else if (section === "astro") {
          astroFootnote += " " + line;
        }
      }
    }

    // Fallback: if parsing didn't find structured output, treat whole text as a single ritual
    if (!title && lines.length > 0) {
      title = "Custom Ritual";
      whyThisForYou = "Generated for you based on your intention and the current sky.";
      // Try to extract steps from numbered lines anywhere in the text
      for (const line of lines) {
        const stepMatch = line.match(/^\d+\.\s*(.+)/);
        if (stepMatch) steps.push(stepMatch[1]);
      }
    }
    // Nothing to do in it (the answer was cut off, or wasn't a ritual).
    if (steps.length === 0) return null;

    return {
      id: `wizard-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      duration,
      materials,
      whyThisForYou,
      steps,
      affirmation,
      astroFootnote,
      createdAt: new Date().toISOString(),
      intentionText: inputs.intentionText,
      bodyLevel: inputs.bodyLevel,
      tools: inputs.tools,
      minutes: inputs.minutes,
      timing: inputs.timing,
      inRotation: false,
    };
  } catch {
    return null;
  }
}
