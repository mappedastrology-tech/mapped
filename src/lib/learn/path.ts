import type { Course, CourseProgress, DomainMeta } from "./types";
import { courseLessons } from "./registry";

/**
 * The single next step on the Library home: which course, and which lesson (or
 * the final test) the hero's button opens.
 *
 * It used to fall back to "the first unfinished course in ALL_COURSES order",
 * and that array lists every Foundations course before any Intermediate one. So
 * finishing Astrology Foundations sent people to Crystals, when the obvious
 * next step was Astrology Intermediate.
 *
 * The order of preference, in plain words:
 *   1. A course you are partway through. If there are several, the one you
 *      touched most recently.
 *   2. The next level up in the topic you most recently finished
 *      (Foundations → Intermediate → Advanced).
 *   3. The first unstarted Foundations course, in the order topics appear on
 *      the Library home.
 *   4. Anything published and unfinished.
 *
 * Pure: it takes the course list and topic order as arguments so it can be
 * tested without the content registry or a database.
 */

export interface PathTarget {
  course: Course;
  total: number;
  doneCount: number;
  started: boolean;
  /** Every lesson done, so the next step is the final test. */
  ready: boolean;
  href: string;
  /** 1-based position of the lesson you are about to do. */
  lessonNumber: number;
}

const LEVEL_ORDER = { foundations: 0, intermediate: 1, advanced: 2 } as const;

function takeable(c: Course | undefined): c is Course {
  return !!c && c.status === "published" && courseLessons(c).length > 0;
}

export function pickNextCourse(
  progress: Record<string, CourseProgress>,
  courses: readonly Course[],
  domains: readonly Pick<DomainMeta, "id">[],
): Course | null {
  const byId = new Map(courses.map((c) => [c.id, c]));
  const finished = (c: Course) => !!progress[c.id]?.completedAt;

  // 1 — partway through, most recently touched first.
  const started = Object.values(progress)
    .filter((p) => !p.completedAt && (p.completedLessonIds?.length ?? 0) > 0)
    .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))
    .map((p) => byId.get(p.courseId))
    .find(takeable);
  if (started) return started;

  // 2 — the next level in the topic just finished.
  const lastFinished = Object.values(progress)
    .filter((p) => p.completedAt)
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))
    .map((p) => byId.get(p.courseId))
    .find((c): c is Course => !!c);
  if (lastFinished) {
    const nextUp = courses
      .filter((c) => c.domain === lastFinished.domain && takeable(c) && !finished(c))
      .filter((c) => LEVEL_ORDER[c.level] > LEVEL_ORDER[lastFinished.level])
      .sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level])[0];
    if (nextUp) return nextUp;
  }

  // 3 — a new topic, starting at its Foundations course, in home-screen order.
  const domainRank = new Map(domains.map((d, i) => [d.id, i]));
  const rank = (c: Course) => domainRank.get(c.domain) ?? Number.MAX_SAFE_INTEGER;
  const touchedTopics = new Set(
    courses.filter((c) => progress[c.id]).map((c) => c.domain),
  );
  const freshFoundations = courses
    .filter((c) => c.level === "foundations" && takeable(c) && !finished(c) && !touchedTopics.has(c.domain))
    .sort((a, b) => rank(a) - rank(b))[0];
  if (freshFoundations) return freshFoundations;

  // 4 — anything left, lowest level first, then topic order.
  return (
    courses
      .filter((c) => takeable(c) && !finished(c))
      .sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || rank(a) - rank(b))[0] ?? null
  );
}

/** The course chosen above, plus the exact lesson or test the button opens. */
export function pathTarget(
  progress: Record<string, CourseProgress>,
  courses: readonly Course[],
  domains: readonly Pick<DomainMeta, "id">[],
): PathTarget | null {
  const course = pickNextCourse(progress, courses, domains);
  if (!course) return null;
  const lessons = courseLessons(course);
  const doneSet = new Set(progress[course.id]?.completedLessonIds ?? []);
  const doneCount = lessons.filter((l) => doneSet.has(l.id)).length;
  const ready = doneCount === lessons.length;
  const nextLesson = lessons.find((l) => !doneSet.has(l.id)) ?? lessons[lessons.length - 1];
  return {
    course,
    total: lessons.length,
    doneCount,
    started: doneCount > 0,
    ready,
    href: ready ? `/library/${course.id}/test` : `/library/${course.id}/${nextLesson.id}`,
    lessonNumber: Math.min(doneCount + 1, lessons.length),
  };
}
