"use client";

/**
 * The reading on a connection's Compat / Synastry tab, for partners, family
 * and friends alike.
 *
 * Every section has its own panel color (.cr-* in globals.css), and a link is
 * explained in one section only. The astrology behind a line sits under it,
 * closed, so the meaning can be read without knowing any.
 */

import { useState, type ReactNode } from "react";
import InfoTip from "@/components/InfoTip";
import { toPlatonic } from "@/lib/astro/platonicText";
import { lightMeaning, linkAstrology, linkMeaning, linkName, linkTopic, pairKey } from "@/lib/astro/connectionCopy";
import { isEasy, type ConnectionReading, type ReadingLink, type ReadingTheme, type Relationship } from "@/lib/astro/connectionReading";

const FIRST_LINKS = 12;
const FIRST_DEEPER = 3;

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function themeStrength(score: number): { label: string; desc: string } {
  if (score >= 80) return { label: "Defining", desc: "This is a core theme. You'll notice it in most of your time together." };
  if (score >= 65) return { label: "Strong", desc: "This theme shapes a lot of what happens between you." };
  if (score >= 50) return { label: "Present", desc: "You'll notice this theme in some situations more than others." };
  if (score >= 35) return { label: "Subtle", desc: "This theme is there, and it stays in the background most days." };
  return { label: "Background", desc: "This is a faint theme that you may hardly notice." };
}

const ringColor = (score: number) => (score >= 70 ? "var(--sage)" : score >= 50 ? "var(--brass)" : "var(--hold)");

