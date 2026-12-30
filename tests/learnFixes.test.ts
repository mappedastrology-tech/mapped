import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import type { Course, CourseProgress, Lesson, QuizQuestion } from "../src/lib/learn/types";
import { pathTarget, pickNextCourse } from "../src/lib/learn/path";
import { weakPracticeLessons, type TopicAttempt } from "../src/lib/learn/weakTopics";
import { lessonForQuestion, lessonsToReview, resultHeading, resultLine } from "../src/lib/learn/finalTestReview";
import { lessonMinutes, courseMinutes } from "../src/lib/learn/lessonTime";
import { ALL_COURSES, DOMAINS, getCourse, courseLessons } from "../src/lib/learn/registry";
import { ritualHistory, completionDay } from "../src/lib/practiceHistory";
import { activeDaySet, activeDaysThisMonth, monthCells } from "../src/lib/activityHistory";
import { ACHIEVEMENTS } from "../src/lib/learn/achievements";
import { computeStats } from "../src/lib/learn/stats";

/* ── fixtures ───────────────────────────────────────────────────────────── */

function q(id: string, prompt: string, right: string, extra: Partial<QuizQuestion> = {}): QuizQuestion {
  return {
    id, type: "mcq", prompt,
    options: [{ id: "a", text: right, correct: true }, { id: "b", text: "Something unrelated entirely", correct: false }],
    ...extra,
  };
}

function lesson(id: string, title: string, body: string, quiz: QuizQuestion[] = []): Lesson {
  return { id, title, objective: `Learn about ${title}.`, estMinutes: 5, blocks: [{ kind: "text", text: body }], quiz };
}

function course(id: string, domain: Course["domain"], level: Course["level"], lessons: Lesson[], status: Course["status"] = "published"): Course {
  return {
    id, domain, level, status, title: id, subtitle: "", icon: "", summary: "", estMinutes: 99, outline: [],
    modules: [{ id: "m1", title: "M", lessons }],
  };
}

function prog(courseId: string, done: string[], extra: Partial<CourseProgress> = {}): CourseProgress {
  return {
    courseId, completedLessonIds: done, lastLessonId: done.at(-1) ?? null,
    startedAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-02T00:00:00Z", completedAt: null, bestScore: null, ...extra,
  };
}

const L = (id: string) => lesson(id, id, "text");
const ASTRO_F = course("astro-f", "astrology", "foundations", [L("a1"), L("a2")]);
const ASTRO_I = course("astro-i", "astrology", "intermediate", [L("b1"), L("b2")]);
const ASTRO_A = course("astro-a", "astrology", "advanced", [L("c1")]);
const CRYSTALS = course("crystals-f", "crystals", "foundations", [L("k1")]);
const TAROT = course("tarot-f", "tarot", "foundations", [L("t1")]);
const OUTLINE = course("numerology-f", "numerology", "foundations", [], "outline");
// The registry's own order: every Foundations course before any Intermediate.
const COURSES = [ASTRO_F, CRYSTALS, TAROT, OUTLINE, ASTRO_I, ASTRO_A];
const TOPICS: { id: Course["domain"] }[] = [{ id: "astrology" }, { id: "tarot" }, { id: "numerology" }, { id: "crystals" }];

/* ── pathTarget ─────────────────────────────────────────────────────────── */

test("after finishing Foundations, the next step is Intermediate in the same topic, not the next course in the list", () => {
  const p = { "astro-f": prog("astro-f", ["a1", "a2"], { completedAt: "2026-02-01T00:00:00Z" }) };
  const t = pathTarget(p, COURSES, TOPICS);
  assert.equal(t?.course.id, "astro-i");
  assert.equal(t?.href, "/library/astro-i/b1");
  assert.equal(t?.started, false);
});

test("Intermediate leads to Advanced", () => {
  const p = {
    "astro-f": prog("astro-f", ["a1", "a2"], { completedAt: "2026-02-01T00:00:00Z" }),
    "astro-i": prog("astro-i", ["b1", "b2"], { completedAt: "2026-03-01T00:00:00Z" }),
  };
  assert.equal(pickNextCourse(p, COURSES, TOPICS)?.id, "astro-a");
});

test("with a topic finished, the next topic follows the Library home's order", () => {
  const p = {
    "astro-f": prog("astro-f", ["a1", "a2"], { completedAt: "2026-02-01T00:00:00Z" }),
    "astro-i": prog("astro-i", ["b1", "b2"], { completedAt: "2026-03-01T00:00:00Z" }),
    "astro-a": prog("astro-a", ["c1"], { completedAt: "2026-04-01T00:00:00Z" }),
  };
  // Tarot comes before Crystals on the home screen; outline courses are skipped.
  assert.equal(pickNextCourse(p, COURSES, TOPICS)?.id, "tarot-f");
});

