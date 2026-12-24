/**
 * Finished lessons must survive a bad connection.
 *
 * These run the app's own saving code against an in-memory copy of the tables
 * (helpers/fakeLearnDb). The bugs they pin down were live: one dropped read
 * while saving replaced nine finished lessons with one, a failed save still
 * said "Lesson complete", and a level 6 learner came back after four months at
 * level 1.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { startFakeDb, setSignedIn, USER, type FakeLearnDb, type Req } from "./helpers/fakeLearnDb";
import { flushUnsaved, readAllProgress, retrySave, saveFinalResult, saveLessonResult } from "../src/lib/learn/progress";
import { awardXp, readActivity } from "../src/lib/learn/activityStore";
import { loadEngagement } from "../src/lib/learn/engagement";
import { unsavedFor } from "../src/lib/learn/unsaved";

const COURSE = "astrology-foundations";
const finish = (lessonId: string, over: Partial<Parameters<typeof saveLessonResult>[0]> = {}) =>
  saveLessonResult({ courseId: COURSE, lessonId, perfect: false, score: 1, passed: true, ...over });
const pass = (score = 0.9, passed = true) => saveFinalResult({ courseId: COURSE, title: "Astrology Foundations", score, passed });

const NINE = Array.from({ length: 9 }, (_, i) => `l${i + 1}`);

function withNineLessons(db: FakeLearnDb, over: Record<string, unknown> = {}) {
  db.tables.course_progress.push({
    user_id: USER, course_id: COURSE, completed_lesson_ids: [...NINE], last_lesson_id: "l9", best_score: null,
    started_at: "2026-01-01T00:00:00Z", updated_at: "2026-02-01T00:00:00.123456+00:00", completed_at: null, ...over,
  });
}

/** Drop every try of the first request that matches, however often it retries. */
function dropAll(db: FakeLearnDb, match: (r: Req) => boolean, how: "before" | "after" = "before") {
  db.drop = (r) => (match(r) ? how : null);
}

/* ── lost lessons ───────────────────────────────────────────────────────── */

test("finishing a tenth lesson adds it to the nine", async () => {
  const db = startFakeDb();
  withNineLessons(db);
  const r = await finish("l10");
  assert.deepEqual(r, { status: "saved", isNewCompletion: true, xpSaved: true, retryKey: null });
  assert.equal(db.lessons(COURSE).length, 10);
  assert.equal(db.totalXp(), 15);
  assert.equal(db.rows("lesson_reviews", { lesson_id: "l10" }).length, 1, "its first review is scheduled");
  assert.equal(db.rows("quiz_attempts", { lesson_id: "l10" }).length, 1);
});

for (const table of ["course_progress", "lesson_reviews"]) {
  test(`a read of ${table} that fails while saving never touches the finished lessons`, async () => {
    const db = startFakeDb();
    withNineLessons(db);
    dropAll(db, (r) => r.method === "GET" && r.table === table);
    const r = await finish("l10");
    assert.equal(r.status, "failed");
    assert.deepEqual(db.lessons(COURSE), NINE, "all nine are still there");
    assert.equal(db.totalXp(), 0, "and no XP was given for a lesson that didn't save");
  });
}

test("one dropped request is simply tried again", async () => {
  for (let n = 0; n < 7; n++) {
    const db = startFakeDb();
    withNineLessons(db);
    db.drop = (r) => (r.n === n ? "before" : null);
    const r = await finish("l10");
    assert.equal(r.status, "saved", `request ${n} dropped once`);
    assert.equal(db.lessons(COURSE).length, 10);
    assert.equal(db.totalXp(), 15);
  }
});

test("a lost reply doesn't save anything twice", async () => {
  for (let n = 0; n < 7; n++) {
    const db = startFakeDb();
    withNineLessons(db);
    db.drop = (r) => (r.n === n ? "after" : null);
    const r = await finish("l10");
    assert.equal(r.status, "saved", `reply ${n} lost`);
    assert.equal(r.isNewCompletion, true, `reply ${n} lost`);
    assert.equal(db.lessons(COURSE).length, 10);
    assert.equal(db.totalXp(), 15, `reply ${n} lost: XP counted once`);
    assert.equal(db.tables.quiz_attempts.length, 1, `reply ${n} lost: one attempt logged`);
  }
});

test("lessons finished in quick succession are all kept", async () => {
  const db = startFakeDb();
  await Promise.all(["l1", "l2", "l3", "l4", "l5"].map((l) => finish(l)));
  assert.deepEqual(db.lessons(COURSE), ["l1", "l2", "l3", "l4", "l5"]);
  assert.equal(db.totalXp(), 75);
});