function Ring({ score, size, width }: { score: number; size: string; width: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={`${size} -rotate-90`}>
      <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth={width} className="text-foreground/10" />
      <circle cx="50" cy="50" r="42" fill="none" stroke={ringColor(score)} strokeWidth={width} strokeLinecap="round"
        strokeDasharray={`${(score / 100) * 264} 264`} />
    </svg>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      className={`flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

function Panel({ tone, title, lead, tip, children }: {
  tone: string; title: string; lead?: string; tip?: ReactNode; children: ReactNode;
}) {
  return (
    <section className={`cr-panel ${tone} rounded-2xl px-5 py-5 mb-4`}>
      <div className="flex items-center gap-2">
        <h2 className="text-foreground text-lg" style={{ fontFamily: "var(--font-heading)" }}>{title}</h2>
        {tip}
      </div>
      {lead && <p className="text-secondary text-sm leading-relaxed mt-1">{lead}</p>}
      {children}
    </section>
  );
}

export default function ConnectionReadingView<L extends ReadingLink>({
  reading, name, relationship, counts, missingTime, onAddTime, children,
}: {
  reading: ConnectionReading<L>;
  /** First name. */
  name: string;
  relationship: Relationship;
  counts: { harmony: number; tension: number };
  missingTime: { you: boolean; them: boolean };
  onAddTime: () => void;
  /** Share and export buttons, shown under the score. */
  children?: ReactNode;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [allDeeper, setAllDeeper] = useState(false);
  const [allLinks, setAllLinks] = useState(false);
  const partner = relationship === "partner";
  const toggle = (id: string) => setOpen(open === id ? null : id);

  // Where a link has already been explained, so the full list can point there.
  const shownIn = new Map<string, string>();
  for (const t of reading.themes) if (t.link) shownIn.set(pairKey(t.link), "Your themes");
  for (const l of reading.strengths) shownIn.set(pairKey(l), "Strengths");
  for (const l of reading.growth) shownIn.set(pairKey(l), "Growth areas");
  for (const l of reading.deeper) shownIn.set(pairKey(l), "What you bring out in each other");

  const item = (link: L, id: string) => (
    <div key={id} className="cr-item pt-4 mt-4">
      <h3 className="text-foreground text-[15px] font-semibold leading-snug">{upper(linkTopic(link, partner))}</h3>
      <p className="text-foreground text-[15px] leading-relaxed mt-1">{linkMeaning(link, name, partner)}</p>
      <button
        onClick={() => toggle(id)}
        aria-expanded={open === id}
        className="flex items-center gap-2 text-muted text-xs text-left min-h-[44px]"
      >
        <span>{linkName(link, name)}</span>
        <Chevron open={open === id} />
      </button>
      {open === id && <p className="text-secondary text-sm leading-relaxed pb-1">{linkAstrology(link, name)}</p>}
    </div>
  );

  const themeText = (t: ReadingTheme): string => {
    if (!t.link) return partner ? t.summary : toPlatonic(t.summary);
    const light = (t.score ?? 50) < 50 && isEasy(t.link) ? lightMeaning(t.link) : null;
    return light ?? linkMeaning(t.link, name, partner);
  };

  const deeper = allDeeper ? reading.deeper : reading.deeper.slice(0, FIRST_DEEPER);
  const links = allLinks ? reading.all : reading.all.slice(0, FIRST_LINKS);

  return (
    <>
      {/* Score */}
      <div className="flex flex-col items-center mb-6">
        <div className="relative w-32 h-32 mb-3">
          <Ring score={reading.score} size="w-full h-full" width={4} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-foreground" style={{ fontFamily: "var(--font-heading)" }}>{reading.score}</span>
            <span className="text-muted text-[10px] uppercase tracking-wider">/ 100</span>
          </div>
        </div>
        <span className="text-sm font-medium" style={{ color: ringColor(reading.score) }}>{reading.label}</span>
        <p className="mt-2 text-xs text-muted text-center">
          {counts.harmony} easy {counts.harmony === 1 ? "link" : "links"} &middot; {counts.tension} tense {counts.tension === 1 ? "link" : "links"}
        </p>
      </div>

      {children}

      <Panel tone="cr-glance" title="At a glance">
        {reading.overview.map((line, i) => (
          <p key={i} className="text-foreground text-[15px] leading-relaxed mt-2">{line}</p>
        ))}
        {missingTime.them && (
          <p className="text-secondary text-sm leading-relaxed mt-3">
            {name}&rsquo;s birth time isn&rsquo;t saved, so {name}&rsquo;s Moon and Rising sign are left out of this reading.{" "}
            <button onClick={onAddTime} className="underline underline-offset-2">Add the time</button>
          </p>
        )}
        {missingTime.you && (
          <p className="text-secondary text-sm leading-relaxed mt-3">
            Your birth time isn&rsquo;t saved, so your Moon and Rising sign are left out of this reading.
          </p>
        )}
      </Panel>

      {reading.strengths.length > 0 && (
        <Panel tone="cr-easy" title="Strengths" lead="These are the places where you help each other without trying hard.">
          {reading.strengths.map((l, i) => item(l, `s${i}`))}
        </Panel>
      )}

      {reading.growth.length > 0 && (
        <Panel tone="cr-work" title="Growth areas" lead="These are the places where you're built differently, with something to try for each one.">
          {reading.growth.map((l, i) => item(l, `g${i}`))}
        </Panel>
      )}

      {reading.themes.length > 0 && (
        <Panel tone="cr-themes" title={partner ? "Your themes" : "Themes"}
          tip={<InfoTip term="Theme scores" explanation="Each theme is scored from 0 to 100. The score goes up when the planets behind it line up more exactly, and when more than one link points to the same theme." />}>
          {reading.themes.map((t, i) => {
            const score = t.score ?? 50;
            const s = themeStrength(score);
            return (
              <div key={i} className="cr-item flex items-start gap-4 pt-4 mt-4">
                <div className="relative w-14 h-14 flex-shrink-0">
                  <Ring score={score} size="w-full h-full" width={5} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-base font-bold text-foreground" style={{ fontFamily: "var(--font-heading)" }}>{score}</span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-foreground text-[15px] font-semibold leading-snug">{partner ? t.title : toPlatonic(t.title)}</h3>
                    <span className="flex items-center text-muted text-xs">{s.label}<InfoTip term={s.label} explanation={s.desc} /></span>
                  </div>
                  <p className="text-foreground text-[15px] leading-relaxed mt-1">{themeText(t)}</p>
                </div>
              </div>
            );
          })}
        </Panel>
      )}

      {reading.deeper.length > 0 && (
        <Panel tone="cr-deeper" title="What you bring out in each other"
          lead="These links touch the points astrologers connect with personal growth, old hurts and turning points.">
          {deeper.map((l, i) => item(l, `d${i}`))}
          {reading.deeper.length > FIRST_DEEPER && (
            <button onClick={() => setAllDeeper(!allDeeper)} className="cr-more w-full rounded-xl text-foreground text-sm font-medium min-h-[44px] mt-2">
              {allDeeper ? "Show fewer" : `Show ${reading.deeper.length - FIRST_DEEPER} more`}
            </button>
          )}
        </Panel>
      )}

      {reading.all.length > 0 && (
        <Panel tone="cr-list" title={`All links (${reading.all.length})`}
          lead="Every link between your two charts is here, with the most exact ones first.">
          <div className="mt-3">
            {links.map((l, i) => {
              const id = `a${i}`;
              const where = shownIn.get(pairKey(l));
              const kind = l.aspect === "conjunction" ? "Close together" : isEasy(l) ? "Easy" : "Tense";
              const dot = l.aspect === "conjunction" ? "var(--brass)" : isEasy(l) ? "var(--sage)" : "var(--hold)";
              return (
                <div key={id} className="cr-item">
                  <button onClick={() => toggle(id)} aria-expanded={open === id} className="w-full flex items-center gap-3 py-3 text-left">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: dot }} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-foreground text-sm font-medium">{linkName(l, name)}</span>
                      <span className="block text-muted text-xs">{kind} &middot; {l.orb.toFixed(1)}&deg; from exact</span>
                    </span>
                    <span className="text-muted"><Chevron open={open === id} /></span>
                  </button>
                  {open === id && (
                    <div className="pb-4 text-sm leading-relaxed">
                      <p className="text-foreground">
                        {where ? `What this means for you is under “${where === "Your themes" && !partner ? "Themes" : where}” above.` : linkMeaning(l, name, partner)}
                      </p>
                      <p className="text-secondary mt-2">{linkAstrology(l, name)}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {reading.all.length > FIRST_LINKS && (
            <button onClick={() => setAllLinks(!allLinks)} className="cr-more w-full rounded-xl text-foreground text-sm font-medium min-h-[44px] mt-2">
              {allLinks ? "Show fewer" : `Show all ${reading.all.length}`}
            </button>
          )}
        </Panel>
      )}
    </>
  );
}
