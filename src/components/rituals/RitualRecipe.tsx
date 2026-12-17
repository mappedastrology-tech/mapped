"use client";

/**
 * A ritual laid out like a recipe card (Dec 2026, Taylor: "these rituals
 * should open like a recipe card").
 *
 * The facts you'd plan around sit in one strip at the top (how long, what
 * kind, when), the tools are a tick-off list like ingredients, and the steps
 * are a numbered method. Mapped's own type and colours: Le Jour Serif caps
 * for labels, Instrument Serif for the numbers and the affirmation, Le Jour
 * Script for the one flourish, brass rules, and the ritual's own painting.
 */
import { useState, type CSSProperties } from "react";
import Image from "next/image";
import { ritualArtSrc } from "@/lib/ritualArt";
import { RITUAL_KINDS, RITUAL_OCCASIONS, ritualKind, type CatalogRitual } from "@/lib/ritualCatalog";

/** Anything the app shows as a ritual: catalog, daily or custom. */
export type RecipeRitual = Pick<CatalogRitual, "id" | "title" | "description" | "steps"> &
  Partial<Pick<CatalogRitual, "duration" | "toolsNeeded" | "bestTiming" | "affirmation" | "afterInstructions" | "eventType" | "bestPhases" | "kind" | "type">>;

const PHASE_NAMES: Record<string, string> = {
  "new": "New moon", "waxing-crescent": "Waxing crescent", "first-quarter": "First quarter",
  "waxing-gibbous": "Waxing gibbous", "full": "Full moon", "waning-gibbous": "Waning gibbous",
  "last-quarter": "Last quarter", "waning-crescent": "Waning crescent",
};

/** The "When" cell: the occasion it was written for, else its moon, else any night. */
function whenLabel(r: RecipeRitual): string {
  if (r.eventType && RITUAL_OCCASIONS[r.eventType]) return RITUAL_OCCASIONS[r.eventType];
  const phases = r.bestPhases ?? [];
  if (phases.length === 0 || phases.length >= 8) return "Any night";
  if (phases.length === 1) return PHASE_NAMES[phases[0]] ?? phases[0];
  return `${PHASE_NAMES[phases[0]] ?? phases[0]} +`;
}

const label: CSSProperties = {
  fontFamily: "var(--font-editorial)",
  fontSize: 10,
  letterSpacing: "0.22em",
  textTransform: "uppercase",
  color: "var(--brass)",
};

export default function RitualRecipe({ ritual }: { ritual: RecipeRitual }) {
  const [have, setHave] = useState<Set<number>>(new Set());
  const art = ritualArtSrc(ritual.id);
  const kind = ritualKind(ritual);
  const kindLabel = RITUAL_KINDS.find((k) => k.key === kind)?.label ?? "Ritual";
  const tools = ritual.toolsNeeded ?? [];
  const facts = [
    { k: "Takes", v: ritual.duration ?? "A few minutes" },
    { k: "Kind", v: kindLabel },
    { k: "When", v: whenLabel(ritual) },
  ];

  return (
    <div
      className="rounded-2xl px-4 pt-4 pb-5"
      style={{
        backgroundColor: "var(--background-card)",
        // An index card: an inner brass hairline inside the card's own edge.
        boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--brass) 45%, transparent), inset 0 0 0 5px var(--background-card), inset 0 0 0 6px color-mix(in srgb, var(--brass) 22%, transparent)",
      }}
    >
      {art && (
        <div className="flex justify-center mb-2">
          <Image src={art} alt="" width={148} height={148} style={{ objectFit: "contain" }} />
        </div>
      )}

      {/* The strip you plan around: how long, what kind, when. */}
      <div className="grid grid-cols-3 text-center py-2.5 mb-4" style={{ borderTop: "1px solid color-mix(in srgb, var(--brass) 55%, transparent)", borderBottom: "1px solid color-mix(in srgb, var(--brass) 55%, transparent)" }}>
        {facts.map((f, i) => (
          <div key={f.k} className="px-1.5 min-w-0" style={i > 0 ? { borderLeft: "1px solid color-mix(in srgb, var(--brass) 35%, transparent)" } : undefined}>
            <p style={label}>{f.k}</p>
            <p className="mt-1 text-[13.5px] leading-tight" style={{ fontFamily: "var(--font-serif)", color: "var(--foreground)" }}>{f.v}</p>
          </div>
        ))}
      </div>

      <p className="text-[13px] leading-relaxed italic mb-5" style={{ fontFamily: "var(--font-serif)", color: "var(--foreground-secondary)" }}>
        {ritual.description}
      </p>

      {tools.length > 0 && (
        <section className="mb-5" aria-label="You'll need">
          <p style={label} className="mb-2">You&rsquo;ll need</p>
          <ul>
            {tools.map((t, i) => {
              const got = have.has(i);
              return (
                <li key={i} style={{ borderBottom: "1px dashed color-mix(in srgb, var(--brass) 35%, transparent)" }}>
                  <label className="flex items-center gap-3 py-2 cursor-pointer" style={{ minHeight: 44 }}>
                    <input
                      type="checkbox"
                      checked={got}
                      onChange={() => setHave((prev) => { const next = new Set(prev); if (next.has(i)) next.delete(i); else next.add(i); return next; })}
                      className="w-[18px] h-[18px] shrink-0"
                      style={{ accentColor: "var(--brass)" }}
                    />
                    <span className="text-[13px] leading-snug" style={{ color: got ? "var(--foreground-faint)" : "var(--foreground)", textDecoration: got ? "line-through" : "none" }}>{t}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-label="Method">
        <p style={label} className="mb-3">Method</p>
        <ol className="space-y-3.5">
          {ritual.steps.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span
                aria-hidden="true"
                className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center"
                style={{ border: "1px solid color-mix(in srgb, var(--brass) 60%, transparent)", fontFamily: "var(--font-serif)", fontSize: 15, color: "var(--brass)", lineHeight: 1 }}
              >
                {i + 1}
              </span>
              <p className="text-[13px] leading-[1.65] pt-0.5" style={{ color: "var(--foreground-secondary)" }}>{step}</p>
            </li>
          ))}
        </ol>
      </section>

      {ritual.bestTiming && (
        <p className="mt-5 text-[12px]" style={{ color: "var(--foreground-muted)" }}>
          <span style={label}>Best timing </span>
          <span className="ml-1">{ritual.bestTiming}</span>
        </p>
      )}

      {ritual.affirmation && (
        <div className="mt-5 text-center px-2">
          <p style={{ fontFamily: "var(--font-script)", fontSize: 22, lineHeight: 1, color: "var(--brass)" }}>carry this</p>
          <p className="mt-1.5 text-[16px] leading-snug" style={{ fontFamily: "var(--font-serif)", color: "var(--foreground)" }}>&ldquo;{ritual.affirmation}&rdquo;</p>
        </div>
      )}

      {ritual.afterInstructions && (
        <div className="mt-5 pt-3" style={{ borderTop: "1px solid color-mix(in srgb, var(--brass) 35%, transparent)" }}>
          <p style={label} className="mb-1">To finish</p>
          <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--foreground-muted)" }}>{ritual.afterInstructions}</p>
        </div>
      )}
    </div>
  );
}
