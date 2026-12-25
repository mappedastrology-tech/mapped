"use client";

/**
 * The full reading for one placement, as separate panels under the pinned
 * chart. Planets come from the knowledge base (the same source and order the
 * old rows used); the smaller points bring their own text.
 */

import { useEffect, useState, type ReactNode } from "react";
import InfoTip from "@/components/InfoTip";
import { getGlossaryEntry } from "@/lib/glossary";
import { fetchPlacementKnowledge } from "@/lib/knowledge";
import { ORDINAL } from "@/lib/chartWheel/words";
import "@/components/humanDesign/humanDesign.css";

export type Tone = "paper" | "peach" | "plum" | "lilac" | "clay";

export function Panel({ tone, kicker, title, tip, children }: { tone: Tone; kicker?: ReactNode; title?: ReactNode; tip?: { term: string; explanation: string }; children?: ReactNode }) {
  return (
    <section className={`hd-${tone} hd-panel`}>
      {kicker && <p className="hd-label text-[13px] font-semibold mb-1">{kicker}</p>}
      {title && <h3 className="cs-title">{title}{tip && <span className="cs-tip"><InfoTip {...tip} /></span>}</h3>}
      {children}
    </section>
  );
}

/** Small heading and text, inside a panel. */
export function Part({ label, children }: { label?: ReactNode; children: ReactNode }) {
  if (!children) return null;
  return (
    <div className="mt-4 first:mt-0">
      {label && <h4 className="hd-label text-[14px] font-semibold mb-1">{label}</h4>}
      <p className="text-[15.5px] leading-[1.55]">{children}</p>
    </div>
  );
}

const DIGNITY: Record<string, string> = { domicile: "At home here", exalted: "At its best here", detriment: "Works harder here", fall: "Finds it hard here" };

type Knowledge = Awaited<ReturnType<typeof fetchPlacementKnowledge>>;

export function PlanetPanels({ name, sign, house, retrograde, children }: { name: string; sign: string; house: string | number | null; retrograde: boolean; children?: ReactNode }) {
  const key = [name, sign, house, retrograde].join("|");
  const [got, setGot] = useState<{ key: string; k: Knowledge | null } | null>(null);
  useEffect(() => {
    let gone = false;
    fetchPlacementKnowledge(name, sign, house, retrograde)
      .then((k) => { if (!gone) setGot({ key, k }); })
      .catch(() => { if (!gone) setGot({ key, k: null }); });
    return () => { gone = true; };
  }, [key, name, sign, house, retrograde]);

  if (got?.key !== key) {
    return (
      <>
        {children}
        <section className="hd-paper hd-panel" role="status" aria-label="Loading the reading">
          {["100%", "92%", "80%", "96%", "60%"].map((w) => <div key={w} className="h-3 rounded-full animate-pulse mb-3" style={{ width: w, background: "var(--hd-line)" }} />)}
        </section>
      </>
    );
  }
  const k = got.k, s = k?.planetInSign, at = k?.houseNumber;
  const where = [k?.planetInHouse?.summary, k?.signOnHouse?.approach].filter(Boolean).join(" ");
  const tip = (term: string) => { const g = getGlossaryEntry(term); return g ? { term: g.term, explanation: g.short } : undefined; };
  return (
    <>
      {s && (
        <Panel tone="paper" title="What it means for you">
          <Part>{s.summary}</Part>
          {k?.dignity && <Part label={DIGNITY[k.dignity.dignity_type] ?? k.dignity.dignity_type}>{k.dignity.what_it_means}</Part>}
        </Panel>
      )}
      {children}
      {s && (s.life_patterns || s.relationships) && (
        <Panel tone="peach" title="How it shows up">
          <Part label="In your life">{s.life_patterns}</Part>
          <Part label="In relationships">{s.relationships}</Part>
        </Panel>
      )}
      {at && where && <Panel tone="plum" kicker={`${ORDINAL[at]} house`} title="Where it shows up" tip={tip("House")}><Part>{where}</Part></Panel>}
      {k?.retrograde && (
        <Panel tone="lilac" title="Retrograde when you were born" tip={tip("Retrograde")}>
          <Part>{k.retrograde.summary}</Part>
          <Part label="How it shows up">{k.retrograde.life_patterns}</Part>
          <Part label="Working with it">{k.retrograde.growth}</Part>
        </Panel>
      )}
      {s && (s.challenges || s.growth) && (
        <Panel tone="clay" title="The hard part, and where you grow">
          <Part label="The hard part">{s.challenges}</Part>
          <Part label="Where you grow">{s.growth}</Part>
        </Panel>
      )}
      {k && k.lifeMarkers.length > 0 && (
        <Panel tone="paper" title="Special in your chart">
          {k.lifeMarkers.map((m, i) => <Part key={i} label={m.label}>{m.summary}</Part>)}
        </Panel>
      )}
      {!s && !where && (
        <Panel tone="paper"><Part>{k ? "There's no longer reading for this one yet." : "The longer reading didn't load. Check your connection and tap the planet again."}</Part></Panel>
      )}
    </>
  );
}
