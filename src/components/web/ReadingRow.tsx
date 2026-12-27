// One row of a desktop reading: numbered card column, the meaning with its extras, and the shadow.
export type ReadingCard = {
  name: string; keyword: string; meaning: string; image: string;
  shadow?: string; suit?: string;
  /** Drawn upside down: the picture is turned and the name says so. */
  reversed?: boolean;
  /** The card's message in one short line. */
  message?: string;
  /** What the picture shows and why it fits the card. */
  onCard?: string;
  /** One question to ask yourself. */
  question?: string;
  /** Heading for the side panel: "The shadow" by default, "Reversed" for decks that read reversals. */
  shadowLabel?: string;
  shadowNote?: string;
  extras?: { label: string; value: string }[];
};

export default function ReadingRow({ card, label, index }: { card: ReadingCard; label: string; index: number }) {
  const hasShadow = !!card.shadow;
  const extras = card.extras ?? [];
  return (
                  <div style={{ display: "grid", gridTemplateColumns: hasShadow ? "170px minmax(0,1fr) 290px" : "170px minmax(0,1fr)", borderRadius: 22, overflow: "hidden", border: "1px solid rgba(124,99,37,.25)", boxShadow: "0 10px 26px rgba(40,28,10,.16)", color: "#2a2016" }}>
                    <div style={{ background: "#7A3028", padding: 14, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                      <span style={{ fontFamily: "var(--deco)", fontSize: 38, lineHeight: 1, color: "#F1D9A8" }}>{String(index + 1).padStart(2, "0")}</span>
                      <img src={card.image} alt={card.name} style={{ width: 136, borderRadius: 10, boxShadow: "0 8px 18px rgba(0,0,0,.4)", rotate: card.reversed ? "180deg" : undefined }} />
                    </div>
                    <div style={{ background: "#FBF6EA", padding: "20px 26px" }}>
                      <p style={{ fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 16, color: "#a88a40", margin: 0 }}>{label}</p>
                      <p style={{ fontFamily: "var(--deco)", fontSize: 38, lineHeight: 1, margin: "2px 0 0" }}>{card.name}{card.reversed ? " (reversed)" : ""}</p>
                      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", margin: "6px 0 10px" }}>
                        <span style={{ fontFamily: "var(--font-ui)", fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 700, color: "#7f5e19" }}>{card.keyword}</span>
                        {card.suit && <><span style={{ width: 4, height: 4, borderRadius: "50%", background: "#c9a961" }} /><span style={{ fontSize: 12, color: "#7A3028" }}>{card.suit}</span></>}
                      </div>
                      {card.message && (
                        <p style={{ fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 24, lineHeight: 1.25, color: "#7A3028", margin: "0 0 10px", textWrap: "pretty" }}>{card.message}</p>
                      )}
                      {card.onCard && (
                        <p style={{ fontSize: 14, lineHeight: 1.5, color: "#6b5a45", fontStyle: "italic", margin: "0 0 10px", textWrap: "pretty" }}>{card.onCard}</p>
                      )}
                      <p style={{ fontFamily: "var(--deco)", fontSize: 23, lineHeight: 1.32, margin: 0, textWrap: "pretty" }}>{card.meaning}</p>
                      {card.question && (
                        <p style={{ margin: "12px 0 0", fontSize: 15, lineHeight: 1.45, color: "#7A3028" }}>
                          <span style={{ fontFamily: "var(--font-ui)", fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 700, marginRight: 8 }}>Ask yourself</span>
                          {card.question}
                        </p>
                      )}
                      {extras.length > 0 && (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 14 }}>
                          {extras.map((e) => (
                            <div key={e.label} style={{ background: "#F1E7CF", border: "1px solid rgba(124,99,37,.22)", borderRadius: 12, padding: "8px 12px" }}>
                              <div style={{ fontFamily: "var(--font-ui)", fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 700, color: "#7f5e19" }}>{e.label}</div>
                              <div style={{ fontSize: 13.5, lineHeight: 1.35 }}>{e.value}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {hasShadow && (
                      <div style={{ background: "#F5E3DC", padding: "20px 22px", borderLeft: "1px solid rgba(122,48,40,.2)" }}>
                        <div style={{ fontFamily: "var(--font-ui)", fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 700, color: "#7A3028", marginBottom: 4 }}>{card.shadowLabel ?? "The shadow"}</div>
                        <div style={{ fontSize: 12.5, color: "#7a5a52", marginBottom: 6 }}>{card.shadowNote ?? "The same habit taken one step too far:"}</div>
                        <div style={{ fontFamily: "var(--deco)", fontSize: 21, lineHeight: 1.3, color: "#3a1a18", textWrap: "pretty" }}>{card.shadow}</div>
                      </div>
                    )}
                  </div>
                  );
}
