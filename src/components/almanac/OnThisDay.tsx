"use client";

/** The Almanac's "On this day": past events down a timeline, each with a planet and where it was. */
import { useEffect, useRef, useState } from "react";
import type { OnThisDayEvent } from "@/lib/onThisDay";
import { readSky, sunSigns } from "@/lib/onThisDaySky";
import { PLANETS, Picture, SignPicture } from "./almanacParts";
import PaintedMoon from "./PaintedMoon";
import "./onThisDay.css";

const yearLabel = (y: number) => (y < 0 ? `${-y} BC` : y < 1000 ? `AD ${y}` : String(y));

export default function OnThisDay({ date }: { date: Date }) {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [events, setEvents] = useState<OnThisDayEvent[] | null>(null);

  // The list covers the whole year, so it loads only as the panel comes close.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setNear(true); }, { rootMargin: "900px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    import("@/lib/onThisDay")
      .then((m) => { if (!cancelled) setEvents([...m.getOnThisDay(date)].sort((a, b) => a.year - b.year)); })
      .catch(() => { if (!cancelled) setEvents([]); });
    return () => { cancelled = true; };
  }, [near, date]);

  const suns = events ? sunSigns(events) : [];
  return (
    <section ref={ref} data-panel="good" className="av-panel od" aria-labelledby="on-this-day-heading">
      <div className="od-head">
        <div>
          <h2 id="on-this-day-heading" className="av-title">On this day</h2>
          <p className="av-soft">
            {suns.length > 1
              ? `The Sun was in ${suns[0]} or ${suns[1]} for these.`
              : suns.length === 1 ? `The Sun was in ${suns[0]} for all of these.`
              : events ? "These couldn't load just now. Open the Almanac again to try once more." : "Loading…"}
          </p>
        </div>
        {suns[0] && <SignPicture sign={suns[0]} size={84} />}
      </div>
      {events === null ? <div className="od-wait" /> : (
        <ol className="od-line">
          {events.map((e) => {
            const sky = readSky(e.astroNote);
            return (
              <li key={`${e.year}-${e.event}`}>
                <span className="od-bead" data-planet={sky.planet}>
                  {sky.planet === "Moon" ? <PaintedMoon illum={100} waning={false} size={40} /> : sky.planet ? <Picture src={PLANETS[sky.planet]} size={40} /> : null}
                </span>
                <div>
                  <span className="av-name od-year">{yearLabel(e.year)}</span>
                  <p className="av-body">{e.event}</p>
                  <p className="av-soft">{suns.length > 1 ? `The Sun was in ${sky.sun}. ` : ""}{sky.line}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
