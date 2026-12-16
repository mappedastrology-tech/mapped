"use client";

/**
 * The parts of the desktop Tarot screen that sit around the table: the
 * question box above it and the saved readings below it. WebTarot owns the
 * draw; these only show what they are given.
 */

import { useState } from "react";
import type { SavedReading } from "@/lib/webTarotReading";

const eyebrow: React.CSSProperties = { fontFamily: "var(--font-ui)", fontSize: 11.5, letterSpacing: "0.18em", textTransform: "uppercase", fontWeight: 700, color: "var(--brass)", margin: 0 };
const quiet: React.CSSProperties = { fontFamily: "var(--wbody)", fontSize: 13.5, fontWeight: 600, padding: "8px 16px", borderRadius: 999, cursor: "pointer", background: "transparent", border: "1px solid var(--hair)", color: "var(--fg2)" };

/** The optional question, typed before or during the draw. */
export function QuestionBox({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  return (
    <div style={{ maxWidth: 640, margin: "0 auto 24px" }}>
      <label htmlFor="tarot-question" style={{ ...eyebrow, display: "block", marginBottom: 8 }}>
        Your question or intention <span style={{ letterSpacing: "0.02em", textTransform: "none", fontWeight: 500, color: "var(--muted)" }}>(optional)</span>
      </label>
      <textarea
        id="tarot-question"
        className="mp-ta"
        rows={2}
        maxLength={300}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="What’s on your mind? Hold it as the cards turn."
        style={{ width: "100%", boxSizing: "border-box", resize: "vertical", padding: "12px 14px", borderRadius: 14, background: "var(--card)", border: "1px solid var(--hair)", color: "var(--fg)", fontFamily: "var(--wbody)", fontSize: 16, lineHeight: 1.5 }}
      />
    </div>
  );
}

/** Saved readings, newest first. Each one opens to show its cards. */
export function PastReadings({ readings, onAskDolly, onDelete }: {
  readings: SavedReading[];
  onAskDolly: (reading: SavedReading) => void;
  onDelete: (id: string) => void;
}) {
  // Two taps to delete, in the page rather than a browser pop-up.
  const [confirming, setConfirming] = useState<string | null>(null);
  return (
    <section aria-labelledby="past-readings" style={{ marginTop: 48 }}>
      <h2 id="past-readings" style={{ fontFamily: "var(--deco)", fontWeight: 400, fontSize: 32, margin: "0 0 6px", color: "var(--fg)" }}>Past readings</h2>
      {readings.length === 0 ? (
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "var(--muted)", margin: 0 }}>Readings you save will appear here.</p>
      ) : (
        <>
          <p style={{ fontSize: 15, lineHeight: 1.6, color: "var(--muted)", margin: "0 0 16px" }}>
            {readings.length === 1 ? "You have one saved reading." : `You have ${readings.length} saved readings.`}
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {readings.slice(0, 20).map((reading) => (
              <details key={reading.id} style={{ borderRadius: 14, background: "var(--card)", border: "1px solid var(--hair)" }}>
                <summary style={{ cursor: "pointer", padding: "14px 18px", display: "flex", gap: 12, alignItems: "baseline" }}>
                  <span style={{ fontFamily: "var(--deco)", fontSize: 18, color: "var(--fg)" }}>{reading.spreadName}</span>
                  <span style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--muted)" }}>
                    {reading.cards.length} {reading.cards.length === 1 ? "card" : "cards"}
                  </span>
                  <span style={{ marginLeft: "auto", fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--muted)" }}>
                    {new Date(reading.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </span>
                </summary>
                <div style={{ padding: "0 18px 16px", borderTop: "0.5px solid var(--line)" }}>
                  {reading.question && (
                    <p style={{ fontStyle: "italic", fontSize: 15, color: "var(--brass)", margin: "14px 0 0" }}>&ldquo;{reading.question}&rdquo;</p>
                  )}
                  <ul style={{ listStyle: "none", margin: "14px 0", padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                    {reading.cards.map((card, i) => (
                      <li key={i} style={{ display: "flex", gap: 14, alignItems: "baseline" }}>
                        {card.position && <span style={{ flex: "0 0 150px", fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 14, color: "var(--brass)" }}>{card.position}</span>}
                        <span style={{ fontSize: 14.5, color: "var(--fg)" }}>
                          <strong style={{ fontWeight: 700 }}>{card.name}{card.reversed ? " (Reversed)" : ""}</strong>
                          {card.keywords?.length ? <span style={{ color: "var(--muted)" }}> · {card.keywords.slice(0, 3).join(" · ")}</span> : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <button type="button" style={quiet} onClick={() => onAskDolly(reading)}>Ask Dolly about this reading</button>
                    {confirming === reading.id ? (
                      <span style={{ marginLeft: "auto", display: "flex", gap: 10, alignItems: "center", fontSize: 14, color: "var(--fg2)" }}>
                        Delete this reading?
                        <button type="button" style={quiet} onClick={() => { setConfirming(null); onDelete(reading.id); }}>Yes, delete it</button>
                        <button type="button" style={quiet} onClick={() => setConfirming(null)}>Keep it</button>
                      </span>
                    ) : (
                      <button type="button" style={{ ...quiet, marginLeft: "auto" }} onClick={() => setConfirming(reading.id)}>Delete</button>
                    )}
                  </div>
                </div>
              </details>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
