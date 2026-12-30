"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { QuizQuestion } from "@/lib/learn/types";
import { scoreQuiz, shuffle, isRecallCorrect, isRecallTypo, answeredCorrectly, type QuizScore } from "@/lib/learn/quiz";
import { plainNote } from "@/lib/learn/answerNotes";
import { PrimaryPill, FeedbackPanel } from "./LessonChrome";
import { Tick } from "./blocks/CardGame";
import { fillsCard } from "@/lib/learn/cardArt";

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
  const topRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    // Each question starts at the top of the screen, so its cards and all of
    // its answers show, and the summary above it does not give them away.
    promptRef.current?.focus({ preventScroll: true });
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    topRef.current?.scrollIntoView?.({ block: "start", behavior: still ? "auto" : "smooth" });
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
    const passed = passThreshold != null ? score.fraction >= passThreshold : null;
    const celebrate = passed === true || (passThreshold == null && score.fraction >= 0.8);
    return (
      <div className="lt-sky lt-ask">
        <div className="lt-in">
          <p className="lt-label">{passThreshold != null ? "Result" : "That's the lesson"}</p>
          <p className="lt-title" style={{ fontSize: 44, marginTop: 4 }}>{score.correct} of {score.total} right</p>
          <p className="lt-hint">
            {passed === false
              ? `You need ${Math.round((passThreshold ?? 0) * 100)}% to pass. Have a look back and try again.`
              : passed || celebrate ? "Nicely done." : "The ones you missed will come up again in Review."}
          </p>
        </div>
      </div>
    );
  }

  if (!current) return null;

  const heading = title || "Quiz";
  const yes = isRecall ? recallRight : revealed && !missed;

  // The reasons are written on the answers themselves. This says the same thing
  // once, in one live region that is always on the page, so a screen reader
  // hears each verdict as it lands.
  const spoken = isRecall ? "" : revealed
    ? missed
      ? `Not this one. ${plainNote(chosenOpt?.explanation)} The answer is ${correctOpt?.text}. ${plainNote(correctOpt?.explanation)}`
      : `That's right. ${plainNote(chosenOpt?.explanation)}`
    : lastWrongOpt ? `Not this one. ${plainNote(lastWrongOpt.explanation)} Have another try.` : "";

  return (
    <div ref={topRef} role="group" aria-label={heading} className="lt-quiz">
      <div className="lt-sky lt-ask">
        <div className="lt-in">
          <p className="lt-label">{title ? `${title}, question` : "Question"} {index + 1} of {items.length}</p>
          <div className="lt-dots" aria-hidden="true">
            {items.map((it, j) => {
              const known = j < index || (j === index && revealed);
              return <span key={it.id} className={known ? (answeredCorrectly(it, answers[it.id]) ? "lt-hit" : "lt-miss") : j === index ? "lt-now" : undefined} />;
            })}
          </div>
          {q.cards && (
            <div className={`lt-hand ${q.cards.length === 3 ? "lt-three" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {q.cards.map((c) => <img key={c.img} src={c.img} alt={c.alt} className={fillsCard(c.img) ? undefined : "lt-whole"} />)}
            </div>
          )}
          <p ref={promptRef} tabIndex={-1} className="lt-title lt-q">{q.prompt}</p>
          {isRecall && <p className="lt-hint">Type your answer. Small typos are fine.</p>}
        </div>
      </div>

      <div className="lt-in lt-read">
        {isRecall ? (
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") submitRecall(); }}
            readOnly={revealed}
            placeholder="Your answer"
            aria-label="Your answer"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className="lt-answer"
            style={revealed ? { borderColor: yes ? "var(--correct)" : "var(--lib-wrong)" } : undefined}
          />
        ) : q.options.map((o) => {
          const triedWrong = wrongPicks.has(o.id);
          const right = revealed && o.correct;
          const wrong = (revealed && chosen === o.id && !o.correct) || triedWrong;
          const off = revealed || triedWrong;
          // Why a wrong pick is wrong stays on it, and the right one says why too.
          const note = right || wrong ? plainNote(o.explanation) : "";
          return (
            <button
              key={o.id}
              type="button"
              onClick={off ? undefined : () => choose(o.id)}
              // Not the disabled attribute: that throws keyboard focus back to
              // the top of the page the moment an answer is picked.
              aria-disabled={off || undefined}
              className={`lt-answer ${right ? "lt-yes" : wrong ? "lt-no" : revealed ? "lt-rest" : "lib-press"}`}
            >
              {o.text}
              {(right || wrong) && <span className="sr-only">{right ? " (right answer)" : " (not the answer)"}</span>}
              {note && <small>{note}</small>}
              {(right || wrong) && <span className="lt-mark" aria-hidden="true">{right ? <Tick size={14} /> : <Cross />}</span>}
            </button>
          );
        })}

        <div ref={afterRef} style={{ scrollMarginBottom: 24 }}>
          <div role="status">
            <span className="sr-only">{spoken}</span>
            {isRecall && revealed && (
              <FeedbackPanel correct={recallRight} title={recallRight ? "That's right" : `The answer is ${q.answer}`}>
                {recallRight && isRecallTypo(q, chosen ?? "") ? `It’s spelled ${q.answer}. ` : ""}
                {plainNote(q.explanation)}
              </FeedbackPanel>
            )}
            {isRecall && !revealed && typedTries > 0 && <FeedbackPanel correct={false} title="Not that one. Have another try." />}
            {!isRecall && !revealed && lastWrongOpt && <p className="lt-say">Not this one. Have another try.</p>}
          </div>

          {revealed ? (
            <div className="mt-3">
              <PrimaryPill full arrow={false} onClick={advance}>{isLast ? "See how you did" : "Next question"}</PrimaryPill>
            </div>
          ) : isRecall ? (
            <div className="mt-3">
              <PrimaryPill full arrow={false} disabled={!typed.trim()} onClick={submitRecall}>Check</PrimaryPill>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Cross() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M3 3l10 10M13 3L3 13" />
    </svg>
  );
}
