"use client";
/**
 * Your readings: the calendar and the Readings list, with search, tags and
 * mood, a reading's own page (name, question, note, tags, export, delete),
 * patterns over any dates, logging a reading done with a physical deck,
 * pull reminders, and what each special pull is for.
 *
 * Phone shows the calendar and the list one at a time with a switch. Desktop
 * shows them side by side, with no switch.
 */
import { offerSupport } from "@/lib/supportCheck";
import { useEffect, useMemo, useState } from "react";
import {
  byDay, cardImage, dayCover, displayName, filterReadings, kindOf, localDayKey, tagsByUse, patterns,
  deckChoices, defaultName, newReadingId, isClassicDeck, deckLabel, cardMeaning, MOODS, SUIT_MEANING, NUMBER_MEANING, suitKey,
  type JournalReading, type Mood, type JournalCard,
} from "@/lib/tarotJournal";
import {
  specialDaysForMonth, PULL_INFO, PULL_ORDER, PULL_LABEL, toPull, whenText, isSouthern, pullDone,
  type Birthday, type SkySource, type SpecialDay, type SpecialPull,
} from "@/lib/tarotSpecialDays";
import { getOracleDeck } from "@/lib/oracleDecks";
import { APP_SKY } from "./skySource";
import { useJournal } from "./journalStore";
import {
  ReadingsStyle, CardImg, CardRow, ReadingFields, fieldsFrom, patchFrom, exportImage, exportPdf,
  kindArt, kindMark, shortDate, startLabel, type FieldsValue,
} from "./readingsUi";
import PullReminders from "./PullReminders";