test("two devices saving at the same moment keep both lessons, and both lots of XP", async () => {
  const db = startFakeDb();
  withNineLessons(db);
  await awardXp(10);
  let done = false;
  db.onRequest = (r) => {
    // Just before this device writes the course row, the other one does.
    if (done || r.method !== "PATCH" || r.table !== "course_progress") return;
    done = true;
    const row = db.rows("course_progress")[0];
    row.completed_lesson_ids = [...(row.completed_lesson_ids as string[]), "from-the-laptop"];
    row.updated_at = new Date(Date.now() + 5).toISOString();
    const day = db.rows("learning_activity")[0];
    day.xp = (day.xp as number) + 15;
    day.items = (day.items as number) + 1;
  };
  assert.equal((await finish("l10")).status, "saved");
  assert.ok(done);
  assert.deepEqual(db.lessons(COURSE), [...NINE, "l10", "from-the-laptop"].sort());
  assert.equal(db.totalXp(), 10 + 15 + 15);
});

test("two devices starting the same course at the same moment keep both lessons", async () => {
  const db = startFakeDb();
  let done = false;
  db.onRequest = (r) => {
    if (done || r.method !== "POST" || r.table !== "course_progress") return;
    done = true;
    db.tables.course_progress.push({
      user_id: USER, course_id: COURSE, completed_lesson_ids: ["l2"], last_lesson_id: "l2", best_score: null,
      started_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z", completed_at: null,
    });
  };
  assert.equal((await finish("l1")).status, "saved");
  assert.deepEqual(db.lessons(COURSE), ["l1", "l2"]);
});

test("lessons already lost to the old bug come back from their review rows", async () => {
  const db = startFakeDb();
  // What the bug left behind: one lesson in the list, nine review rows.
  withNineLessons(db, { completed_lesson_ids: ["l9"] });
  for (const l of NINE) db.tables.lesson_reviews.push({ user_id: USER, course_id: COURSE, lesson_id: l, interval_days: 1, due_at: "2026-01-02T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" });
  const read = await readAllProgress();
  assert.deepEqual([...read.progress[COURSE].completedLessonIds].sort(), NINE);

  const again = await finish("l3");
  assert.equal(again.isNewCompletion, false, "it had been finished, so no second XP");
  assert.equal(db.totalXp(), 0);
  assert.deepEqual(db.lessons(COURSE), NINE, "and the next save writes them all back");
});

test("someone else's rows are never read or written", async () => {
  const db = startFakeDb();
  withNineLessons(db, { user_id: "someone-else" });
  await finish("l1");
  assert.deepEqual((await readAllProgress()).progress[COURSE].completedLessonIds, ["l1"]);
  assert.equal((db.rows("course_progress", { user_id: "someone-else" })[0].completed_lesson_ids as string[]).length, 9);
});

/* ── false "Lesson complete" ────────────────────────────────────────────── */

test("a save that fails says so, is kept on the device, and goes through later", async () => {
  const db = startFakeDb();
  withNineLessons(db);
  db.drop = () => "before";
  const r = await finish("l10", { perfect: true });
  assert.equal(r.status, "failed");
  assert.equal(r.isNewCompletion, false);
  assert.equal(unsavedFor(USER).length, 1);

  assert.equal((await retrySave(r.retryKey!))!.status, "failed", "still offline");
  db.drop = () => null;
  const again = await retrySave(r.retryKey!);
  assert.deepEqual(again, { status: "saved", isNewCompletion: true, xpSaved: true, retryKey: null });
  assert.equal(db.lessons(COURSE).length, 10);
  assert.equal(db.totalXp(), 20, "15 plus the 5 for a perfect run");
  assert.equal(unsavedFor(USER).length, 0);
  assert.equal(await retrySave(r.retryKey!), null, "nothing left to retry");
});

test("whichever step the connection dies on, a retry finishes the job exactly once", async () => {
  const steps: ((r: Req) => boolean)[] = [
    (r) => r.table === "lesson_reviews" && r.method === "POST",
    (r) => r.table === "course_progress" && r.method === "PATCH",
    (r) => r.table === "learning_activity" && r.method === "GET",
    (r) => r.table === "learning_activity" && r.method === "POST",
  ];
  for (const how of ["before", "after"] as const) {
    for (const [i, step] of steps.entries()) {
      const db = startFakeDb();
      withNineLessons(db);
      dropAll(db, step, how);
      await finish("l10");
      db.drop = () => null;
      await flushUnsaved();
      const label = `step ${i}, dropped ${how}`;
      assert.equal(db.lessons(COURSE).length, 10, label);
      assert.equal(db.totalXp(), 15, label);
      assert.equal(db.rows("lesson_reviews", { lesson_id: "l10" }).length, 1, label);
      assert.equal(unsavedFor(USER).length, 0, label);
    }
  }
});

test("a lesson that saved without its XP says so, and the XP follows", async () => {
  const db = startFakeDb();
  dropAll(db, (r) => r.table === "learning_activity");
  const r = await finish("l1");
  assert.equal(r.status, "saved");
  assert.equal(r.xpSaved, false);
  db.drop = () => null;
  assert.equal(await flushUnsaved(), 1);
  assert.equal(db.totalXp(), 15);
});

test("redoing a lesson that hadn't saved yet still counts as the first time", async () => {
  const db = startFakeDb();
  dropAll(db, (r) => r.table === "course_progress");
  await finish("l1");
  db.drop = () => null;
  const r = await finish("l1");
  assert.equal(r.isNewCompletion, true);
  assert.equal(db.totalXp(), 15);
});

