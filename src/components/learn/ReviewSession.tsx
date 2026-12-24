"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { buildReviewCards, countReviewCards, lessonKey, returnLabel, worseGrade, SESSION_LESSONS, type DueReview, type ReviewCard, type ReviewGrade } from "@/lib/learn/review";
import { readDueReviews, recordReviewGrade, rememberReviewStart, reviewStart, withIntervals } from "@/lib/learn/reviewStore";
import { awardXp } from "@/lib/learn/activityStore";
import { getWeakPractice } from "@/lib/learn/weakTopics";
import { XP_REVIEW } from "@/lib/learn/stats";
import { DOMAINS, getCoursesByDomain } from "@/lib/learn/registry";
import type { LearnDomain } from "@/lib/learn/types";
import { LessonProgressHeader, PrimaryPill } from "./LessonChrome";
import { NotSaved, SignedOutNotice } from "./SaveNotice";

type Phase = "loading" | "failed" | "signed-out" | "empty" | "taking" | "done";

/**
 * Which deck this session is.
 *   "due"  — the spaced-repetition cards that are due today (the default).
 *   "weak" — practice on the topics the learner is scoring under 70% in,
 *            whether or not anything is due. This is where the Library home's
 *            Weak spots card goes; it used to land on the "due" deck and say
 *            "All caught up" (see lib/learn/weakTopics → weakPracticeLessons).
 * Read from ?scope= after mount, not with useSearchParams, so the static
 * export used by the iOS/Android build needs no Suspense boundary here.
 */
type Scope = "due" | "weak";

/**
 * Daily review (design frame U).
 *
 * This is a reveal-and-rate flashcard deck, not the multiple-choice quiz it
 * used to be. The change is the design's, but the machinery for it was already
 * in the repo and simply unused: review.ts has built flashcards
 * (buildReviewCards) and graded them (nextIntervalForGrade) since spaced
 * repetition landed, and reviewStore has persisted a self-rating
 * (recordReviewGrade). Only the screen was missing.
 *
 * Rating honestly matters more than answering correctly here, which is the
 * argument for the change: recognising an answer among three options is a much
 * weaker test of recall than producing it from memory and then admitting
 * whether you had it.
 */
