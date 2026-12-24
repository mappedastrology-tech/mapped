"use client";

/**
 * Birth date, time and city for the free calculators. The date and time never
 * leave the browser; only the city's name is looked up (/api/geocode) and its
 * coordinates turned into a time zone (/api/timezone). `dateOnly` asks for the
 * birthday and nothing else (numerology).
 */
import { useState, type FormEvent } from "react";
import CitySearch, { type LocationResult } from "@/components/CitySearch";

export interface BirthDetails {
  birthDate: string;
  birthTime: string | null;
  /** null when the calculator only asks for a date */
  place: LocationResult | null;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "YYYY-MM-DD" for a real, past calendar date, or null. */
export function realDate(y: string, m: string, d: string, today = new Date()): string | null {
  const Y = Number(y), M = Number(m), D = Number(d);
  if (!/^\d{4}$/.test(y) || Y < 1900 || !M || !D) return null;
  const t = new Date(Date.UTC(Y, M - 1, D));
  if (t.getUTCMonth() !== M - 1 || t.getUTCDate() !== D || t.getTime() > today.getTime()) return null;
  return `${y}-${String(M).padStart(2, "0")}-${String(D).padStart(2, "0")}`;
}

/** What to say about a date we can't use. */
export function dateProblem(y: string, m: string, d: string, today = new Date()): string {
  if (!m || !d || y.length < 4) return "Please add the month, the day and all four digits of the year you were born.";
  const Y = Number(y), M = Number(m), D = Number(d);
  if (Y < 1900) return "Please check the year. This calculator works for birthdays from 1900 on.";
  const last = new Date(Date.UTC(Y, M, 0)).getUTCDate();
  if (D < 1 || D > last) return `Please check the day, because ${MONTHS[M - 1]} ${Y} has ${last} days.`;
  return Date.UTC(Y, M - 1, D) > today.getTime() ? "Please check your birth date, because that day hasn’t happened yet." : "Please check your birth date.";
}

/** 12-hour clock to "HH:MM", or null. */
export function clock24(h: string, min: string, ap: string): string | null {
  const H = Number(h), N = Number(min);
  if (h === "" || min === "" || !(H >= 1 && H <= 12) || !(N >= 0 && N <= 59)) return null;
  return `${String((H % 12) + (ap === "PM" ? 12 : 0)).padStart(2, "0")}:${String(N).padStart(2, "0")}`;
}

export default function BirthForm({ button, busy, dateOnly = false, onSubmit }: { button: string; busy: boolean; dateOnly?: boolean; onSubmit: (b: BirthDetails) => void }) {
  const [m, setM] = useState(""); const [d, setD] = useState(""); const [y, setY] = useState("");
  const [h, setH] = useState(""); const [min, setMin] = useState(""); const [ap, setAp] = useState("AM");
  const [unknown, setUnknown] = useState(false);
  const [cityText, setCityText] = useState("");
  const [place, setPlace] = useState<LocationResult | null>(null);
  const [error, setError] = useState<{ id: string; msg: string } | null>(null);

  function fail(id: string, msg: string) {
    setError({ id, msg });
    requestAnimationFrame(() => document.querySelector<HTMLElement>(id === "calc-city" ? "#calc-city input" : `#${id}`)?.focus());
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const birthDate = realDate(y, m, d);
    if (!birthDate) return fail(!m ? "calc-month" : !d || (y.length === 4 && dateProblem(y, m, d).includes("the day,")) ? "calc-day" : "calc-year", dateProblem(y, m, d));
    if (dateOnly) { setError(null); return onSubmit({ birthDate, birthTime: null, place: null }); }
    const birthTime = unknown ? null : clock24(h, min, ap);
    if (!unknown && !birthTime) return fail("calc-hour", "Please add your birth time, or tick the box if you don’t know it.");
    if (!place) return fail("calc-city", "Please pick your birth city from the list that opens as you type.");
    setError(null);
    onSubmit({ birthDate, birthTime, place });
  }

  return (
    <form className="calc-form" onSubmit={submit} noValidate>
      <fieldset>
        <legend>When were you born?</legend>
        <div className="calc-row date">
          <select id="calc-month" aria-label="Month" value={m} onChange={(e) => setM(e.target.value)}>
            <option value="">Month</option>
            {MONTHS.map((x, i) => <option key={x} value={i + 1}>{x}</option>)}
          </select>
          <input id="calc-day" inputMode="numeric" aria-label="Day" placeholder="Day" maxLength={2} value={d} onChange={(e) => setD(e.target.value.replace(/\D/g, ""))} />
          <input id="calc-year" inputMode="numeric" aria-label="Year" placeholder="Year" maxLength={4} value={y} onChange={(e) => setY(e.target.value.replace(/\D/g, ""))} />
        </div>
      </fieldset>
      {!dateOnly && (<>
      <fieldset>
        <legend>What time?</legend>
        {!unknown && (
          <div className="calc-row time">
            <input id="calc-hour" inputMode="numeric" aria-label="Hour" placeholder="Hour" maxLength={2} value={h} onChange={(e) => setH(e.target.value.replace(/\D/g, ""))} />
            <input inputMode="numeric" aria-label="Minute" placeholder="Minute" maxLength={2} value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} />
            <select aria-label="AM or PM" value={ap} onChange={(e) => setAp(e.target.value)}><option>AM</option><option>PM</option></select>
          </div>
        )}
        <label className="calc-check"><input type="checkbox" checked={unknown} onChange={(e) => setUnknown(e.target.checked)} /> I don’t know my birth time</label>
      </fieldset>
      <fieldset>
        <legend>Which city?</legend>
        <div className="calc-city" id="calc-city">
          <CitySearch value={cityText} onChange={(v) => { setCityText(v); setPlace((p) => (p && p.display_name === v ? p : null)); }} onSelect={setPlace} />
        </div>
      </fieldset>
      </>)}
      {error && <p className="calc-error" role="alert">{error.msg}</p>}
      <button className="btn" type="submit" disabled={busy}>{busy ? "Working it out" : button}</button>
      <p className="calc-private">{dateOnly
        ? "Your birthday stays on your device, and nothing is saved."
        : "Your birthday and birth time stay on your device. We look up the city only to find its time zone, and nothing is saved."}</p>
    </form>
  );
}
