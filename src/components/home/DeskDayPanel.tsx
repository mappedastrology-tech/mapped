"use client";

/**
 * DeskDayPanel — what a clicked calendar day holds, shown in the "On the
 * horizon" column on laptop Today instead of a pop-up (Taylor, Dec 22 2026:
 * "the number on the calendar should open the explainer but not like a
 * popup … on the side it says yule, explain, begin/save ritual").
 *
 * Each event gets its own card with what it is, what to get ready, and its
 * rituals. A ritual can be begun right there (the full recipe opens under it)
 * or saved for later, which uses the same saved list as the Rituals page.
 */

import { useEffect, useState } from "react";
import type { CelestialEvent } from "@/lib/celestialCalendar";
import { ritualsForEvent } from "@/lib/ritualCatalog";
import { getSavedRitualIds, toggleSavedRitual, SAVED_RITUALS_EVENT } from "@/lib/savedRituals";
import RitualRecipe from "@/components/rituals/RitualRecipe";

/**
 * Moons and eclipses carry no ritualEvent of their own, but the catalog has
 * full moon, new moon and eclipse rituals, so those days get them too.
 */
function ritualEventFor(e: CelestialEvent): string | undefined {
  if (e.ritualEvent) return e.ritualEvent;
  if (/eclipse/i.test(e.name)) return "eclipse";
  if (e.category === "moon") return e.name.startsWith("New") ? "new-moon" : "full-moon";
  return undefined;
}

/** "Full Cold Moon (Esbat)" reads as "Full Cold Moon". */
const cleanName = (name: string) => name.replace(/ \(Esbat\)$/, "");

export default function DeskDayPanel({
  date,
  events,
  eyebrowFor,
  onBack,
}: {
  date: Date;
  events: CelestialEvent[];
  eyebrowFor: (category: string, tradition: string) => string;
  onBack: () => void;
}) {
  const [openRitual, setOpenRitual] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setSaved(getSavedRitualIds());
    sync();
    window.addEventListener(SAVED_RITUALS_EVENT, sync);
    return () => window.removeEventListener(SAVED_RITUALS_EVENT, sync);
  }, []);

  const dayLabel = date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <section aria-label={`What happens on ${dayLabel}`} className="mb-12">
      <button
        type="button"
        onClick={onBack}
        className="text-[13px] mb-3 inline-flex items-center gap-1.5 hover:opacity-80"
        style={{ color: "var(--brass)" }}
      >
        &larr; Back to what&rsquo;s coming up
      </button>
      <p className="text-[12px] tracking-[0.14em] uppercase font-medium" style={{ color: "var(--brass)" }}>In the sky</p>
      <h3 className="text-[30px] leading-tight mb-4" style={{ fontFamily: "var(--font-heading)", color: "var(--foreground)" }}>{dayLabel}</h3>

      <div className="flex flex-col gap-4">
        {events.map((e) => {
          const rituals = ritualsForEvent(ritualEventFor(e)).slice(0, 3);
          return (
            <article key={e.id} className="rounded-2xl px-5 py-5" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)" }}>
              <p className="text-[11px] tracking-[0.18em] uppercase font-medium" style={{ color: "var(--foreground-on-card-muted)" }}>
                {e.category === "moon" ? (e.name.startsWith("New") ? "New moon" : "Full moon") : eyebrowFor(e.category, e.tradition)}
              </p>
              <h4 className="text-[24px] leading-snug mt-0.5" style={{ fontFamily: "var(--font-heading)", color: "var(--foreground-on-card)" }}>{cleanName(e.name)}</h4>
              {e.description && (
                <p className="text-[15px] leading-relaxed mt-2" style={{ color: "var(--foreground-on-card)" }}>{e.description}</p>
              )}
              {e.prep && (
                <div className="rounded-xl p-3 mt-3" style={{ backgroundColor: "rgba(122, 138, 184, 0.12)", border: "0.5px solid rgba(122, 138, 184, 0.3)" }}>
                  <p className="text-[10px] uppercase tracking-[0.2em] font-bold mb-1" style={{ color: "var(--sage)" }}>Get ready</p>
                  <p className="text-[14px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{e.prep}</p>
                </div>
              )}

              {rituals.length > 0 ? (
                <div className="mt-4 space-y-3">
                  <p className="text-[10px] uppercase tracking-[0.2em] font-bold" style={{ color: "var(--brass)" }}>
                    {rituals.length === 1 ? "A ritual for this" : "Rituals for this"}
                  </p>
                  {rituals.map((r) => {
                    const isOpen = openRitual === r.id;
                    const isSaved = saved.includes(r.id);
                    return (
                      <div key={r.id} className="rounded-xl p-4" style={{ backgroundColor: "rgba(201, 169, 97, 0.1)", border: "0.5px solid rgba(201, 169, 97, 0.25)" }}>
                        <p className="text-[17px] font-medium" style={{ fontFamily: "var(--font-heading)", color: "var(--foreground-on-card)" }}>{r.title}</p>
                        <p className="text-[12px] mt-0.5" style={{ color: "var(--foreground-on-card-muted)" }}>
                          {r.duration}{r.toolsNeeded?.length ? ` · ${r.toolsNeeded.join(", ")}` : ""}
                        </p>
                        <div className="flex gap-2 mt-3">
                          <button
                            type="button"
                            onClick={() => setOpenRitual(isOpen ? null : r.id)}
                            className="flex-1 rounded-full px-4 py-2 text-[13px] font-semibold"
                            style={{ backgroundColor: "var(--plum)", color: "#f0e6d2" }}
                          >
                            {isOpen ? "Close ritual" : "Begin ritual"}
                          </button>
                          <button
                            type="button"
                            onClick={() => { void toggleSavedRitual(r.id); }}
                            aria-pressed={isSaved}
                            className="rounded-full px-4 py-2 text-[13px] font-semibold"
                            style={{ border: "1px solid var(--border-card)", color: "var(--foreground-on-card)" }}
                          >
                            {isSaved ? "Saved" : "Save for later"}
                          </button>
                        </div>
                        {isOpen && <div className="mt-4"><RitualRecipe ritual={r} /></div>}
                      </div>
                    );
                  })}
                </div>
              ) : e.ritualHint ? (
                <div className="rounded-xl p-3 mt-4" style={{ backgroundColor: "rgba(201, 169, 97, 0.1)", border: "0.5px solid rgba(201, 169, 97, 0.2)" }}>
                  <p className="text-[10px] uppercase tracking-[0.2em] font-bold mb-1" style={{ color: "var(--brass)" }}>A small practice</p>
                  <p className="text-[14px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{e.ritualHint}</p>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
