"use client";

/**
 * A small calendar of the current month with the active days filled in.
 *
 * The neutral replacement for streak counters (see lib/activityHistory): it
 * shows the days someone showed up, and a quiet day is just an empty dot, not
 * a broken chain. Used by Learn, Rituals and the Journal so they read the same.
 */

import { monthCells } from "@/lib/activityHistory";

export default function ActivityCalendar({
  active,
  now,
  color = "var(--brass)",
  dot = 7,
  gap = 4,
  label,
}: {
  active: ReadonlySet<string>;
  now?: Date;
  /** Fill for active days. */
  color?: string;
  /** Dot diameter in px. */
  dot?: number;
  gap?: number;
  /** Accessible summary, e.g. "4 days this month". */
  label: string;
}) {
  const cells = monthCells(active, now ?? new Date());
  return (
    <div
      role="img"
      aria-label={label}
      style={{ display: "grid", gridTemplateColumns: `repeat(7, ${dot}px)`, gap, justifyContent: "start" }}
    >
      {cells.map((c, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{
            width: dot, height: dot, borderRadius: "50%",
            background: c.day == null ? "transparent" : c.active ? color : `color-mix(in srgb, ${color} 18%, transparent)`,
            opacity: c.isFuture ? 0.45 : 1,
            boxShadow: c.isToday ? `0 0 0 1.5px color-mix(in srgb, ${color} 70%, transparent)` : undefined,
          }}
        />
      ))}
    </div>
  );
}
