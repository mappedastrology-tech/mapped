import { supabase } from "@/lib/supabase";
import { ask, DUPLICATE, freshStamp, learnUser, newId, sameInstant } from "./learnDb";
import { REVIEW_INTERVALS } from "./review";
import { awardXp } from "./activityStore";
import { XP_LESSON, XP_FINAL_BONUS, XP_PERFECT } from "./stats";
import { addUnsaved, removeUnsaved, unsavedFor, type UnsavedFinal, type UnsavedItem, type UnsavedLesson, type UnsavedXp } from "./unsaved";
import type { CourseProgress, CertificateRecord } from "./types";

/**
 * Supabase-backed progress for the Learning Library. All reads/writes are
 * RLS-scoped to the signed-in user.
 *
 * Three rules keep finished lessons safe:
 *   1. A read that failed is never treated as "nothing there". Nothing is
 *      written on top of progress that could not be read.
 *   2. A save only lands on the version of the row it read. If another tab or
 *      device saved in between, it reads again and adds to what it finds.
 *   3. A save that didn't happen says so, is kept on the device, and is tried
 *      again — it is never reported as done.
 *
 * Each finished lesson also has its own row in lesson_reviews (one per lesson,
 * written once), and no save can overwrite another lesson's row. So the list of
 * finished lessons is always the union of the two, which also brings back
 * lessons that went missing from course_progress before these rules existed.
 */

const DAY_MS = 86_400_000;

interface ProgressRow {
  course_id: string;
  completed_lesson_ids: string[] | null;
  last_lesson_id: string | null;
  best_score: number | null;
  started_at: string;
  updated_at: string;
  completed_at: string | null;
}

interface ReviewRow { course_id: string; lesson_id: string; updated_at: string }

const PROGRESS_COLUMNS = "course_id, completed_lesson_ids, last_lesson_id, best_score, started_at, updated_at, completed_at";

function toProgress(r: ProgressRow): CourseProgress {
  return {
    courseId: r.course_id,
    completedLessonIds: r.completed_lesson_ids ?? [],
    lastLessonId: r.last_lesson_id,
    bestScore: r.best_score,
    startedAt: r.started_at,
    updatedAt: r.updated_at,
    completedAt: r.completed_at,
  };
}

/** Add any finished lesson that has a review row but is missing from the list. */
export function withReviewedLessons(
  progress: Record<string, CourseProgress>,
  reviews: readonly ReviewRow[],
): Record<string, CourseProgress> {
  const out = { ...progress };
  for (const r of reviews) {
    const have = out[r.course_id];
    if (!have) {
      out[r.course_id] = {
        courseId: r.course_id, completedLessonIds: [r.lesson_id], lastLessonId: r.lesson_id,
        bestScore: null, startedAt: r.updated_at, updatedAt: r.updated_at, completedAt: null,
      };
    } else if (!have.completedLessonIds.includes(r.lesson_id)) {
      out[r.course_id] = { ...have, completedLessonIds: [...have.completedLessonIds, r.lesson_id] };
    }
  }
  return out;
}

/** Everything saved for this person, and whether it could actually be read. */
export async function readAllProgress(): Promise<{ ok: boolean; progress: Record<string, CourseProgress> }> {
  const user = await learnUser();
  if (user.status === "out") return { ok: true, progress: {} };
  if (user.status === "unknown") return { ok: false, progress: {} };
  const [rows, reviews] = await Promise.all([
    ask<ProgressRow[]>(() => supabase.from("course_progress").select(PROGRESS_COLUMNS).eq("user_id", user.id)),
    ask<ReviewRow[]>(() => supabase.from("lesson_reviews").select("course_id, lesson_id, updated_at").eq("user_id", user.id)),
  ]);
  if (rows.error || !rows.data) return { ok: false, progress: {} };
  const out: Record<string, CourseProgress> = {};
  for (const r of rows.data) out[r.course_id] = toProgress(r);
  return { ok: true, progress: withReviewedLessons(out, reviews.data ?? []) };
}

/**
 * Map of courseId → progress for the signed-in user. Empty when it can't be
 * read, so only use this to decorate a screen — never to decide what to save.
 */
export async function getAllProgress(): Promise<Record<string, CourseProgress>> {
  return (await readAllProgress()).progress;
}

