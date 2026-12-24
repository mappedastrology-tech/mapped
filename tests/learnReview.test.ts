/** Daily review: honest counts, honest dates, and questions that change. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { startFakeDb, USER, type FakeLearnDb } from "./helpers/fakeLearnDb";
import { buildReviewCards, countReviewCards, returnLabel, worseGrade, SESSION_LESSONS, type DueReview } from "../src/lib/learn/review";
import { getDueCardCount, readDueReviews, recordReviewGrade, rememberReviewStart, reviewStart } from "../src/lib/learn/reviewStore";
import { courseLessons, getCourse, getLesson } from "../src/lib/learn/registry";

const COURSE = "astrology-foundations";
const LESSONS = courseLessons(getCourse(COURSE)!).map((l) => l.id);
const due = (n: number): DueReview[] => LESSONS.slice(0, n).map((lessonId) => ({ courseId: COURSE, lessonId, intervalDays: 1 }));

function addDue(db: FakeLearnDb, n: number, interval = 1) {
  for (const lesson_id of LESSONS.slice(0, n)) {
    db.tables.lesson_reviews.push({ user_id: USER, course_id: COURSE, lesson_id, interval_days: interval, due_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" });
  }
}

test("the home counts cards, and no due card is left out of the count", async () => {
  const db = startFakeDb();
  addDue(db, 9);
  assert.equal(await getDueCardCount(), 18, "nine lessons, two cards each");
  const read = await readDueReviews();
  assert.ok(read.status === "ok");
  const firstRound = buildReviewCards(read.due).length;
  assert.equal(firstRound, SESSION_LESSONS * 2);
  assert.equal(countReviewCards(read.due.slice(SESSION_LESSONS)), 18 - firstRound, "the rest are offered next");
});

test("nothing due, signed out and couldn't-load are three different answers", async () => {
  startFakeDb();
  assert.deepEqual(await readDueReviews(), { status: "ok", due: [] });
  startFakeDb(null);
  assert.equal((await readDueReviews()).status, "signed-out");
  startFakeDb().drop = () => "before";
  assert.equal((await readDueReviews()).status, "failed");
});

test("a lesson's questions take turns instead of repeating the first two", () => {
  startFakeDb();
  const [d] = due(1);
  const all = getLesson(getCourse(COURSE)!, d.lessonId)!.quiz.length;
  const seen = new Set<string>();
  for (let round = 0; round < Math.ceil(all / 2); round++) {
    const cards = buildReviewCards([d], 1, 2, reviewStart);
    assert.equal(cards.length, 2);
    assert.notEqual(cards[0].id, cards[1].id);
    for (const c of cards) { seen.add(c.id); rememberReviewStart(d, c.nextStart); }
  }
  assert.equal(seen.size, all, "every question, the typed one included, has come up");
});

test("typed questions make cards with an answer on the back", () => {
  const [d] = due(1);
  const cards = buildReviewCards([d], 1, 99);
  assert.ok(cards.some((c) => c.back === "mirror"));
  for (const c of cards) assert.doesNotMatch(c.detail ?? "", /^(exactly|yes|right|correct)\b/i);
});

test("a rating's label is the day the card really comes back", async () => {
  assert.equal(returnLabel(1, "again"), "Tomorrow");
  assert.equal(returnLabel(1, "good"), "3 days");
  assert.equal(returnLabel(30, "good"), "60 days");
  for (const interval of [1, 3, 7, 14, 30, 60]) {
    for (const grade of ["again", "good", "easy"] as const) {
      const db = startFakeDb();
      addDue(db, 1, interval);
      assert.equal(await recordReviewGrade({ ...due(1)[0], intervalDays: interval }, grade), true);
      const row = db.tables.lesson_reviews[0];
      const days = Math.round((Date.parse(row.due_at as string) - Date.now()) / 86_400_000);
      assert.equal(returnLabel(interval, grade), days === 1 ? "Tomorrow" : `${days} days`);
      assert.equal(row.interval_days, days);
    }
  }
});

test("a lesson follows its worst card, whichever order the cards came in", async () => {
  const grades = ["again", "good", "easy"] as const;
  for (const a of grades) for (const b of grades) {
    const intervals = [];
    for (const [first, second] of [[a, b], [b, a]]) {
      const db = startFakeDb();
      addDue(db, 1, 3);
      const review = { ...due(1)[0], intervalDays: 3 };
      await recordReviewGrade(review, first);
      await recordReviewGrade(review, worseGrade(first, second));
      intervals.push(db.tables.lesson_reviews[0].interval_days);
    }
    assert.equal(intervals[0], intervals[1], `${a} and ${b}`);
  }
  // Easy then Good used to go further out (14 days) than Easy alone (7).
  const db = startFakeDb();
  addDue(db, 1, 1);
  const review = due(1)[0];
  await recordReviewGrade(review, "easy");
  await recordReviewGrade(review, worseGrade("easy", "good"));
  assert.equal(db.tables.lesson_reviews[0].interval_days, 3);
});

test("a rating that can't be saved reports it", async () => {
  const db = startFakeDb();
  addDue(db, 1);
  db.drop = () => "before";
  assert.equal(await recordReviewGrade(due(1)[0], "easy"), false);
});
