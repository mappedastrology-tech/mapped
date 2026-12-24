import { getCourse, getLesson } from "./registry";
import { plainNote } from "./answerNotes";
import type { LearnDomain, QuizQuestion } from "./types";

/**
 * Spaced-repetition — PURE logic only (no Supabase), so it's easily testable.
 * The persistence layer lives in ./reviewStore.
 *
 * After a lesson is completed it's scheduled for review in 1 day; each
 * successful review pushes the next one further out along this schedule, and a
 * missed review resets to 1 day.
 */
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60]; // days

export function nextInterval(current: number, passed: boolean): number {
  if (!passed) return REVIEW_INTERVALS[0];
  const idx = REVIEW_INTERVALS.indexOf(current);
  if (idx === -1) return REVIEW_INTERVALS[1];
  return REVIEW_INTERVALS[Math.min(idx + 1, REVIEW_INTERVALS.length - 1)];
}

/** Self-rated recall confidence (Anki-style). */
export type ReviewGrade = "again" | "good" | "easy";

/**
 * Schedule the next review from a self-rating: "again" resets to the start,
 * "good" advances one step, "easy" advances two steps along the schedule.
 */
export function nextIntervalForGrade(current: number, grade: ReviewGrade): number {
  if (grade === "again") return REVIEW_INTERVALS[0];
  const idx = REVIEW_INTERVALS.indexOf(current);
  const base = idx === -1 ? 0 : idx;
  const step = grade === "easy" ? 2 : 1;
  return REVIEW_INTERVALS[Math.min(base + step, REVIEW_INTERVALS.length - 1)];
}

/** Which of two grades for the same lesson its schedule should follow. */
const GRADE_RANK: Record<ReviewGrade, number> = { again: 0, good: 1, easy: 2 };
export function worseGrade(a: ReviewGrade | undefined, b: ReviewGrade): ReviewGrade {
  return a !== undefined && GRADE_RANK[a] < GRADE_RANK[b] ? a : b;
}

/** "Tomorrow", "3 days" — when a card rated this way really comes back. */
export function returnLabel(current: number, grade: ReviewGrade): string {
  const days = nextIntervalForGrade(current, grade);
  return days === 1 ? "Tomorrow" : `${days} days`;
}

export interface DueReview {
  courseId: string;
  lessonId: string;
  /** Days between its last two reviews; what the next interval is worked out from. */
  intervalDays?: number;
}

export const lessonKey = (d: DueReview) => `${d.courseId}::${d.lessonId}`;

/** Lessons drawn into one sitting, and cards from each. */
export const SESSION_LESSONS = 6;
export const CARDS_PER_LESSON = 2;

export interface ReviewQuiz {
  questions: QuizQuestion[];
  /** Maps each (uniquely-namespaced) question id back to its lesson. */
  lessonOf: Record<string, DueReview>;
}

/**
 * Build a single mixed review quiz from due lessons. Question ids are namespaced
 * (`courseId::lessonId::qid`) so questions from different lessons never collide.
 */
export function buildReviewQuiz(due: DueReview[], maxLessons = 6, perLesson = 2): ReviewQuiz {
  const questions: QuizQuestion[] = [];
  const lessonOf: Record<string, DueReview> = {};
  for (const d of due.slice(0, maxLessons)) {
    const course = getCourse(d.courseId);
    if (!course) continue;
    const lesson = getLesson(course, d.lessonId);
    if (!lesson) continue;
    for (const q of lesson.quiz.slice(0, perLesson)) {
      const id = `${d.courseId}::${d.lessonId}::${q.id}`;
      questions.push({ ...q, id });
      lessonOf[id] = d;
    }
  }
  return { questions, lessonOf };
}

/**
 * Given the review quiz and the user's answers, decide pass/fail per lesson
 * (a lesson passes only if all its questions were answered correctly).
 */
export function gradeReview(rq: ReviewQuiz, answers: Record<string, string>): { review: DueReview; passed: boolean }[] {
  const byLesson = new Map<string, { review: DueReview; correct: number; total: number }>();
  for (const q of rq.questions) {
    const d = rq.lessonOf[q.id];
    if (!d) continue; // defensive: question id with no lesson mapping
    const key = `${d.courseId}::${d.lessonId}`;
    const rec = byLesson.get(key) ?? { review: d, correct: 0, total: 0 };
    rec.total++;
    const chosen = answers[q.id];
    if (q.options.find((o) => o.id === chosen)?.correct) rec.correct++;
    byLesson.set(key, rec);
  }
  return [...byLesson.values()].map((r) => ({ review: r.review, passed: r.correct === r.total }));
}

export interface ReviewCard {
  id: string;
  review: DueReview;
  domain: LearnDomain;
  /** The question prompt (card front). */
  front: string;
  /** The correct answer (card back). */
  back: string;
  /** Why it's the answer (shown under the back). */
  detail?: string;
  /** Where the lesson's next review should pick up once this card is rated. */
  nextStart: number;
}

function cardFace(q: QuizQuestion): { back: string; detail?: string } | null {
  if (q.type === "recall") return q.answer ? { back: q.answer, detail: q.explanation } : null;
  const correct = q.options.find((o) => o.correct);
  return correct ? { back: correct.text, detail: plainNote(correct.explanation) || undefined } : null;
}

/**
 * Build flip-and-rate flashcards from due lessons — front is the question,
 * back is its correct answer plus the rationale.
 *
 * `startAt` says which of a lesson's questions to begin with. Without it every
 * review of a lesson showed its first two questions, forever, and the other
 * three or four were never reviewed at all.
 */
export function buildReviewCards(
  due: DueReview[],
  maxLessons = SESSION_LESSONS,
  perLesson = CARDS_PER_LESSON,
  startAt: (d: DueReview) => number = () => 0,
): ReviewCard[] {
  const cards: ReviewCard[] = [];
  for (const d of due.slice(0, maxLessons)) {
    const course = getCourse(d.courseId);
    if (!course) continue;
    const lesson = getLesson(course, d.lessonId);
    if (!lesson) continue;
    const faces = lesson.quiz.flatMap((q) => { const face = cardFace(q); return face ? [{ q, face }] : []; });
    const n = faces.length;
    const from = n > 0 ? Math.max(0, Math.trunc(startAt(d)) || 0) % n : 0;
    for (let i = 0; i < Math.min(perLesson, n); i++) {
      const at = (from + i) % n;
      const { q, face } = faces[at];
      cards.push({
        id: `${lessonKey(d)}::${q.id}`, review: d, domain: course.domain,
        front: q.prompt, ...face, nextStart: (at + 1) % n,
      });
    }
  }
  return cards;
}

/** How many cards all of these lessons come to — not how many lessons. */
export function countReviewCards(due: DueReview[]): number {
  return buildReviewCards(due, due.length).length;
}

/** Lessons that still exist in shipped content (filters stale rows). */
export function filterLiveReviews(rows: DueReview[]): DueReview[] {
  return rows.filter((d) => {
    const c = getCourse(d.courseId);
    return !!c && !!getLesson(c, d.lessonId);
  });
}
