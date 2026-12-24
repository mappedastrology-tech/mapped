/**
 * Finished lessons and tests that haven't reached the database yet.
 *
 * Kept on the device so a dropped connection costs nothing but time: the save
 * is tried again when Learn next opens or the connection returns. Each entry
 * carries the account it belongs to, and is only ever saved to that account.
 *
 * Pure storage, no Supabase — ./progress decides when to try.
 */

interface UnsavedBase {
  /** One entry per key; saving the same lesson again replaces the first. */
  key: string;
  userId: string;
  /** When it was finished, ISO. Doubles as the mark that a row is ours. */
  at: string;
}

export interface UnsavedLesson extends UnsavedBase {
  kind: "lesson";
  courseId: string;
  lessonId: string;
  perfect: boolean;
  score: number;
  passed: boolean;
  attemptId: string;
  /** Whether this was a first completion, once that has been worked out. */
  isNew?: boolean;
}

export interface UnsavedFinal extends UnsavedBase {
  kind: "final";
  courseId: string;
  title: string;
  score: number;
  passed: boolean;
  attemptId: string;
  code: string;
}

/** XP for something that did save. */
export interface UnsavedXp extends UnsavedBase {
  kind: "xp";
  xp: number;
}

export type UnsavedItem = UnsavedLesson | UnsavedFinal | UnsavedXp;

const KEY = "mapped:learn:unsaved";

function read(): UnsavedItem[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((i) => i && typeof i.key === "string" && typeof i.userId === "string") : [];
  } catch {
    return [];
  }
}

function write(list: UnsavedItem[]): void {
  if (typeof localStorage === "undefined") return;
  try {
    if (list.length === 0) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* private mode or full storage: the screen still says it didn't save */
  }
}

const same = (a: UnsavedItem, key: string, userId?: string) => a.key === key && (!userId || a.userId === userId);

export function addUnsaved(item: UnsavedItem): void {
  write([...read().filter((i) => !same(i, item.key, item.userId)), item]);
}

export function removeUnsaved(key: string): void {
  write(read().filter((i) => !same(i, key)));
}

export function unsavedFor(userId: string): UnsavedItem[] {
  return read().filter((i) => i.userId === userId);
}
