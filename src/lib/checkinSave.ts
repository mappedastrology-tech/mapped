/**
 * What the post-ritual check-in saves, whichever way it is closed.
 *
 * The check-in had two "Skip" buttons that did opposite things: the one in
 * the corner threw the completion away, the one under the journal saved it.
 * Now every way out (corner Skip, Escape, Save) saves the completion with
 * whatever answers were given — the person did the ritual either way.
 */

import type { CompletionRecord, FitRating, MoodWord } from "./feedback";

export type CheckinInput = {
  ritualId: string;
  ritualTitle: string;
  moonPhase: string;
  zodiacSeason: string;
  wasRecommendation: boolean;
  wasOverride: boolean;
  wasUserSearched: boolean;
  mood: MoodWord | null;
  fit: FitRating | null;
  journal: string;
};

export function completionFromCheckin(i: CheckinInput): Omit<CompletionRecord, "id" | "completedAt" | "dayOfWeek" | "timeOfDay"> {
  return {
    ritualId: i.ritualId,
    ritualTitle: i.ritualTitle,
    moodWord: i.mood?.word ?? "",
    moodCategory: i.mood?.category ?? "neutral",
    ...(i.fit ? { fitRating: i.fit } : {}),
    journalEntry: i.journal.trim() || undefined,
    moonPhase: i.moonPhase,
    zodiacSeason: i.zodiacSeason,
    wasRecommendation: i.wasRecommendation,
    wasOverride: i.wasOverride,
    wasUserSearched: i.wasUserSearched,
  };
}