export interface ReadingsHubProps {
  variant: "phone" | "desktop";
  userId: string | null;
  /** Readings held in memory for the preview pictures; nothing is saved. */
  demo?: JournalReading[];
  today?: Date;
  birthday?: Birthday | null;
  onStartPull?: (pull: SpecialPull) => void;
  /** True for a pull this account's plan doesn't include; its button says so. */
  locked?: (pull: SpecialPull) => boolean;
  /** Distance from the top of the window to pin the search bar under. */
  /** How far below the top the search bar pins: a number of pixels or a CSS length. */
  stickyTop?: number | string;
  sky?: SkySource;
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

export default function ReadingsHub({ variant, userId, demo, today: todayProp, birthday, onStartPull, locked, stickyTop = 0, sky = APP_SKY }: ReadingsHubProps) {
  const journal = useJournal(userId, demo);
  const { readings } = journal;
  const today = useMemo(() => todayProp ?? new Date(), [todayProp]);
  const desktop = variant === "desktop";
  const [tab, setTab] = useState<"calendar" | "readings">("calendar");
  const [month, setMonth] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [text, setText] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [mood, setMood] = useState<Mood | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [logging, setLogging] = useState(false);
  const [shown, setShown] = useState(30);

  const southern = useMemo(() => isSouthern(), []);
  const tags = useMemo(() => tagsByUse(readings), [readings]);
  const filtering = !!text.trim() || !!tag || !!mood;
  const visible = useMemo(() => filterReadings(readings, { text, tag, mood }), [readings, text, tag, mood]);
  const days = useMemo(() => byDay(visible), [visible]);
  const special = useMemo(() => {
    try { return specialDaysForMonth(month.y, month.m, sky, { birthday, southern }); } catch { return []; }
  }, [month, sky, birthday, southern]);
  const specialByDay = useMemo(() => {
    const m = new Map<string, SpecialDay[]>();
    for (const d of special) if (d.kind !== "monthly") m.set(d.key, [...(m.get(d.key) ?? []), d]);
    return m;
  }, [special]);
  const open = openId ? readings.find((r) => r.id === openId) ?? null : null;
  // A tag filter whose last reading was deleted would leave the calendar
  // empty with no chip left to turn it off.
  useEffect(() => { if (tag && !tags.includes(tag)) setTag(null); }, [tag, tags]);
  const todayKey = localDayKey(today);

  const showMonth = (delta: number) => setMonth(({ y, m }) => {
    const d = new Date(y, m + delta, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  /* ─── Pinned bar ─── */
  const pin = (
    <div className="rj-pin" style={{ top: stickyTop }}>
      {!desktop && (
        <div className="rj-seg" role="group" aria-label="Show">
          <button type="button" aria-pressed={tab === "calendar"} onClick={() => setTab("calendar")}>Calendar</button>
          <button type="button" aria-pressed={tab === "readings"} onClick={() => setTab("readings")}>Readings</button>
        </div>
      )}
      <label className="rj-search">
        <span aria-hidden="true" className="rj-muted">⌕</span>
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search names, tags, cards, questions, notes" aria-label="Search your readings" />
      </label>
      <div className="rj-scroll">
        <button type="button" className="rj-chip" aria-pressed={!tag && !mood} onClick={() => { setTag(null); setMood(null); }}>All</button>
        {tags.map((t) => <button key={t} type="button" className="rj-chip" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}>#{t}</button>)}
        {MOODS.map((m) => <button key={m} type="button" className="rj-chip" aria-pressed={mood === m} onClick={() => setMood(mood === m ? null : m)}>{m}</button>)}
      </div>
    </div>
  );

  /* ─── Calendar ─── */
  const first = new Date(month.y, month.m, 1);
  const lead = first.getDay();
  const daysInMonth = new Date(month.y, month.m + 1, 0).getDate();
  const cells: { key: string; n: number; out: boolean }[] = [];
  for (let i = lead; i > 0; i--) { const d = new Date(month.y, month.m, 1 - i); cells.push({ key: localDayKey(d), n: d.getDate(), out: true }); }
  for (let n = 1; n <= daysInMonth; n++) cells.push({ key: localDayKey(new Date(month.y, month.m, n)), n, out: false });
  while (cells.length % 7 !== 0) { const d = new Date(month.y, month.m, daysInMonth + (cells.length - lead - daysInMonth) + 1); cells.push({ key: localDayKey(d), n: d.getDate(), out: true }); }
  const monthName = first.toLocaleDateString("en-US", { month: "long" });
  const monthPull = visible.find((r) => kindOf(r) === "monthly" && localDayKey(r.date).startsWith(`${month.y}-${String(month.m + 1).padStart(2, "0")}`));
  const isThisMonth = month.y === today.getFullYear() && month.m === today.getMonth();
  const monthDay = special.find((d) => d.kind === "monthly");
  const kindsShown = new Set([...specialByDay.values()].flat().map((d) => d.kind));
  const extraShown = cells.some((c) => !c.out && (days.get(c.key)?.length ?? 0) > 1);

  const calendar = (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "12px 0 8px" }}>
        <h3 className="rj-title" style={{ fontSize: desktop ? 32 : 28 }}>{monthName}{month.y !== today.getFullYear() ? ` ${month.y}` : ""}</h3>
        <span className="rj-row">
          <button type="button" className="rj-chip" onClick={() => showMonth(-1)} aria-label="Previous month">‹</button>
          {!isThisMonth && <button type="button" className="rj-chip" onClick={() => setMonth({ y: today.getFullYear(), m: today.getMonth() })}>Today</button>}
          <button type="button" className="rj-chip" onClick={() => showMonth(1)} aria-label="Next month">›</button>
        </span>
      </div>
      <div className="rj-panel" style={{ padding: 8, ["--rj-cell" as string]: desktop ? "88px" : "46px" } as React.CSSProperties}>
        <div className="rj-mp">
          {monthPull ? (
            <>
              <CardRow reading={monthPull} height={desktop ? 72 : 52} />
              <button type="button" onClick={() => setOpenId(monthPull.id)} style={{ background: "none", border: "none", textAlign: "left", cursor: "pointer", padding: 0, color: "inherit" }}>
                <p className="rj-caps" style={{ color: "var(--rj-ox)" }}>Your {monthName} pull</p>
                {monthPull.question && <p className="rj-q" style={{ fontSize: 15 }}>&ldquo;{monthPull.question}&rdquo;</p>}
                <p className="rj-meta">Pulled {new Date(monthPull.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}. Tap to open it.</p>
              </button>
            </>
          ) : (
            <div>
              <p className="rj-caps" style={{ color: "var(--rj-ox)" }}>Your {monthName} pull</p>
              <p className="rj-meta" style={{ margin: "3px 0 0" }}>
                {isThisMonth ? "Three cards for the month ahead. You haven't pulled them yet." : monthDay && monthDay.key > todayKey ? `This opens on ${monthName} 1.` : "There was no monthly pull this month."}
              </p>
              {isThisMonth && onStartPull && monthDay && !pullDone(monthDay, readings) && (
                <button type="button" className="rj-btn" style={{ marginTop: 8, minHeight: 36, padding: "7px 14px", fontSize: 13 }} onClick={() => onStartPull(toPull(monthDay, southern))}>{startLabel(toPull(monthDay, southern))}{locked?.(toPull(monthDay, southern)) ? " · Mapped+" : ""}</button>
              )}
            </div>
          )}
        </div>
        <div className="rj-cal" role="group" aria-label={`${monthName} readings`}>
          {WEEKDAYS.map((d, i) => <div key={i} className="hd" aria-hidden="true">{d}</div>)}
          {cells.map((c) => {
            const list = c.out ? [] : days.get(c.key) ?? [];
            const cover = dayCover(list);
            const marks = c.out ? [] : specialByDay.get(c.key) ?? [];
            const gap = Math.round((new Date(c.key + "T12:00").getTime() - new Date(todayKey + "T12:00").getTime()) / 86400000);
            const soon = marks.length > 0 && list.length === 0 && gap >= 0 && gap <= 1 ? whenText(c.key, todayKey) : "";
            const label = `${new Date(c.key + "T12:00").toLocaleDateString("en-US", { month: "long", day: "numeric" })}${marks.length ? ", " + marks.map((m) => m.title).join(", ") : ""}${list.length ? `, ${list.length} reading${list.length > 1 ? "s" : ""}` : ""}`;
            return (
              <button key={c.key} type="button" className={`rj-day${c.out ? " out" : ""}${c.key === todayKey ? " today" : ""}`} aria-label={label}
                onClick={() => { if (!c.out) setOpenDay(c.key); }} disabled={c.out}>
                <span>{c.n}</span>
                {cover ? <DayCover card={cover.card} deck={cover.deck} /> : <div className="ph" />}
                {marks.length > 0 && (
                  <span className="rj-mk">
                    {marks.slice(0, 2).map((m) => {
                      const art = kindArt(m.kind);
                      // eslint-disable-next-line @next/next/no-img-element
                      return art ? <img key={m.kind} src={art} alt="" /> : <i key={m.kind}>{kindMark(m.kind)}</i>;
                    })}
                  </span>
                )}
                {list.length > 1 && <em>+{list.length - 1}</em>}
                {soon && <b className="rj-soon">{soon}</b>}
              </button>
            );
          })}
        </div>
        <div className="rj-key">
          {kindsShown.has("new-moon") && <span><img src="/moons/new-moon.webp" alt="" />new moon</span>}
          {kindsShown.has("full-moon") && <span><img src="/moons/full-moon.webp" alt="" />full moon</span>}
          {(kindsShown.has("solstice") || kindsShown.has("equinox")) && <span><img src="/images/learn/almanac-sunday-sun.webp" alt="" />{kindsShown.has("solstice") ? "solstice" : "equinox"}</span>}
          {extraShown && <span><b />more readings that day</span>}
        </div>
      </div>
    </div>
  );

  /* ─── Readings list ─── */
  const list = (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
      {desktop && <h3 className="rj-title" style={{ fontSize: 32, margin: "0 0 2px" }}>Readings</h3>}
      {visible.length === 0 && (
        <div className="rj-panel"><p className="rj-meta" style={{ margin: 0, fontSize: 14 }}>
          {filtering ? "No readings match that. Try another word or tag." : "Your readings will show here after your first pull. Each one saves itself once the last card is drawn."}
        </p></div>
      )}
      {visible.slice(0, shown).map((r) => <ReadingTile key={r.id} r={r} onOpen={() => setOpenId(r.id)} />)}
      {visible.length > shown && <button type="button" className="rj-btn quiet" onClick={() => setShown(shown + 30)}>Show more readings</button>}
    </div>
  );

  /* ─── Panels under the calendar ─── */
  const extras = (
    <div style={{ display: "grid", gridTemplateColumns: desktop ? "repeat(3,minmax(0,1fr))" : "1fr", gap: 12, marginTop: 16, alignItems: "start" }}>
      <PatternsPanel readings={readings} today={today} />
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="rj-panel">
          <p className="rj-caps">Your own deck</p>
          <p style={{ fontSize: 14, lineHeight: 1.5, margin: "6px 0 10px" }}>Did a reading with real cards? Add it here, and it goes on your calendar with everything else.</p>
          <button type="button" className="rj-btn ghost" onClick={() => setLogging(true)}>Log a reading</button>
        </div>
        <PullReminders userId={userId} demo={!!demo} />
      </div>
      <PullGuide />
    </div>
  );

  const dayList = openDay ? (days.get(openDay) ?? []) : [];
  const daySpecial = openDay ? (specialByDay.get(openDay) ?? []) : [];

  return (
    <section id="your-readings" className="rj" aria-label="Your readings" style={{ scrollMarginTop: 72,  marginTop: desktop ? 40 : 28 }}>
      <ReadingsStyle />
      <p className="rj-caps">Your readings</p>
      {pin}
      {desktop ? (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.25fr) minmax(0,1fr)", gap: 24, alignItems: "start" }}>
          {calendar}
          <div style={{ maxHeight: 980, overflowY: "auto", paddingRight: 4 }}>{list}</div>
        </div>
      ) : tab === "calendar" ? calendar : list}
      {extras}

      {openDay && (
        <Sheet onClose={() => setOpenDay(null)} label="This day">
          <p className="rj-caps">{shortDate(openDay + "T12:00")}</p>
          {daySpecial.map((d) => {
            const pull = toPull(d, southern);
            const canStart = onStartPull && Math.abs(Math.round((new Date(d.key + "T12:00").getTime() - new Date(todayKey + "T12:00").getTime()) / 86400000)) <= 1 && !pullDone(d, readings);
            return (
              <div key={d.kind} className="rj-panel" style={{ marginTop: 10 }}>
                <h3 className="rj-title" style={{ fontSize: 22 }}>{d.title}</h3>
                <p style={{ fontSize: 14, lineHeight: 1.5, margin: "6px 0 0" }}>{pull.purpose}</p>
                {canStart && <button type="button" className="rj-btn" style={{ marginTop: 10 }} onClick={() => { setOpenDay(null); onStartPull!(pull); }}>{startLabel(pull)}{locked?.(pull) ? " · Mapped+" : ""}</button>}
              </div>
            );
          })}
          {dayList.length === 0 && <p className="rj-meta" style={{ fontSize: 14, marginTop: 12 }}>No readings saved on this day.</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
            {dayList.map((r) => <ReadingTile key={r.id} r={r} onOpen={() => { setOpenDay(null); setOpenId(r.id); }} />)}
          </div>
          <button type="button" className="rj-btn quiet" style={{ marginTop: 14, width: "100%" }} onClick={() => setOpenDay(null)}>Close</button>
        </Sheet>
      )}
      {open && <ReadingSheet r={open} usedTags={tags} onClose={() => setOpenId(null)}
        onSave={(v) => { journal.update(open.id, patchFrom(open, v)); setOpenId(null); offerSupport(v.question, v.note); }}
        onDelete={() => { journal.remove(open.id); setOpenId(null); }} />}
      {logging && <LogReading onClose={() => setLogging(false)} usedTags={tags} today={today}
        onSave={(r) => { journal.save(r); setLogging(false); offerSupport(r.question, r.note); }} />}
    </section>
  );
}

function DayCover({ card, deck }: { card: JournalCard; deck: string }) {
  const [broken, setBroken] = useState(false);
  const src = cardImage(card, deck);
  if (!src || broken) return <div className="ph" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="cv" src={src} alt="" loading="lazy" onError={() => setBroken(true)} style={card.reversed ? { transform: "rotate(180deg)" } : undefined} />;
}

function ReadingTile({ r, onOpen }: { r: JournalReading; onOpen: () => void }) {
  return (
    <button type="button" className="rj-panel" onClick={onOpen} style={{ textAlign: "left", cursor: "pointer", color: "inherit", width: "100%", fontFamily: "inherit" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <strong style={{ fontSize: 15 }}>{displayName(r)}</strong>
        <span className="rj-caps" style={{ fontSize: 10, flex: "none" }}>{shortDate(r.date)}</span>
      </div>
      {r.question && <p className="rj-q">&ldquo;{r.question}&rdquo;</p>}
      <div style={{ height: 6 }} />
      <CardRow reading={r} height={84} />
      {(r.tags?.length || r.mood) ? (
        <div className="rj-row" style={{ marginTop: 8 }}>
          {r.tags?.map((t) => <span key={t} className="rj-tag">#{t}</span>)}
          {r.mood && <span className="rj-mood">{r.mood}</span>}
        </div>
      ) : null}
      {r.note && <p className="rj-meta" style={{ margin: "8px 0 0", fontSize: 13, lineHeight: 1.45, color: "var(--rj-ink)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{r.note}</p>}
    </button>
  );
}

function Sheet({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="rj-sheet rj" role="dialog" aria-modal="true" aria-label={label} onClick={onClose}>
      <ReadingsStyle />
      <div onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

/* ─── What each card meant, to read again ─── */

function CardMeanings({ r }: { r: JournalReading }) {
  const rows = r.cards.map((c, i) => ({ c, i, text: cardMeaning(c, r.deck) })).filter((x) => x.text);
  if (rows.length === 0) return null;
  return (
    <div className="rj-panel" style={{ marginBottom: 12 }}>
      <p className="rj-caps" style={{ margin: "0 0 6px" }}>What your cards meant</p>
      {rows.map(({ c, i, text }) => (
        <details key={i} className="rj-mean">
          <summary>
            <b>{c.name}</b>{c.reversed ? " (upside down)" : ""}
            {c.position ? <span className="rj-muted"> · {c.position}</span> : null}
          </summary>
          <p>{text}</p>
        </details>
      ))}
    </div>
  );
}

/* ─── A reading's own page ─── */

function ReadingSheet({ r, usedTags, onClose, onSave, onDelete }: {
  r: JournalReading; usedTags: string[]; onClose: () => void; onSave: (v: FieldsValue) => void; onDelete: () => void;
}) {
  const [value, setValue] = useState<FieldsValue>(() => fieldsFrom(r));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState<"" | "image" | "pdf">("");
  const [said, setSaid] = useState("");
  // A tap outside or Escape used to throw away a note half written. Closing
  // keeps what was changed, as Done does.
  const close = () => {
    const was = JSON.stringify(patchFrom(r, fieldsFrom(r)));
    if (JSON.stringify(patchFrom(r, value)) === was) onClose(); else onSave(value);
  };
  const run = async (what: "image" | "pdf") => {
    setBusy(what); setSaid("");
    // What is typed here goes into the file, not only what was saved before.
    const now: JournalReading = { ...r, ...patchFrom(r, value) };
    try { setSaid(what === "image" ? await exportImage(now) : (await exportPdf(now), "")); }
    catch { setSaid(`Couldn't make the ${what === "image" ? "image" : "PDF"}. Try again.`); }
    setBusy("");
  };
  return (
    <Sheet onClose={close} label={displayName(r)}>
      <p className="rj-caps">{shortDate(r.date)} · {r.deckLabel || deckLabel(r.deck)}{r.source === "own-deck" ? " · your own deck" : ""}</p>
      <h3 className="rj-title" style={{ margin: "4px 0 12px" }}>{displayName(r)}</h3>
      <div className="rj-panel" style={{ marginBottom: 12 }}>
        <div className="rj-cards" style={{ justifyContent: "center", gap: 12 }}>
          {r.cards.map((c, i) => <CardImg key={i} card={c} deck={r.deck} height={r.cards.length > 5 ? 96 : 140} />)}
        </div>
      </div>
      <CardMeanings r={r} />
      <div className="rj-panel" style={{ marginBottom: 12 }}>
        <ReadingFields value={value} onChange={setValue} usedTags={usedTags} />
      </div>
      <div className="rj-row" style={{ marginBottom: 12 }}>
        <button type="button" className="rj-btn" onClick={() => onSave(value)}>Done</button>
        <button type="button" className="rj-btn ghost" disabled={!!busy} onClick={() => run("image")}>{busy === "image" ? "Making the image…" : "Save as image"}</button>
        <button type="button" className="rj-btn ghost" disabled={!!busy} onClick={() => run("pdf")}>{busy === "pdf" ? "Making the PDF…" : "Save as PDF"}</button>
      </div>
      {said && <p className="rj-meta" role="status">{said}</p>}
      {confirmDelete ? (
        <div className="rj-panel">
          <p style={{ margin: "0 0 10px", fontSize: 14 }}>Delete this reading? It comes off this device and your account, and it can&rsquo;t be brought back.</p>
          <div className="rj-row">
            <button type="button" className="rj-btn" onClick={onDelete}>Delete it</button>
            <button type="button" className="rj-btn quiet" onClick={() => setConfirmDelete(false)}>Keep it</button>
          </div>
        </div>
      ) : (
        <button type="button" className="rj-link" onClick={() => setConfirmDelete(true)}>Delete this reading</button>
      )}
    </Sheet>
  );
}

/* ─── Patterns ─── */

type Range = "month" | "3months" | "year" | "all" | "custom";

function PatternsPanel({ readings, today }: { readings: JournalReading[]; today: Date }) {
  const [range, setRange] = useState<Range>("month");
  const [from, setFrom] = useState(() => localDayKey(new Date(today.getFullYear(), today.getMonth(), 1)));
  const [to, setTo] = useState(() => localDayKey(today));
  const span = useMemo((): [string, string] => {
    const end = localDayKey(today);
    if (range === "month") return [localDayKey(new Date(today.getFullYear(), today.getMonth(), 1)), end];
    if (range === "3months") return [localDayKey(new Date(today.getFullYear(), today.getMonth() - 2, 1)), end];
    if (range === "year") return [`${today.getFullYear()}-01-01`, end];
    if (range === "all") return ["0000-01-01", "9999-12-31"];
    return from <= to ? [from, to] : [to, from];
  }, [range, from, to, today]);
  const p = useMemo(() => patterns(readings, span[0], span[1]), [readings, span]);
  const ranges: [Range, string][] = [["month", "This month"], ["3months", "3 months"], ["year", "This year"], ["all", "All time"], ["custom", "Choose dates"]];
  const topCard = p.topCards[0];
  const topDeck = topCard ? readings.find((r) => r.cards.some((c) => c.name === topCard.label))?.deck ?? "classic-tarot" : "classic-tarot";
  return (
    <div className="rj-panel">
      <p className="rj-caps">Your patterns</p>
      <p className="rj-meta" style={{ margin: "4px 0 8px", fontSize: 13 }}>What keeps coming up in your cards.</p>
      <div className="rj-row" style={{ marginBottom: 8 }}>
        {ranges.map(([k, l]) => <button key={k} type="button" className="rj-chip" aria-pressed={range === k} onClick={() => setRange(k)}>{l}</button>)}
      </div>
      {range === "custom" && (
        <div className="rj-row" style={{ marginBottom: 8 }}>
          <label className="rj-meta">From <input className="rj-input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: "auto", padding: "6px 8px" }} /></label>
          <label className="rj-meta">To <input className="rj-input" type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ width: "auto", padding: "6px 8px" }} /></label>
        </div>
      )}
      {p.readings === 0 ? (
        <p style={{ fontSize: 14, margin: "6px 0 0" }}>There are no readings in these dates yet.</p>
      ) : (
        <div>
          <div className="rj-stat">You saved <b>{p.readings}</b> reading{p.readings === 1 ? "" : "s"} with <b>{p.cards}</b> card{p.cards === 1 ? "" : "s"}.</div>
          {topCard && topCard.count > 1 && (
            <div className="rj-stat" style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <CardImg card={{ name: topCard.label }} deck={topDeck} height={64} label={false} />
              <span>Your most common card is <b>{topCard.label}</b>, which came up {topCard.count} time{topCard.count === 1 ? "" : "s"}.
                {p.topCards.length > 1 && <span className="rj-muted"> After it come {p.topCards.slice(1, 3).map((c) => c.label).join(" and ")}.</span>}</span>
            </div>
          )}
          {topCard && topCard.count <= 1 && <div className="rj-stat">No card has come up twice yet. Once one repeats, it shows here.</div>}
          {p.topSuit && p.topSuit.count > 1 && <div className="rj-stat">Your most common suit is <b>{p.topSuit.label}</b> ({p.topSuit.count} cards). {p.topSuit.label === "Major Arcana" ? "These cards are" : "This suit is"} about {SUIT_MEANING[suitKey(p.topSuit.label)]}.</div>}
          {p.topNumber && p.topNumber.count > 1 && <div className="rj-stat">The number that comes up most is <b>{p.topNumber.label.toLowerCase()}</b> ({p.topNumber.count} cards). In tarot these point to {NUMBER_MEANING[p.topNumber.label]}.</div>}
          {p.reversedPercent !== null && (
            <div className="rj-stat">
              <b>{p.reversedPercent}%</b> of your cards came up upside down. An upside-down card often means its energy is blocked or turned inward.
              <div className="rj-bar"><i style={{ width: `${p.reversedPercent}%` }} /></div>
            </div>
          )}
          {p.topTags.length > 0 && <div className="rj-stat">Your most used tags are {p.topTags.map((t) => `#${t.label}`).join(", ")}.</div>}
          {p.moods.length > 0 && <div className="rj-stat">You felt <b>{p.moods[0].label.toLowerCase()}</b> most often after a reading.</div>}
        </div>
      )}
    </div>
  );
}

/* ─── What each pull is for ─── */

function PullGuide() {
  return (
    <div className="rj-panel">
      <p className="rj-caps">What each pull is for</p>
      <p className="rj-meta" style={{ margin: "4px 0 6px", fontSize: 13 }}>These days show on your calendar, and a banner at the top of Tarot offers the pull when one comes round.</p>
      {PULL_ORDER.map((k) => {
        const art = kindArt(k);
        return (
          <div key={k} className="rj-kind">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="rj-ic" aria-hidden="true">{art ? <img src={art} alt="" /> : k === "monthly" ? "1" : k === "birthday" ? "✦" : "✧"}</div>
            <div>
              <b style={{ fontSize: 14 }}>{PULL_LABEL[k]}</b> <span className="rj-meta">· {PULL_INFO[k].how}</span>
              <p className="rj-meta" style={{ margin: "2px 0 0", fontSize: 12.5, lineHeight: 1.4 }}>{PULL_INFO[k].purpose}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Logging a reading done with a physical deck ─── */

interface LogCard { name: string; reversed: boolean; position: string }

function LogReading({ onClose, onSave, usedTags, today }: { onClose: () => void; onSave: (r: JournalReading) => void; usedTags: string[]; today: Date }) {
  const decks = useMemo(() => deckChoices(), []);
  const [deck, setDeck] = useState("classic-tarot");
  const [otherName, setOtherName] = useState("");
  const [date, setDate] = useState(() => localDayKey(today));
  const [cards, setCards] = useState<LogCard[]>([{ name: "", reversed: false, position: "" }]);
  const [fields, setFields] = useState<FieldsValue>({ name: "", question: "", note: "", tags: [], mood: "" });
  const [nameTouched, setNameTouched] = useState(false);
  const [problem, setProblem] = useState("");
  const other = deck === "other";
  const deckCards = decks.find((d) => d.id === deck)?.cards ?? [];
  const reversible = other || isClassicDeck(deck) || !!getOracleDeck(deck)?.hasReversals;

  const draft = (): JournalReading => {
    // Clearing the date field gives "", which would crash the page: use today.
    const at = new Date((date || localDayKey(today)) + "T12:00");
    const now = new Date();
    if (date === localDayKey(now)) at.setHours(now.getHours(), now.getMinutes());
    return {
      id: newReadingId(), date: at.toISOString(), deck: other ? "own-deck" : deck,
      spreadName: "Own deck reading", kind: "own-deck", source: "own-deck",
      ...(other ? { deckLabel: otherName.trim() || "Your own deck" } : {}),
      cards: cards.filter((c) => c.name.trim()).map((c) => ({
        name: c.name.trim(), reversed: reversible ? c.reversed : false, ...(c.position.trim() ? { position: c.position.trim() } : {}),
      })),
    };
  };
  const autoName = defaultName(draft());
  const shownFields = nameTouched ? fields : { ...fields, name: autoName };
  const setCard = (i: number, patch: Partial<LogCard>) => setCards(cards.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  const save = () => {
    const r = draft();
    if (r.cards.length === 0) { setProblem("Add at least one card."); return; }
    const patch = patchFrom(r, shownFields);
    const out: JournalReading = { ...r, updatedAt: new Date().toISOString() };
    if (patch.name) out.name = patch.name;
    if (patch.question) out.question = patch.question;
    if (patch.note) out.note = patch.note;
    if (patch.tags?.length) out.tags = patch.tags;
    if (patch.mood) out.mood = patch.mood;
    onSave(out);
  };

  return (
    <Sheet onClose={onClose} label="Log a reading">
      <p className="rj-caps">Your own deck</p>
      <h3 className="rj-title" style={{ margin: "4px 0 12px" }}>Log a reading</h3>
      <div className="rj-panel" style={{ marginBottom: 12 }}>
        <label className="rj-field"><span>Which deck did you use?</span>
          <select className="rj-input" value={deck} onChange={(e) => setDeck(e.target.value)}>
            {decks.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
            <option value="other">Another deck</option>
          </select>
        </label>
        {other && <label className="rj-field"><span>Deck name</span><input className="rj-input" value={otherName} maxLength={60} placeholder="For example, the Wild Unknown" onChange={(e) => setOtherName(e.target.value)} /></label>}
        <label className="rj-field"><span>Date</span><input className="rj-input" type="date" value={date} max={localDayKey(today)} onChange={(e) => setDate(e.target.value)} /></label>
      </div>
      <div className="rj-panel" style={{ marginBottom: 12 }}>
        <p className="rj-caps" style={{ marginBottom: 8 }}>The cards you drew</p>
        <datalist id="rj-card-names">{deckCards.map((n) => <option key={n} value={n} />)}</datalist>
        {cards.map((c, i) => (
          <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 0", borderBottom: "1px dashed var(--rj-line)" }}>
            <CardImg card={{ name: c.name || "?", reversed: c.reversed }} deck={other ? "own-deck" : deck} height={70} label={false} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <input className="rj-input" list={other ? undefined : "rj-card-names"} value={c.name} placeholder={`Card ${i + 1}`} aria-label={`Card ${i + 1}`} onChange={(e) => setCard(i, { name: e.target.value })} style={{ marginBottom: 6 }} />
              <input className="rj-input" value={c.position} placeholder="What this card stood for (you can leave this empty)" aria-label={`What card ${i + 1} stood for`} onChange={(e) => setCard(i, { position: e.target.value })} style={{ marginBottom: 6, fontSize: 13 }} />
              <div className="rj-row">
                {reversible && <button type="button" className="rj-chip" aria-pressed={c.reversed} onClick={() => setCard(i, { reversed: !c.reversed })}>{c.reversed ? "✓ It came up upside down" : "It came up upside down"}</button>}
                {cards.length > 1 && <button type="button" className="rj-link" onClick={() => setCards(cards.filter((_, j) => j !== i))}>Remove</button>}
              </div>
            </div>
          </div>
        ))}
        {cards.length < 12 && <button type="button" className="rj-btn quiet" style={{ marginTop: 10 }} onClick={() => setCards([...cards, { name: "", reversed: false, position: "" }])}>＋ Add a card</button>}
      </div>
      <div className="rj-panel" style={{ marginBottom: 12 }}>
        <ReadingFields value={shownFields} usedTags={usedTags}
          onChange={(v) => { if (v.name !== shownFields.name) setNameTouched(true); setFields(v); }} />
      </div>
      {problem && <p role="alert" style={{ color: "var(--rj-ox)", fontSize: 14 }}>{problem}</p>}
      <div className="rj-row">
        <button type="button" className="rj-btn" onClick={save}>Save the reading</button>
        <button type="button" className="rj-btn quiet" onClick={onClose}>Cancel</button>
      </div>
    </Sheet>
  );
}
