"use client";
/**
 * A reminder to pull your cards, every day or once a week, at the hour you
 * pick. Off unless the person turns it on here. It is kept with the other
 * notification settings (profiles.notification_preferences) and sent by the
 * same notification sender, as a push to the devices that allow notifications.
 */
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getProfile, invalidateProfile } from "@/lib/profileCache";

type Every = "off" | "day" | "week";
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function hourLabel(h: number): string {
  const d = new Date(2000, 0, 1, h);
  return d.toLocaleTimeString("en-US", { hour: "numeric" });
}

export default function PullReminders({ userId, demo }: { userId: string | null; demo?: boolean }) {
  const [every, setEvery] = useState<Every>("off");
  const [weekday, setWeekday] = useState(0);
  const [hour, setHour] = useState(9);
  const [loaded, setLoaded] = useState(!!demo);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (demo || !userId) return;
    let live = true;
    void getProfile().then((p) => {
      if (!live) return;
      const prefs = (p?.notification_preferences ?? {}) as Record<string, unknown>;
      if (prefs.tarot_reminder === true) setEvery(prefs.tarot_reminder_every === "week" ? "week" : "day");
      if (typeof prefs.tarot_reminder_weekday === "number") setWeekday(prefs.tarot_reminder_weekday);
      if (typeof prefs.tarot_reminder_hour === "number") setHour(prefs.tarot_reminder_hour);
      setLoaded(true);
    }).catch(() => { if (live) setLoaded(true); });
    return () => { live = false; };
  }, [userId, demo]);

  const save = async (next: { every: Every; weekday: number; hour: number }) => {
    const was = { every, weekday, hour };
    setEvery(next.every); setWeekday(next.weekday); setHour(next.hour);
    if (demo) { setNote(next.every === "off" ? "Reminders are off." : "Saved."); return; }
    if (!userId) { setNote("Sign in to set a reminder."); return; }
    setNote("");
    try {
      const { data, error: readError } = await supabase.from("profiles").select("notification_preferences").eq("id", userId).single();
      if (readError) throw readError;
      const current = ((data?.notification_preferences as Record<string, unknown> | null) ?? {});
      const updated = {
        ...current,
        tarot_reminder: next.every !== "off",
        tarot_reminder_every: next.every === "week" ? "week" : "day",
        tarot_reminder_weekday: next.weekday,
        tarot_reminder_hour: next.hour,
      };
      const { error } = await supabase.from("profiles").update({ notification_preferences: updated }).eq("id", userId);
      if (error) throw error;
      invalidateProfile();
      setNote(next.every === "off" ? "Reminders are off." : "Saved. Make sure notifications are on for Mapped in Account.");
    } catch {
      // The reminder is still what it was, so show that.
      setEvery(was.every); setWeekday(was.weekday); setHour(was.hour);
      setNote("Couldn't save that. Check your connection and try again.");
    }
  };

  return (
    <div className="rj-panel">
      <p className="rj-caps">Pull reminders</p>
      <p style={{ fontSize: 14, lineHeight: 1.5, margin: "6px 0 10px" }}>Get a nudge to pull your cards, every day or once a week.</p>
      <div className="rj-row" style={{ marginBottom: 8 }} role="group" aria-label="How often">
        {([["off", "Off"], ["day", "Every day"], ["week", "Once a week"]] as [Every, string][]).map(([k, l]) => (
          <button key={k} type="button" className="rj-chip" aria-pressed={every === k} disabled={!loaded}
            onClick={() => save({ every: k, weekday, hour })}>{l}</button>
        ))}
      </div>
      {every !== "off" && (
        <div className="rj-row">
          {every === "week" && (
            <select className="rj-input" style={{ width: "auto" }} aria-label="Day of the week" value={weekday}
              onChange={(e) => save({ every, weekday: Number(e.target.value), hour })}>
              {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
            </select>
          )}
          <select className="rj-input" style={{ width: "auto" }} aria-label="Time" value={hour}
            onChange={(e) => save({ every, weekday, hour: Number(e.target.value) })}>
            {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
          </select>
        </div>
      )}
      {note && <p className="rj-meta" role="status" style={{ margin: "8px 0 0" }}>{note}</p>}
    </div>
  );
}
