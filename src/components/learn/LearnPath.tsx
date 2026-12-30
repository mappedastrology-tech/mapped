"use client";

import { useState } from "react";
import Link from "next/link";
import { DOMAINS, courseLessons, passThresholdFor } from "@/lib/learn/registry";
import { lessonArt } from "@/lib/learn/lessonArt";
import { lessonMinutes } from "@/lib/learn/lessonTime";
import type { Course, CourseProgress } from "@/lib/learn/types";
import { Icon } from "@/components/dolly/icons";
import { Art, SERIF, UI } from "./learnUi";

/**
 * A course as a trail: one picture per lesson, left then right, ending at the
 * final test and the certificate. Learn's home shows the course you are on, and
 * a course's own page shows the same trail from the start.
 *
 * Every lesson opens, in any order. The trail only says which one is next.
 */

const LEFT = 22;
const RIGHT = 74;

interface Stop {
  key: string;
  href?: string;
  title: string;
  meta: string;
  art: string;
  state: "done" | "now" | "later";
  /** The peach button on the stop you are at. */
  button?: string;
  said?: string;
  extra?: React.ReactNode;
}

export default function LearnPath({ course, progress, known, fromNow = false }: {
  course: Course;
  progress: CourseProgress | null | undefined;
  /** False until the saved progress is read (or when it couldn't be), so no stop is marked as next by guesswork. */
  known: boolean;
  /** Start the trail just before the next lesson and tuck the earlier ones behind a button. */
  fromNow?: boolean;
}) {
  const [all, setAll] = useState(false);
  const lessons = courseLessons(course);
  const done = new Set(progress?.completedLessonIds ?? []);
  const doneCount = lessons.filter((l) => done.has(l.id)).length;
  const allDone = lessons.length > 0 && doneCount === lessons.length;
  const certified = !!progress?.completedAt;
  const nowAt = !known || certified ? -1 : lessons.findIndex((l) => !done.has(l.id));
  const cover = DOMAINS.find((d) => d.id === course.domain)?.cover ?? "/images/today/sparkles.webp";
  const test = `/library/${course.id}/test`;
  const pass = Math.round(passThresholdFor(course) * 100);

  const stops: Stop[] = lessons.map((l, i) => {
    const min = lessonMinutes(l);
    const state = done.has(l.id) ? "done" : i === nowAt ? "now" : "later";
    return {
      key: l.id, href: `/library/${course.id}/${l.id}`, title: l.title, art: lessonArt(course.id, i) ?? cover, state,
      meta: state === "done" ? "Done" : state === "now" ? `Lesson ${i + 1}, about ${min} ${min === 1 ? "minute" : "minutes"}` : `Lesson ${i + 1}`,
      button: state === "now" ? (doneCount > 0 ? "Keep going" : "Start here") : undefined,
      said: state === "done" ? "finished" : state === "now" ? "up next" : undefined,
    };
  });
  const testNow = known && allDone && !certified;
  stops.push({
    key: "test", href: certified || allDone ? test : undefined, title: "Final test", art: "/images/today/sparkles.webp",
    state: certified ? "done" : testNow ? "now" : "later",
    meta: certified ? `Passed with ${Math.round((progress?.bestScore ?? 0) * 100)}%` : `${pass}% to pass, and you can retake it`,
    button: testNow ? "Take the test" : undefined,
    said: certified ? "passed" : undefined,
    // Already know the material? Skip ahead and prove it.
    extra: !certified && !allDone && (
      <Link href={test} className="inline-flex items-center" style={{ minHeight: 44, fontFamily: UI, fontSize: 13, fontWeight: 600, color: "var(--dl-acc)" }}>Know this already? Take it now</Link>
    ),
  });
  stops.push({
    key: "certificate", href: certified ? test : undefined, title: "Your certificate", art: "/images/learn/case/record.webp",
    state: certified ? "done" : "later", meta: certified ? "See your certificate" : "Yours when you pass the final test",
  });

  const start = fromNow && !all ? Math.max(0, (nowAt >= 0 ? nowAt : testNow ? lessons.length : 0) - 1) : 0;
  const shown = stops.slice(start);

  // Where each stop sits. The current one is bigger and carries a button.
  const heights = shown.map((s) => (s.state === "now" ? 190 : s.extra ? 146 : 116));
  const ys = heights.map((h, i) => heights.slice(0, i).reduce((a, b) => a + b, 0) + h / 2);
  const total = heights.reduce((a, b) => a + b, 0);
  const x = (i: number) => ((i + start) % 2 === 0 ? LEFT : RIGHT);
  const seg = (i: number) => {
    const mid = (ys[i] + ys[i + 1]) / 2;
    return `M${x(i)} ${ys[i]} C${x(i)} ${mid + 14},${x(i + 1)} ${mid - 14},${x(i + 1)} ${ys[i + 1]}`;
  };

  return (
    <div>
      {start > 0 && (
        <button type="button" onClick={() => setAll(true)} className="flex items-center" style={{ minHeight: 44, padding: "0 4px", marginBottom: -16, position: "relative", zIndex: 1, fontFamily: UI, fontSize: 13, fontWeight: 600, color: "var(--dl-acc)" }}>
          {start === 1 ? "See lesson 1" : `See lessons 1 to ${start}`}
        </button>
      )}
      <div className="relative" style={{ height: total }}>
        <svg aria-hidden="true" className="absolute inset-0 w-full h-full" viewBox={`0 0 100 ${total}`} preserveAspectRatio="none">
          {shown.slice(0, -1).map((s, i) => (
            <path key={s.key} d={seg(i)} fill="none" stroke="var(--ln-path)" vectorEffect="non-scaling-stroke" strokeLinecap="round"
              {...(s.state === "done" ? { strokeWidth: 4 } : { strokeWidth: 3, strokeDasharray: "1 10", opacity: 0.6 })} />
          ))}
        </svg>
        <ol className="list-none m-0 p-0">
          {shown.map((s, i) => {
            const left = x(i) === LEFT;
            const now = s.state === "now";
            const r = now ? 58 : 42;
            const body = (
              <>
                <span aria-hidden="true" className="absolute flex items-center justify-center rounded-full" style={{
                  left: `${x(i)}%`, top: ys[i], width: r * 2, height: r * 2, transform: "translate(-50%,-50%)",
                  background: now ? "var(--ln-lav)" : "var(--ln-cream)",
                  boxShadow: now ? "0 0 0 7px var(--ln-halo), 0 8px 22px rgba(60,45,100,.2)" : "0 0 0 1px var(--ln-edge)",
                }}>
                  <Art src={s.art} size={now ? 86 : 56} style={s.state === "later" ? { opacity: 0.8 } : undefined} />
                  {s.state === "done" && (
                    <span className="absolute rounded-full flex items-center justify-center" style={{ right: -3, bottom: 0, width: 27, height: 27, background: "var(--ln-check)", color: "#fff" }}>
                      <Icon name="check" size={15} width={2.6} />
                    </span>
                  )}
                </span>
                <span className="absolute flex flex-col justify-center" style={{
                  top: ys[i] - heights[i] / 2, height: heights[i],
                  ...(left ? { left: `calc(${LEFT}% + ${r + 13}px)`, right: 0, alignItems: "flex-start" } : { right: `calc(${100 - RIGHT}% + ${r + 13}px)`, left: 2, alignItems: now ? "flex-start" : "flex-end", textAlign: now ? "left" : "right" }),
                }}>
                  {now && <span style={{ fontFamily: UI, fontSize: 13, fontWeight: 500, color: "var(--dl-soft)" }}>{s.meta}</span>}
                  <span style={{ fontFamily: SERIF, fontSize: now ? 22 : 18, lineHeight: 1.1, color: "var(--dl-ink)", margin: now ? "4px 0 11px" : 0, textWrap: "balance" }}>{s.title}</span>
                  {!now && <span style={{ fontFamily: UI, fontSize: 12.5, color: "var(--dl-soft)", marginTop: 3 }}>{s.meta}</span>}
                  {s.button && (
                    <span className="inline-flex items-center justify-center" style={{ height: 44, padding: "0 22px", borderRadius: 22, background: "var(--dl-cta)", color: "var(--dl-cta-ink)", fontFamily: UI, fontSize: 14.5, fontWeight: 600 }}>{s.button}</span>
                  )}
                  {s.extra}
                </span>
              </>
            );
            return (
              <li key={s.key}>
                {s.href
                  ? <Link href={s.href} className="ln-stop" aria-label={`${s.meta}: ${s.title}${s.said ? `, ${s.said}` : ""}`}>{body}</Link>
                  : body}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/** Health topics say this first, on the path as well as on the course's page. */
export function SafetyFirst({ course }: { course: Course }) {
  if (!course.safetyNote) return null;
  return (
    <div style={{ borderRadius: 18, padding: "13px 16px", margin: "4px 0 10px", background: "var(--ln-peach)", color: "var(--ln-on)", boxShadow: "0 0 0 1px var(--ln-edge)" }}>
      <p style={{ fontFamily: UI, fontSize: 12.5, fontWeight: 700, margin: "0 0 3px" }}>Safety first</p>
      <p style={{ fontFamily: UI, fontSize: 13.5, lineHeight: 1.5, margin: 0 }}>{course.safetyNote}</p>
    </div>
  );
}

/** The other courses in a topic, like Astrology's second and third. */
export function MoreCourses({ title, courses, progress }: { title: string; courses: Course[]; progress: Record<string, CourseProgress> }) {
  if (courses.length === 0) return null;
  return (
    <section aria-label={title} style={{ background: "var(--ln-cream)", color: "var(--ln-on)", boxShadow: "0 0 0 1px var(--ln-edge)", borderRadius: 20, padding: "14px 16px 4px", marginTop: 12 }}>
      <h2 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 20, margin: "0 0 4px" }}>{title}</h2>
      {courses.map((c) => {
        const n = courseLessons(c).length;
        const d = progress[c.id]?.completedLessonIds?.length ?? 0;
        return (
          <Link key={c.id} href={`/library/${c.id}`} className="flex items-center gap-3" style={{ minHeight: 58, borderTop: "1px solid var(--dl-line)", color: "inherit" }}>
            <span className="flex-1 min-w-0">
              <span className="block" style={{ fontFamily: UI, fontSize: 14.5, fontWeight: 600 }}>{c.title}</span>
              <span className="block" style={{ fontFamily: UI, fontSize: 12.5, color: "var(--dl-soft)" }}>
                {progress[c.id]?.completedAt ? "Finished" : c.status === "outline" ? "Coming soon" : d > 0 ? `${Math.min(d, n)} of ${n} lessons done` : `${n} lessons`}
              </span>
            </span>
            <Icon name="chevron" size={17} />
          </Link>
        );
      })}
    </section>
  );
}
