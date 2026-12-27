"use client";

/**
 * A ritual laid out like a recipe card (Dec 2026, Taylor: "these rituals
 * should open like a recipe card"), in the layout she picked from the
 * clickable mockups: "Layout 2", a checklist you tick through.
 *
 * - A row of jump buttons stays pinned at the top while you scroll (her rule
 *   for any row like that).
 * - Every part sits on its own panel: the title panel with the painting and
 *   the facts you plan around, "You'll need" as a tick-off list, the method
 *   as steps you tap when they're done, and the finish.
 * - Dark mode uses her colour pick A (night and brass); light mode uses B
 *   (parchment and navy). The colours live in globals.css under `.rr`.
 * - On a wide screen (the card itself 600px or wider) the title panel turns
 *   into a row, "You'll need" runs full width with its items side by side,
 *   and the method sits beside the finish.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import Image from "next/image";
import { ritualArtSrc } from "@/lib/ritualArt";
import { RITUAL_KINDS, RITUAL_OCCASIONS, ritualKind, type CatalogRitual } from "@/lib/ritualCatalog";
// Same saved list as the Rituals page and the website holiday posts (device first, then the account).
import { getSavedRitualIds, toggleSavedRitual, SAVED_RITUALS_EVENT } from "@/lib/savedRituals";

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

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round">
      <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
    </svg>
  );
}

export default function RitualRecipe({
  ritual,
  onDone,
  doneToday = false,
}: {
  ritual: RecipeRitual;
  /** Logs the ritual as done. Without it the finish panel has no button. */
  onDone?: () => void;
  doneToday?: boolean;
}) {
  // In a pop-up the row pins to the pop-up's own top; the header isn't over it.
  const rootRef = useRef<HTMLDivElement>(null);
  const [inPopup, setInPopup] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setInPopup(!!rootRef.current?.closest('[role="dialog"]')); }, []);
  const appHeader = useHeaderHeight();
  const headerHeight = inPopup ? 0 : appHeader;
  const [have, setHave] = useState<Set<number>>(new Set());
  const [done, setDone] = useState<Set<number>>(new Set());
  const [about, setAbout] = useState(false);
  const [saved, setSaved] = useState(false);
  const topRef = useRef<HTMLElement>(null);
  const gatherRef = useRef<HTMLElement>(null);
  const methodRef = useRef<HTMLElement>(null);
  const finishRef = useRef<HTMLElement>(null);
  const refs = { top: topRef, gather: gatherRef, method: methodRef, finish: finishRef };

  useEffect(() => {
    const sync = () => setSaved(getSavedRitualIds().includes(ritual.id));
    sync();
    window.addEventListener(SAVED_RITUALS_EVENT, sync);
    return () => window.removeEventListener(SAVED_RITUALS_EVENT, sync);
  }, [ritual.id]);

  function toggleSaved() {
    toggleSavedRitual(ritual.id).catch(() => {});
  }

  const toggle = (set: Set<number>, i: number) => {
    const next = new Set(set);
    if (next.has(i)) next.delete(i); else next.add(i);
    return next;
  };
  const jump = (k: keyof typeof refs) => refs[k].current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const art = ritualArtSrc(ritual.id);
  const kind = ritualKind(ritual);
  const kindLabel = RITUAL_KINDS.find((k) => k.key === kind)?.label ?? "Ritual";
  const tools = ritual.toolsNeeded ?? [];
  const facts = [
    { k: "Takes", v: ritual.duration ?? "A few minutes" },
    { k: "Kind", v: kindLabel },
    { k: "When", v: whenLabel(ritual) },
  ];
  const tabs: { k: keyof typeof refs; label: string; sub: string }[] = [
    { k: "top", label: "Story", sub: "About" },
    ...(tools.length ? [{ k: "gather" as const, label: "Gather", sub: `${have.size} of ${tools.length}` }] : []),
    { k: "method", label: "Method", sub: `${done.size} of ${ritual.steps.length}` },
    { k: "finish", label: "Finish", sub: doneToday ? "Done" : "Not yet" },
  ];

  return (
    <div ref={rootRef} className="rr" style={{ "--rr-top": `${headerHeight}px` } as CSSProperties}>
      <nav className="rr-tabs" aria-label="Jump to part of this ritual" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
        {tabs.map((t) => (
          <button key={t.k} type="button" className="rr-tab" onClick={() => jump(t.k)}>
            {t.label}
            <small>{t.sub}</small>
          </button>
        ))}
      </nav>

      <div className="rr-body">
        <section ref={topRef} className="rr-pnl rr-hero" aria-label={ritual.title}>
          {art && (
            <div className="rr-art">
              <Image src={art} alt="" width={120} height={120} style={{ objectFit: "contain", width: "100%", height: "100%" }} />
            </div>
          )}
          <div className="rr-hero-text">
            <div className="rr-hd rr-hd-hero">
              <span className="rr-cap">Ritual</span>
              <button
                type="button"
                className="rr-heart"
                onClick={toggleSaved}
                aria-pressed={saved}
                aria-label={saved ? "Remove ritual from saved" : "Save ritual for later"}
              >
                <HeartIcon filled={saved} />
              </button>
            </div>
            <h3 className="rr-title">{ritual.title}</h3>
            <div className="rr-facts">
              {facts.map((f) => (
                <div key={f.k}>
                  <b>{f.k}</b>
                  <span>{f.v}</span>
                </div>
              ))}
            </div>
            <button type="button" className="rr-about" onClick={() => setAbout((v) => !v)} aria-expanded={about}>
              About this ritual <span aria-hidden="true" style={{ display: "inline-block", transform: about ? "rotate(180deg)" : "none" }}>▾</span>
            </button>
            {about && <p className="rr-story">{ritual.description}</p>}
          </div>
        </section>

        {tools.length > 0 && (
          <section ref={gatherRef} className="rr-pnl rr-gather" aria-label="You'll need">
            <div className="rr-hd">
              <span className="rr-cap">You&rsquo;ll need</span>
              <span className="rr-meta">{have.size} of {tools.length}</span>
            </div>
            <div className="rr-tools">
              {tools.map((t, i) => {
                const got = have.has(i);
                return (
                  <button key={i} type="button" className="rr-tool" onClick={() => setHave((s) => toggle(s, i))} aria-pressed={got}>
                    <span className="rr-box" data-on={got || undefined}>{got ? "✓" : ""}</span>
                    <span className={got ? "rr-struck" : undefined}>{t}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="rr-btn rr-btn-ink rr-ready"
              onClick={() => { setHave(new Set(tools.map((_, i) => i))); jump("method"); }}
            >
              I have everything →
            </button>
          </section>
        )}

        <div className="rr-row">
          <section ref={methodRef} className="rr-pnl rr-method" aria-label="Method">
            <div className="rr-hd">
              <span className="rr-cap">Method</span>
              <span className="rr-meta">Tap a step when it&rsquo;s done</span>
            </div>
            <ol className="rr-steps">
              {ritual.steps.map((step, i) => {
                const d = done.has(i);
                return (
                  <li key={i}>
                    <button type="button" className="rr-step" onClick={() => setDone((s) => toggle(s, i))} aria-pressed={d}>
                      <span className="rr-num" data-on={d || undefined} aria-hidden="true">{d ? "✓" : i + 1}</span>
                      <span className={d ? "rr-struck" : undefined}>{step}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
            {ritual.bestTiming && (
              <p className="rr-timing"><span className="rr-cap">Best timing</span> {ritual.bestTiming}</p>
            )}
          </section>

          <section ref={finishRef} className="rr-pnl rr-finish" aria-label="Finish">
            <div className="rr-hd">
              <span className="rr-cap">Finish</span>
              <span className="rr-meta">{doneToday ? "Done today" : ""}</span>
            </div>
            {ritual.affirmation && (
              <div className="rr-carry">
                <p className="rr-script">carry this</p>
                <p className="rr-aff">&ldquo;{ritual.affirmation}&rdquo;</p>
              </div>
            )}
            {ritual.afterInstructions && <p className="rr-after">{ritual.afterInstructions}</p>}
            {onDone && (
              <button type="button" className={`rr-btn ${doneToday ? "rr-btn-ghost" : "rr-btn-fin"}`} onClick={onDone}>
                {doneToday ? "✓ Done today · log another" : "I’m done ✓"}
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
