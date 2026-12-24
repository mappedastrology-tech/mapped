"use client";

/**
 * Everything the Library home's progress block needs, loaded once.
 *
 * Shared by the phone layout (LibraryHome) and the desktop page (WebLibrary)
 * so both show the same level, history, next step, review count and weak
 * spots. Desktop used to have none of it — no resume button, no review count —
 * because the loading lived inside the mobile component.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { DOMAINS, ALL_COURSES, getCourse } from "@/lib/learn/registry";
import { flushUnsaved, readAllProgress } from "@/lib/learn/progress";
import { getDueCardCount } from "@/lib/learn/reviewStore";
import { loadEngagement, emptyEngagement, type Engagement } from "@/lib/learn/engagement";
import { getWeakTopics } from "@/lib/learn/weakTopics";
import { pathTarget, type PathTarget } from "@/lib/learn/path";
import type { Course, CourseProgress } from "@/lib/learn/types";

export interface LearnHome {
  progress: Record<string, CourseProgress>;
  /** Review cards due now (cards, not lessons). */
  dueCount: number;
  weakCount: number;
  /** Seeded with the zero state so the block renders on the first paint. */
  eng: Engagement;
  target: PathTarget | null;
  /** Courses started and not yet certified. */
  inProgress: { p: CourseProgress; course: Course }[];
  /** No history at all — the home shows one "start here" card instead. */
  brandNew: boolean;
  /** Progress couldn't be read, so what's shown may be missing some. */
  failed: boolean;
  /** False until saved progress and history have been read. Until then the
   *  home shows neither "start here" nor a next lesson, because both would be
   *  guesses from an empty record. */
  loaded: boolean;
  reload: () => void;
}

export function useLearnHome(): LearnHome {
  const [progress, setProgress] = useState<Record<string, CourseProgress>>({});
  const [dueCount, setDueCount] = useState(0);
  const [weakCount, setWeakCount] = useState(0);
  // Seeded with the zero state so the hero is present on the first paint. It
  // used to be gated on the fetch, so it appeared a few hundred ms in and
  // pushed the whole page down (a 0.38 CLS on its own).
  const [eng, setEng] = useState<Engagement>(() => emptyEngagement());

  const [progressFailed, setProgressFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [round, setRound] = useState(0);
  const reload = useCallback(() => setRound((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    // Anything still waiting to be saved goes first, so it is counted.
    flushUnsaved().catch(() => 0).then(() => {
      if (!active) return;
      const prog = readAllProgress().then((p) => {
        if (!active) return;
        setProgressFailed(!p.ok);
        if (p.ok) setProgress(p.progress);
      });
      getDueCardCount().then((n) => { if (active) setDueCount(n); });
      const hist = loadEngagement().then((e) => { if (active) setEng(e); });
      Promise.allSettled([prog, hist]).then(() => { if (active) setLoaded(true); });
      getWeakTopics().then((w) => { if (active) setWeakCount(w.length); });
    });
    return () => { active = false; };
  }, [round]);

  const failed = progressFailed || !!eng.failed;

  const inProgress = useMemo(
    () =>
      Object.values(progress)
        .filter((p) => !p.completedAt && (p.completedLessonIds?.length ?? 0) > 0)
        .map((p) => ({ p, course: getCourse(p.courseId) }))
        .filter((x): x is { p: CourseProgress; course: Course } => !!x.course),
    [progress],
  );

  const target = useMemo(() => pathTarget(progress, ALL_COURSES, DOMAINS), [progress]);

  // "Start here" is for someone new, not for someone whose history didn't load.
  const brandNew = loaded && !failed && eng.ctx.lessonsCompleted === 0 && inProgress.length === 0 && dueCount === 0;

  return { progress, dueCount, weakCount, eng, target: loaded ? target : null, inProgress, brandNew, failed, loaded, reload };
}
