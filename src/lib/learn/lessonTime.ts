import type { Course, Lesson, LessonBlock } from "./types";
import { courseLessons } from "./registry";

/**
 * How long a lesson takes, worked out from what is actually in it.
 *
 * Lessons and courses used to carry a hand-typed `estMinutes`, and the numbers
 * drifted apart: Numerology (12 lessons) said 35 minutes and Essential Oils
 * (12 lessons of similar length) said 70. A reader comparing two courses had no
 * way to know which number to trust. Deriving the time from the words means
 * two lessons of the same length always show the same time, and an edit to a
 * lesson updates its time without anyone remembering to.
 *
 * The rates are deliberately plain:
 *   - reading at 200 words a minute (a comfortable pace for instructional
 *     text, slower than skimming);
 *   - each quiz question about 20 seconds;
 *   - each hands-on block (sort, match, flip, explore, diagram) about a minute.
 *
 * The authored `estMinutes` fields are left in the content files untouched;
 * nothing on screen reads them any more.
 */

export const WORDS_PER_MINUTE = 200;
export const SECONDS_PER_QUESTION = 20;
export const SECONDS_PER_ACTIVITY = 60;
/** A case has clues, a puzzle and cards, so it takes longer than one activity. */
export const SECONDS_PER_CASE = 150;

function words(s: string | undefined): number {
  if (!s) return 0;
  return (s.match(/\S+/g) ?? []).length;
}

/** Words a reader actually reads in one block. */
export function blockWords(b: LessonBlock): number {
  switch (b.kind) {
    case "text":
    case "heading":
      return words(b.text);
    case "callout":
      return words(b.title) + words(b.text);
    case "list":
    case "keyfacts":
      return b.items.reduce((n, it) => n + words(it), 0);
    case "table":
      return b.headers.reduce((n, h) => n + words(h), 0)
        + b.rows.reduce((n, row) => n + row.reduce((m, cell) => m + words(cell), 0), 0);
    case "sort":
      return words(b.prompt) + words(b.instructions);
    case "flip":
      return words(b.prompt) + b.cards.reduce((n, c) => n + words(c.name) + words(c.title) + words(c.caption), 0);
    case "name":
      return words(b.prompt) + b.views.reduce((n, v) => n + words(v.title) + words(v.text), 0);
    case "match":
      return words(b.prompt) + b.pairs.reduce((n, p) => n + words(p.match), 0);
    case "explore":
      return words(b.prompt) + b.items.reduce((n, it) => n + words(it.name) + words(it.blurb), 0);
    case "annotated":
      return words(b.prompt) + b.pins.reduce((n, p) => n + words(p.title) + words(p.body), 0);
    case "case":
      return words(b.title) + b.teaches.reduce((n, t) => n + words(t), 0);
    default:
      return 0;
  }
}

const ACTIVITY_KINDS = new Set(["sort", "flip", "match", "explore", "annotated", "name"]);

/** Estimated seconds for one lesson: reading, its activities, and its quiz. */
export function lessonSeconds(lesson: Lesson): number {
  const read = lesson.blocks.reduce((n, b) => n + blockWords(b), 0) + words(lesson.objective);
  const activities = lesson.blocks.filter((b) => ACTIVITY_KINDS.has(b.kind)).length;
  return (read / WORDS_PER_MINUTE) * 60
    + activities * SECONDS_PER_ACTIVITY
    + lesson.blocks.filter((b) => b.kind === "case").length * SECONDS_PER_CASE
    + lesson.quiz.length * SECONDS_PER_QUESTION;
}

/** Whole minutes for one lesson, never less than one. */
export function lessonMinutes(lesson: Lesson): number {
  return Math.max(1, Math.round(lessonSeconds(lesson) / 60));
}

/**
 * Minutes for a whole course: the sum of its lessons, rounded to the nearest
 * five above ten minutes so the number reads as the estimate it is.
 *
 * Outline courses have no lessons yet, so there is nothing to measure; they
 * return null and the caller shows no time rather than a made-up one.
 */
export function courseMinutes(course: Course): number | null {
  const lessons = courseLessons(course);
  if (lessons.length === 0) return null;
  const total = lessons.reduce((n, l) => n + lessonSeconds(l), 0) / 60;
  if (total <= 10) return Math.max(1, Math.round(total));
  return Math.round(total / 5) * 5;
}
