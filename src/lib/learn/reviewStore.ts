import { supabase } from "@/lib/supabase";
import { countReviewCards, filterLiveReviews, lessonKey, nextIntervalForGrade, type DueReview, type ReviewGrade } from "./review";
import { ask, freshStamp, learnUser } from "./learnDb";

/**
 * Supabase persistence for the spaced-repetition review queue. Pure logic lives
 * in ./review; a lesson's first review is scheduled with the lesson itself, in
 * ./progress.
 */

const DAY_MS = 86_400_000;

export type ReviewRead =
  | { status: "ok"; due: DueReview[] }
  | { status: "signed-out" }
  /** Could not be read — which is not the same as nothing being due. */
  | { status: "failed" };

/** Lessons whose review is due now (oldest first), filtered to live content. */
export async function readDueReviews(): Promise<ReviewRead> {
  const user = await learnUser();
  if (user.status === "out") return { status: "signed-out" };
  if (user.status === "unknown") return { status: "failed" };
  const { data, error } = await ask<{ course_id: string; lesson_id: string; interval_days: number }[]>(() =>
    supabase
      .from("lesson_reviews")
      .select("course_id, lesson_id, interval_days, due_at")
      .eq("user_id", user.id)
      .lte("due_at", new Date().toISOString())
      .order("due_at", { ascending: true }),
  );
  if (error || !data) return { status: "failed" };
  return {
    status: "ok",
    due: filterLiveReviews(data.map((r) => ({ courseId: r.course_id, lessonId: r.lesson_id, intervalDays: r.interval_days }))),
  };
}

/** Cards due now, for the count on the Learn home. 0 if it can't be read. */
export async function getDueCardCount(): Promise<number> {
  const read = await readDueReviews();
  return read.status === "ok" ? countReviewCards(read.due) : 0;
}

/** Fill in each lesson's current interval, for lessons that weren't picked by
 *  due date (weak-spot practice). Null if it can't be read. */
export async function withIntervals(lessons: DueReview[]): Promise<DueReview[] | null> {
  const user = await learnUser();
  if (user.status !== "in") return null;
  if (lessons.length === 0) return lessons;
  const { data, error } = await ask<{ course_id: string; lesson_id: string; interval_days: number }[]>(() =>
    supabase.from("lesson_reviews").select("course_id, lesson_id, interval_days").eq("user_id", user.id),
  );
  if (error || !data) return null;
  const days = new Map(data.map((r) => [lessonKey({ courseId: r.course_id, lessonId: r.lesson_id }), r.interval_days]));
  return lessons.map((l) => ({ ...l, intervalDays: days.get(lessonKey(l)) }));
}

/**
 * Schedule a lesson's next review from a self-rated grade. Resolves to whether
 * it was saved.
 *
 * The new interval is worked out from the one the lesson had when the session
 * began (`review.intervalDays`), never from the database again: two cards come
 * from each lesson, and stepping on from the first card's result put a lesson
 * rated "Easy" then "Good" further out than one rated "Easy" twice.
 */
export async function recordReviewGrade(review: DueReview, grade: ReviewGrade): Promise<boolean> {
  const user = await learnUser();
  if (user.status !== "in") return false;
  const next = nextIntervalForGrade(review.intervalDays ?? 1, grade);
  const { error } = await ask(() =>
    supabase.from("lesson_reviews").upsert(
      {
        user_id: user.id,
        course_id: review.courseId,
        lesson_id: review.lessonId,
        due_at: new Date(Date.now() + next * DAY_MS).toISOString(),
        interval_days: next,
        updated_at: freshStamp(),
      },
      { onConflict: "user_id,course_id,lesson_id" },
    ),
  );
  return !error;
}

/* ── Which questions come next ──────────────────────────────────────────── */

const NEXT_KEY = "mapped:learn:review-next";

function readStarts(): Record<string, number> {
  try {
    const saved = JSON.parse(localStorage.getItem(NEXT_KEY) ?? "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

/** Which of a lesson's questions its next review starts from, on this device. */
export function reviewStart(d: DueReview): number {
  return Number(readStarts()[lessonKey(d)]) || 0;
}

export function rememberReviewStart(d: DueReview, start: number): void {
  try {
    localStorage.setItem(NEXT_KEY, JSON.stringify({ ...readStarts(), [lessonKey(d)]: start }));
  } catch {
    /* it will repeat a question; nothing is lost */
  }
}
