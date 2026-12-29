/**
 * Pieces of the Journal, in the Almanac's look (asked for Dec 29 2026: match
 * everything else). Panels and their colors come from the Almanac.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import PaintedMoon from "@/components/almanac/PaintedMoon";
import { Panel, Stars } from "@/components/almanac/almanacParts";
import { getMoonPhase } from "@/lib/celestialCalendar";
import { PATTERNS_MIN_ENTRIES, type JournalPattern } from "@/lib/journalPatterns";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import "./journal.css";

const ART: Record<string, string> = {
  Sun: "/images/learn/almanac-sunday-sun.webp", Mars: "/planets/mars.webp", Mercury: "/planets/mercury.webp",
  Jupiter: "/planets/jupiter.webp", Venus: "/planets/venus.webp", Saturn: "/planets/saturn.webp",
};

/** The Moon as it was on a day, painted. */
export function MoonOn({ date, size, className }: { date: Date; size: number; className?: string }) {
  const moon = getMoonPhase(date);
  return <PaintedMoon illum={moon.illumination} waning={!moon.waxing} size={size} className={className} />;
}

export function PlanetArt({ planet, size }: { planet: string; size: number }) {
  if (planet === "Moon") return <PaintedMoon illum={100} waning={false} size={size} />;
  // eslint-disable-next-line @next/next/no-img-element
  return ART[planet] ? <img src={ART[planet]} alt="" width={size} height={size} className="av-pic" style={{ width: size, height: size }} /> : null;
}

export type JournalTab = "home" | "all" | "patterns";

/** The Journal's name and its pinned row, the same control as on the Almanac. */
export function JournalHeader({ tab, onTab, patterns }: { tab: JournalTab; onTab: (t: JournalTab) => void; patterns: boolean }) {
  const top = useHeaderHeight();
  const above = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    if (!above.current) return;
    const watch = new IntersectionObserver(([e]) => setPinned(!e.isIntersecting && e.boundingClientRect.top <= top + 1), { rootMargin: `-${Math.ceil(top) + 1}px 0px 0px 0px` });
    watch.observe(above.current);
    return () => watch.disconnect();
  }, [top]);
  const tabs: [JournalTab, string][] = [["home", "Today"], ["all", "Entries"], ...(patterns ? [["patterns", "Patterns"] as [JournalTab, string]] : [])];
  return (
    <>
      <header className="jr-head">
        <p className="jr-script">Your reflections</p>
        <h1 className="jr-title">Journal</h1>
      </header>
      <div ref={above} aria-hidden="true" className="h-px" />
      <nav aria-label="Journal" data-pinned={pinned || undefined} className="jr-pin" style={{ top }}>
        <div className="jr-tabs">
          {tabs.map(([key, label]) => (
            <button key={key} type="button" aria-current={tab === key ? "page" : undefined} onClick={() => onTab(key)}>{label}</button>
          ))}
        </div>
      </nav>
    </>
  );
}

/** One line of the journal: its day, what kind it is, and how it starts. */
export function EntryRow({ date, kind, color, title, excerpt, onOpen }: { date: Date; kind: string; color: string; title?: string; excerpt: string; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className="jr-row">
        <span className="jr-when">
          <span className="av-name">{date.getDate()}</span>
          <span className="av-soft">{date.toLocaleDateString("en-US", { month: "short" })}</span>
        </span>
        <span className="jr-what">
          <span className="jr-kind"><i style={{ background: color }} />{kind}</span>
          {title && <b className="av-name">{title}</b>}
          <span className="jr-excerpt">{excerpt || "(no words)"}</span>
        </span>
      </button>
    </li>
  );
}

function Bars({ p }: { p: JournalPattern }) {
  if (!p.bars) return null;
  const top = Math.max(1, ...p.bars.map((b) => b.n));
  const upright = p.kind === "day";
  return (
    <ul className={upright ? "jr-week" : "jr-bars"} aria-label={p.unit === "words" ? "Average words in an entry" : "Entries"}>
      {p.bars.map((b) => (
        <li key={b.name} data-on={b.on || undefined}>
          <span className="jr-bar-name" aria-hidden={upright || undefined}>{b.label}</span>
          {upright && <span className="sr-only">{b.name}</span>}
          <span className="jr-bar" aria-hidden="true"><i style={{ [upright ? "height" : "width"]: `${(b.n / top) * 100}%` }} /></span>
          <b>{b.n}{p.unit === "words" && <small> words</small>}</b>
        </li>
      ))}
    </ul>
  );
}

const TONE = { year: "hero", time: "good", day: "hold", moon: "week" } as const;

export function PatternsPage({ shown, hidden, written, onOpen, onHide, onShowHidden }: {
  shown: JournalPattern[]; hidden: number; written: number;
  onOpen: (entryId: string) => void; onHide: (id: string) => void; onShowHidden: () => void;
}) {
  if (written < PATTERNS_MIN_ENTRIES) {
    const left = PATTERNS_MIN_ENTRIES - written;
    return (
      <div className="av">
        <Panel tone="hero" className="jr-empty">
          <Stars />
          <MoonOn date={new Date()} size={104} className="av-glow" />
          <h2 className="av-name av-big">{left === 1 ? "One more entry" : `${left} more entries`}</h2>
          <p className="av-body av-soft">Your patterns show up once you&rsquo;ve written {PATTERNS_MIN_ENTRIES} times. You&rsquo;ll see when you like to write, which day is yours, and what the full moon does.</p>
          <ol className="jr-steps" aria-label={`${written} of ${PATTERNS_MIN_ENTRIES} written`}>
            {Array.from({ length: PATTERNS_MIN_ENTRIES }, (_, i) => <li key={i} data-on={i < written || undefined} />)}
          </ol>
        </Panel>
      </div>
    );
  }
  const art = (p: JournalPattern): ReactNode =>
    p.date ? <MoonOn date={p.date} size={84} className="av-glow" />
      : p.kind === "moon" ? <PaintedMoon illum={100} waning={false} size={72} />
        : p.planet ? <PlanetArt planet={p.planet} size={76} /> : null;
  return (
    <>
      <div className="av jr-patterns">
        {shown.map((p) => (
          <Panel key={p.id} tone={TONE[p.kind]} className={`jr-pattern jr-${p.kind}`}>
            {p.kind === "year" && <Stars />}
            <div className="jr-pattern-top">
              <div>
                <p className="av-kicker">{p.kicker}</p>
                <h2 className="av-name av-big">{p.title}</h2>
              </div>
              {art(p)}
            </div>
            <p className={p.kind === "year" ? "jr-quote" : "av-body"}>{p.text}</p>
            <Bars p={p} />
            <div className="jr-foot">
              {p.entryId ? <button type="button" className="jr-pill" onClick={() => onOpen(p.entryId!)}>Read that entry</button> : <span />}
              <button type="button" className="jr-quiet" aria-label={`Hide ${p.kicker.toLowerCase()}`} onClick={() => onHide(p.id)}>Hide</button>
            </div>
          </Panel>
        ))}
      </div>
      {hidden > 0 && (
        <p className="jr-hidden">
          {shown.length === 0 && "You’ve hidden everything here. "}
          <button type="button" onClick={onShowHidden}>{hidden === 1 ? "Show the one you hid" : `Show the ${hidden} you hid`}</button>
        </p>
      )}
    </>
  );
}
