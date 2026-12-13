/**
 * Topics the learner is getting wrong, for the "weak spots" block on the
 * Library home.
 *
 * There was no notion of a weak topic anywhere in the app before this. Quiz
 * attempts were recorded and then only ever read back as a per-course best
 * score, so "which subjects are you actually struggling with" had no answer.
 *
 * The rule is the one the design asks for: a topic is weak when the mean score
 * of its most recent attempts is below 70%. Attempts are per COURSE, and a
 * topic is a domain, so attempts are rolled up through the course's domain —
 * which is also what makes the count meaningful, since a domain usually holds
 * several courses and one bad course is a weak subject.
 *
 * Only the last few attempts count, so the block reflects where someone is now
 * rather than where they started. Without that window, an early run of wrong
 * answers would keep a topic flagged long after it had been learned, which is
 * both wrong and discouraging.
 */

import { supabase } from "@/lib/supabase";
import { getCourse, getLesson, courseLessons, ALL_COURSES } from "./registry";
import type { Course, CourseProgress } from "./types";
import type { DueReview } from "./review";
import { getAllProgress } from "./progress";

/** One recorded quiz attempt, narrowed to what the rule needs. */
export interface TopicAttempt {
  courseId: string;
  /** The lesson whose check this was; null/absent for a course's final test. */
  lessonId?: string | null;
  /** 0..1, as stored in quiz_attempts.score. */
  score: number;
  /** ISO timestamp; used only for ordering. */
  createdAt: string;
}

/** Below this mean score, a topic counts as weak. */
export const WEAK_THRESHOLD = 0.7;

/** How many recent attempts per topic the mean is taken over. */
export const WEAK_WINDOW = 5;

/**
 * The domains whose recent accuracy sits below the threshold.
 *
 * Pure, and takes its own course→domain resolver, so the rule can be tested
 * without a database or the content registry.
 *
 * A single attempt is enough to flag a topic. That is deliberate: someone who
 * has answered one quiz at 40% does have a weak spot, and waiting for a second
 * attempt would leave the block empty exactly when it is most useful.
 */
export function weakTopicIds(
  attempts: readonly TopicAttempt[],
  domainOf: (courseId: string) => string | null,
): string[] {
  const byDomain = new Map<string, TopicAttempt[]>();

  for (const a of attempts) {
    if (!Number.isFinite(a.score)) continue;
    const domain = domainOf(a.courseId);
    if (!domain) continue; // a course that has since been retired
    const list = byDomain.get(domain);
    if (list) list.push(a);
    else byDomain.set(domain, [a]);
  }

  const weak: string[] = [];
  for (const [domain, list] of byDomain) {
    // Most recent first, then the window. Sorting here rather than trusting
    // the caller's order keeps the rule correct whatever the query did.
    const recent = [...list]
      .sort((x, y) => y.createdAt.localeCompare(x.createdAt))
      .slice(0, WEAK_WINDOW);
    if (recent.length === 0) continue;
    const mean = recent.reduce((sum, a) => sum + a.score, 0) / recent.length;
    if (mean < WEAK_THRESHOLD) weak.push(domain);
  }
  return weak.sort();
}

/**
 * The learner's weak topics, read from their own attempts.
 *
 * Returns an empty list rather than throwing when signed out or when the read
 * fails: this drives one decorative count on the home screen, and taking the
 * whole screen down over it would be a poor trade.
 */
export async function getWeakTopics(): Promise<string[]> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const uid = session?.user?.id;
    if (!uid) return [];

    // Bounded: enough to cover the window for every domain several times over,
    // without pulling a learner's entire history down to count a badge.
    const { data, error } = await supabase
      .from("quiz_attempts")
      .select("course_id, lesson_id, score, created_at")
      .eq("user_id", uid)
      .order("created_at", { ascending: false })
      .limit(200);

    if (error || !data) return [];

    return weakTopicIds(toAttempts(data), domainOfCourse);
  } catch {
    return [];
  }
}

const domainOfCourse = (courseId: string) => getCourse(courseId)?.domain ?? null;

function toAttempts(rows: { course_id: unknown; lesson_id?: unknown; score: unknown; created_at: unknown }[]): TopicAttempt[] {
  return rows.map((row) => ({
    courseId: String(row.course_id),
    lessonId: row.lesson_id == null ? null : String(row.lesson_id),
    score: Number(row.score),
    createdAt: String(row.created_at),
  }));
}

