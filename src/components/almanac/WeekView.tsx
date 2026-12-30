"use client";

/**
 * The Almanac's Week: the Moon first (chosen, Dec 26 2026). A big painted
 * Moon for the night you tap, the seven nights under it, then what the week is
 * good for, its best and quietest days, and what to mark.
 */
import { useState } from "react";
import type { WeekData } from "@/lib/almanacData";
import PaintedMoon from "./PaintedMoon";
import { Moments, Panel, SignPicture, Stars, moonOnDay } from "./almanacParts";

export default function WeekView({ week, now }: { week: WeekData; now: Date }) {
  const today = Math.max(0, week.days.findIndex((d) => d.isToday));
  const [picked, setPicked] = useState<number | null>(null);
  const at = picked ?? today;
  const day = week.days[at];
  const moon = moonOnDay(day.date, now);
  const weekday = day.date.toLocaleDateString("en-US", { weekday: "long" });
  const nightOf = (d: Date) => week.days.find((x) => x.date.toDateString() === d.toDateString()) ?? day;
  const best = nightOf(week.brightest.date), quiet = nightOf(week.gentle.date);

  return (
    <div className="av av-week">
      <Panel tone="hero" area="hero" label="The Moon this week">
        <Stars />
        <div className="av-lead" aria-live="polite">
          <PaintedMoon illum={day.illumination} waning={day.waning} size={112} className="av-glow" />
          <div>
            <p className="av-kicker">{day.isToday ? `Today, ${weekday}` : `${weekday}, ${day.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}</p>
            <h2 className="av-name av-big">Moon in {moon.sign}</h2>
            <p className="av-soft">{moon.line}</p>
          </div>
        </div>
        <div className="av-nights" role="group" aria-label={`The Moon's week: ${week.reading.eyebrow}`}>
          {week.days.map((d, i) => {
            const sign = moonOnDay(d.date, now).sign;
            return (
              <button key={i} type="button" aria-pressed={i === at} aria-current={d.isToday ? "date" : undefined} onClick={() => setPicked(i)}
                aria-label={`${d.date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}, Moon in ${sign}, ${d.phaseName}, ${d.illumination}% lit`}>
                <span className="av-dow">{d.date.toLocaleDateString("en-US", { weekday: "short" })}</span>
                <PaintedMoon illum={d.illumination} waning={d.waning} size={34} />
                <span className="av-num">{d.dayNum}</span>
                <SignPicture sign={sign} size={30} />
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel tone="foryou" area="read">
        <p className="av-kicker">{week.reading.eyebrow}</p>
        <h2 className="av-title">{week.reading.title}</h2>
        <p className="av-body">{week.reading.body}</p>
      </Panel>

      <div className="av-pair" data-area="pair">
        <Panel tone="good">
          <PaintedMoon illum={best.illumination} waning={best.waning} size={54} />
          <h2 className="av-kicker">Brightest day</h2>
          <p className="av-name">{week.brightest.label}</p>
          <p className="av-soft">{week.brightest.note}</p>
        </Panel>
        <Panel tone="hold">
          <PaintedMoon illum={quiet.illumination} waning={quiet.waning} size={54} />
          <h2 className="av-kicker">Go gently</h2>
          <p className="av-name">{week.gentle.label.replace(" – ", " and ")}</p>
          <p className="av-soft">{week.gentle.note}</p>
        </Panel>
      </div>

      {week.moments.length > 0 && (
        <Panel tone="yourday" area="mark">
          <h2 className="av-title">Mark your week</h2>
          <Moments list={week.moments} moonOn={(m) => week.days.find((d) => m.date.endsWith(` ${d.dayNum}`))} />
        </Panel>
      )}
    </div>
  );
}
