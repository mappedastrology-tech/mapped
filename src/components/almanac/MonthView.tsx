"use client";

/**
 * The Almanac's Month: a painted calendar (chosen, Dec 26 2026). Every
 * night has its real Moon, a tap says what that night is like, and choosing a
 * topic tints each day by how the sky reads for it.
 */
import { useMemo, useState } from "react";
import { moonQuartersInMonth, type MonthData } from "@/lib/almanacData";
import PaintedMoon from "./PaintedMoon";
import { Moments, Panel, Stars, moonOnDay } from "./almanacParts";

const PHASE = ["New Moon", "First quarter", "Full Moon", "Last quarter"];
const tidy = (range: string) => range.replace(/\s*–\s*/, " to ");

interface Props {
  month: MonthData;
  now: Date;
  /** Topics the person follows, and the one the calendar is read for. */
  topics: { id: string; name: string }[];
  topic: string | null;
  onTopic: (id: string | null) => void;
  onMove: (by: number) => void;
}

export default function MonthView({ month, now, topics, topic, onTopic, onMove }: Props) {
  const cells = month.weeks.flat();
  const days = cells.filter((c) => c.isCurrentMonth);
  const key = `${month.year}-${month.month}`;
  const [picked, setPicked] = useState<{ key: string; day: number } | null>(null);
  const chosen = (picked?.key === key && days[picked.day - 1]) || days.find((c) => c.isToday) || days[0];
  const phases = useMemo(() => new Map(moonQuartersInMonth(month.year, month.month).map((q) => [q.day.getDate(), PHASE[q.quarter]])), [month.year, month.month]);

  const name = month.monthLabel.split(" ")[0];
  const topicName = topics.find((t) => t.id === topic)?.name;
  const lit = (c: (typeof days)[number]) => phases.get(c.dayNum) ?? `${c.waning ? "Waning" : "Growing"}, ${c.illumination}% lit`;
  const longDay = (d: Date) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const happening = month.events.filter((e) => e.date.getDate() === chosen.dayNum && !/^(Full|New) Moon$/.test(e.name));
  const best = days.find((c) => month.overview.bestWindow.split(" ")[1]?.split("–")[0] === String(c.dayNum)) ?? days[0];

  return (
    <div className="av av-month">
      <Panel tone="hero" area="hero">
        <Stars />
        <h2 className="av-title">{month.overview.title}</h2>
        <p className="av-body av-soft">{month.overview.body}</p>
        <dl className="av-facts">
          <div><PaintedMoon illum={100} waning={false} size={48} /><dt>Full Moon</dt><dd className="av-name">{month.overview.fullMoon}</dd></div>
          <div><PaintedMoon illum={0} waning={false} size={48} /><dt>New Moon</dt><dd className="av-name">{month.overview.newMoon}</dd></div>
          <div><PaintedMoon illum={best.illumination} waning={best.waning} size={48} /><dt>{topicName ? `Best for ${topicName}` : "Best window"}</dt><dd className="av-name">{tidy(month.overview.bestWindow)}</dd></div>
        </dl>
      </Panel>

      <Panel tone="foryou" area="cal" className="av-calendar" label="Lunar calendar">
        <div className="av-turn">
          <button type="button" aria-label="Previous month" onClick={() => onMove(-1)}>‹</button>
          <h2 className="av-name" aria-live="polite">{month.monthLabel}</h2>
          <button type="button" aria-label="Next month" onClick={() => onMove(1)}>›</button>
        </div>
        {topics.length > 0 && (
          <div className="av-chips" role="group" aria-label="Read the month for a topic">
            {[{ id: null, name: "Phases" }, ...topics].map((t) => (
              <button key={t.id ?? "phases"} type="button" aria-pressed={topic === t.id} onClick={() => onTopic(t.id)}>{t.name}</button>
            ))}
          </div>
        )}
        <div className="av-grid" aria-hidden="true">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="av-dow">{d}</span>)}
        </div>
        <div className="av-grid" role="group" aria-label={`Days of ${month.monthLabel}`}>
          {cells.map((c, i) => !c.isCurrentMonth ? <span key={i} /> : (
            <button key={i} type="button" className="av-day" aria-pressed={c === chosen} aria-current={c.isToday ? "date" : undefined}
              data-phase={!topic && c.isKeyPhase ? "" : undefined} data-level={topic ? c.colorLevel : undefined}
              onClick={() => setPicked({ key, day: c.dayNum })}
              aria-label={`${longDay(c.date)}, ${lit(c)}${c.hasEvent ? ", something to mark" : ""}${topicName ? `, ${c.score.toFixed(1)} out of 10 for ${topicName}` : ""}`}>
              <PaintedMoon illum={c.illumination} waning={c.waning} size={33} />
              <span className="av-num">{c.dayNum}</span>
              {c.hasEvent && <i className="av-dot" />}
            </button>
          ))}
        </div>
        {topicName && (
          <div className="av-key">
            <p><span>Quiet</span>{[0, 1, 2, 3, 4].map((n) => <i key={n} data-level={n} />)}<span>Favorable</span></p>
            {/* A month whose best day is still a low one shouldn't give a reason that argues against it. */}
            {month.peakDay.dateStr && (month.peakDay.score >= 5
              ? <p className="av-soft">Most favorable for {topicName}: <b>{month.peakDay.dateStr}</b>, {month.peakDay.score.toFixed(1)} out of 10. {month.peakDay.reason}.</p>
              : <p className="av-soft">A quiet stretch for {topicName}. The best of it is <b>{month.peakDay.dateStr}</b>, {month.peakDay.score.toFixed(1)} out of 10.</p>)}
          </div>
        )}
      </Panel>

      <Panel tone="week" area="day" className="av-chosen">
        <PaintedMoon illum={chosen.illumination} waning={chosen.waning} size={72} />
        <div aria-live="polite">
          <p className="av-kicker">{longDay(chosen.date)}{chosen.isToday ? ", today" : ""}</p>
          <h2 className="av-name">{lit(chosen)}</h2>
          <p className="av-soft">{(({ sign, line }) => `Moon in ${sign}. ${line}`)(moonOnDay(chosen.date, now))}</p>
          {happening.map((e) => <p key={e.name} className="av-soft"><b>{e.name}.</b> {e.detail}</p>)}
          {topicName && <p className="av-soft"><b>{chosen.score.toFixed(1)} out of 10</b> for {topicName}.</p>}
        </div>
      </Panel>

      {month.moments.length > 0 && (
        <Panel tone="good" area="mark">
          <h2 className="av-title">{name}&rsquo;s moments</h2>
          <Moments list={month.moments} />
        </Panel>
      )}
    </div>
  );
}
