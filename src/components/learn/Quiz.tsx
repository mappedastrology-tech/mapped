"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { QuizQuestion } from "@/lib/learn/types";
import { scoreQuiz, shuffle, isRecallCorrect, isRecallTypo, answeredCorrectly, type QuizScore } from "@/lib/learn/quiz";
import { plainNote } from "@/lib/learn/answerNotes";
import { PrimaryPill, FeedbackPanel, OptionRow, type OptionState } from "./LessonChrome";

/**
 * Shared quiz runner. Presents the questions one at a time.
 *
 * It used to append a lesson's interactive blocks (sort, match, flip, explore,
 * diagram) after the questions as unscored "Question N of N". Those blocks
 * teach — they sit in the lesson where the idea is introduced — so LessonView
 * now leaves them in place and this runs only the questions.
 */
export default function Quiz({
  questions,
  onComplete,
  passThreshold,
  title,
  retry = false,
  showResult = true,
}: {
  questions: QuizQuestion[];
  onComplete?: (
    score: QuizScore,
    answers: Record<string, string>,
    /** How many were right on the first attempt — the honest accuracy. */
    firstTry: { correct: number; total: number },
  ) => void;
  /** When set, the results screen shows pass/fail against this fraction (0..1). */
  passThreshold?: number;
  title?: string;
  /** Lesson "quick check" mode: wrong answers let you try again, then reveal. */
  retry?: boolean;
  /**
   * Show the built-in results card when finished. The final test turns this
   * off and draws its own, so the score is not shown twice with two
   * different messages.
   */
  showResult?: boolean;
}) {
  const MAX_TRIES = 2;

  // Shuffling has to wait for the client. This ran during render, so the server
  // picked one order, the browser picked another, and React reported a
  // hydration mismatch on every single lesson — then threw away the tree and
  // rebuilt it. The first paint now uses the authored order (which the server
  // agrees with) and the shuffle lands immediately after mount, below the fold
  // at the end of the lesson body.
  const [shuffled, setShuffled] = useState<QuizQuestion[] | null>(null);
  useEffect(() => {
    setShuffled(questions.map((q) => ({ ...q, options: shuffle(q.options) })));
  }, [questions]);
  const prepared = useMemo(() => shuffled ?? questions, [shuffled, questions]);

  const items = prepared;

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState(false);
  const [wrongPicks, setWrongPicks] = useState<Set<string>>(new Set());
  const [typed, setTyped] = useState(""); // recall (type-the-answer) input
  const [typedTries, setTypedTries] = useState(0);
  const [done, setDone] = useState(false);
  // Questions that took more than one attempt, or were got wrong outright.
  //
  // In retry mode a wrong pick followed by the right one stores the RIGHT
  // answer, so scoreQuiz counts it as correct and the percentage on the results
  // card reads higher than the attempt really went. (It is not always 100% —
  // after MAX_TRIES wrong picks the wrong answer is what gets stored.)
  // First-try accuracy is the honest number, and it is what the completion
  // screen rewards.
  const [missedFirstTry, setMissedFirstTry] = useState<Set<string>>(new Set());

  const current = items[index];
  const q = current;
  const isRecall = q?.type === "recall";
  const chosen = q ? answers[q.id] : undefined;
  const chosenOpt = q?.options.find((o) => o.id === chosen);
  const correctOpt = q?.options.find((o) => o.correct);
  const isLast = index === items.length - 1;
  const missed = !isRecall && revealed && !!chosenOpt && !chosenOpt.correct;
  const recallRight = !!isRecall && revealed && !!q && isRecallCorrect(q, chosen ?? "");
  /** The wrong answer tapped most recently, while there is still a try left. */
  const [lastWrong, setLastWrong] = useState<string | null>(null);
  const lastWrongOpt = q?.options.find((o) => o.id === lastWrong);

  // Moving on replaces the button that was just pressed, which used to drop
  // keyboard and screen-reader focus to the top of the page after every
  // question. It goes to the new question instead.
  const promptRef = useRef<HTMLParagraphElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    promptRef.current?.focus();
  }, [index]);

  // On a phone the note and the way on usually land below the fold, behind the
  // tab bar. Bring them up, no further than it takes to show them.
  const afterRef = useRef<HTMLDivElement>(null);
  const answered = revealed || !!lastWrong || typedTries > 0;
  useEffect(() => {
    if (!answered) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    afterRef.current?.scrollIntoView?.({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }, [answered, revealed, wrongPicks, index]);

  function advance() {
    if (isLast) {
      setDone(true);
      onComplete?.(scoreQuiz(prepared, answers), answers, {
        correct: prepared.length - missedFirstTry.size,
        total: prepared.length,
      });
    } else {
      moved.current = true;
      setIndex((i) => i + 1);
      setRevealed(false);
      setWrongPicks(new Set());
      setLastWrong(null);
      setTyped("");
      setTypedTries(0);
    }
  }

  function submitRecall() {
    if (revealed || !q || !typed.trim()) return;
    if (!isRecallCorrect(q, typed)) {
      setMissedFirstTry((m) => new Set(m).add(q.id));
      setTypedTries((n) => n + 1);
      // A second try, the same as every other kind of question gets.
      if (retry && typedTries + 1 < MAX_TRIES) return;
    }
    setAnswers((a) => ({ ...a, [q.id]: typed }));
    setRevealed(true);
  }

  function choose(optId: string) {
    if (revealed || !q) return;
    if (!retry) {
      if (!q.options.find((o) => o.id === optId)?.correct) setMissedFirstTry((m) => new Set(m).add(q.id));
      setAnswers((a) => ({ ...a, [q.id]: optId }));
      setRevealed(true);
      return;
    }
    const opt = q.options.find((o) => o.id === optId);
    if (opt?.correct) {
      if (wrongPicks.size > 0) setMissedFirstTry((m) => new Set(m).add(q.id));
      setAnswers((a) => ({ ...a, [q.id]: optId }));
      setRevealed(true);
    } else {
      setMissedFirstTry((m) => new Set(m).add(q.id));
      const next = new Set(wrongPicks).add(optId);
      setWrongPicks(next);
      setLastWrong(optId);
      if (next.size >= MAX_TRIES) {
        setAnswers((a) => ({ ...a, [q.id]: optId }));
        setRevealed(true);
      }
    }
  }

  if (done && !showResult) return null;

  if (done) {
    const score = scoreQuiz(prepared, answers);
    const pct = Math.round(score.fraction * 100);
    const passed = passThreshold != null ? score.fraction >= passThreshold : null;
    const celebrate = passed === true || (passThreshold == null && score.fraction >= 0.8);
    return (
      <div className="relative rounded-2xl p-6 text-center overflow-hidden" style={{ backgroundColor: "var(--background-card)", border: `1px solid ${celebrate ? "var(--correct)" : "var(--border-card)"}`, boxShadow: "var(--card-shadow)" }}>
        {celebrate && (
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {[
              { l: "12%", t: "18%", d: "0ms", c: "var(--brass)" },
              { l: "82%", t: "16%", d: "120ms", c: "var(--correct)" },
              { l: "20%", t: "60%", d: "240ms", c: "var(--brass-light)" },
              { l: "78%", t: "58%", d: "360ms", c: "var(--correct)" },
              { l: "50%", t: "10%", d: "180ms", c: "var(--brass)" },
            ].map((s, i) => (
              <span key={i} className="absolute text-[12px] animate-ping" style={{ left: s.l, top: s.t, color: s.c, animationDelay: s.d, animationDuration: "1.4s" }}>✦</span>
            ))}
          </div>
        )}
        <p className="relative text-[11px] uppercase tracking-widest mb-2" style={{ color: "var(--foreground-muted)" }}>
          {passThreshold != null ? "Result" : "Quiz complete"}
        </p>
        <p className="relative text-5xl font-bold mb-1 animate-in zoom-in duration-300" style={{ color: celebrate ? "var(--correct)" : "var(--foreground)", fontFamily: "var(--font-serif-lib)" }}>{pct}%</p>
        <p className="relative text-sm mb-3" style={{ color: "var(--foreground-secondary)" }}>
          {score.correct} of {score.total} correct
        </p>
        {passed === true && (
          <p className="relative text-sm font-semibold" style={{ color: "var(--correct)" }}>🎉 Passed — nicely done.</p>
        )}
        {passed === false && (
          <p className="relative text-sm font-medium" style={{ color: "var(--lib-wrong)" }}>
            Not quite — {Math.round((passThreshold ?? 0) * 100)}% needed. Review and try again.
          </p>
        )}
        {passed === null && celebrate && (
          <p className="relative text-sm font-semibold" style={{ color: "var(--correct)" }}>✨ Nicely done!</p>
        )}
      </div>
    );
  }

  if (!current) return null;

  const heading = title || "Quiz";
  // What the last answer was told. One live region for the whole quiz, always
  // on the page, so a screen reader hears each verdict as it lands.
  const feedback = isRecall ? (
    revealed ? (
      <FeedbackPanel correct={recallRight} title={recallRight ? "Correct" : `Not quite. The answer is ${q!.answer}.`}>
        {recallRight && isRecallTypo(q!, chosen ?? "") ? `It’s spelled ${q!.answer}. ` : ""}
        {plainNote(q!.explanation)}
      </FeedbackPanel>
    ) : typedTries > 0 ? (
      <FeedbackPanel correct={false} title="Not quite. Give it another try." />
    ) : null
  ) : revealed ? (
    missed ? (
      // Why the one they picked is wrong, then what is right. It used to show
      // the right answer's own note, so "Not quite" was followed by "Exactly —".
      <FeedbackPanel correct={false}>
        {chosenOpt?.explanation && <p>{plainNote(chosenOpt.explanation)}</p>}
        <p style={{ marginTop: chosenOpt?.explanation ? 10 : 0 }}>
          <strong>The answer: {correctOpt?.text}</strong>
          {plainNote(correctOpt?.explanation) && <><br />{plainNote(correctOpt?.explanation)}</>}
        </p>
      </FeedbackPanel>
    ) : (
      <FeedbackPanel correct>{plainNote(chosenOpt?.explanation) || null}</FeedbackPanel>
    )
  ) : lastWrongOpt ? (
    <FeedbackPanel correct={false} title="Not quite. Give it another try.">
      {plainNote(lastWrongOpt.explanation) || null}
    </FeedbackPanel>
  ) : null;

  return (
    <div className="rounded-2xl p-5" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)" }} role="group" aria-label={heading}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] uppercase tracking-widest" style={{ color: "var(--foreground-muted)" }}>
          {title ? `${title} · ` : ""}Question {index + 1} of {items.length}
        </span>
      </div>
      {/* Progress dots */}
      <div className="flex gap-1 mb-4" aria-hidden="true">
        {items.map((it, j) => {
          let bg = "var(--border)";
          if (j === index) bg = "var(--brass)";
          if (j < index || (j === index && revealed)) {
            const ans = answers[it.id];
            bg = answeredCorrectly(it, ans) ? "var(--correct)" : ans ? "var(--lib-wrong)" : "var(--brass)";
          }
          return <span key={j} className="h-1.5 flex-1 rounded-full transition-colors" style={{ backgroundColor: bg }} />;
        })}
      </div>

      {isRecall ? (
        <>
          <p ref={promptRef} tabIndex={-1} className="text-[18px] mb-2 leading-snug" style={{ color: "var(--foreground)", fontFamily: "var(--font-serif-lib)" }}>{q.prompt}</p>
          <p className="text-[12px] mb-3" style={{ color: "var(--foreground-muted)" }}>Type your answer. Small typos are fine.</p>

          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") submitRecall(); }}
            readOnly={revealed}
            placeholder="Your answer…"
            aria-label="Your answer"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className="w-full px-4 py-3 rounded-xl text-[16px] outline-none focus-visible:ring-2"
            style={{ backgroundColor: "var(--background-elevated)", border: `1.5px solid ${revealed ? (recallRight ? "var(--correct)" : "var(--lib-wrong)") : typedTries > 0 ? "var(--lib-wrong)" : "var(--border-card)"}`, color: "var(--foreground)" }}
          />
        </>
      ) : (
        <>
          <p ref={promptRef} tabIndex={-1} className="uppercase mb-4" style={{ color: "var(--lib-ink)", fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 500, letterSpacing: "0.07em", lineHeight: 1.18 }}>{q.prompt}</p>

          <div className="flex flex-col gap-2">
            {q.options.map((o) => {
              const isChosen = chosen === o.id;
              const triedWrong = wrongPicks.has(o.id);
              const showCorrect = revealed && o.correct;
              const showWrong = (revealed && isChosen && !o.correct) || triedWrong;
              const disabled = revealed || triedWrong;
              // After answering, the options that were neither picked nor
              // correct recede rather than disappear.
              const state: OptionState =
                showCorrect ? "correct"
                : showWrong ? "wrong"
                : revealed ? "dimmed"
                : "idle";
              return (
                <OptionRow
                  key={o.id}
                  state={state}
                  selected={isChosen}
                  disabled={disabled}
                  onClick={() => choose(o.id)}
                >
                  {o.text}
                </OptionRow>
              );
            })}
          </div>
        </>
      )}

      <div ref={afterRef} style={{ scrollMarginBottom: 24 }}>
        <div role="status">{feedback}</div>

        {revealed ? (
          <div className="mt-4">
            <PrimaryPill full onClick={advance}>{isLast ? "See result" : "Next question"}</PrimaryPill>
          </div>
        ) : isRecall ? (
          <div className="mt-4">
            <PrimaryPill full arrow={false} disabled={!typed.trim()} onClick={submitRecall}>Check</PrimaryPill>
          </div>
        ) : null}
      </div>
    </div>
  );
}