test("a course you are partway through always wins, most recently touched first", () => {
  const p = {
    "astro-f": prog("astro-f", ["a1"], { updatedAt: "2026-01-05T00:00:00Z" }),
    "tarot-f": prog("tarot-f", [], { updatedAt: "2026-01-09T00:00:00Z" }),
    "crystals-f": prog("crystals-f", ["k1"], { updatedAt: "2026-01-09T00:00:00Z" }),
  };
  const t = pathTarget(p, COURSES, TOPICS);
  assert.equal(t?.course.id, "crystals-f");
  assert.equal(t?.ready, true, "every lesson done, so the button opens the final test");
  assert.equal(t?.href, "/library/crystals-f/test");
});

test("a brand-new learner starts at the first topic's Foundations", () => {
  assert.equal(pathTarget({}, COURSES, TOPICS)?.href, "/library/astro-f/a1");
});

test("everything finished means no next step", () => {
  const done = Object.fromEntries(COURSES.map((c) => [c.id, prog(c.id, [], { completedAt: "2026-05-01T00:00:00Z" })]));
  assert.equal(pathTarget(done, COURSES, TOPICS), null);
});

test("with the real registry, finishing Astrology Foundations points at Astrology Intermediate", () => {
  const p = { "astrology-foundations": prog("astrology-foundations", [], { completedAt: "2026-02-01T00:00:00Z" }) };
  assert.equal(pickNextCourse(p, ALL_COURSES, DOMAINS)?.id, "astrology-intermediate");
});

/* ── weak-topic practice ────────────────────────────────────────────────── */

function att(courseId: string, lessonId: string | null, score: number, day: number): TopicAttempt {
  return { courseId, lessonId, score, createdAt: new Date(Date.UTC(2026, 0, day)).toISOString() };
}

test("weak practice puts the lessons that went worst first, then fills with finished lessons", () => {
  const attempts = [att("astro-f", "a1", 0.9, 1), att("astro-i", "b2", 0.25, 2), att("astro-f", "a2", 0.5, 3)];
  const progress = { "astro-f": { completedLessonIds: ["a1", "a2"] }, "astro-i": { completedLessonIds: ["b1", "b2"] } };
  const out = weakPracticeLessons(attempts, ["astrology"], progress, COURSES);
  // Slipped first, worst to best (b2 25%, a2 50%, a1 90%), then the finished
  // lesson not yet included (b1).
  assert.deepEqual(out.map((d) => d.lessonId), ["b2", "a2", "a1", "b1"]);
});

test("weak practice only draws from weak topics", () => {
  const attempts = [att("tarot-f", "t1", 0.1, 1), att("astro-f", "a1", 0.2, 2)];
  const progress = { "tarot-f": { completedLessonIds: ["t1"] }, "astro-f": { completedLessonIds: ["a1"] } };
  const out = weakPracticeLessons(attempts, ["astrology"], progress, COURSES);
  assert.deepEqual(out, [{ courseId: "astro-f", lessonId: "a1" }]);
});

test("a lesson's latest check is what counts, so a lesson since mastered drops out of the slipped list", () => {
  const attempts = [att("astro-f", "a1", 0.2, 1), att("astro-f", "a1", 1, 5)];
  const out = weakPracticeLessons(attempts, ["astrology"], {}, COURSES);
  assert.deepEqual(out, [], "never finished and now perfect: nothing to practise");
});

test("never-opened lessons and retired content are left out; the session is capped", () => {
  const attempts = [att("astro-f", null, 0.3, 1), att("gone", "x", 0.1, 2), att("astro-f", "nope", 0.1, 3)];
  assert.deepEqual(weakPracticeLessons(attempts, ["astrology"], {}, COURSES), []);
  const progress = { "astro-f": { completedLessonIds: ["a1", "a2"] }, "astro-i": { completedLessonIds: ["b1", "b2"] } };
  assert.equal(weakPracticeLessons([], ["astrology"], progress, COURSES, 3).length, 3);
});

test("ReviewSession reads the scope instead of ignoring it", () => {
  const src = readFileSync("src/components/learn/ReviewSession.tsx", "utf8");
  assert.match(src, /get\("scope"\) === "weak"/);
  assert.match(src, /getWeakPractice\(\)/);
});

/* ── final test: missed questions → lessons ─────────────────────────────── */

const SIGNS = lesson("signs", "The twelve signs", "Aries Taurus Gemini and the rest of the zodiac signs, their elements and modalities.",
  [q("s1", "Which element is Aries?", "Fire")]);
const HOUSES = lesson("houses", "The twelve houses", "Houses divide the chart into areas of life, starting from the Ascendant.",
  [q("h1", "The first house begins at the…", "Ascendant")]);