/* ── Weak-spot practice ─────────────────────────────────────────────────── */

/** How many lessons one practice session draws from (two cards each). */
export const PRACTICE_LESSONS = 6;

/**
 * Which lessons a "weak spots" practice session should draw its cards from.
 *
 * The Library home's Weak spots card used to open the ordinary review screen,
 * which ignored the request and said "All caught up" whenever nothing happened
 * to be due — so the one card offering help with weak topics led to a screen
 * saying there was nothing to do.
 *
 * Within the weak topics, in this order:
 *   1. Lessons whose own check went worst recently (lowest latest score first).
 *      These are the specific places the learner slipped.
 *   2. Then the other lessons they have finished in those topics, in course
 *      order, to fill the session out.
 * Lessons they have never opened are left out: practice is recall of what was
 * taught, and a card from an unread lesson is a test, not practice. If a topic
 * is weak only because of a final test taken before any lessons, this returns
 * nothing for it and the screen points them to the lessons instead.
 *
 * Pure. `courses` is the content to resolve against, and anything that no
 * longer exists in it is dropped.
 */
export function weakPracticeLessons(
  attempts: readonly TopicAttempt[],
  weakDomains: readonly string[],
  progress: Record<string, Pick<CourseProgress, "completedLessonIds">>,
  courses: readonly Course[],
  max = PRACTICE_LESSONS,
): DueReview[] {
  const weak = new Set(weakDomains);
  const byId = new Map(courses.map((c) => [c.id, c]));
  const live = (courseId: string, lessonId: string) => {
    const c = byId.get(courseId);
    return !!c && weak.has(c.domain) && courseLessons(c).some((l) => l.id === lessonId);
  };

  // 1 — each lesson's most recent check, worst first.
  const latest = new Map<string, TopicAttempt>();
  for (const a of attempts) {
    if (!a.lessonId || !Number.isFinite(a.score) || !live(a.courseId, a.lessonId)) continue;
    const key = `${a.courseId}::${a.lessonId}`;
    const prev = latest.get(key);
    if (!prev || a.createdAt > prev.createdAt) latest.set(key, a);
  }
  const slipped = [...latest.values()]
    .filter((a) => a.score < 1)
    .sort((x, y) => x.score - y.score || y.createdAt.localeCompare(x.createdAt));

  const out: DueReview[] = [];
  const seen = new Set<string>();
  const push = (courseId: string, lessonId: string) => {
    const key = `${courseId}::${lessonId}`;
    if (seen.has(key) || out.length >= max) return;
    seen.add(key);
    out.push({ courseId, lessonId });
  };
  for (const a of slipped) push(a.courseId, a.lessonId!);

  // 2 — the rest of what they have finished in those topics.
  for (const c of courses) {
    if (!weak.has(c.domain)) continue;
    const done = new Set(progress[c.id]?.completedLessonIds ?? []);
    for (const l of courseLessons(c)) if (done.has(l.id)) push(c.id, l.id);
  }
  return out;
}

export interface WeakPractice {
  /** Weak topic (domain) ids. */
  topics: string[];
  /** Lessons to draw practice cards from; may be empty even with weak topics. */
  lessons: DueReview[];
}

/** Everything the weak-spots practice screen needs, read once. Fails soft. */
export async function getWeakPractice(): Promise<WeakPractice> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const uid = session?.user?.id;
    if (!uid) return { topics: [], lessons: [] };
    const [{ data, error }, progress] = await Promise.all([
      supabase
        .from("quiz_attempts")
        .select("course_id, lesson_id, score, created_at")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(200),
      getAllProgress(),
    ]);
    if (error || !data) return { topics: [], lessons: [] };
    const attempts = toAttempts(data);
    const topics = weakTopicIds(attempts, domainOfCourse);
    const lessons = weakPracticeLessons(attempts, topics, progress, ALL_COURSES)
      .filter((d) => { const c = getCourse(d.courseId); return !!c && !!getLesson(c, d.lessonId); });
    return { topics, lessons };
  } catch {
    return { topics: [], lessons: [] };
  }
}
