"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DOMAINS, getCoursesByDomain } from "@/lib/learn/registry";
import { getAllProgress } from "@/lib/learn/progress";
import type { CourseProgress, ReferenceEntry } from "@/lib/learn/types";
import { MoreCourses } from "./LearnPath";
import ReferenceSheet from "./ReferenceSheet";
import TopicReference from "./TopicReference";
import { TitleBar, UI, toneStyle } from "./learnUi";

/** A Library topic: everything in it to look up, then the lessons that teach it. */
export default function DomainHub({ domain }: { domain: string }) {
  const meta = DOMAINS.find((d) => d.id === domain);
  const [progress, setProgress] = useState<Record<string, CourseProgress>>({});
  const [open, setOpen] = useState<ReferenceEntry | null>(null);

  useEffect(() => {
    let active = true;
    getAllProgress().then((p) => { if (active) setProgress(p); });
    return () => { active = false; };
  }, []);

  return (
    <main className="min-h-screen lib-felt ln dl">
      <div aria-hidden="true" className="ln-sky" />
      <div className="relative max-w-lg mx-auto">
        <TitleBar title={meta?.title ?? "Topic not found"} back="/library/reference" backLabel="Back to the Library" />
      </div>
      {!meta ? (
        <div className="relative max-w-lg mx-auto text-center" style={{ padding: "28px 20px" }}>
          <p style={{ fontFamily: UI, fontSize: 15, lineHeight: 1.55, margin: "0 0 18px" }}>We couldn&rsquo;t find that topic. It may have moved, or the link may be mistyped.</p>
          <Link href="/library/reference" className="inline-flex items-center" style={{ ...toneStyle("lav"), minHeight: 48, padding: "0 24px", borderRadius: 24, fontFamily: UI, fontSize: 15, fontWeight: 600 }}>Browse the Library</Link>
        </div>
      ) : (
        <>
          <TopicReference domain={meta.id} onOpen={setOpen} />
          <div className="relative max-w-lg mx-auto" style={{ padding: "6px 14px 96px" }}>
            <MoreCourses title={`Lessons on ${meta.title}`} courses={getCoursesByDomain(meta.id)} progress={progress} />
          </div>
        </>
      )}
      <ReferenceSheet entry={open} onClose={() => setOpen(null)} onOpenEntry={setOpen} />
    </main>
  );
}
