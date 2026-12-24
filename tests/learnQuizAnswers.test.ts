/** Typed answers, the notes under an answer, and the sample lesson's wording. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_COURSES, courseLessons, getCourse, getLesson } from "../src/lib/learn/registry";
import { isRecallCorrect, isRecallTypo } from "../src/lib/learn/quiz";
import { plainNote } from "../src/lib/learn/answerNotes";
import type { QuizQuestion } from "../src/lib/learn/types";

const typed = (answer: string, accept: string[] = []): QuizQuestion => ({ id: "q", type: "recall", prompt: "?", options: [], answer, accept });
const ALL_QUESTIONS = ALL_COURSES.flatMap((c) => courseLessons(c).flatMap((l) => l.quiz));
const RECALL = ALL_QUESTIONS.filter((q) => q.type === "recall");

test("small typos, capitals, accents and a leading article are forgiven", () => {
  const ok: [QuizQuestion, string[]][] = [
    [typed("mirror"), ["miror", "Mirror", " a mirror. ", "mirrror", "mirorr", "mirro"]],
    [typed("Ascendant"), ["ascendent", "the Ascendant", "assendant", "ascendat"]],
    [typed("synthesis"), ["sythesis", "synthasis"]],
    [typed("St John's wort"), ["st johns wort", "St. John’s Wort", "saint johns wort".replace("saint", "st")]],
    [typed("Muladhara"), ["mūlādhāra", "muladara"]],
    [typed("SiO2", ["SiO₂"]), ["sio2", "SiO₂"]],
    [typed("REM"), ["R.E.M.", "rem"]],
  ];
  for (const [q, answers] of ok) for (const a of answers) assert.ok(isRecallCorrect(q, a), `${q.answer} ← ${a}`);
});

test("a different answer is not a typo", () => {
  const no: [QuizQuestion, string[]][] = [
    [typed("waning"), ["waxing", "warning"]],
    [typed("11"), ["1", "12", "111"]],
    [typed("rock"), ["rack", "sock"]],
    [typed("cattle"), ["battle"]],
    [typed("attention"), ["intention"]],
    [typed("projective"), ["protective"]],
    [typed("fluorite"), ["fluoride"]],
    [typed("consent"), ["content"]],
    [typed("mirror"), ["", "   ", "window", "m"]],
  ];
  for (const [q, answers] of no) for (const a of answers) assert.ok(!isRecallCorrect(q, a), `${q.answer} ← ${a}`);
});

test("every listed answer to every typed question is accepted", () => {
  assert.ok(RECALL.length > 50);
  for (const q of RECALL) for (const a of [q.answer!, ...(q.accept ?? [])]) assert.ok(isRecallCorrect(q, a), `${q.answer} ← ${a}`);
});

test("no other word used in the lessons passes for a typed answer", () => {
  const words = new Set((JSON.stringify(ALL_COURSES).match(/[A-Za-zÀ-ž]+/g) ?? []).map((w) => w.toLowerCase()));
  for (const q of RECALL) {
    // The same word with another ending ("mirrors", "bundled") is still knowing it.
    const stems = [q.answer!, ...(q.accept ?? [])].map((a) => a.toLowerCase().slice(0, Math.max(3, a.length - 2)));
    const clashes = [...words].filter((w) => isRecallTypo(q, w) && !stems.some((s) => w.startsWith(s)));
    assert.deepEqual(clashes, [], `"${q.answer}" would accept a different word; add it to NOT_A_TYPO in lib/learn/quiz`);
  }
});

test("a note never congratulates someone who picked something else", () => {
  assert.equal(plainNote("Exactly — it's a snapshot."), "It's a snapshot.");
  assert.equal(plainNote("Yes — its real value is as a mirror."), "Its real value is as a mirror.");
  assert.equal(plainNote("That's right, the Moon."), "The Moon.");
  assert.equal(plainNote("Correct."), "");
  assert.equal(plainNote("Correct on all three counts."), "");
  assert.equal(plainNote("Rightly or wrongly, it stuck."), "Rightly or wrongly, it stuck.");
  assert.equal(plainNote(undefined), "");
  for (const q of ALL_QUESTIONS) for (const o of q.options) {
    if (o.correct) assert.doesNotMatch(plainNote(o.explanation), /^(correct|exactly|yes|right|that's right)\b/i, o.explanation);
  }
});

test("the first Astrology lesson can't be passed by picking the longest answer", () => {
  const quiz = getLesson(getCourse("astrology-foundations")!, "l1-what-astrology-is")!.quiz;
  let longest = 0;
  for (const q of quiz.filter((x) => x.type === "mcq")) {
    const right = q.options.find((o) => o.correct)!.text.length;
    const wrong = q.options.filter((o) => !o.correct).map((o) => o.text.length);
    if (right > Math.max(...wrong)) longest++;
    assert.ok(Math.max(right, ...wrong) - Math.min(right, ...wrong) <= 18, `${q.prompt}: the answers are far apart in length`);
    for (const o of q.options) assert.ok(o.explanation, `${q.prompt} / ${o.text} has no note`);
  }
  assert.equal(longest, 0);
});