export async function getProgress(courseId: string): Promise<CourseProgress | null> {
  const all = await getAllProgress();
  return all[courseId] ?? null;
}

/* ── Saving ─────────────────────────────────────────────────────────────── */

export type SaveStatus =
  | "saved"
  /** Not saved. It is kept on this device and tried again later. */
  | "failed"
  /** Nobody is signed in, so there is nowhere to save it. */
  | "signed-out";

export interface LessonSave {
  status: SaveStatus;
  /** The first time this lesson was finished — the only time it earns XP. */
  isNewCompletion: boolean;
  /** False when the lesson saved but its XP is still waiting to be added. */
  xpSaved: boolean;
  /** Pass to retrySave() after a failure. */
  retryKey: string | null;
}

export interface FinalSave {
  status: SaveStatus;
  certificate: CertificateRecord | null;
  xpSaved: boolean;
  retryKey: string | null;
}

/** One save at a time in this tab, so two of them can't interleave. */
let queue: Promise<unknown> = Promise.resolve();
function inTurn<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.catch(() => undefined);
  return run;
}

/**
 * Change one course's row without losing anyone else's change to it.
 *
 * `change` gets the row as it is now (null if there isn't one) and returns the
 * columns to write. The update only applies while updated_at is still the one
 * that was read; otherwise it reads again and starts over.
 */
async function changeCourseRow(
  userId: string,
  courseId: string,
  change: (now: ProgressRow | null) => Record<string, unknown>,
): Promise<boolean> {
  for (let round = 0; round < 6; round++) {
    const { data: row, error } = await ask<ProgressRow>(() =>
      supabase.from("course_progress").select(PROGRESS_COLUMNS).eq("user_id", userId).eq("course_id", courseId).maybeSingle(),
    );
    if (error) return false;
    const values = { ...change(row), updated_at: freshStamp() };
    if (!row) {
      const { error: failed } = await ask(() =>
        supabase.from("course_progress").insert({ user_id: userId, course_id: courseId, started_at: values.updated_at, ...values }),
      );
      if (!failed) return true;
      if (failed.code === DUPLICATE) continue;
      return false;
    }
    const { data: written, error: failed } = await ask<{ course_id: string }[]>(() =>
      supabase
        .from("course_progress")
        .update(values)
        .eq("user_id", userId)
        .eq("course_id", courseId)
        .eq("updated_at", row.updated_at)
        .select("course_id"),
    );
    if (failed) return false;
    if (written && written.length > 0) return true;
  }
  return false;
}

/** Log a quiz or final-test attempt (lessonId null = final test). The id is
 *  made here, so sending the same attempt twice still logs it once. */
async function logAttempt(userId: string, item: UnsavedLesson | UnsavedFinal): Promise<boolean> {
  const { error } = await ask(() =>
    supabase.from("quiz_attempts").upsert(
      {
        id: item.attemptId,
        user_id: userId,
        course_id: item.courseId,
        lesson_id: item.kind === "lesson" ? item.lessonId : null,
        score: item.score,
        passed: item.passed,
        created_at: item.at,
      },
      { onConflict: "id", ignoreDuplicates: true },
    ),
  );
  return !error;
}

/** XP that couldn't be added is kept and tried again; the lesson still counts. */
async function giveXp(userId: string, xp: number, at: string): Promise<boolean> {
  if (await awardXp(xp, 1, at)) return true;
  addUnsaved({ kind: "xp", key: `xp:${newId()}`, userId, xp, at });
  return false;
}

