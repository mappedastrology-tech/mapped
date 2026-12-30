"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getCourse, getCoursesByDomain, courseLessons, DOMAINS } from "@/lib/learn/registry";
import { readAllProgress } from "@/lib/learn/progress";
import { domainsWithReference, referenceByDomain } from "@/lib/learn/reference";
import type { CourseProgress } from "@/lib/learn/types";
import { courseMinutes } from "@/lib/learn/lessonTime";
import LibraryHeader from "./LibraryHeader";
import LoadFailed from "./LoadFailed";
import LearnPath, { MoreCourses, SafetyFirst } from "./LearnPath";
import { Art, Bar, SERIF, TitleBar, UI, toneStyle } from "./learnUi";
import { Icon } from "@/components/dolly/icons";

const LEVEL = { foundations: "Good for beginners", intermediate: "Once you know the basics", advanced: "For going deeper" } as const;

export default function CourseView({ courseId }: { courseId: string }) {
  const course = getCourse(courseId);
  const [everything, setEverything] = useState<Record<string, CourseProgress>>({});
  const progress = everything[courseId] ?? null;

  const [failed, setFailed] = useState(false);
  // Until the saved progress is read, the page shows no counts or "START"
  // badge: showing "0 of 14 complete" first made returning learners think
  // their finished lessons were gone.
  const [loaded, setLoaded] = useState(false);
  const [round, setRound] = useState(0);
  const reload = useCallback(() => setRound((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    readAllProgress().then((read) => {
      if (!active) return;
      setFailed(!read.ok);
      if (read.ok) setEverything(read.progress);
      setLoaded(true);
    });
    return () => { active = false; };
  }, [courseId, round]);

  const lessons = useMemo(() => (course ? courseLessons(course) : []), [course]);
  const completedSet = useMemo(() => new Set(progress?.completedLessonIds ?? []), [progress]);

  // An unknown course id (an old or mistyped link). A static export can't send
  // a 404 status for a client route, so the page says so plainly and offers
  // the way back instead of a bare "— Course" header.
  if (!course) {
    return (
      <main className="min-h-screen lib-felt">
        <LibraryHeader title="Course not found" />
        <div className="max-w-lg mx-auto px-5 py-12 text-center">
          <p className="text-[15px] leading-relaxed mb-5" style={{ color: "var(--foreground-secondary)" }}>
            We couldn&rsquo;t find that course. It may have moved, or the link may be mistyped.
          </p>
          <Link href="/library" className="inline-block px-5 py-2.5 rounded-full text-sm font-semibold" style={{ background: "var(--brass)", color: "var(--background)" }}>
            Browse the library
          </Link>
        </div>
      </main>
    );
  }

  const isOutline = course.status === "outline";
  const doneCount = lessons.filter((l) => completedSet.has(l.id)).length;
  const domainMeta = DOMAINS.find((d) => d.id === course.domain);
  const domainTitle = domainMeta?.title ?? course.domain;
  const total = lessons.length;
  const minutes = courseMinutes(course);
  const others = getCoursesByDomain(course.domain).filter((c) => c.id !== course.id);

  return (
    <main className="min-h-screen lib-felt ln dl">
      <div aria-hidden="true" className="ln-sky" />
      <div className="relative max-w-lg mx-auto">
        <TitleBar title={domainTitle} back={`/library?topic=${course.domain}`} backLabel="Back to Learn" />
        <div style={{ padding: "0 14px 96px" }}>
          <section className="relative overflow-hidden" style={{ ...toneStyle("lav"), borderRadius: 26, padding: "18px 20px 18px", marginTop: 2 }}>
            {/* Courses carry no art of their own; the topic's picture stands in. */}
            {domainMeta?.cover && <Art src={domainMeta.cover} size={82} className="absolute" style={{ right: 16, top: 16 }} />}
            <p style={{ fontFamily: UI, fontSize: 13, color: "var(--dl-soft)", margin: 0 }}>{isOutline ? "Coming soon" : LEVEL[course.level]}</p>
            <h2 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 26, lineHeight: 1.08, margin: "3px 0 6px", maxWidth: "68%" }}>{course.title}</h2>
            <p style={{ fontFamily: UI, fontSize: 13.5, lineHeight: 1.45, margin: 0, maxWidth: "72%" }}>{course.subtitle}</p>
            {!isOutline && total > 0 && (
              <div style={{ marginTop: 14 }}>
                <Bar value={doneCount / total} label="Lessons done" />
                <p style={{ fontFamily: UI, fontSize: 12.5, margin: "8px 0 0" }}>
                  {failed ? "Your progress didn’t load" : loaded ? `${doneCount} of ${total} lessons done` : "Loading your progress…"}{minutes ? `, about ${minutes} minutes` : ""}
                </p>
              </div>
            )}
          </section>

          {failed && <LoadFailed onRetry={reload} />}

          {domainsWithReference().has(course.domain) && (
            <Link href={`/library/d/${course.domain}`} className="flex items-center gap-3" style={{ ...toneStyle("cream"), borderRadius: 20, minHeight: 58, padding: "9px 16px", margin: "12px 0" }}>
              <Icon name="search" size={18} />
              <span className="flex-1">
                <span className="block" style={{ fontFamily: UI, fontSize: 14.5, fontWeight: 600 }}>Look it up</span>
                <span className="block" style={{ fontFamily: UI, fontSize: 12.5, color: "var(--dl-soft)" }}>All {referenceByDomain(course.domain).length} {course.domain === "tarot" ? "cards" : course.domain === "crystals" ? "stones" : course.domain === "herbalism" ? "herbs" : "entries"} in the Library</span>
              </span>
              <Icon name="chevron" size={17} />
            </Link>
          )}
          <SafetyFirst course={course} />

          {/* Outline-only courses: show the roadmap. */}
          {isOutline ? (
            <section style={{ ...toneStyle("cream"), borderRadius: 20, padding: "15px 17px" }}>
              <p style={{ fontFamily: UI, fontSize: 13.5, lineHeight: 1.5, margin: 0 }}>These lessons and the final test are being written, and will open here.</p>
              {course.outline.map((mod, mi) => (
                <div key={mi} style={{ marginTop: 14 }}>
                  <h3 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 18, margin: "0 0 5px" }}>{mod.module}</h3>
                  <ul style={{ margin: 0, paddingLeft: 18, listStyle: "disc", fontFamily: UI, fontSize: 13.5, lineHeight: 1.6 }}>
                    {mod.lessons.map((title, li) => <li key={li}>{title}</li>)}
                  </ul>
                </div>
              ))}
            </section>
          ) : (
            <LearnPath course={course} progress={progress} known={loaded && !failed} />
          )}

          <MoreCourses title={`More in ${domainTitle}`} courses={others} progress={everything} />
        </div>
      </div>
    </main>
  );
}