const ASPECTS = lesson("aspects", "Aspects", "A square is ninety degrees; a trine is one hundred twenty degrees of harmony.",
  [q("x1", "A trine spans…", "120 degrees")]);
const TEST_COURSE = course("t-course", "astrology", "foundations", [SIGNS, HOUSES, ASPECTS]);

test("a missed question links to the lesson that teaches it, not the first lessons of the course", () => {
  const qs = [q("f1", "What angle is a square aspect?", "Ninety degrees"), q("f2", "Aries belongs to which element?", "Fire")];
  const out = lessonsToReview(TEST_COURSE, qs, { f1: "b", f2: "a" });
  assert.deepEqual(out.map((r) => r.lesson.id), ["aspects"]);
});

test("several misses on one lesson list it once, with the count, in course order", () => {
  const qs = [
    q("f1", "A trine spans how many degrees?", "120 degrees"),
    q("f2", "The first house begins at the…", "Ascendant"),
    q("f3", "A square aspect is how many degrees?", "Ninety degrees"),
  ];
  const out = lessonsToReview(TEST_COURSE, qs, {});
  assert.deepEqual(out.map((r) => [r.lesson.id, r.missed]), [["houses", 1], ["aspects", 2]]);
});

test("an explicit lessonId on a question wins over the word match", () => {
  const named = q("f1", "A trine spans how many degrees?", "120 degrees", { lessonId: "signs" });
  assert.equal(lessonForQuestion(named, courseLessons(TEST_COURSE))?.id, "signs");
});

test("a question that matches nothing is left out rather than guessed", () => {
  assert.equal(lessonForQuestion(q("f9", "Pancakes or waffles?", "Waffles"), courseLessons(TEST_COURSE)), null);
});

test("every final-test question in the real courses maps to one of its course's lessons", () => {
  for (const c of ALL_COURSES.filter((c) => c.status === "published")) {
    const lessons = courseLessons(c);
    for (const fq of c.finalTest ?? []) {
      assert.ok(lessonForQuestion(fq, lessons), `${c.id} ${fq.id}: "${fq.prompt}" matched no lesson`);
    }
  }
});

test("the fail screen's words follow the score", () => {
  assert.notEqual(resultHeading(0, 80, false), resultHeading(76, 80, false));
  assert.equal(resultHeading(76, 80, false), "So close");
  assert.doesNotMatch(resultHeading(0, 80, false), /almost|close/i, "0% is not 'almost'");
  assert.match(resultLine(76, 80, false, 2), /4 points short/);
  assert.doesNotMatch(resultLine(20, 80, false, 2), /short/);
  assert.equal(resultHeading(100, 80, true), "Passed — every one right");
});

test("the final test shows one result: the quiz's own card is switched off there", () => {
  const src = readFileSync("src/components/learn/FinalTestView.tsx", "utf8");
  assert.match(src, /showResult=\{false\}/);
  assert.doesNotMatch(src, /slice\(0,\s*5\)/, "no longer the first five lessons");
  assert.doesNotMatch(src, /📝/);
  assert.match(src, /<line /, "the pass-mark tick is drawn");
});

/* ── lessons keep their interactive blocks in place ─────────────────────── */

test("LessonView renders blocks in authored order and the quiz holds only questions", () => {
  const view = readFileSync("src/components/learn/LessonView.tsx", "utf8");
  assert.match(view, /<LessonBlocks blocks=\{lesson\.blocks\} \/>/);
  assert.doesNotMatch(view, /activities=/);
  assert.doesNotMatch(readFileSync("src/components/learn/Quiz.tsx", "utf8"), /activities/);
});

/* ── times from word count ──────────────────────────────────────────────── */

test("lesson time comes from the words, so equal lessons show equal times", () => {
  const words = (n: number) => Array.from({ length: n }, () => "word").join(" ");
  const a = lesson("a", "A", words(600));
  const b = { ...lesson("b", "B", words(300)), blocks: [{ kind: "text" as const, text: words(300) }, { kind: "text" as const, text: words(300) }] };
  assert.equal(lessonMinutes(a), lessonMinutes(b));
  assert.ok(lessonMinutes(lesson("short", "S", "hi")) >= 1);
  assert.equal(courseMinutes(OUTLINE), null, "outline courses show no invented time");
});

test("Numerology and Essential Oils (12 lessons each, similar length) no longer differ by 2x", () => {
  const num = courseMinutes(getCourse("numerology-foundations")!)!;
  const oils = courseMinutes(getCourse("essential-oils-foundations")!)!;
  assert.ok(Math.max(num, oils) / Math.min(num, oils) < 1.5, `${num} vs ${oils}`);
});

