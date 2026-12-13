"use client";

/**
 * Everything the Library home's progress block needs, loaded once.
 *
 * Shared by the phone layout (LibraryHome) and the desktop page (WebLibrary)
 * so both show the same level, history, next step, review count and weak
 * spots. Desktop used to have none of it — no resume button, no review count —
 * because the loading lived inside the mobile component.
 */

import { useEffect, useMemo, useState } from "react";
import { DOMAINS, ALL_COURSES, getCourse } from "@/lib/learn/registry";
import { getAllProgress } from "@/lib/learn/progress";
import { getDueReviewCount } from "@/lib/learn/reviewStore";
import { loadEngagement, emptyEngagement, type Engagement } from "@/lib/learn/engagement";
import { getWeakTopics } from "@/lib/learn/weakTopics";
import { pathTarget, type PathTarget } from "@/lib/learn/path";
import type { Course, CourseProgress } from "@/lib/learn/types";

export interface LearnHome {
  progress: Record<string, CourseProgress>;
  dueCount: number;
  weakCount: number;
  /** Seeded with the zero state so the block renders on the first paint. */
  eng: Engagement;
  target: PathTarget | null;
  /** Courses started and not yet certified. */
  inProgress: { p: CourseProgress; course: Course }[];
  /** No history at all — the home shows one "start here" card instead. */
  brandNew: boolean;
}

export function useLearnHome(): LearnHome {
  const [progress, setProgress] = useState<Record<string, CourseProgress>>({});
  const [dueCount, setDueCount] = useState(0);
  const [weakCount, setWeakCount] = useState(0);
  // Seeded with the zero state so the hero is present on the first paint. It
  // used to be gated on the fetch, so it appeared a few hundred ms in and
  // pushed the whole page down (a 0.38 CLS on its own).
  const [eng, setEng] = useState<Engagement>(() => emptyEngagement());

  useEffect(() => {
    let active = true;
    getAllProgress().then((p) => { if (active) setProgress(p); });
    getDueReviewCount().then((n) => { if (active) setDueCount(n); });
    loadEngagement().then((e) => { if (active) setEng(e); });
    getWeakTopics().then((w) => { if (active) setWeakCount(w.length); });
    return () => { active = false; };
  }, []);

  const inProgress = useMemo(
    () =>
      Object.values(progress)
        .filter((p) => !p.completedAt && (p.completedLessonIds?.length ?? 0) > 0)
        .map((p) => ({ p, course: getCourse(p.courseId) }))
        .filter((x): x is { p: CourseProgress; course: Course } => !!x.course),
    [progress],
  );

  const target = useMemo(() => pathTarget(progress, ALL_COURSES, DOMAINS), [progress]);

  const brandNew = eng.ctx.lessonsCompleted === 0 && inProgress.length === 0 && dueCount === 0;

  return { progress, dueCount, weakCount, eng, target, inProgress, brandNew };
}
