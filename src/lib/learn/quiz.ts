import type { QuizQuestion } from "./types";

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Sample n questions from a bank, shuffled. If n ≥ bank size, returns all (shuffled). */
export function sampleQuestions(bank: QuizQuestion[], n: number): QuizQuestion[] {
  const shuffled = shuffle(bank);
  return n >= bank.length ? shuffled : shuffled.slice(0, n);
}

export interface QuizScore {
  correct: number;
  total: number;
  fraction: number; // 0..1
}

/** Normalize a typed answer: case, accents, punctuation, spacing and a leading
 *  "the" or "a" never decide whether someone knew it. */
function norm(s: string): string {
  return s
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’ʼ`.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(?:the|an?) (?=.)/, "");
}

/**
 * How many slips separate two words: a letter missing, added, swapped for
 * another, or two neighbours the wrong way round. Stops counting past `max`.
 */
function slips(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = prev;
    prev = row;
  }
  return prev[b.length];
}

/**
 * Real words that sit one or two letters from an answer and mean something
 * else. Someone who types "waxing" for "waning" has the wrong answer, not a
 * typo. tests/learnQuizAnswers checks every word the lessons use against
 * every typed question, so a new clash fails there first.
 */
const NOT_A_TYPO = new Set([
  "waxing", "warning", "wanting", "waking",
  "protective", "protection", "profections", "productive", "prospective",
  "synthetic", "synthesis", "fluoride", "attendant", "ascending", "content",
  "failing", "cancel", "vague", "notes", "carried", "carries",
  "mastery", "glycerin", "glycerine", "synthetics", "sola",
]);

/** Slips allowed for an answer this long. Short words and numbers must be
 *  exact: one letter turns "rock" into "rack" and "11" into "1". */
function slipsAllowed(answer: string, isMain: boolean): number {
  if (/\d/.test(answer)) return 0;
  // Other accepted wordings get less room, or together they would let in half
  // the dictionary.
  if (!isMain) return answer.length >= 7 ? 1 : 0;
  if (answer.length <= 4) return 0;
  return answer.length >= 9 ? 2 : 1;
}

/** Is a typed answer acceptable for a recall question? Small typos count. */
export function isRecallCorrect(q: QuizQuestion, typed: string): boolean {
  const n = norm(typed);
  if (!n) return false;
  const accepted = [q.answer ?? "", ...(q.accept ?? [])].map(norm).filter(Boolean);
  if (accepted.includes(n)) return true;
  if (NOT_A_TYPO.has(n)) return false;
  const main = norm(q.answer ?? "");
  return accepted.some((a) => {
    const allowed = slipsAllowed(a, a === main);
    // The first letter has to be right: nearly every near-miss that is a
    // different word (cattle/battle, attention/intention) differs there.
    return allowed > 0 && a[0] === n[0] && slips(a, n, allowed) <= allowed;
  });
}

/** Right, but not spelled the way the answer is — so the screen can show it. */
export function isRecallTypo(q: QuizQuestion, typed: string): boolean {
  const n = norm(typed);
  return isRecallCorrect(q, typed) && ![q.answer ?? "", ...(q.accept ?? [])].map(norm).includes(n);
}

/**
 * Was this question answered correctly? For recall the stored answer is the
 * typed string; for mcq/true-false it's the chosen option id.
 */
export function answeredCorrectly(q: QuizQuestion, answer: string | undefined): boolean {
  if (answer == null) return false;
  if (q.type === "recall") return isRecallCorrect(q, answer);
  return !!q.options.find((o) => o.id === answer)?.correct;
}

/** Score answers (map of questionId → chosen optionId, or typed string for recall). */
export function scoreQuiz(
  questions: QuizQuestion[],
  answers: Record<string, string>,
): QuizScore {
  let correct = 0;
  for (const q of questions) {
    if (answeredCorrectly(q, answers[q.id])) correct++;
  }
  const total = questions.length;
  return { correct, total, fraction: total ? correct / total : 0 };
}

export function isCorrect(question: QuizQuestion, optionId: string): boolean {
  return !!question.options.find((o) => o.id === optionId)?.correct;
}
