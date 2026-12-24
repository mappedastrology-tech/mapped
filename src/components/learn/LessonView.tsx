"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCourse, getLesson, lessonContext, passThresholdFor, domainAccent } from "@/lib/learn/registry";
import { retrySave, saveLessonResult, type LessonSave } from "@/lib/learn/progress";
import { detectNewAchievements } from "@/lib/learn/achievementsNotify";
import { useToast } from "@/components/Toast";
import type { QuizScore } from "@/lib/learn/quiz";
import { loadEngagement } from "@/lib/learn/engagement";
import { getDailyGoal } from "@/lib/learn/goals";
import { buildSessionSummary, type SessionSummary } from "@/lib/learn/sessionSummary";
import type { Achievement } from "@/lib/learn/achievements";
import type { LearningStats } from "@/lib/learn/stats";
import LessonComplete from "./LessonComplete";
import LibraryHeader from "./LibraryHeader";
import { LessonProgressHeader, LessonTitle, PrimaryPill, InfoPanel } from "./LessonChrome";
import LessonBlocks from "./LessonBlocks";
import { NotSaved, SignedOutNotice, useRetryWhenOnline } from "./SaveNotice";
import Quiz from "./Quiz";

export default function LessonView({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const course = getCourse(courseId);
  const lesson = course ? getLesson(course, lessonId) : undefined;
  const [completedLesson, setCompletedLesson] = useState<string | null>(null);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [fresh, setFresh] = useState<Achievement[]>([]);
  /** How saving it went. Null while it is still being saved. */
  const [save, setSave] = useState<LessonSave | null>(null);
  const [retrying, setRetrying] = useState(false);
  const firstTryRef = useRef({ correct: 0, total: 0 });
  const quizDone = completedLesson === lessonId;

  // Which lesson is on screen right now, for a save that finishes after the
  // person has already moved on to the next one.
  const onScreen = useRef<string | null>(lessonId);
  useEffect(() => {
    onScreen.current = lessonId;
    return () => { onScreen.current = null; };
  }, [lessonId]);

  // The quiz's last button is gone once it is finished, so focus moves to what
  // replaced it: otherwise a keyboard or screen reader starts the page over.
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (quizDone) endRef.current?.focus(); }, [quizDone]);

  // Snapshot the stats BEFORE the lesson is recorded. The completion screen
  // needs to know what changed, and reading again afterwards would race the
  // write that just happened.
  const [before, setBefore] = useState<LearningStats | null>(null);
  useEffect(() => {
    let alive = true;
    loadEngagement()
      .then((e) => { if (alive && !e.failed) setBefore(e.stats); })
      .catch(() => { /* signed out or offline — the screen degrades */ });
    return () => { alive = false; };
  }, [lessonId]);

  /** Show what a save came to — and celebrate only one that really happened. */
  function showSave(result: LessonSave) {
    setSave(result);
    if (result.status !== "saved") return;
    if (before) {
      setSummary(buildSessionSummary({
        before,
        goalXp: getDailyGoal().xp,
        firstTry: firstTryRef.current,
        isNewCompletion: result.isNewCompletion,
      }));
    }
    detectNewAchievements().then((unlocked) => {
      // Shown as cards on the completion screen rather than a toast that
      // slides away — and all of them, not just the first.
      if (unlocked.length) setFresh(unlocked);
      if (!before) unlocked.forEach((a) => toast.success(`🏆 ${a.title} unlocked!`));
    });
  }

  const retryKey = save?.status === "failed" ? save.retryKey : null;
  async function tryAgain() {
    if (!retryKey) return;
    setRetrying(true);
    const result = await retrySave(retryKey);
    setRetrying(false);
    // Null: it went through in the background while this was on screen.
    showSave((result as LessonSave | null) ?? { status: "saved", isNewCompletion: true, xpSaved: true, retryKey: null });
  }

  useRetryWhenOnline(!!retryKey, tryAgain);

  if (!course || !lesson) {
    return (
      <main className="min-h-screen lib-felt">
        <LibraryHeader title="Lesson not found" fallback={course ? `/library/${courseId}` : "/library"} />
        <div className="max-w-lg mx-auto px-5 py-12 text-center">
          <p className="text-[15px] leading-relaxed mb-5" style={{ color: "var(--foreground-secondary)" }}>
            We couldn&rsquo;t find that lesson. It may have moved, or the link may be mistyped.
          </p>
          <Link href={course ? `/library/${courseId}` : "/library"} className="inline-block px-5 py-2.5 rounded-full text-sm font-semibold" style={{ background: "var(--brass)", color: "var(--background)" }}>
            {course ? "Back to the course" : "Browse the library"}
          </Link>
        </div>
      </main>
    );
  }

  const ctx = lessonContext(course, lessonId);
  const accent = domainAccent(course.domain);

  async function handleQuizComplete(
    score: QuizScore,
    _answers: Record<string, string>,
    firstTry: { correct: number; total: number },
  ) {
    setCompletedLesson(lessonId);
    setSave(null);
    setSummary(null);
    setFresh([]);
    firstTryRef.current = firstTry;
    // Flawless means right first time, not right eventually — in retry mode
    // score.fraction is ~1.0 for nearly everyone.
    const perfect = firstTry.total > 0 && firstTry.correct === firstTry.total;
    const result = await saveLessonResult({
      courseId, lessonId, perfect,
      score: score.fraction, passed: score.fraction >= passThresholdFor(course!),
    });
    if (onScreen.current === lessonId) showSave(result);
    else if (result.status === "failed") toast.error(`“${lesson!.title}” hasn’t saved yet. We’ll keep trying.`);
  }

  return (
    <main className="min-h-screen lib-felt">
      {/* Shared lesson chrome: close, progress, step. The lesson is a focused
          flow, so it closes back to the course rather than carrying the
          library's sticky header. */}
      <LessonProgressHeader
        progress={ctx.total > 0 ? (ctx.index + 1) / ctx.total : 0}
        label={`${ctx.index + 1} / ${ctx.total}`}
        onClose={() => router.push(`/library/${courseId}`)}
      />

      <div key={lessonId} className="max-w-lg mx-auto pb-28 animate-in fade-in slide-in-from-right-4 duration-300" style={{ paddingLeft: 22, paddingRight: 22 }}>
        <LessonTitle eyebrow={course.title} title={lesson.title} as="h1" />

        <InfoPanel eyebrow="Objective" accent={accent} style={{ marginTop: 20 }}>
          {lesson.objective}
        </InfoPanel>

        <div style={{ height: 20 }} />

        {/* Lesson body, in authored order. The hands-on blocks (sort, match,
            flip, explore, diagram) stay where they are written: they teach the
            idea at that point. They used to be lifted out and tacked onto the
            end of the quiz as unscored "questions". */}
        <LessonBlocks blocks={lesson.blocks} />

        {/* Quiz — just the questions */}
        <div className="mt-8">
          <h2 className="uppercase mb-3" style={{ fontFamily: "var(--font-body)", fontSize: 11, fontWeight: 700, letterSpacing: "0.16em", color: "var(--lib-muted)" }}>Check your understanding</h2>
          <Quiz questions={lesson.quiz} onComplete={handleQuizComplete} retry />
        </div>

        {/* Continue */}
        {quizDone && (
          <div ref={endRef} tabIndex={-1} className="mt-6 flex flex-col gap-2">
            <div role="status" className="mb-2">
              {!save ? (
                <p className="text-center text-[14px] py-2" style={{ color: "var(--foreground-secondary)" }}>Saving your lesson…</p>
              ) : save.status === "failed" ? (
                <NotSaved what="lesson" retrying={retrying} onRetry={tryAgain} />
              ) : save.status === "signed-out" ? (
                <SignedOutNotice title="Lesson finished" why="You’re not signed in, so this lesson wasn’t saved." />
              ) : summary ? (
                <LessonComplete summary={summary} achievements={fresh} accent={accent} isNew={save.isNewCompletion} xpSaved={save.xpSaved} />
              ) : (
                <p className="text-center px-3 py-1.5 text-[14px] font-semibold rounded-full" style={{ backgroundColor: "var(--lib-right-bg)", color: "var(--correct)" }}>
                  ✦ Lesson complete and saved
                </p>
              )}
            </div>
            {ctx.next ? (
              <PrimaryPill full onClick={() => router.push(`/library/${courseId}/${ctx.next!.id}`)}>Next lesson</PrimaryPill>
            ) : (
              <PrimaryPill full onClick={() => router.push(`/library/${courseId}`)}>Finish</PrimaryPill>
            )}
            <Link href={`/library/${courseId}`} className="block text-center w-full py-2.5 text-[12px]" style={{ color: "var(--lib-muted)" }}>
              Back to course overview
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
