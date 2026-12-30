"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { DOMAINS, ALL_COURSES, courseLessons } from "@/lib/learn/registry";
import { pathTarget } from "@/lib/learn/path";
import type { LearnDomain } from "@/lib/learn/types";
import { activeDaySet, activeDaysThisMonth, recentDays } from "@/lib/activityHistory";
import { Icon } from "@/components/dolly/icons";
import LoadFailed from "./LoadFailed";
import LearnPath, { MoreCourses, SafetyFirst } from "./LearnPath";
import { Art, SERIF, TitleBar, UI, toneStyle } from "./learnUi";
import { useLearnHome } from "./useLearnHome";

/* ── The gauge ──────────────────────────────────────────────────────────── */

/**
 * Level gauge: a 270° arc with the gap at the bottom.
 *
 * The geometry is fixed by the design rather than derived: r=92 in a 220 box
 * gives a circumference of 578.05, and 3/4 of that is 433.54 — so a dash array
 * of "433.54 578.05" paints three quarters and leaves the rest empty, and
 * rotating by 135° puts that empty quarter at the bottom. The fill is the same
 * arc scaled by progress.
 */
export function LevelGauge({ level, progress, nextLevel }: { level: number; progress: number; nextLevel: number }) {
  const ARC = 433.54;
  const CIRC = 578.05;
  const frac = Math.min(1, Math.max(0, progress));
  const pct = Math.round(frac * 100);

  return (
    <div style={{ position: "relative", width: 220, height: 220, margin: "0 auto" }}>
      <svg width="220" height="220" viewBox="0 0 220 220" aria-hidden="true">
        <defs>
          <linearGradient id="lgauge" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--lib-gauge-from)" />
            <stop offset="100%" stopColor="#e2c785" />
          </linearGradient>
        </defs>
        <g transform="rotate(135 110 110)">
          <circle
            cx="110" cy="110" r="92" fill="none"
            stroke="rgba(255,255,255,0.16)" strokeWidth="16" strokeLinecap="round"
            strokeDasharray={`${ARC} ${CIRC}`}
          />
          {frac > 0 && (
            <circle
              cx="110" cy="110" r="92" fill="none"
              stroke="url(#lgauge)" strokeWidth="16" strokeLinecap="round"
              strokeDasharray={`${ARC * frac} ${CIRC}`}
              style={{ transition: "stroke-dasharray .45s cubic-bezier(.34,1.56,.64,1)" }}
            />
          )}
        </g>
      </svg>

      <div
        style={{
          position: "absolute", inset: 0, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-body)", fontSize: 9, fontWeight: 700,
            letterSpacing: "0.24em", textTransform: "uppercase",
            color: "rgba(245,239,224,0.72)",
          }}
        >
          Level
        </span>
        <span
          style={{
            fontFamily: "var(--font-display)", fontSize: 68, lineHeight: 1,
            letterSpacing: "0.02em", color: "#f5efe0", marginTop: 4, fontWeight: 500,
          }}
        >
          {level}
        </span>
        <span
          style={{
            fontFamily: "var(--font-body)", fontSize: 11, fontWeight: 600,
            color: "#e2c785", marginTop: 6,
          }}
        >
          {pct}% to Level {nextLevel}
        </span>
      </div>
    </div>
  );
}

/* ── Small shared pieces ────────────────────────────────────────────────── */

/**
 * One of the two brand blocks under the history strip.
 *
 * Forest and oxblood keep their colours in both themes — they are brand
 * islands, like .do-block and .dont-block elsewhere in the app, so the cream
 * ink on them stays readable without a light variant.
 */