export default function ReviewSession() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("loading");
  const [cards, setCards] = useState<ReviewCard[]>([]);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [scope, setScope] = useState<Scope>("due");
  /** Weak-scope only: the weak topics, for the empty state's wording and links. */
  const [weakTopics, setWeakTopics] = useState<string[]>([]);
  const [tally, setTally] = useState<Record<ReviewGrade, number>>({ again: 0, good: 0, easy: 0 });

  /**
   * The worst grade given to each lesson so far.
   *
   * Cards are rated one at a time, but the SCHEDULE is per lesson, and
   * buildReviewCards draws two cards from each. Writing every rating straight
   * through means the last card wins: rate one card "Again" and the next
   * "Easy" and the lesson gets pushed a week out even though you just missed
   * half of it — and rating them the other way round gives the opposite
   * answer. Keeping the worst makes the result independent of the order the
   * cards happened to come up, and errs toward showing you the lesson again.
   * The rating buttons read it too, so each says when the lesson would
   * really come back.
   */
  const [worstByLesson, setWorstByLesson] = useState<Record<string, ReviewGrade>>({});

  /** Lessons due that didn't fit in this sitting. */
  const [waiting, setWaiting] = useState<DueReview[]>([]);
  /** Whether everything from this sitting reached the database. */
  const [saved, setSaved] = useState<"saving" | "yes" | "no">("saving");
  /** Grades that failed to save, by lesson, plus XP still to be added. */
  const unsaved = useRef({ grades: new Map<string, { review: DueReview; grade: ReviewGrade }>(), xp: 0, items: 0 });
  /** Saves go one after another, so a lesson's later grade always lands last. */
  const saving = useRef<Promise<void>>(Promise.resolve());

  const deal = useCallback((lessons: DueReview[]) => {
    const now = lessons.slice(0, SESSION_LESSONS);
    const built = buildReviewCards(now, SESSION_LESSONS, undefined, reviewStart);
    if (built.length === 0) { setPhase("empty"); return; }
    setWorstByLesson({});
    setWaiting(lessons.slice(SESSION_LESSONS));
    setCards(built);
    setIdx(0);
    setRevealed(false);
    setTally({ again: 0, good: 0, easy: 0 });
    setPhase("taking");
  }, []);

  const [round, setRound] = useState(0);
  useEffect(() => {
    let active = true;
    const wanted: Scope = new URLSearchParams(window.location.search).get("scope") === "weak" ? "weak" : "due";
    setScope(wanted);
    async function load() {
      if (wanted === "due") {
        const read = await readDueReviews();
        if (!active) return;
        if (read.status === "ok") deal(read.due);
        else setPhase(read.status);
        return;
      }
      const weak = await getWeakPractice();
      const lessons = await withIntervals(weak.lessons);
      if (!active) return;
      setWeakTopics(weak.topics);
      if (lessons) { deal(lessons); return; }
      // No answer: either nobody is signed in or the read failed.
      const read = await readDueReviews();
      if (active) setPhase(read.status === "signed-out" ? "signed-out" : "failed");
    }
    void load();
    return () => { active = false; };
  }, [deal, round]);

  const card = cards[idx];
  const total = cards.length;
  const lessonCount = new Set(cards.map((c) => lessonKey(c.review))).size;
  const moreCards = countReviewCards(waiting);

  /** When each rating really brings this card back, given how the lesson has
   *  gone so far. It always said "3 days" and "7 days", and "< 1 min" for
   *  Again, which comes back tomorrow. */
  const intervalLabel = (grade: ReviewGrade) =>
    returnLabel(card?.review.intervalDays ?? 1, worseGrade(card ? worstByLesson[lessonKey(card.review)] : undefined, grade));

  /** Save whatever is still unsaved, in turn. */
  function saveAll(): Promise<void> {
    saving.current = saving.current.then(async () => {
      const todo = unsaved.current;
      for (const [key, { review, grade }] of [...todo.grades]) {
        // Only cleared if no newer grade for the lesson came in meanwhile.
        if (await recordReviewGrade(review, grade) && todo.grades.get(key)?.grade === grade) todo.grades.delete(key);
      }
      if (todo.xp > 0) {
        const { xp, items } = todo;
        if (await awardXp(xp, items)) { todo.xp -= xp; todo.items -= items; }
      }
    });
    return saving.current;
  }

  function finishSaving() {
    setSaved("saving");
    void saveAll().then(() => setSaved(unsaved.current.grades.size === 0 && unsaved.current.xp === 0 ? "yes" : "no"));
  }

  // Focus follows the card: to the answer when it is revealed, and to the next
  // question after a rating. The buttons that were pressed are gone by then.
  const cardRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const touched = useRef(false);
  useEffect(() => {
    if (!touched.current) return;
    if (phase === "done") doneRef.current?.focus();
    else if (revealed) answerRef.current?.focus();
    else cardRef.current?.focus();
  }, [idx, revealed, phase]);

  function reveal() {
    touched.current = true;
    setRevealed(true);
  }

  function rate(grade: ReviewGrade) {
    if (!card) return;
    touched.current = true;
    setTally((t) => ({ ...t, [grade]: t[grade] + 1 }));

    const key = lessonKey(card.review);
    const prev = worstByLesson[key];
    const worst = worseGrade(prev, grade);
    if (prev !== worst) {
      setWorstByLesson((all) => ({ ...all, [key]: worst }));
      unsaved.current.grades.set(key, { review: card.review, grade: worst });
      void saveAll();
    }
    rememberReviewStart(card.review, card.nextStart);

    if (idx + 1 >= total) {
      unsaved.current.xp += lessonCount * XP_REVIEW;
      unsaved.current.items += lessonCount;
      setPhase("done");
      finishSaving();
    } else {
      setIdx(idx + 1);
      setRevealed(false);
    }
  }

  const domainMeta = card ? DOMAINS.find((d) => d.id === card.domain) : undefined;

  return (
    <main className="min-h-screen lib-felt">
      <div className="max-w-lg mx-auto pb-28">
        {phase === "loading" && (
          <p className="text-center text-sm py-10" style={{ color: "var(--lib-muted)" }}>Loading your review…</p>
        )}

        {phase === "signed-out" && (
          <div style={{ padding: "40px 24px 0" }}>
            <SignedOutNotice title="Your review lives in your account" why="Sign in to see the cards that are due for you." />
          </div>
        )}

        {phase === "failed" && (
          <div style={{ padding: "48px 24px 0" }} className="text-center" role="status">
            <h2 style={{ fontFamily: "var(--font-serif-lib)", fontSize: 22, color: "var(--lib-ink)" }}>Your cards didn&rsquo;t load</h2>
            <p className="mb-5" style={{ fontFamily: "var(--font-body)", fontSize: 14, lineHeight: 1.6, color: "var(--lib-body)", marginTop: 10 }}>
              We couldn&rsquo;t reach your account just now. Nothing is lost.
            </p>
            <PrimaryPill arrow={false} onClick={() => { setPhase("loading"); setRound((n) => n + 1); }}>Try again</PrimaryPill>
          </div>
        )}

        {/* Edge state 5 — nothing due / no weak spots to practise. */}
        {phase === "empty" && (
          <div style={{ padding: "48px 24px 0" }} className="text-center">
            <div className="lib-floaty" style={{ fontSize: 44 }} aria-hidden="true">🌙</div>
            <h2
              className="uppercase"
              style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 500, letterSpacing: "0.07em", color: "var(--lib-ink)", marginTop: 14 }}
            >
              {scope === "weak" ? (weakTopics.length === 0 ? "No weak spots" : "Start with the lessons") : "All caught up"}
            </h2>
            <p style={{ fontFamily: "var(--font-body)", fontSize: 13, lineHeight: 1.6, color: "var(--lib-body)", marginTop: 10 }}>
              {scope === "weak"
                ? weakTopics.length === 0
                  ? "Your recent quiz scores are all 70% or higher. When a topic dips below that, practice for it shows up here."
                  : `Your recent scores in ${weakTopics.map((t) => DOMAINS.find((d) => d.id === t)?.title ?? t).join(", ")} are under 70%, but there are no finished lessons there to practise from yet. Working through the lessons is the way in.`
                : "No cards are due right now. Finish a lesson and its cards show up here the next day."}
            </p>
            {scope === "weak" && weakTopics.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5 mt-4">
                {weakTopics.map((t) => {
                  const first = getCoursesByDomain(t as LearnDomain).find((c) => c.status === "published");
                  const meta = DOMAINS.find((d) => d.id === t);
                  if (!first) return null;
                  return (
                    <Link
                      key={t}
                      href={`/library/${first.id}`}
                      className="lib-press"
                      style={{
                        padding: "8px 14px", borderRadius: 999, minHeight: 36, display: "inline-flex", alignItems: "center",
                        fontFamily: "var(--font-serif-lib)", fontSize: 13,
                        background: "var(--lib-card)", color: "var(--lib-ink)",
                        border: "0.5px solid color-mix(in srgb, var(--brass) 25%, transparent)",
                      }}
                    >
                      {meta?.title ?? t} lessons →
                    </Link>
                  );
                })}
              </div>
            )}
            <div className="mt-6 flex justify-center">
              <PrimaryPill onClick={() => router.push("/library")}>Back to Learn</PrimaryPill>
            </div>
          </div>
        )}

        {phase === "taking" && card && (
          <>
            <LessonProgressHeader
              progress={(idx + (revealed ? 1 : 0)) / total}
              label={`${idx + 1} / ${total}`}
              onClose={() => router.push("/library")}
              closeLabel={scope === "weak" ? "Leave practice" : "Leave review"}
            />

            <div className="text-center" style={{ paddingTop: 18 }}>
              <p className="uppercase" style={{ fontFamily: "var(--font-body)", fontSize: 9, fontWeight: 700, letterSpacing: "0.2em", color: "var(--brass)" }}>
                {scope === "weak" ? "Weak spots practice" : "Daily review"}
              </p>
            </div>

            {/* The card. Tapping anywhere on it reveals too; the button below
                is the one a keyboard or screen reader uses. */}
            <div
              ref={cardRef}
              tabIndex={-1}
              onClick={revealed ? undefined : reveal}
              className={revealed ? undefined : "lib-press"}
              style={{
                margin: "18px 24px 0", padding: "20px 20px 22px", borderRadius: 20,
                background: "var(--lib-card)",
                border: "0.5px solid color-mix(in srgb, var(--brass) 16%, transparent)",
                boxShadow: "var(--lib-card-shadow)",
              }}
            >
              <p className="flex items-center gap-2">
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: domainMeta?.accent ?? "var(--brass)" }} aria-hidden="true" />
                <span className="uppercase" style={{ fontFamily: "var(--font-body)", fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", color: "var(--lib-body)" }}>
                  {domainMeta?.title ?? card.domain}
                </span>
              </p>

              <p
                className="uppercase"
                style={{ fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 500, letterSpacing: "0.05em", lineHeight: 1.2, color: "var(--lib-ink)", marginTop: 12 }}
              >
                {card.front}
              </p>

              {revealed ? (
                <div ref={answerRef} tabIndex={-1} style={{ borderTop: "1px solid var(--lib-rule)", marginTop: 16, paddingTop: 14 }}>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: 15, lineHeight: 1.6, fontWeight: 600, color: "var(--lib-ink)" }}>
                    {card.back}
                  </p>
                  {card.detail && (
                    <p style={{ fontFamily: "var(--font-body)", fontSize: 14, lineHeight: 1.6, color: "var(--lib-body)", marginTop: 8 }}>
                      {card.detail}
                    </p>
                  )}
                </div>
              ) : (
                <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--lib-muted)", marginTop: 14 }}>
                  Think of the answer first, then turn the card
                </p>
              )}
            </div>

            <div style={{ padding: "0 24px" }}>
              {!revealed ? (
                <div style={{ marginTop: 18 }}>
                  <PrimaryPill full arrow={false} onClick={reveal}>Reveal answer</PrimaryPill>
                </div>
              ) : (
                <div className="grid grid-cols-3" style={{ gap: 9, marginTop: 18 }}>
                  {([
                    ["again", "Again", "var(--lib-wrong-bg)", "var(--lib-wrong)"],
                    ["good", "Good", "rgba(201,169,97,0.14)", "var(--brass)"],
                    ["easy", "Easy", "var(--lib-right-bg)", "var(--correct)"],
                  ] as const).map(([grade, label, bg, fg]) => (
                    <button
                      key={grade}
                      onClick={() => rate(grade)}
                      className="lib-press flex flex-col items-center justify-center"
                      style={{ padding: "11px 4px", borderRadius: 13, minHeight: 44, background: bg, border: `0.5px solid ${fg}`, color: fg }}
                    >
                      <span style={{ fontFamily: "var(--font-body)", fontSize: 14, fontWeight: 700 }}>{label}</span>
                      <span style={{ fontFamily: "var(--font-body)", fontSize: 12, marginTop: 2 }}>{intervalLabel(grade)}</span>
                    </button>
                  ))}
                </div>
              )}

              <p className="text-center" style={{ fontFamily: "var(--font-body)", fontSize: 11, color: "var(--lib-muted)", marginTop: 14, lineHeight: 1.5 }}>
                {revealed
                  ? "How well did you know it? That decides when it comes back."
                  : scope === "weak"
                    ? `${total} ${total === 1 ? "card" : "cards"} from the topics you're working on.`
                    : moreCards > 0
                      ? `${total} cards in this round, ${moreCards} more after it.`
                      : `${total} ${total === 1 ? "card" : "cards"} due in today's review.`}
              </p>
            </div>
          </>
        )}

        {phase === "done" && (
          <div className="text-center" style={{ padding: "48px 24px 0" }}>
            <div className="lib-floaty" style={{ fontSize: 44 }} aria-hidden="true">🌙</div>
            <h2
              ref={doneRef}
              tabIndex={-1}
              className="uppercase"
              style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 500, letterSpacing: "0.07em", color: "var(--lib-ink)", marginTop: 14 }}
            >
              {scope === "weak" ? "Practice complete" : moreCards > 0 ? "Round complete" : "Review complete"}
            </h2>
            <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--lib-body)", marginTop: 10 }}>
              {total} {total === 1 ? "card" : "cards"} reviewed
            </p>

            <div className="flex justify-center flex-wrap gap-2 mt-5">
              {(["again", "good", "easy"] as const).map((g) => (
                <span
                  key={g}
                  className="px-3 py-1.5"
                  style={{ borderRadius: 999, background: "var(--lib-track)", fontFamily: "var(--font-body)", fontSize: 11, color: "var(--lib-body)" }}
                >
                  <span className="capitalize">{g}</span> · {tally[g]}
                </span>
              ))}
            </div>

            <div role="status" className="mt-5">
              {saved === "saving" ? (
                <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--lib-body)" }}>Saving…</p>
              ) : saved === "no" ? (
                <NotSaved what="review" retrying={false} onRetry={finishSaving} kept={false} />
              ) : (
                <p className="inline-flex items-center px-4 py-2" style={{ borderRadius: 999, background: "rgba(201,169,97,0.14)", fontFamily: "var(--font-serif-lib)", fontWeight: 700, fontSize: 15, color: "var(--brass)" }}>
                  +{lessonCount * XP_REVIEW} XP
                </p>
              )}
            </div>

            <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--lib-body)", marginTop: 16 }}>
              {scope === "weak"
                ? "Your ratings decide when these cards come back."
                : moreCards > 0
                  ? `${moreCards} more ${moreCards === 1 ? "card is" : "cards are"} due. Keep going, or come back to them later.`
                  : "That’s everything due for now."}
            </p>

            <div className="mt-6 flex justify-center">
              {moreCards > 0 && saved === "yes"
                ? <PrimaryPill onClick={() => deal(waiting)}>Keep going</PrimaryPill>
                : <PrimaryPill onClick={() => router.push("/library")}>Done</PrimaryPill>}
            </div>
            <Link href="/library" className="block text-center mt-3" style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--lib-muted)", minHeight: 44, paddingTop: 10 }}>
              Back to Learn
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
