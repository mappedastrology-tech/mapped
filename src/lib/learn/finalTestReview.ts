import type { Course, Lesson, LessonBlock, QuizQuestion } from "./types";
import { courseLessons } from "./registry";
import { answeredCorrectly } from "./quiz";

/**
 * Which lessons to send someone back to after a final test they did not pass.
 *
 * The fail screen used to link the first five lessons of the course whatever
 * had been missed, so a person who only got the last module wrong was pointed
 * at the introduction. This finds the lesson behind each missed question.
 *
 * Final-test questions live in a separate bank and, as authored, carry no link
 * to a lesson. So:
 *   1. If a question names its lesson (`lessonId`), that wins.
 *   2. Otherwise the lesson is the one whose own words overlap most with the
 *      question and its correct answer. The lesson's title and its quiz count
 *      for more than its body text, because they say most plainly what the
 *      lesson is about.
 * A question that matches nothing well is left out rather than guessed at.
 */

const STOP = new Set([
  "the", "and", "for", "are", "but", "not", "you", "your", "with", "that", "this", "from",
  "they", "their", "them", "what", "which", "when", "where", "who", "whom", "why", "how",
  "have", "has", "had", "was", "were", "been", "being", "into", "onto", "about", "over",
  "than", "then", "there", "these", "those", "its", "it's", "also", "can", "could", "would",
  "should", "will", "may", "might", "most", "more", "some", "any", "all", "each", "every",
  "one", "two", "three", "true", "false", "called", "known", "often", "usually", "best",
  "describes", "describe", "means", "mean", "meaning", "following", "does", "did", "doing",
  "said", "say", "says", "like", "just", "only", "very", "much", "many", "such", "other",
]);

/** Lower-case content words of three letters or more, without the filler. */
export function contentWords(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) ?? [])
    .map((w) => w.replace(/'s$/, "").replace(/s$/, (m, off, whole) => (whole.length > 4 ? "" : m)))
    .filter((w) => w.length >= 3 && !STOP.has(w));
}

function blockText(b: LessonBlock): string {
  switch (b.kind) {
    case "text": case "heading": return b.text;
    case "callout": return `${b.title ?? ""} ${b.text}`;
    case "list": case "keyfacts": return b.items.join(" ");
    case "table": return [...b.headers, ...b.rows.flat()].join(" ");
    case "sort": return `${b.prompt} ${b.groups.map((g) => `${g.name} ${g.items.join(" ")}`).join(" ")}`;
    case "flip": return `${b.prompt} ${b.cards.map((c) => `${c.name} ${c.title ?? ""} ${c.caption ?? ""}`).join(" ")}`;
    case "name": return `${b.prompt} ${b.views.map((v) => `${v.label} ${v.letters} ${v.title} ${v.text}`).join(" ")}`;
    case "match": return `${b.prompt} ${b.pairs.map((p) => `${p.cue} ${p.match}`).join(" ")}`;
    case "explore": return `${b.prompt} ${b.items.map((i) => `${i.name} ${i.blurb}`).join(" ")}`;
    case "annotated": return `${b.prompt} ${b.pins.map((p) => `${p.title} ${p.body}`).join(" ")}`;
    case "case": return `${b.title} ${b.teaches.join(" ")}`;
    default: return "";
  }
}

function questionText(q: QuizQuestion): string {
  const right = q.options.filter((o) => o.correct).map((o) => o.text).join(" ");
  return `${q.prompt} ${right} ${q.answer ?? ""}`;
}

interface LessonIndex {
  lesson: Lesson;
  /** Title + objective + its own quiz: weighted heavier. */
  strong: Set<string>;
  body: Set<string>;
}

function indexLesson(lesson: Lesson): LessonIndex {
  const strong = new Set([
    ...contentWords(lesson.title),
    ...contentWords(lesson.objective),
    ...lesson.quiz.flatMap((q) => contentWords(questionText(q))),
  ]);
  const body = new Set(lesson.blocks.flatMap((b) => contentWords(blockText(b))));
  return { lesson, strong, body };
}

/** The lesson that best teaches one question, or null if nothing matches. */
export function lessonForQuestion(q: QuizQuestion, lessons: readonly Lesson[]): Lesson | null {
  if (q.lessonId) {
    const named = lessons.find((l) => l.id === q.lessonId);
    if (named) return named;
  }
  const words = new Set(contentWords(questionText(q)));
  if (words.size === 0) return null;

  let best: Lesson | null = null;
  let bestScore = 0;
  for (const idx of lessons.map(indexLesson)) {
    let score = 0;
    for (const w of words) {
      if (idx.strong.has(w)) score += 3;
      else if (idx.body.has(w)) score += 1;
    }
    // Strictly greater: on a tie the earlier lesson wins, which is where the
    // idea was introduced.
    if (score > bestScore) { best = idx.lesson; bestScore = score; }
  }
  // One stray shared word in the body is not a match.
  return bestScore >= 2 ? best : null;
}

/**
 * The lessons behind the questions answered wrong, each listed once, in course
 * order, with how many missed questions point at it.
 */
export function lessonsToReview(
  course: Course,
  questions: readonly QuizQuestion[],
  answers: Record<string, string>,
): { lesson: Lesson; missed: number }[] {
  const lessons = courseLessons(course);
  const counts = new Map<string, number>();
  for (const q of questions) {
    if (answeredCorrectly(q, answers[q.id])) continue;
    const l = lessonForQuestion(q, lessons);
    if (l) counts.set(l.id, (counts.get(l.id) ?? 0) + 1);
  }
  return lessons.filter((l) => counts.has(l.id)).map((lesson) => ({ lesson, missed: counts.get(lesson.id)! }));
}

/**
 * What the result says, matched to the score. It used to read "ALMOST — 80% TO
 * PASS" whatever the score, including 0%.
 */
export function resultHeading(pct: number, passPct: number, passed: boolean): string {
  if (passed) return pct === 100 ? "Passed — every one right" : "Passed";
  const gap = passPct - pct;
  if (gap <= 10) return "So close";
  if (gap <= 30) return "Not this time";
  return "Worth another pass through the lessons";
}

export function resultLine(pct: number, passPct: number, passed: boolean, lessonsToRevisit: number): string {
  if (passed) return "Nicely done.";
  const gap = passPct - pct;
  const where = lessonsToRevisit > 0
    ? `The ${lessonsToRevisit === 1 ? "lesson" : "lessons"} below cover${lessonsToRevisit === 1 ? "s" : ""} what you missed.`
    : "Revisit the lessons, then take a fresh set.";
  if (gap <= 10) return `${passPct}% passes — you were ${gap} points short. ${where}`;
  return `${passPct}% passes. ${where}`;
}