async function saveLesson(item: UnsavedLesson): Promise<LessonSave> {
  const failed: LessonSave = { status: "failed", isNewCompletion: false, xpSaved: false, retryKey: item.key };
  const { userId, courseId, lessonId } = item;

  // What is already there. Without this answer nothing gets written at all.
  const before = await ask<ReviewRow[]>(() =>
    supabase.from("lesson_reviews").select("course_id, lesson_id, updated_at").eq("user_id", userId).eq("course_id", courseId),
  );
  if (before.error || !before.data) return failed;
  const mine = before.data.find((r) => r.lesson_id === lessonId);
  // Seen before, unless the row is from an earlier try at saving this same one.
  const hadReview = !!mine && !sameInstant(mine.updated_at, item.at);

  // The lesson's own row: first review tomorrow, left alone if it exists.
  if (!mine) {
    const added = await ask(() =>
      supabase.from("lesson_reviews").upsert(
        {
          user_id: userId, course_id: courseId, lesson_id: lessonId,
          due_at: new Date(Date.parse(item.at) + REVIEW_INTERVALS[0] * DAY_MS).toISOString(),
          interval_days: REVIEW_INTERVALS[0],
          updated_at: item.at,
        },
        { onConflict: "user_id,course_id,lesson_id", ignoreDuplicates: true },
      ),
    );
    if (added.error) return failed;
  }

  let isNew = false;
  const wrote = await changeCourseRow(userId, courseId, (row) => {
    const done = new Set(row?.completed_lesson_ids ?? []);
    isNew = item.isNew ?? (!done.has(lessonId) && !hadReview);
    // Settled the first time and kept, so a retry can't change its mind once
    // the lesson is in the row.
    item.isNew = isNew;
    for (const r of before.data!) done.add(r.lesson_id);
    done.add(lessonId);
    return { completed_lesson_ids: [...done], last_lesson_id: lessonId };
  });
  if (!wrote) return failed;

  // History only: a missed log entry doesn't undo a saved lesson.
  await logAttempt(userId, item);

  const xpSaved = isNew ? await giveXp(userId, XP_LESSON + (item.perfect ? XP_PERFECT : 0), item.at) : true;
  return { status: "saved", isNewCompletion: isNew, xpSaved, retryKey: null };
}

/**
 * Save a finished lesson: the lesson itself, its first review, the quiz score
 * and (first time only) the XP.
 *
 * @param perfect Every question right on the first try — earns a small bonus,
 *   and only on the first completion, so it cannot be farmed by retaking.
 */
export async function saveLessonResult(input: {
  courseId: string; lessonId: string; perfect: boolean; score: number; passed: boolean;
}): Promise<LessonSave> {
  const user = await learnUser();
  if (user.status === "out") return { status: "signed-out", isNewCompletion: false, xpSaved: false, retryKey: null };
  const key = `lesson:${input.courseId}:${input.lessonId}`;
  // Finished before but never saved: carry on with that one, so it keeps the
  // day and the XP it was first finished with.
  const waiting = unsavedFor(user.id).find((i): i is UnsavedLesson => i.key === key && i.kind === "lesson");
  const item: UnsavedLesson = waiting ?? { kind: "lesson", key, userId: user.id, at: freshStamp(), attemptId: newId(), ...input };
  // Written down before the first request, so closing the app halfway through
  // a slow save doesn't lose the lesson either.
  addUnsaved(item);
  if (user.status === "unknown") return { status: "failed", isNewCompletion: false, xpSaved: false, retryKey: item.key };
  return inTurn(() => settle(item)) as Promise<LessonSave>;
}

const CERT_COLUMNS = "id, course_id, course_title, score, code, issued_at";
interface CertRow { id: string; course_id: string; course_title: string; score: number; code: string; issued_at: string }

function toCertificate(c: CertRow): CertificateRecord {
  return {
    id: c.id, courseId: c.course_id, courseTitle: c.course_title,
    score: c.score, code: c.code, issuedAt: c.issued_at,
  };
}

/** Short, human-readable verification code, e.g. MPD-7F3A9C. */
function makeCertCode(): string {
  const s = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, "0");
  return `MPD-${s}`;
}

async function saveFinal(item: UnsavedFinal): Promise<FinalSave> {
  const failed: FinalSave = { status: "failed", certificate: null, xpSaved: false, retryKey: item.key };
  const { userId, courseId } = item;

  const wrote = await changeCourseRow(userId, courseId, (row) => ({
    // Only the score columns. The finished lessons are never part of this
    // write: they used to be copied back in from a read that could have failed.
    best_score: Math.max(row?.best_score ?? 0, item.score),
    ...(item.passed && !row?.completed_at ? { completed_at: item.at } : {}),
  }));
  if (!wrote) return failed;
  await logAttempt(userId, item);
  if (!item.passed) return { status: "saved", certificate: null, xpSaved: true, retryKey: null };

  // One certificate per course: added if there isn't one, then read back.
  const added = await ask(() =>
    supabase.from("certificates").upsert(
      { user_id: userId, course_id: courseId, course_title: item.title, score: item.score, code: item.code },
      { onConflict: "user_id,course_id", ignoreDuplicates: true },
    ),
  );
  if (added.error) return failed;
  const { data: cert, error } = await ask<CertRow>(() =>
    supabase.from("certificates").select(CERT_COLUMNS).eq("user_id", userId).eq("course_id", courseId).maybeSingle(),
  );
  if (error || !cert) return failed;

  // The bonus goes with the certificate this pass created, not a retake.
  const isNew = cert.code === item.code;
  const xpSaved = isNew ? await giveXp(userId, XP_FINAL_BONUS, item.at) : true;
  return { status: "saved", certificate: toCertificate(cert), xpSaved, retryKey: null };
}

