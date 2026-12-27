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
import { DIGNITY_MEANS, DIGNITY_NAME, ORDINAL } from "@/lib/chartWheel/words";
import { Art, FoldText, HouseRing, Tiles } from "./ReadingTiles";
import "@/components/humanDesign/humanDesign.css";

export type Tone = "paper" | "peach" | "plum" | "lilac" | "clay";

export function Panel({ tone, art, kicker, title, tip, children }: { tone: Tone; /** A picture beside the title. */ art?: ReactNode; kicker?: ReactNode; title?: ReactNode; tip?: { term: string; explanation: string }; children?: ReactNode }) {
  const head = (
    <>
      {kicker && <p className="hd-label text-[13px] font-semibold mb-1">{kicker}</p>}
      {title && <h3 className="cs-title">{title}{tip && <span className="cs-tip"><InfoTip {...tip} /></span>}</h3>}
    </>
  );
  return (
    <section className={`hd-${tone} hd-panel`}>
      {art ? <div className="cs-arted">{art}<div>{head}</div></div> : head}
      {children}
    </section>
  );
}

/** Small heading and text, inside a panel. With `fold`, a long text shows its main point first and names itself for the button that opens the rest. */
export function Part({ label, fold, children }: { label?: ReactNode; fold?: string; children: ReactNode }) {
  if (!children) return null;
  return (
    <div className="mt-4 first:mt-0">
      {label && <h4 className="hd-label text-[14px] font-semibold mb-1">{label}</h4>}
      {fold && typeof children === "string" ? <FoldText text={children} about={fold} /> : <p className="text-[15.5px] leading-[1.55]">{children}</p>}
    </div>
  );
}

const dignityLabel = (type: string) => (DIGNITY_NAME[type] ? `${DIGNITY_NAME[type]}: ${DIGNITY_MEANS[type]}` : type);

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
          {k?.dignity && <Part label={dignityLabel(k.dignity.dignity_type)} fold={dignityLabel(k.dignity.dignity_type)}>{k.dignity.what_it_means}</Part>}
        </Panel>
      )}
      {s && <Tiles items={[
        { tone: "peach", art: <Art name="career" />, title: "In your life", text: s.life_patterns },
        { tone: "peach", art: <Art name="heart" />, title: "In love", text: s.relationships },
      ]} />}
      {s && <Tiles items={[
        { tone: "clay", art: <Art name="rock" />, title: "The hard part", text: s.challenges },
        { tone: "lilac", art: <Art name="growth" />, title: "Where you grow", text: s.growth },
      ]} />}
      {at && where && <Panel tone="plum" art={<HouseRing lit={[at]} />} kicker={`${ORDINAL[at]} house`} title="Where it shows up" tip={tip("House")}><Part>{where}</Part></Panel>}
      {k?.retrograde && (
        <Panel tone="paper" art={<Art name="spirit" />} title="Retrograde when you were born" tip={tip("Retrograde")}>
          <Part>{k.retrograde.summary}</Part>
          <Part label="How it shows up" fold="Retrograde, how it shows up">{k.retrograde.life_patterns}</Part>
          <Part label="Working with it" fold="Retrograde, working with it">{k.retrograde.growth}</Part>
        </Panel>
      )}
      {children}
      {k && k.lifeMarkers.length > 0 && (
        <Panel tone="paper" title="Special in your chart">
          {k.lifeMarkers.map((m, i) => <Part key={i} label={m.label}>{m.summary}</Part>)}
        </Panel>
      )}
      {!k && (
        <Panel tone="paper"><Part>{"The longer reading didn't load. Check your connection and tap the planet again."}</Part></Panel>
      )}
    </>
  );
}