/* ── softer streaks ─────────────────────────────────────────────────────── */

test("ritual history reads completedAt, which is what saveCompletion writes", () => {
  const now = new Date(2026, 11, 13, 20, 0);
  const recs = [
    { ritualId: "r1", completedAt: new Date(2026, 11, 13, 9).toISOString() },
    { ritualId: "r2", completedAt: new Date(2026, 11, 13, 19).toISOString() },
    { ritualId: "r1", completedAt: new Date(2026, 11, 2, 9).toISOString() },
    { ritualId: "r3", completedAt: new Date(2026, 10, 30, 9).toISOString() },
  ];
  const h = ritualHistory(recs, now);
  assert.equal(h.thisMonth, 3);
  assert.equal(h.daysThisMonth, 2);
  assert.deepEqual([...h.doneToday].sort(), ["r1", "r2"]);
  assert.equal(h.activeDays.size, 3);
});

test("older records with only a `date` still count, and junk is ignored", () => {
  assert.equal(completionDay({ date: "2026-12-01" }), "2026-12-01");
  assert.equal(completionDay({ completedAt: "not a date" }), null);
  assert.equal(completionDay({}), null);
  const h = ritualHistory([{ ritualId: "x", date: "2026-12-05" }, { completedAt: "nope" }], new Date(2026, 11, 13));
  assert.equal(h.thisMonth, 1);
});

test("the month calendar starts on the right weekday and marks active days", () => {
  const now = new Date(2026, 11, 13); // December 2026 starts on a Tuesday
  const cells = monthCells(activeDaySet(["2026-12-01", "2026-12-13", "2026-11-30"]), now);
  assert.equal(cells.filter((c) => c.day == null).length, 2);
  assert.equal(cells.filter((c) => c.day != null).length, 31);
  assert.deepEqual(cells.filter((c) => c.active).map((c) => c.day), [1, 13]);
  assert.ok(cells.find((c) => c.day === 13)?.isToday);
  assert.equal(activeDaysThisMonth(activeDaySet(["2026-12-01", "2026-11-30"]), now), 1);
});

test("learning stats carry the active days so screens can show history", () => {
  const stats = computeStats([{ date: "2026-12-01", xp: 15, items: 1 }, { date: "2026-12-03", xp: 0, items: 0 }], new Date(2026, 11, 13));
  assert.deepEqual(stats.activeDays, ["2026-12-01"]);
});

test("consistency badges count days learned, so a missed day never resets them", () => {
  const ctx = (activeDays: number, longest: number) => ({
    lessonsCompleted: 0, certificates: 0, coursesCompleted: 0,
    stats: { ...computeStats([]), totalActiveDays: activeDays, longestStreak: longest },
  });
  const warm = ACHIEVEMENTS.find((a) => a.id === "streak-3")!;
  assert.ok(warm.unlocked(ctx(3, 1)), "three scattered days count");
  assert.ok(!warm.unlocked(ctx(2, 2)));
  assert.doesNotMatch(ACHIEVEMENTS.map((a) => `${a.icon} ${a.title} ${a.description}`).join(" "), /streak|🔥/i);
});

test("no streak pressure left on the learn, rituals and journal screens", () => {
  const files = [
    "src/components/learn/LibraryHome.tsx",
    "src/components/learn/LearnPath.tsx",
    "src/components/learn/ReviewSession.tsx",
    "src/components/learn/ProgressDashboard.tsx",
    "src/components/learn/LessonComplete.tsx",
    "src/app/(tabs)/learn/RitualPageContent.tsx",
    "src/components/RitualCompletionCheckin.tsx",
    "src/components/web/WebJournal.tsx",
    "src/components/web/WebToday.tsx",
    "src/components/web/WebLibrary.tsx",
  ];
  for (const f of files) {
    const src = readFileSync(f, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
      .replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(src, /🔥|day streak|Start your streak|keep it|streak held|Levelled/i, f);
  }
});

test("the learning reminder no longer talks about a streak", () => {
  const copy = readFileSync("src/lib/notifications/copy.ts", "utf8");
  const block = copy.slice(copy.indexOf('category: "learning_reminder"'), copy.indexOf("}", copy.indexOf('category: "learning_reminder"')));
  assert.doesNotMatch(block, /streak/i);
});

/* ── small copy fixes ───────────────────────────────────────────────────── */

test("course path copy: no doubled 'pass', no 'In progress' on an unopened lesson", () => {
  const src = ["CourseView", "LearnPath"].map((f) => readFileSync(`src/components/learn/${f}.tsx`, "utf8")).join("\n");
  assert.doesNotMatch(src, /Pass \$\{/);
  assert.doesNotMatch(src, />In progress</);
  assert.doesNotMatch(src, /course\.estMinutes/);
});
