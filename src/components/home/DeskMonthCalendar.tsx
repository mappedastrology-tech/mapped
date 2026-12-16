"use client";

/**
 * DeskMonthCalendar — a month calendar for laptop Today, under the quote
 * (Taylor asked for "a calendar for dates here", Dec 16 2026). It marks the
 * moon dates, solstices and equinoxes, and festivals from the app's own
 * celestial calendar, with the month's list underneath. Arrows step through
 * months. Laptop only; the phone never renders it.
 */

import { useMemo, useState } from "react";
import { getCelestialEvents, type CelestialEvent } from "@/lib/celestialCalendar";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

/** "Full Cold Moon (Esbat)" reads as "Full Cold Moon". */
const cleanName = (name: string) => name.replace(/ \(Esbat\)$/, "");

function markOf(e: CelestialEvent): "full" | "new" | "sun" | "fest" {
  if (e.category === "moon") return e.name.startsWith("New") ? "new" : "full";
  if (e.category === "solar" || e.category === "season") return "sun";
  return "fest";
}

export default function DeskMonthCalendar({ today, className = "" }: { today: Date; className?: string }) {
  const [offset, setOffset] = useState(0);
  const view = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const year = view.getFullYear();
  const month = view.getMonth();

  const events = useMemo(
    () =>
      getCelestialEvents(year)
        .filter((e) => e.date.getFullYear() === year && e.date.getMonth() === month)
        .sort((a, b) => a.date.getTime() - b.date.getTime()),
    [year, month],
  );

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

  return (
    <section aria-label={`Calendar for ${monthName}`} className={`desk-cal rounded-3xl px-8 py-7 ${className}`}>
      <div className="flex items-center justify-between mb-5">
        <div>
          <p className="desk-cal-eyebrow">The sky this month</p>
          <h2 className="desk-cal-title">{monthName}</h2>
        </div>
        <div className="flex gap-2">
          <button type="button" className="desk-cal-arrow" aria-label="Previous month" onClick={() => setOffset((o) => o - 1)}>&larr;</button>
          <button type="button" className="desk-cal-arrow" aria-label="Next month" onClick={() => setOffset((o) => o + 1)}>&rarr;</button>
        </div>
      </div>

      <div className="grid grid-cols-[1.15fr_1fr] gap-8 items-start">
        <div>
          <div className="grid grid-cols-7 gap-1 mb-1">
            {WEEKDAYS.map((w, i) => <p key={i} className="desk-cal-weekday">{w}</p>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              if (d === null) return <div key={i} />;
              const dayEvents = byDay.get(d) ?? [];
              const isToday = isThisMonth && d === today.getDate();
              return (
                <div
                  key={i}
                  className={`desk-cal-day${isToday ? " is-today" : ""}${dayEvents.length ? " has-event" : ""}`}
                  title={dayEvents.map((e) => cleanName(e.name)).join(", ") || undefined}
                >
                  <span>{d}</span>
                  {dayEvents.length > 0 && (
                    <span className="desk-cal-marks" aria-hidden="true">
                      {[...new Set(dayEvents.map(markOf))].slice(0, 3).map((m) => <i key={m} className={`desk-cal-mark m-${m}`} />)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <ul className="desk-cal-list">
          {events.length === 0 && <li className="desk-cal-empty">Nothing marked this month.</li>}
          {events.slice(0, 9).map((e) => (
            <li key={e.id}>
              <i className={`desk-cal-mark m-${markOf(e)}`} aria-hidden="true" />
              <span className="desk-cal-date">{e.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
              <span className="desk-cal-name">{cleanName(e.name)}</span>
            </li>
          ))}
          {events.length > 9 && <li className="desk-cal-empty">and {events.length - 9} more</li>}
        </ul>
      </div>
    </section>
  );
}
