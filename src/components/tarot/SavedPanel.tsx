"use client";
/**
 * Shown under a reading once its last card is drawn. The reading has already
 * saved itself; this is where the person can rename it, add their question,
 * a note, tags and a mood, or choose not to keep it.
 */
import { useEffect, useState } from "react";
import { displayName, tagsByUse, type JournalReading } from "@/lib/tarotJournal";
import { useJournal } from "./journalStore";
import { ReadingsStyle, ReadingFields, fieldsFrom, patchFrom, type FieldsValue } from "./readingsUi";

export default function SavedPanel({ userId, readingId, demo, onDiscard, onSeeReadings }: {
  userId: string | null; readingId: string; demo?: JournalReading[]; onDiscard?: () => void;
  /** Takes the person to their readings, where this one now sits. */
  onSeeReadings?: () => void;
}) {
  const journal = useJournal(userId, demo);
  const reading = journal.readings.find((r) => r.id === readingId) ?? null;
  const [value, setValue] = useState<FieldsValue | null>(null);
  const [done, setDone] = useState(false);
  const [discarded, setDiscarded] = useState(false);

  useEffect(() => {
    if (reading && !value) setValue(fieldsFrom(reading));
  }, [reading, value]);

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
              <button type="button" className="rj-btn" onClick={() => { journal.update(reading.id, patchFrom(reading, value)); setDone(true); }}>Done</button>
              <button type="button" className="rj-btn quiet" onClick={() => { journal.remove(reading.id); setDiscarded(true); onDiscard?.(); }}>Don&rsquo;t keep this one</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
