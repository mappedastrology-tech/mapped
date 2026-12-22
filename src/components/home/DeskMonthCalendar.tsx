"use client";

/**
 * DeskMonthCalendar — a month calendar for laptop Today, under the quote
 * (Taylor asked for "a calendar for dates here", Dec 16 2026). It marks the
 * moon dates, solstices and equinoxes, and festivals from the app's own
 * celestial calendar; a marked day is colored, and clicking it opens a
 * window that says what happens that day, or, on Today, fills the side
 * column with it (DeskDayPanel). Arrows step through
 * months. (Taylor asked for the calendar alone, without a list.) Laptop only; the phone never renders it.
 */

import { useState } from "react";
import { getCelestialEvents, type CelestialEvent } from "@/lib/celestialCalendar";
import FolderPop from "./FolderPop";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

/** "Full Cold Moon (Esbat)" reads as "Full Cold Moon". */
const cleanName = (name: string) => name.replace(/ \(Esbat\)$/, "");

function markOf(e: CelestialEvent): "full" | "new" | "sun" | "fest" {
  if (e.category === "moon") return e.name.startsWith("New") ? "new" : "full";
  if (e.category === "solar" || e.category === "season") return "sun";
  return "fest";
}

export default function DeskMonthCalendar({
  today,
  className = "",
  selected = null,
  onSelectDay,
}: {
  today: Date;
  className?: string;
  /** The day showing in the side panel, outlined here. */
  selected?: Date | null;
  /** When given, a marked day opens in the side panel instead of a pop-up. */
  onSelectDay?: (date: Date, events: CelestialEvent[]) => void;
}) {
  const [offset, setOffset] = useState(0);
  const [openDay, setOpenDay] = useState<number | null>(null);
  const view = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const year = view.getFullYear();
  const month = view.getMonth();

  const events = getCelestialEvents(year)
    .filter((e) => e.date.getFullYear() === year && e.date.getMonth() === month)
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const byDay = new Map<number, CelestialEvent[]>();
  for (const e of events) {
    const d = e.date.getDate();
    byDay.set(d, [...(byDay.get(d) ?? []), e]);
  }

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const isThisMonth = year === today.getFullYear() && month === today.getMonth();
  const monthName = view.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const isSelected = (d: number) =>
    !!selected && selected.getFullYear() === year && selected.getMonth() === month && selected.getDate() === d;

  return (
    <section aria-label={`Calendar for ${monthName}`} className={`desk-cal rounded-3xl px-8 py-7 ${className}`}>
      <div className="flex items-center justify-between mb-5">
        <div>
          <p className="desk-cal-eyebrow">The sky this month</p>
          <h2 className="desk-cal-title">{monthName}</h2>
        </div>
        <div className="flex gap-2">
          <button type="button" className="desk-cal-arrow" aria-label="Previous month" onClick={() => { setOpenDay(null); setOffset((o) => o - 1); }}>&larr;</button>
          <button type="button" className="desk-cal-arrow" aria-label="Next month" onClick={() => { setOpenDay(null); setOffset((o) => o + 1); }}>&rarr;</button>
        </div>
      </div>

      <div>
        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((w, i) => <p key={i} className="desk-cal-weekday">{w}</p>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (d === null) return <div key={i} />;
            const dayEvents = byDay.get(d) ?? [];
            const isToday = isThisMonth && d === today.getDate();
            if (dayEvents.length === 0) {
              return (
                <div key={i} className={`desk-cal-day${isToday ? " is-today" : ""}`}>
                  <span>{d}</span>
                </div>
              );
            }
            const marks = [...new Set(dayEvents.map(markOf))];
            return (
              <button
                key={i}
                type="button"
                onClick={() => (onSelectDay ? onSelectDay(new Date(year, month, d), dayEvents) : setOpenDay(d))}
                aria-pressed={onSelectDay ? isSelected(d) : undefined}
                className={`desk-cal-day has-event tint-${marks[0]}${isToday ? " is-today" : ""}${isSelected(d) ? " is-selected" : ""}`}
                aria-label={`${view.toLocaleDateString("en-US", { month: "long" })} ${d}: ${dayEvents.map((e) => cleanName(e.name)).join(", ")}`}
              >
                <span>{d}</span>
                <span className="desk-cal-marks" aria-hidden="true">
                  {marks.slice(0, 3).map((m) => <i key={m} className={`desk-cal-mark m-${m}`} />)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {openDay !== null && (byDay.get(openDay)?.length ?? 0) > 0 && (
        <FolderPop
          title={new Date(year, month, openDay).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          eyebrow="In the sky"
          onClose={() => setOpenDay(null)}
        >
          <div className="px-4 pb-4 space-y-5">
            {byDay.get(openDay)!.map((e) => (
              <div key={e.id} className="space-y-1.5">
                <p className="flex items-center gap-2 text-[18px] font-semibold" style={{ color: "var(--foreground-on-card)" }}>
                  <i className={`desk-cal-mark m-${markOf(e)}`} aria-hidden="true" />
                  {cleanName(e.name)}
                </p>
                {e.description && <p className="text-[15.5px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{e.description}</p>}
                {e.ritualHint && (
                  <p className="text-[14.5px] italic leading-relaxed" style={{ color: "var(--foreground-on-card-muted)" }}>{e.ritualHint}</p>
                )}
              </div>
            ))}
          </div>
        </FolderPop>
      )}
    </section>
  );
}