export function StatBlock({
  href, eyebrow, eyebrowColor, count, caption, background, border,
}: {
  href: string; eyebrow: string; eyebrowColor: string; count: number;
  caption: string; background: string; border: string;
}) {
  return (
    <Link
      href={href}
      className="lib-press flex flex-col"
      style={{ background, border, borderRadius: 20, padding: "15px 16px 16px", minHeight: 104 }}
    >
      <span
        className="uppercase"
        style={{
          fontFamily: "var(--font-body)", fontSize: 8.5, fontWeight: 700,
          letterSpacing: "0.2em", color: eyebrowColor,
        }}
      >
        {eyebrow}
      </span>
      <span
        style={{
          fontFamily: "var(--font-display)", fontSize: 26, lineHeight: 1,
          letterSpacing: "0.02em", color: "#f0e6d2", marginTop: 9,
        }}
      >
        {count}
      </span>
      <span
        style={{
          fontFamily: "var(--font-body)", fontSize: 11.5, fontWeight: 500,
          color: "rgba(240,230,210,0.8)", marginTop: 6, lineHeight: 1.3,
        }}
      >
        {caption}
      </span>
    </Link>
  );
}

/** The last seven days as dots, filled on the days with a lesson or review. */
export function WeekDots({ active, ready = true, color = "var(--brass)", ink = "var(--lib-muted)" }: { active: ReadonlySet<string>; ready?: boolean; color?: string; ink?: string }) {
  const week = recentDays(active, 7);
  return (
    <span
      className="flex"
      style={{ gap: 5 }}
      role="img"
      aria-label={`Learned on ${week.filter((d) => d.active).length} of the last 7 days`}
    >
      {week.map((d) => (
        <span key={d.key} className="flex flex-col items-center" style={{ gap: 3 }} aria-hidden="true">
          <span
            style={{
              width: 9, height: 9, borderRadius: "50%",
              background: d.active ? color : `color-mix(in srgb, ${color} 22%, transparent)`,
              boxShadow: d.isToday ? `0 0 0 1.5px color-mix(in srgb, ${color} 65%, transparent)` : undefined,
            }}
          />
          <span style={{ fontFamily: "var(--font-body)", fontSize: 9.5, fontWeight: 600, color: ink }}>
            {/* The server writes this page on its own day. In a US evening
                that is tomorrow, and the letters not matching made React
                throw the page away and build it again. */}
            {ready ? d.label : "\u00a0"}
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * Lessons done, days learned this month, and the last seven days as dots.
 * Shared with the desktop Library page.
 */
export function HistoryStrip({
  lessonsDone, daysThisMonth, active, ready = true,
}: { lessonsDone: number; daysThisMonth: number; active: ReadonlySet<string>; ready?: boolean }) {
  return (
    <div
      className="flex items-center"
      style={{
        marginTop: 12, padding: "12px 16px", borderRadius: 18, gap: 12,
        background: "var(--lib-card)", border: "1px solid var(--lib-card-border)",
        boxShadow: "var(--lib-card-shadow)",
      }}
    >
      <span className="flex flex-col" style={{ gap: 3 }}>
        <span style={{ fontFamily: "var(--font-body)", fontSize: 13, fontWeight: 700, color: "var(--lib-ink)" }}>
          {lessonsDone} {lessonsDone === 1 ? "lesson" : "lessons"} done
        </span>
        <span style={{ fontFamily: "var(--font-body)", fontSize: 11, fontWeight: 500, color: "var(--lib-body)" }}>
          {daysThisMonth} {daysThisMonth === 1 ? "day" : "days"} learning this month
        </span>
      </span>
      <span style={{ flex: 1 }} />
      <WeekDots active={active} ready={ready} />
    </div>
  );
}

/* ── Screen ─────────────────────────────────────────────────────────────── */

const isTopic = (id: string | null): id is LearnDomain => DOMAINS.some((d) => d.id === id);

/**
 * Learn's home on a phone: the topics on top, always in reach, and the trail of
 * lessons you are on under them (picked Dec 29 2026). It opens on the topic you
 * last worked in. ?topic= keeps the one you chose when you come back from it.
 */
export default function LibraryHome() {
  const { dueCount, weakCount, eng, target, progress, failed, loaded, reload } = useLearnHome();
  const [picked, setPicked] = useState<LearnDomain | null>(null);
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Read after mount, not with useSearchParams, so the static export the phone app uses needs no Suspense boundary.
    const t = new URLSearchParams(window.location.search).get("topic");
    if (isTopic(t)) setPicked(t);
  }, []);

  const topic = picked ?? target?.course.domain ?? "astrology";
  const meta = DOMAINS.find((d) => d.id === topic) ?? DOMAINS[0];
  const courses = useMemo(() => ALL_COURSES.filter((c) => c.domain === meta.id), [meta.id]);
  // The course to walk: the next step in this topic, or its last course once they are all finished.
  const course = useMemo(
    () => pathTarget(progress, courses, [meta])?.course ?? courses[courses.length - 1],
    [progress, courses, meta],
  );

  const choose = (id: LearnDomain) => {
    setPicked(id);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?topic=${id}`);
  };
  // Keep the chosen topic in view in its row, without moving the page.
  useEffect(() => {
    const box = row.current;
    const on = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && on) box.scrollTo({ left: on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2 });
  }, [topic]);

  const s = eng.stats;
  const active = useMemo(() => activeDaySet(s.activeDays), [s.activeDays]);
  const share = (id: LearnDomain) => {
    const cs = ALL_COURSES.filter((c) => c.domain === id);
    const n = cs.reduce((a, c) => a + courseLessons(c).length, 0);
    const d = cs.reduce((a, c) => a + Math.min(courseLessons(c).length, progress[c.id]?.completedLessonIds?.length ?? 0), 0);
    return n ? d / n : 0;
  };
  const total = courseLessons(course).length;
  const doneCount = Math.min(total, progress[course.id]?.completedLessonIds?.length ?? 0);

  return (
    <main className="min-h-screen lib-felt ln dl">
      <div aria-hidden="true" className="ln-sky" />
      <div className="relative max-w-lg mx-auto">
        <TitleBar title="Learn" />
      </div>

      <nav aria-label="Topics" className="ln-pinned">
        <div ref={row} className="dl-noscroll max-w-lg mx-auto flex overflow-x-auto relative" style={{ gap: 6, padding: "9px 12px 8px" }}>
          {DOMAINS.map((d) => {
            const on = d.id === meta.id;
            const f = loaded && !failed ? share(d.id) : 0;
            return (
              <button key={d.id} type="button" onClick={() => choose(d.id)} aria-current={on ? "true" : undefined}
                aria-label={f > 0 ? `${d.title}, ${Math.round(f * 100)}% done` : d.title}
                className="shrink-0 flex flex-col items-center transition-transform active:scale-95" style={{ minWidth: 66, color: "var(--dl-ink)" }}>
                <span className="relative rounded-full flex items-center justify-center" style={{ width: 54, height: 54, ...toneStyle(on ? "lav" : "cream"), ...(on ? { boxShadow: "0 0 0 2.5px var(--ln-ring)" } : {}) }}>
                  <Art src={d.cover ?? "/images/today/sparkles.webp"} size={d.id === "tarot" ? 44 : 38} />
                  {f > 0 && !on && (
                    <svg aria-hidden="true" className="absolute" viewBox="0 0 60 60" style={{ inset: -3, width: 60, height: 60, transform: "rotate(-90deg)" }}>
                      <circle cx="30" cy="30" r="28.5" fill="none" stroke="var(--ln-path)" strokeWidth="2.5" strokeLinecap="round" pathLength={100} strokeDasharray={`${Math.max(4, f * 100)} 100`} />
                    </svg>
                  )}
                </span>
                <span className="whitespace-nowrap" style={{ fontFamily: UI, fontSize: 12, fontWeight: on ? 600 : 400, marginTop: 6 }}>{d.title}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="relative max-w-lg mx-auto" style={{ padding: "0 14px 14px" }}>
        {/* Level 1 with nothing done would be wrong for someone whose record
            didn't load, so only the notice shows then. */}
        {failed ? <LoadFailed onRetry={reload} /> : null}

        <div className="flex items-center justify-between gap-3" style={{ padding: "14px 3px 6px" }}>
          <Link href={`/library/${course.id}`} className="min-w-0 flex flex-col justify-center" style={{ minHeight: 44, color: "var(--dl-ink)" }}>
            <h2 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 23, lineHeight: 1.1, margin: 0 }}>{course.title}</h2>
            <span style={{ fontFamily: UI, fontSize: 13, color: "var(--dl-soft)", marginTop: 3 }}>
              {failed ? `${total} lessons` : !loaded ? "Loading your progress…" : doneCount > 0 ? `${doneCount} of ${total} lessons done` : `${total} lessons`}
            </span>
          </Link>
          {!failed && <WeekDots active={active} ready={loaded} color="var(--ln-dot)" ink="var(--dl-soft)" />}
        </div>
        <SafetyFirst course={course} />

        {/* The trail opens at the next lesson, so it waits for the record
            instead of starting at lesson 1 and jumping. */}
        {loaded || failed
          ? <LearnPath key={course.id} course={course} progress={progress[course.id]} known={loaded && !failed} fromNow />
          : <div role="status" aria-label="Loading your progress" style={{ height: 620 }} />}

        <MoreCourses title={`More in ${meta.title}`} courses={courses.filter((c) => c.id !== course.id)} progress={progress} />

        {loaded && !failed && (
          <Link href="/library/progress" className="flex items-center justify-between gap-3" style={{ ...toneStyle("cream"), borderRadius: 20, padding: "13px 16px", marginTop: 12 }}>
            <span className="flex flex-col" style={{ gap: 2 }}>
              <span style={{ fontFamily: UI, fontSize: 14.5, fontWeight: 600 }}>Level {s.level}, {eng.ctx.lessonsCompleted} {eng.ctx.lessonsCompleted === 1 ? "lesson" : "lessons"} done</span>
              <span style={{ fontFamily: UI, fontSize: 12.5, color: "var(--dl-soft)" }}>
                {activeDaysThisMonth(active)} {activeDaysThisMonth(active) === 1 ? "day" : "days"} learning this month, {s.xpForLevel > 0 ? Math.round((s.xpIntoLevel / s.xpForLevel) * 100) : 0}% to level {s.level + 1}
              </span>
            </span>
            <Icon name="chevron" size={17} />
          </Link>
        )}
        {loaded && !failed && weakCount > 0 && (
          <Link href="/library/review?scope=weak" className="flex items-center justify-between gap-3" style={{ ...toneStyle("cream"), borderRadius: 20, padding: "13px 16px", marginTop: 10 }}>
            <span className="flex flex-col" style={{ gap: 2 }}>
              <span style={{ fontFamily: UI, fontSize: 14.5, fontWeight: 600 }}>Practice your weak spots</span>
              <span style={{ fontFamily: UI, fontSize: 12.5, color: "var(--dl-soft)" }}>{weakCount} {weakCount === 1 ? "topic" : "topics"} you missed more than most</span>
            </span>
            <Icon name="chevron" size={17} />
          </Link>
        )}
      </div>

      <div className="sticky" style={{ bottom: 0, zIndex: 20, background: "linear-gradient(transparent, var(--dl-page) 34%)", padding: "14px 0 12px" }}>
        <div className="max-w-lg mx-auto grid grid-cols-2" style={{ gap: 10, padding: "0 14px" }}>
          <Link href="/library/review" className="flex flex-col justify-center transition-transform active:scale-[0.98]" style={{ ...toneStyle("peach"), borderRadius: 18, minHeight: 52, padding: "7px 16px" }}>
            <span style={{ fontFamily: SERIF, fontSize: 19, lineHeight: 1.1 }}>Review</span>
            {loaded && dueCount > 0 && <span style={{ fontFamily: UI, fontSize: 12 }}>{dueCount} {dueCount === 1 ? "question" : "questions"} ready</span>}
          </Link>
          <Link href="/library/reference" className="flex items-center transition-transform active:scale-[0.98]" style={{ ...toneStyle("lav"), borderRadius: 18, minHeight: 52, padding: "7px 16px", gap: 10 }}>
            <Icon name="search" size={18} />
            <span style={{ fontFamily: SERIF, fontSize: 19, lineHeight: 1.1 }}>Look it up</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
