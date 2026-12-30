"use client";
/**
 * Shown under a reading once its last card is drawn. The reading has already
 * saved itself; this is where the person can rename it, add their question,
 * a note, tags and a mood, or choose not to keep it.
 */
import { offerSupport } from "@/lib/supportCheck";
import { useEffect, useRef, useState } from "react";
import { JOURNAL_CHANGED_EVENT, displayName, tagsByUse, type JournalReading } from "@/lib/tarotJournal";
import { useJournal } from "./journalStore";
import { ReadingsStyle, ReadingFields, fieldsFrom, patchFrom, type FieldsValue } from "./readingsUi";

export default function SavedPanel({ userId, readingId: givenId, demo, onDiscard, onSeeReadings }: {
  userId: string | null; readingId: string; demo?: JournalReading[]; onDiscard?: () => void;
  /** Takes the person to their readings, where this one now sits. */
  onSeeReadings?: () => void;
}) {
  const journal = useJournal(userId, demo);
  // The account can give a reading a new id (lib/completionSync); follow it.
  const [readingId, setReadingId] = useState(givenId);
  useEffect(() => { setReadingId(givenId); }, [givenId]);
  useEffect(() => {
    const follow = (e: Event) => {
      const d = (e as CustomEvent<{ from?: string; to?: string } | null>).detail;
      if (d?.from && d.to) setReadingId((id) => (id === d.from ? d.to! : id));
    };
    window.addEventListener(JOURNAL_CHANGED_EVENT, follow);
    return () => window.removeEventListener(JOURNAL_CHANGED_EVENT, follow);
  }, []);
  const reading = journal.readings.find((r) => r.id === readingId) ?? null;
  const [value, setValue] = useState<FieldsValue | null>(null);
  const [done, setDone] = useState(false);
  const [discarded, setDiscarded] = useState(false);

  useEffect(() => {
    if (reading && !value) setValue(fieldsFrom(reading));
  }, [reading, value]);

  // Typed but not pressed Done: keep it when the person moves on.
  const leaving = useRef<() => void>(() => {});
  useEffect(() => {
    leaving.current = () => {
      if (!reading || !value || done || discarded) return;
      const patch = patchFrom(reading, value);
      if (JSON.stringify(patch) !== JSON.stringify(patchFrom(reading, fieldsFrom(reading)))) journal.update(reading.id, patch);
    };
  });
  useEffect(() => {
    const go = () => leaving.current();
    window.addEventListener("pagehide", go);
    return () => { window.removeEventListener("pagehide", go); go(); };
  }, []);

  if (discarded) {
    return (
      <div className="rj" style={{ margin: "16px 0" }}><ReadingsStyle />
        <div className="rj-panel"><p style={{ margin: 0, fontSize: 14 }}>This reading wasn&rsquo;t kept.</p></div>
      </div>
    );
  }
  if (!reading || !value) return null;

  return (
    <div className="rj" style={{ margin: "16px 0" }}>
      <ReadingsStyle />
      <div className="rj-panel">
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--rj-ox)" }}>✓ Saved to your readings</p>
        {done ? (
          <div className="rj-row" style={{ justifyContent: "space-between", marginTop: 6 }}>
            <span style={{ fontSize: 14 }}>It&rsquo;s saved as <b>{displayName(reading)}</b>.</span>
            <span className="rj-row" style={{ gap: 14 }}>
              <button type="button" className="rj-link" onClick={() => setDone(false)}>Change</button>
              {onSeeReadings && <button type="button" className="rj-link" onClick={onSeeReadings}>See your readings</button>}
            </span>
          </div>
        ) : (
          <>
            <p className="rj-meta" style={{ margin: "4px 0 12px", fontSize: 13, lineHeight: 1.45 }}>
              It saved itself when the last card was drawn. You can rename it, add your question or a note, and tag it so it&rsquo;s easy to find later.
            </p>
            <ReadingFields value={value} onChange={setValue} usedTags={tagsByUse(journal.readings)} nameOpen={false} />
            <div className="rj-row">
              <button type="button" className="rj-btn" onClick={() => { journal.update(reading.id, patchFrom(reading, value)); setDone(true); offerSupport(value.question, value.note); }}>Done</button>
              <button type="button" className="rj-btn quiet" onClick={() => { journal.remove(reading.id); setDiscarded(true); onDiscard?.(); }}>Don&rsquo;t keep this one</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