/**
 * Save a final-test result: best score, completion, and a certificate the
 * first time the learner passes. Resolves with the certificate if there is one
 * (new or earlier).
 */
export async function saveFinalResult(input: {
  courseId: string; title: string; score: number; passed: boolean;
}): Promise<FinalSave> {
  const user = await learnUser();
  if (user.status === "out") return { status: "signed-out", certificate: null, xpSaved: false, retryKey: null };
  const at = freshStamp();
  const item: UnsavedFinal = {
    kind: "final", key: `final:${input.courseId}:${at}`, userId: user.id, at, attemptId: newId(), code: makeCertCode(), ...input,
  };
  addUnsaved(item);
  if (user.status === "unknown") return { status: "failed", certificate: null, xpSaved: false, retryKey: item.key };
  return inTurn(() => settle(item)) as Promise<FinalSave>;
}

/* ── Trying again ───────────────────────────────────────────────────────── */

async function saveXp(item: UnsavedXp): Promise<LessonSave> {
  const ok = await awardXp(item.xp, 1, item.at);
  return { status: ok ? "saved" : "failed", isNewCompletion: false, xpSaved: ok, retryKey: ok ? null : item.key };
}

/** Run a save and forget or keep its device copy depending on how it went. */
async function settle(item: UnsavedItem): Promise<LessonSave | FinalSave> {
  let result: LessonSave | FinalSave;
  try {
    result = item.kind === "lesson" ? await saveLesson(item) : item.kind === "final" ? await saveFinal(item) : await saveXp(item);
  } catch {
    result = { status: "failed", isNewCompletion: false, certificate: null, xpSaved: false, retryKey: item.key };
  }
  if (result.status === "saved") removeUnsaved(item.key);
  else addUnsaved(item);
  return result;
}

/**
 * Try one failed save again. Null when it is no longer waiting, which means it
 * already went through in the background.
 */
export async function retrySave(key: string): Promise<LessonSave | FinalSave | null> {
  const user = await learnUser();
  if (user.status === "out") return { status: "signed-out", isNewCompletion: false, certificate: null, xpSaved: false, retryKey: null };
  if (user.status === "unknown") return { status: "failed", isNewCompletion: false, certificate: null, xpSaved: false, retryKey: key };
  return inTurn(async () => {
    const item = unsavedFor(user.id).find((i) => i.key === key);
    return item ? settle(item) : null;
  });
}

/**
 * Save anything still waiting on this device. Called when Learn opens and when
 * the connection comes back. Resolves to how many went through.
 */
export async function flushUnsaved(): Promise<number> {
  const user = await learnUser();
  if (user.status !== "in" || unsavedFor(user.id).length === 0) return 0;
  return inTurn(async () => {
    let saved = 0;
    // Read again inside the turn: a save in progress may have finished one.
    for (const item of unsavedFor(user.id)) {
      const { status } = await settle(item);
      if (status === "saved") saved++;
      else break; // still offline; the rest would only fail the same way
    }
    return saved;
  });
}

export async function readCertificates(): Promise<{ ok: boolean; certificates: CertificateRecord[] }> {
  const user = await learnUser();
  if (user.status === "out") return { ok: true, certificates: [] };
  if (user.status === "unknown") return { ok: false, certificates: [] };
  const { data, error } = await ask<CertRow[]>(() =>
    supabase.from("certificates").select(CERT_COLUMNS).eq("user_id", user.id).order("issued_at", { ascending: false }),
  );
  if (error || !data) return { ok: false, certificates: [] };
  return { ok: true, certificates: data.map(toCertificate) };
}
