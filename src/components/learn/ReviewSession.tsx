"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { buildReviewCards, nextIntervalForGrade, type ReviewCard, type ReviewGrade } from "@/lib/learn/review";
import { getDueReviews, recordReviewGrade } from "@/lib/learn/reviewStore";
import { awardXp } from "@/lib/learn/activityStore";
import { getWeakPractice } from "@/lib/learn/weakTopics";
import { XP_REVIEW } from "@/lib/learn/stats";
import { DOMAINS, getCoursesByDomain } from "@/lib/learn/registry";
import type { LearnDomain } from "@/lib/learn/types";
import { LessonProgressHeader, PrimaryPill } from "./LessonChrome";

type Phase = "loading" | "empty" | "taking" | "done";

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
   *
   * A ref rather than state: it is written and read within the same handler,
   * and nothing renders from it.
   */
  const worstByLesson = useRef(new Map<string, ReviewGrade>());

  useEffect(() => {
    let active = true;
    const wanted: Scope = new URLSearchParams(window.location.search).get("scope") === "weak" ? "weak" : "due";
    setScope(wanted);
    const load = wanted === "weak"
      ? getWeakPractice().then((w) => { if (active) setWeakTopics(w.topics); return w.lessons; })
      : getDueReviews();
    load.then((lessons) => {
      if (!active) return;
      const built = buildReviewCards(lessons);
      if (built.length === 0) { setPhase("empty"); return; }
      setCards(built);
      setPhase("taking");
    });
    return () => { active = false; };
  }, []);

  const card = cards[idx];
  const total = cards.length;
  const lessonCount = useMemo(
    () => new Set(cards.map((c) => `${c.review.courseId}::${c.review.lessonId}`)).size,
    [cards],
  );

  /**
   * How long each rating pushes this card out, asked of the scheduler rather
   * than written down here. The design's frame says "< 1 min / 1 day / 4 days";
   * those are that mock's numbers, and hard-coding them would quietly lie to
   * the reader the first time the schedule is tuned.
   */
  const intervalLabels = useMemo(() => {
    const label = (grade: ReviewGrade) => {
      if (grade === "again") return "< 1 min";
      const days = nextIntervalForGrade(1, grade);
      return days === 1 ? "1 day" : `${days} days`;
    };
    return { again: label("again"), good: label("good"), easy: label("easy") };
  }, []);

  async function rate(grade: ReviewGrade) {
    if (!card) return;
    setTally((t) => ({ ...t, [grade]: t[grade] + 1 }));

    // Lower is worse; the schedule follows the worst answer for the lesson.
    const RANK: Record<ReviewGrade, number> = { again: 0, good: 1, easy: 2 };
    const key = `${card.review.courseId}::${card.review.lessonId}`;
    const prev = worstByLesson.current.get(key);
    const worst = prev !== undefined && RANK[prev] < RANK[grade] ? prev : grade;
    if (prev !== worst) {
      worstByLesson.current.set(key, worst);
      void recordReviewGrade(card.review.courseId, card.review.lessonId, worst);
    }

    if (idx + 1 >= total) {
      setPhase("done");
      if (lessonCount > 0) void awardXp(lessonCount * XP_REVIEW, lessonCount);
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
                : "No cards due — the next batch surfaces tomorrow."}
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

            {/* The card. Tapping it reveals, as well as the pill below. */}
            <button
              onClick={() => setRevealed(true)}
              disabled={revealed}
              className={revealed ? "w-full text-left" : "lib-press w-full text-left"}
              style={{
                display: "block", margin: "18px 24px 0", width: "calc(100% - 48px)",
                padding: "20px 20px 22px", borderRadius: 20,
                background: "var(--lib-card)",
                border: "0.5px solid color-mix(in srgb, var(--brass) 16%, transparent)",
                boxShadow: "var(--lib-card-shadow)",
              }}
            >
              <span className="flex items-center gap-2">
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: domainMeta?.accent ?? "var(--brass)" }} aria-hidden="true" />
                <span className="uppercase" style={{ fontFamily: "var(--font-body)", fontSize: 9, fontWeight: 700, letterSpacing: "0.18em", color: domainMeta?.accent ?? "var(--brass)" }}>
                  {domainMeta?.title ?? card.domain}
                </span>
              </span>

              <span
                className="block uppercase"
                style={{ fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 500, letterSpacing: "0.05em", lineHeight: 1.2, color: "var(--lib-ink)", marginTop: 12 }}
              >
                {card.front}
              </span>

              {revealed ? (
                <>
                  <span className="block" style={{ height: 1, background: "var(--lib-rule)", margin: "16px 0 14px" }} />
                  <span style={{ display: "block", fontFamily: "var(--font-body)", fontSize: 14, lineHeight: 1.65, color: "var(--lib-ink)" }}>
                    {card.back}
                  </span>
                  {card.detail && (
                    <span style={{ display: "block", fontFamily: "var(--font-body)", fontSize: 12.5, lineHeight: 1.6, color: "var(--lib-body)", marginTop: 8 }}>
                      {card.detail}
                    </span>
                  )}
                </>
              ) : (
                <span style={{ display: "block", fontFamily: "var(--font-body)", fontSize: 11.5, color: "var(--lib-muted)", marginTop: 14 }}>
                  Tap the card to reveal the answer
                </span>
              )}
            </button>

            <div style={{ padding: "0 24px" }}>
              {!revealed ? (
                <div style={{ marginTop: 18 }}>
                  <PrimaryPill full arrow={false} onClick={() => setRevealed(true)}>Reveal answer</PrimaryPill>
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
                      <span style={{ fontFamily: "var(--font-body)", fontSize: 12.5, fontWeight: 700 }}>{label}</span>
                      <span style={{ fontFamily: "var(--font-body)", fontSize: 9.5, opacity: 0.8, marginTop: 2 }}>{intervalLabels[grade]}</span>
                    </button>
                  ))}
                </div>
              )}

              <p className="text-center" style={{ fontFamily: "var(--font-body)", fontSize: 11, color: "var(--lib-muted)", marginTop: 14, lineHeight: 1.5 }}>
                {revealed
                  ? "Rate honestly — it tunes when each card returns."
                  : scope === "weak"
                    ? `${total} ${total === 1 ? "card" : "cards"} from the topics you're working on.`
                    : `${total} ${total === 1 ? "card" : "cards"} due in today's review.`}
              </p>
            </div>
          </>
        )}

        {phase === "done" && (
          <div className="text-center" style={{ padding: "48px 24px 0" }}>
            <div className="lib-floaty" style={{ fontSize: 44 }} aria-hidden="true">🌙</div>
            <h2
              className="uppercase"
              style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 500, letterSpacing: "0.07em", color: "var(--lib-ink)", marginTop: 14 }}
            >
              {scope === "weak" ? "Practice complete" : "Review complete"}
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

            <div className="inline-flex items-center gap-1.5 mt-5 px-4 py-2" style={{ borderRadius: 999, background: "rgba(201,169,97,0.14)" }}>
              <span style={{ fontFamily: "var(--font-serif-lib)", fontWeight: 700, fontSize: 15, color: "var(--brass-light)" }}>
                +{lessonCount * XP_REVIEW} XP
              </span>
            </div>

            <p style={{ fontFamily: "var(--font-body)", fontSize: 11, color: "var(--lib-muted)", marginTop: 16 }}>
              {scope === "weak" ? "Your ratings tune when these cards come back ✦" : "Next review unlocks tomorrow ✦"}
            </p>

            <div className="mt-6 flex justify-center">
              <PrimaryPill onClick={() => router.push("/library")}>Done</PrimaryPill>
            </div>
            <Link href="/library" className="block text-center mt-3" style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--lib-muted)" }}>
              Back to Learn
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
