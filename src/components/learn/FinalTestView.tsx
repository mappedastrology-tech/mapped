"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getCourse, passThresholdFor, domainAccent } from "@/lib/learn/registry";
import { sampleQuestions, type QuizScore } from "@/lib/learn/quiz";
import { lessonsToReview, resultHeading, resultLine } from "@/lib/learn/finalTestReview";
import { retrySave, saveFinalResult, type FinalSave } from "@/lib/learn/progress";
import { detectNewAchievements } from "@/lib/learn/achievementsNotify";
import { useToast } from "@/components/Toast";
import type { Lesson, QuizQuestion } from "@/lib/learn/types";
import LibraryHeader from "./LibraryHeader";
import { PrimaryPill, LessonTitle, InfoPanel } from "./LessonChrome";
import { NotSaved, SignedOutNotice, useRetryWhenOnline } from "./SaveNotice";
import Quiz from "./Quiz";
import Certificate from "./Certificate";
import Confetti from "./Confetti";
import "../humanDesign/humanDesign.css";
import "./lesson.css";

export default function FinalTestView({ courseId }: { courseId: string }) {
  const course = getCourse(courseId);
  const { toast } = useToast();
  const [phase, setPhase] = useState<"intro" | "taking">("intro");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [finished, setFinished] = useState(false);
  const [passed, setPassed] = useState(false);
  /** Kept so a near miss can show how near it was. */
  const [pct, setPct] = useState(0);
  /** How saving the result went. Null while it is still being saved. */
  const [save, setSave] = useState<FinalSave | null>(null);
  const [retrying, setRetrying] = useState(false);
  const cert = save?.certificate ?? null;
  const [attemptKey, setAttemptKey] = useState(0);
  /** The attempt on screen, so a slow save can't show up on the next one. */
  const attempt = useRef(0);
  const [confetti, setConfetti] = useState(false);
  /** The lessons behind the questions answered wrong, for the fail screen. */
  const [toReview, setToReview] = useState<{ lesson: Lesson; missed: number }[]>([]);
  const [score, setScore] = useState<QuizScore | null>(null);

  function showSave(result: FinalSave) {
    setSave(result);
    // Badges need the saved result, so only once it is there.
    if (result.status !== "saved" || !result.certificate) return;
    detectNewAchievements().then((fresh) => {
      if (fresh[0]) toast.success(`🏆 ${fresh[0].title} unlocked!`);
    });
  }

  const retryKey = save?.status === "failed" ? save.retryKey : null;
  const courseTitle = course?.title ?? "";
  async function tryAgain() {
    if (!retryKey) return;
    setRetrying(true);
    const result = (await retrySave(retryKey)) as FinalSave | null;
    // Null: it went through in the background. Ask for the saved result, which
    // for a course already passed just reads the certificate back.
    showSave(result ?? (passed
      ? await saveFinalResult({ courseId, title: courseTitle, score: score?.fraction ?? 0, passed })
      : { status: "saved", certificate: null, xpSaved: true, retryKey: null }));
    setRetrying(false);
  }
  useRetryWhenOnline(!!retryKey, tryAgain);

  // The last question's button is gone once the test is over.
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (finished) resultRef.current?.focus(); }, [finished]);

  if (!course || course.status !== "published" || !course.finalTest?.length) {
    return (
      <main className="min-h-screen lib-felt">
        <LibraryHeader title="Final test" fallback={`/library/${courseId}`} />
        <p className="max-w-lg mx-auto px-5 py-10 text-center text-sm" style={{ color: "var(--foreground-muted)" }}>This test isn&rsquo;t available yet.</p>
      </main>
    );
  }

  const threshold = passThresholdFor(course);
  const size = course.finalTestSize ?? 10;

  function start() {
    setQuestions(sampleQuestions(course!.finalTest!, size));
    setFinished(false);
    setSave(null);
    setPhase("taking");
    attempt.current += 1;
    setAttemptKey(attempt.current);
  }

  async function handleComplete(result: QuizScore, answers: Record<string, string>) {
    setScore(result);
    setPct(Math.round(result.fraction * 100));
    setToReview(lessonsToReview(course!, questions, answers));
    const didPass = result.fraction >= threshold;
    setPassed(didPass);
    setFinished(true);
    if (didPass) {
      setConfetti(true);
      setTimeout(() => setConfetti(false), 4500);
    }
    const mine = attempt.current;
    const saved = await saveFinalResult({ courseId, title: course!.title, score: result.fraction, passed: didPass });
    if (attempt.current === mine) showSave(saved);
  }

  return (
    <main className="min-h-screen lib-felt lt">
      {confetti && <Confetti />}
      <LibraryHeader
        title="Final test"
        fallback={`/library/${courseId}`}
        crumbs={[{ label: "Learn", href: "/library" }, { label: course.title, href: `/library/${courseId}` }]}
        accent={domainAccent(course.domain)}
      />
      {/* The questions run edge to edge, so they sit outside the reading column. */}
      {phase === "taking" && (
        <Quiz key={attemptKey} questions={questions} onComplete={handleComplete} passThreshold={threshold} title="Final test" showResult={false} />
      )}
      <div className={`max-w-lg mx-auto px-5 pb-28 ${phase === "taking" && !finished ? "" : "py-6"}`}>
        {phase === "intro" && (
          /* Styled like the rest of Learn: the uppercase display title, an
             info panel, the gold pill. It was a plain card with a memo emoji
             and a rectangular button from another part of the app. */
          <div className="text-center">
            <LessonTitle eyebrow={course.title} title="Final test" size={23} />
            <InfoPanel eyebrow="How it works" accent={domainAccent(course.domain)} style={{ marginTop: 20, textAlign: "left" }}>
              {size} questions, drawn at random from a larger bank. Score{" "}
              <strong style={{ color: "#f5efe0" }}>{Math.round(threshold * 100)}%</strong> or more to pass and earn your
              certificate. Retake it as often as you like — each try draws a fresh set.
            </InfoPanel>
            <div style={{ marginTop: 22 }}>
              <PrimaryPill full onClick={start}>Begin test</PrimaryPill>
            </div>
          </div>
        )}

        {phase === "taking" && (
          <>
            {finished && (
              <div ref={resultRef} tabIndex={-1} className="flex flex-col gap-3">
                {/* One result, shown once. The quiz's own card used to sit
                    above this one, so a fail showed the score twice with two
                    different messages. */}
                <div className="text-center">
                  <ScoreRing pct={pct} passPct={Math.round(threshold * 100)} passed={passed} />
                  <p
                    className="uppercase"
                    style={{ fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 500, letterSpacing: "0.07em", color: "var(--lib-ink)", marginTop: 16 }}
                  >
                    {resultHeading(pct, Math.round(threshold * 100), passed)}
                  </p>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: 13, lineHeight: 1.6, color: "var(--lib-body)", marginTop: 8 }}>
                    {score ? `${score.correct} of ${score.total} right. ` : ""}
                    {resultLine(pct, Math.round(threshold * 100), passed, toReview.length)}
                  </p>
                </div>

                <div role="status">
                  {!save ? (
                    <p className="text-center text-[14px] py-2" style={{ color: "var(--foreground-secondary)" }}>Saving your result…</p>
                  ) : save.status === "failed" ? (
                    <NotSaved what={passed ? "result and certificate" : "result"} retrying={retrying} onRetry={tryAgain} />
                  ) : save.status === "signed-out" ? (
                    <SignedOutNotice title={passed ? "Keep your certificate" : "Keep your progress"} why={`You’re not signed in, so this result${passed ? " and its certificate weren’t" : " wasn’t"} saved.`} />
                  ) : null}
                </div>

                {passed ? (
                  <>
                    {cert && <Certificate cert={cert} />}
                    <div className="mt-2">
                      <PrimaryPill full href={`/library/${courseId}`}>Back to course</PrimaryPill>
                    </div>
                  </>
                ) : (
                  <>
                    {/* The lessons behind the questions that were missed —
                        not the first five lessons of the course. */}
                    {toReview.length > 0 && (
                      <div className="text-center">
                        <p className="uppercase" style={{ fontFamily: "var(--font-body)", fontSize: 9, fontWeight: 700, letterSpacing: "0.2em", color: "var(--lib-muted)", marginTop: 6 }}>
                          Go back over
                        </p>
                        <div className="flex flex-wrap justify-center gap-1.5 mt-3">
                          {toReview.map(({ lesson, missed }) => (
                            <Link
                              key={lesson.id}
                              href={`/library/${courseId}/${lesson.id}`}
                              className="lib-press"
                              style={{
                                padding: "8px 14px", borderRadius: 999, minHeight: 36,
                                display: "inline-flex", alignItems: "center", gap: 6,
                                fontFamily: "var(--font-serif-lib)", fontSize: 12.5,
                                background: "var(--lib-card)", color: "var(--lib-ink)",
                                border: "0.5px solid color-mix(in srgb, var(--brass) 25%, transparent)",
                              }}
                            >
                              {lesson.title}
                              {missed > 1 && (
                                <span style={{ fontFamily: "var(--font-body)", fontSize: 10, color: "var(--lib-muted)" }}>· {missed} missed</span>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-4">
                      <PrimaryPill full arrow={false} onClick={start}>Take a fresh set</PrimaryPill>
                    </div>
                    <Link href={`/library/${courseId}`} className="block text-center w-full py-2.5 text-[12px]" style={{ color: "var(--lib-muted)" }}>
                      Back to course
                    </Link>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

/**
 * Score ring with the pass mark drawn as a tick on the rim, so the distance
 * to it is visible rather than implied. (The old ring's comment promised the
 * tick; it was never drawn.)
 */
function ScoreRing({ pct, passPct, passed }: { pct: number; passPct: number; passed: boolean }) {
  const size = 112;
  const c = size / 2;
  const r = 46;
  const circ = 2 * Math.PI * r;
  const frac = Math.min(1, Math.max(0, pct / 100));
  // The tick: a short radial line at the pass mark, from just inside the
  // track to just outside it. Angle 0 is 12 o'clock, clockwise.
  const angle = (passPct / 100) * 2 * Math.PI - Math.PI / 2;
  const tick = (rad: number) => [c + rad * Math.cos(angle), c + rad * Math.sin(angle)];
  const [x1, y1] = tick(r - 9);
  const [x2, y2] = tick(r + 9);
  return (
    <svg
      width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mx-auto block"
      role="img" aria-label={`You scored ${pct}%. The pass mark is ${passPct}%.`}
    >
      <circle cx={c} cy={c} r={r} fill="none" stroke="var(--lib-track)" strokeWidth={10} />
      {frac > 0 && (
        <circle
          cx={c} cy={c} r={r} fill="none"
          stroke={passed ? "var(--correct)" : "var(--brass)"} strokeWidth={10} strokeLinecap="round"
          strokeDasharray={`${circ * frac} ${circ}`} transform={`rotate(-90 ${c} ${c})`}
        />
      )}
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--lib-ink)" strokeWidth={2.5} strokeLinecap="round" />
      <text x={c} y={c + 2} textAnchor="middle" dominantBaseline="middle" fontSize={26} fill="var(--lib-ink)" style={{ fontFamily: "var(--font-display)", letterSpacing: "0.02em" }}>
        {pct}%
      </text>
    </svg>
  );
}