test("a finished lesson earns XP once", async () => {
  const db = startFakeDb();
  await finish("l1");
  const again = await finish("l1");
  assert.equal(again.status, "saved");
  assert.equal(again.isNewCompletion, false);
  assert.equal(db.totalXp(), 15);
});

test("signed out, nothing is sent and the screen is told why", async () => {
  const db = startFakeDb(null);
  assert.equal((await finish("l1")).status, "signed-out");
  assert.equal((await pass()).status, "signed-out");
  assert.equal(db.requests.length, 0);
});

test("a lesson waiting on this device is never saved to a different account", async () => {
  const db = startFakeDb();
  db.drop = () => "before";
  await finish("l1");
  db.drop = () => null;
  setSignedIn("user-2");
  assert.equal(await flushUnsaved(), 0);
  assert.equal(db.tables.course_progress.length, 0);
  setSignedIn(USER);
  assert.equal(await flushUnsaved(), 1);
  assert.deepEqual(db.lessons(COURSE), ["l1"]);
});

/* ── final tests ────────────────────────────────────────────────────────── */

test("a failed read during a final test keeps the lessons and the best score", async () => {
  const db = startFakeDb();
  withNineLessons(db, { best_score: 0.9 });
  dropAll(db, (r) => r.method === "GET");
  assert.equal((await pass(0.5, false)).status, "failed");
  assert.deepEqual(db.lessons(COURSE), NINE);
  assert.equal(db.rows("course_progress")[0].best_score, 0.9);
});

test("a lower retake leaves the best score, the lessons and the certificate alone", async () => {
  const db = startFakeDb();
  withNineLessons(db);
  const first = await pass(0.95);
  assert.equal(first.status, "saved");
  assert.ok(first.certificate);
  const passedOn = db.rows("course_progress")[0].completed_at;
  const retake = await pass(0.85);
  assert.equal(retake.certificate!.code, first.certificate!.code);
  await pass(0.2, false);
  const row = db.rows("course_progress")[0];
  assert.equal(row.best_score, 0.95);
  assert.equal(row.completed_at, passedOn);
  assert.deepEqual(db.lessons(COURSE), NINE);
  assert.equal(db.tables.certificates.length, 1);
  assert.equal(db.totalXp(), 50, "the bonus is given once");
});

test("a pass whose certificate didn't save says so, and gets it on the retry", async () => {
  for (const how of ["before", "after"] as const) {
    const db = startFakeDb();
    dropAll(db, (r) => r.table === "certificates", how);
    const r = await pass();
    assert.equal(r.status, "failed");
    db.drop = () => null;
    const again = await retrySave(r.retryKey!);
    assert.equal(again!.status, "saved");
    assert.ok("certificate" in again! && again.certificate, how);
    assert.equal(db.totalXp(), 50, how);
  }
});

test("lessons and a final test saving together don't undo each other", async () => {
  const db = startFakeDb();
  withNineLessons(db);
  await Promise.all([finish("l10"), pass(), finish("l11")]);
  assert.equal(db.lessons(COURSE).length, 11);
  assert.equal(db.rows("course_progress")[0].best_score, 0.9);
  assert.equal(db.totalXp(), 80);
});

/* ── levels ─────────────────────────────────────────────────────────────── */

function dayAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

test("a level never falls because time has passed", async () => {
  const db = startFakeDb();
  for (let i = 0; i < 42; i++) db.tables.learning_activity.push({ user_id: USER, activity_date: dayAgo(200 + i), xp: 15, items: 1 });
  const eng = await loadEngagement();
  assert.equal(eng.stats.totalXp, 630);
  assert.equal(eng.stats.level, 6);
  assert.equal(eng.stats.totalActiveDays, 42);
  assert.equal(eng.failed, undefined);
});

test("years of history are read past the thousand-row limit", async () => {
  const db = startFakeDb();
  for (let i = 0; i < 2300; i++) db.tables.learning_activity.push({ user_id: USER, activity_date: dayAgo(i), xp: 1, items: 1 });
  const { ok, days } = await readActivity();
  assert.ok(ok);
  assert.equal(days.length, 2300);
});

test("history that can't be read is reported, not shown as level 1", async () => {
  const db = startFakeDb();
  db.drop = () => "before";
  assert.equal((await loadEngagement()).failed, true);
  assert.equal((await readAllProgress()).ok, false);
});

test("a failed read while adding XP doesn't wipe the day's total", async () => {
  const db = startFakeDb();
  assert.equal(await awardXp(60), true);
  dropAll(db, (r) => r.method === "GET");
  assert.equal(await awardXp(15), false);
  assert.equal(db.totalXp(), 60);
});

test("XP added from two tabs at once is all counted", async () => {
  const db = startFakeDb();
  assert.deepEqual(await Promise.all([awardXp(10), awardXp(15), awardXp(20)]), [true, true, true]);
  assert.equal(db.totalXp(), 45);
  assert.equal(db.tables.learning_activity.length, 1);
});
