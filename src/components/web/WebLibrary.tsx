"use client";

/**
 * WebLibrary — learn astrology (design_handoff_mapped_web "Library").
 * A live drag-to-sort element game: drag each of the twelve sign chips into
 * Fire / Earth / Air / Water. Correct drops lock into the bucket; wrong drops
 * shake it. Progress persists to localStorage['mapped:web-elements'].
 */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import WebShell, { useWebTheme } from "./WebShell";
import { DOMAINS, getCoursesByDomain, courseLessons } from "@/lib/learn/registry";
import { activeDaySet, activeDaysThisMonth } from "@/lib/activityHistory";
import { useLearnHome } from "@/components/learn/useLearnHome";
import LoadFailed from "@/components/learn/LoadFailed";
import { LevelGauge, StatBlock, HistoryStrip } from "@/components/learn/LibraryHome";

// U+FE0E forces monochrome text (not color-emoji) rendering of zodiac glyphs.
const VS = "\uFE0E";

type El = "fire" | "earth" | "air" | "water";
const SIGNS: { id: string; glyph: string; name: string; el: El }[] = [
  { id: "aries", glyph: "♈", name: "Aries", el: "fire" },
  { id: "taurus", glyph: "♉", name: "Taurus", el: "earth" },
  { id: "gemini", glyph: "♊", name: "Gemini", el: "air" },
  { id: "cancer", glyph: "♋", name: "Cancer", el: "water" },
  { id: "leo", glyph: "♌", name: "Leo", el: "fire" },
  { id: "virgo", glyph: "♍", name: "Virgo", el: "earth" },
  { id: "libra", glyph: "♎", name: "Libra", el: "air" },
  { id: "scorpio", glyph: "♏", name: "Scorpio", el: "water" },
  { id: "sagittarius", glyph: "♐", name: "Sagittarius", el: "fire" },
  { id: "capricorn", glyph: "♑", name: "Capricorn", el: "earth" },
  { id: "aquarius", glyph: "♒", name: "Aquarius", el: "air" },
  { id: "pisces", glyph: "♓", name: "Pisces", el: "water" },
];
const BUCKETS: { el: El; name: string; icon: string; note: string; accent: string }[] = [
  { el: "fire", name: "Fire", icon: "▲", note: "Spark, drive, instinct.", accent: "#c97a4a" },
  { el: "earth", name: "Earth", icon: "◼", note: "Body, patience, form.", accent: "#7A8AB8" },
  { el: "air", name: "Air", icon: "○", note: "Mind, words, connection.", accent: "#7d9cc0" },
  { el: "water", name: "Water", icon: "▽", note: "Feeling, depth, tides.", accent: "#6f8fb0" },
];
// Each card opens the library hub that actually holds it. These all linked to
// "/library" — this same page — and the entry counts were the prototype's.
const TOPICS = [
  { glyph: "♈", title: "The Signs", desc: "All twelve, their elements, modes, rulers and the season each one belongs to.", href: "/library/d/astrology", where: "Astrology" },
  { glyph: "⌂", title: "The Houses", desc: "The twelve stages of life a chart is divided into, from self to the collective.", href: "/library/d/astrology", where: "Astrology" },
  { glyph: "☉", title: "The Planets", desc: "Sun through Pluto, plus the nodes and Chiron — what each one governs in you.", href: "/library/d/astrology", where: "Astrology" },
  { glyph: "△", title: "Aspects", desc: "The angles planets make to one another, and the tension or ease they create.", href: "/library/d/astrology", where: "Astrology" },
  { glyph: "☽", title: "Moon Phases", desc: "From new to full and back — what each phase asks of you and when to act.", href: "/library/d/almanac", where: "Almanac & Moon" },
  { glyph: "☄", title: "Transits", desc: "How today’s sky touches your birth chart, and the timing behind the mood.", href: "/library/d/astrology", where: "Astrology" },
];

// The rest of Learn that mobile reaches from Library Home — desktop had no way in.
const PRACTICE = [
  { title: "Your progress", desc: "Courses started, lessons finished, certificates earned.", href: "/library/progress" },
  { title: "Review", desc: "A short session of cards from what you've learned.", href: "/library/review" },
  { title: "Look it up", desc: "Search every card, sign, crystal, herb and oil.", href: "/library/reference" },
];

function panelStars(seed: number, n = 26): React.CSSProperties[] {
  let s = seed;
  const rand = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return Array.from({ length: n }, () => ({
    position: "absolute", left: `${(rand() * 100).toFixed(1)}%`, top: `${(rand() * 100).toFixed(1)}%`,
    width: `${(rand() * 1.6 + 0.5).toFixed(1)}px`, height: `${(rand() * 1.6 + 0.5).toFixed(1)}px`,
    borderRadius: "50%", background: "var(--brass-hi)", opacity: Number((rand() * 0.5 + 0.2).toFixed(2)),
    animation: `mp-tw ${(rand() * 3 + 2).toFixed(1)}s ease-in-out infinite`,
  }));
}

export default function WebLibrary() {
  const { theme, toggle } = useWebTheme();
  const [placed, setPlaced] = useState<Record<string, El>>({});
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<El | null>(null);
  const [wrong, setWrong] = useState<El | null>(null);
  const stars = useMemo(() => panelStars(51221), []);

  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem("mapped:web-elements") || "null");
      if (p && typeof p === "object") setPlaced(p);
    } catch { /* ignore */ }
  }, []);
  const save = (p: Record<string, El>) => { try { localStorage.setItem("mapped:web-elements", JSON.stringify(p)); } catch { /* */ } };

  const pool = SIGNS.filter((s) => !placed[s.id]);
  const placedCount = Object.keys(placed).length;

  // The game was drag-only, so a keyboard, a switch or a trackpad that can't
  // hold-and-drag could not play it. Now a sign can also be picked with a
  // click (or Enter) and then placed by clicking an element. `said` is read
  // out by screen readers so the result is heard, not only seen.
  const [picked, setPicked] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const poolRef = useRef<HTMLDivElement>(null);
  const placeSign = (el: El, id: string | null) => {
    const sign = SIGNS.find((s) => s.id === id);
    const bucket = BUCKETS.find((b) => b.el === el);
    if (!sign) { setOver(null); setDrag(null); return; }
    if (sign.el === el) {
      const np = { ...placed, [sign.id]: el };
      setPlaced(np); setOver(null); setDrag(null); setWrong(null); setPicked(null); save(np);
      // The placed sign's button is gone, so hand focus back to the next sign
      // in the pool instead of leaving it on an element that is now inactive.
      if (picked) requestAnimationFrame(() => poolRef.current?.querySelector<HTMLButtonElement>("button")?.focus());
      setSaid(`${sign.name} placed in ${bucket?.name ?? el}.`);
    } else {
      setOver(null); setDrag(null); setWrong(el);
      setSaid(`${sign.name} isn't ${bucket?.name ?? el}. Try another element.`);
      setTimeout(() => setWrong((w) => (w === el ? null : w)), 450);
    }
  };
  const dropOn = (el: El, e: React.DragEvent) => {
    e.preventDefault();
    let id = drag;
    try { const d = e.dataTransfer.getData("text/plain"); if (d) id = d; } catch { /* */ }
    placeSign(el, id);
  };
  const reset = () => { setPlaced({}); setDrag(null); setOver(null); setWrong(null); setPicked(null); setSaid(""); save({}); };

  return (
    <WebShell current="library" theme={theme} onToggleTheme={toggle} footerTagline="An almanac for the modern sky-watcher.">
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "52px 32px 20px" }}>
        <div style={{ textAlign: "center", maxWidth: 660, margin: "0 auto 40px" }}>
          <p style={{ fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 25, color: "var(--brass)", margin: "0 0 4px" }}>learn it by heart</p>
          <h1 style={{ fontFamily: "var(--deco)", fontWeight: 400, fontSize: 54, lineHeight: 1.05, margin: "0 0 14px", color: "var(--fg)" }}>Learn</h1>
          <p style={{ fontSize: 17, lineHeight: 1.6, color: "var(--fg2)", margin: 0 }}>Astrology, explained plainly — every sign, house, planet and aspect. Start with the game below: drag each sign into its element.</p>
        </div>

        <LearnProgressBlock />

        {/* ELEMENT GAME */}
        <div className="mp-night" style={{ borderRadius: 26, overflow: "hidden", border: "1px solid var(--hair)", background: "linear-gradient(165deg, #24304A, var(--card))", boxShadow: "0 20px 60px var(--shadow)", position: "relative" }}>
          <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>{stars.map((st, i) => <span key={i} style={st} />)}</div>
          <div style={{ position: "relative", padding: "34px 40px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
            <div>
              <p style={{ fontFamily: "var(--font-ui)", fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase", fontWeight: 700, color: "var(--brass-hi)", margin: "0 0 8px" }}>The four elements · a game</p>
              <h2 style={{ fontFamily: "var(--deco)", fontWeight: 400, fontSize: 32, margin: 0, color: "#f3ecd8" }}>Sort every sign into its element</h2>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontFamily: "var(--deco)", fontSize: 30, fontWeight: 600, lineHeight: 1, margin: 0, color: "var(--brass)" }}>{placedCount}<span style={{ color: "var(--faint)", fontSize: 18 }}>/12</span></p>
                <p style={{ fontFamily: "var(--font-ui)", fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--faint)", margin: "2px 0 0" }}>placed</p>
              </div>
              <button onClick={reset} style={{ fontFamily: "var(--wbody)", fontSize: 13.5, fontWeight: 600, padding: "9px 17px", borderRadius: 999, cursor: "pointer", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)", color: "#f3ecd8" }}>Reset</button>
            </div>
          </div>

          {/* pool */}
          <div style={{ position: "relative", margin: "8px 40px 4px", padding: "16px 16px 10px", borderRadius: 16, background: "rgba(0,0,0,0.22)", border: "1px dashed var(--hair)", minHeight: 76 }}>
            <p style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 700, color: "var(--faint)", margin: "0 0 12px" }}>Drag from here, or click a sign and then its element</p>
            <p role="status" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", margin: -1 }}>{said}</p>
            {pool.length === 0 && <p style={{ fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 18, color: "var(--go)", margin: "2px 0 8px" }}>✦ All twelve placed — beautifully done.</p>}
            <div ref={poolRef} style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {pool.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  draggable
                  aria-pressed={picked === c.id}
                  onClick={() => setPicked((p) => (p === c.id ? null : c.id))}
                  onDragStart={(e) => { try { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", c.id); } catch { /* */ } setDrag(c.id); }}
                  onDragEnd={() => { setDrag(null); setOver(null); }}
                  className={`mp-chip${drag === c.id ? " drag" : ""}`}
                  style={{ display: "flex", alignItems: "center", gap: 9, padding: "10px 15px 10px 12px", borderRadius: 13, cursor: "grab", fontFamily: "inherit", background: "var(--card)", border: `1px solid ${picked === c.id ? "var(--brass)" : "var(--hair)"}`, boxShadow: picked === c.id ? "0 0 0 2px var(--brass), 0 3px 10px rgba(0,0,0,0.3)" : "0 3px 10px rgba(0,0,0,0.3)", WebkitUserSelect: "none", userSelect: "none" }}
                >
                  <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1, color: "var(--brass)" }}>{c.glyph + VS}</span>
                  <span style={{ fontSize: 15, fontWeight: 600, color: "var(--fg)" }}>{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* buckets */}
          <div style={{ position: "relative", padding: "16px 40px 40px", display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
            {BUCKETS.map((b) => {
              const chips = SIGNS.filter((s) => placed[s.id] === b.el);
              const cls = `mp-bucket${over === b.el ? " over" : ""}${wrong === b.el ? " wrong" : ""}`;
              return (
                <div
                  key={b.el}
                  onDragEnter={(e) => { e.preventDefault(); setOver(b.el); }}
                  onDragOver={(e) => { e.preventDefault(); try { e.dataTransfer.dropEffect = "move"; } catch { /* */ } if (over !== b.el) setOver(b.el); }}
                  onDragLeave={() => { if (over === b.el) setOver(null); }}
                  onDrop={(e) => dropOn(b.el, e)}
                  role="button"
                  tabIndex={picked ? 0 : -1}
                  aria-disabled={!picked}
                  aria-label={picked ? `Put ${SIGNS.find((s) => s.id === picked)?.name ?? "this sign"} in ${b.name}` : `${b.name}. Pick a sign first.`}
                  onClick={() => { if (picked) placeSign(b.el, picked); }}
                  onKeyDown={(e) => { if (picked && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); placeSign(b.el, picked); } }}
                  className={cls}
                  style={{ borderRadius: 18, padding: "16px 15px 18px", minHeight: 190, cursor: picked ? "pointer" : "default", background: `color-mix(in srgb, ${b.accent} 7%, var(--card))`, border: `1px solid color-mix(in srgb, ${b.accent} 22%, transparent)`, transition: "box-shadow .2s ease, transform .12s ease" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 5 }}>
                    <span style={{ width: 26, height: 26, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: b.accent, background: `color-mix(in srgb, ${b.accent} 16%, transparent)`, fontSize: 15 }}>{b.icon}</span>
                    <span style={{ fontFamily: "var(--deco)", fontSize: 20, fontWeight: 600, color: "var(--fg)" }}>{b.name}</span>
                  </div>
                  <p style={{ fontFamily: "var(--font-ui)", fontSize: 12, lineHeight: 1.4, color: "var(--muted)", margin: "0 0 12px" }}>{b.note}</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {chips.map((pc) => (
                      <div key={pc.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 11px", borderRadius: 11, background: `color-mix(in srgb, ${b.accent} 12%, var(--card))`, border: `1px solid color-mix(in srgb, ${b.accent} 26%, transparent)`, animation: "mp-pop .2s ease" }}>
                        <span style={{ fontSize: 16, color: b.accent }}>{pc.glyph + VS}</span>
                        <span style={{ fontSize: 14.5, fontWeight: 600, color: "var(--fg)", flex: 1 }}>{pc.name}</span>
                        <span style={{ color: b.accent, fontFamily: "var(--font-ui)", fontSize: 13 }}>✓</span>
                      </div>
                    ))}
                    {chips.length === 0 && (
                      <div style={{ padding: 12, borderRadius: 11, border: `1px dashed color-mix(in srgb, ${b.accent} 34%, transparent)`, textAlign: "center", fontSize: 12.5, color: "var(--faint)" }}>{picked ? "click to place here" : "drop signs here"}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* BROWSE */}
        <div style={{ margin: "64px 0 20px" }}>
          <div style={{ textAlign: "center", maxWidth: 600, margin: "0 auto 40px" }}>
            <h2 style={{ fontFamily: "var(--deco)", fontWeight: 400, fontSize: 40, margin: "0 0 12px", color: "var(--fg)" }}>Browse the whole library</h2>
            <p style={{ fontSize: 16, color: "var(--fg2)", margin: 0 }}>Plain-language entries on every building block of the chart.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 18 }}>
            {TOPICS.map((t) => (
              <Link key={t.title} href={t.href} className="mp-card-lift" style={{ display: "block", borderRadius: 18, padding: "24px 24px 26px", background: "var(--card)", border: "1px solid var(--hair)", boxShadow: "0 4px 16px var(--shadow)", color: "inherit" }}>
                <span style={{ display: "inline-flex", width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", fontSize: 22, color: "var(--brass)", background: "color-mix(in srgb, var(--brass) 14%, transparent)", marginBottom: 14 }}>{t.glyph + VS}</span>
                <h3 style={{ fontFamily: "var(--deco)", fontSize: 23, fontWeight: 500, margin: "0 0 6px", color: "var(--fg)" }}>{t.title}</h3>
                <p style={{ fontSize: 14.5, lineHeight: 1.55, color: "var(--muted)", margin: "0 0 12px", textWrap: "pretty" }}>{t.desc}</p>
                <span style={{ fontFamily: "var(--font-ui)", fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 700, color: "var(--faint)" }}>In {t.where} →</span>
              </Link>
            ))}
          </div>
        </div>

        {/* COURSES — every domain hub, with its courses and lessons inside */}
        <div style={{ margin: "64px 0 20px" }}>
          <div style={{ textAlign: "center", maxWidth: 600, margin: "0 auto 40px" }}>
            <h2 style={{ fontFamily: "var(--deco)", fontWeight: 400, fontSize: 40, margin: "0 0 12px", color: "var(--fg)" }}>Courses</h2>
            <p style={{ fontSize: 16, color: "var(--fg2)", margin: 0 }}>Self-paced lessons, from first steps to fluency.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
            {DOMAINS.map((d) => {
              const courses = getCoursesByDomain(d.id);
              const n = courses.length;
              // A topic with one course opens that course, as it does on the
              // phone. Its hub page would only list that one course.
              const href = n === 1 ? `/library/${courses[0].id}` : `/library/d/${d.id}`;
              return (
                <Link key={d.id} href={href} className="mp-card-lift" style={{ display: "block", borderRadius: 16, padding: "20px 20px 22px", background: "var(--card)", border: "1px solid var(--hair)", boxShadow: "0 4px 16px var(--shadow)", color: "inherit" }}>
                  <h3 style={{ fontFamily: "var(--deco)", fontSize: 20, fontWeight: 500, margin: "0 0 6px", color: "var(--fg)" }}>{d.title}</h3>
                  <p style={{ fontSize: 14, lineHeight: 1.5, color: "var(--muted)", margin: "0 0 10px", textWrap: "pretty" }}>{d.blurb}</p>
                  <span style={{ fontFamily: "var(--font-ui)", fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 700, color: "var(--faint)" }}>{n} {n === 1 ? "course" : "courses"}</span>
                </Link>
              );
            })}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, marginTop: 22 }}>
            {PRACTICE.map((p) => (
              <Link key={p.href} href={p.href} className="mp-card-lift" style={{ display: "block", borderRadius: 16, padding: "18px 20px", background: "var(--soft)", border: "1px solid var(--hair)", color: "inherit" }}>
                <p style={{ fontSize: 15, fontWeight: 700, color: "var(--fg)", margin: "0 0 4px" }}>{p.title} <span style={{ color: "var(--brass)" }}>→</span></p>
                <p style={{ fontSize: 14, lineHeight: 1.5, color: "var(--muted)", margin: 0 }}>{p.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </WebShell>
  );
}

/**
 * Your progress, on desktop: level, history, the next step, review due and
 * weak spots — the same block the phone home has. Desktop /library had none of
 * it, so there was no resume button and no way to see what was due.
 */
function LearnProgressBlock() {
  const { dueCount, weakCount, eng, target, brandNew, inProgress, failed, loaded, reload } = useLearnHome();
  // "Jump back in": the other courses you've started, as on the phone.
  const alsoInProgress = useMemo(
    () => inProgress.filter(({ course }) => course.id !== target?.course.id).slice(0, 3),
    [inProgress, target],
  );
  const s = eng.stats;
  const active = useMemo(() => activeDaySet(s.activeDays), [s.activeDays]);
  const nextLabel = target
    ? target.ready ? "Take the final test" : target.started ? "Resume lesson" : "Start learning"
    : null;

  // Level 1 with nothing done would be wrong for someone whose record didn't load.
  if (failed) {
    return (
      <section aria-label="Your progress" style={{ margin: "0 0 44px" }}>
        <LoadFailed onRetry={reload} />
      </section>
    );
  }

  return (
    <section
      aria-label="Your progress"
      style={{ display: "grid", gridTemplateColumns: "minmax(0, 5fr) minmax(0, 7fr)", gap: 18, margin: "0 0 44px" }}
    >
      {/* Both panels are dark in either theme, so they take the night tokens
          (.mp-night). In the light theme the brass eyebrow read the day brass,
          #7f5e19 on dark plum: 2.6:1. */}
      <div
        className="mp-night"
        style={{
          padding: "26px 26px 24px", borderRadius: 26, background: "var(--plum)",
          border: "1px solid rgba(201,169,97,0.4)", boxShadow: "0 10px 26px -10px rgba(20,17,14,0.55)",
          display: "flex", flexDirection: "column", justifyContent: "center",
        }}
      >
        <LevelGauge
          level={s.level}
          progress={s.xpForLevel > 0 ? s.xpIntoLevel / s.xpForLevel : 0}
          nextLevel={s.level + 1}
        />
        {!loaded ? (
          <p role="status" style={{ textAlign: "center", fontFamily: "var(--font-body)", fontSize: 14, color: "rgba(245,239,224,0.72)", margin: "18px 0 0", lineHeight: 1.5 }}>
            Loading your progress…
          </p>
        ) : target && nextLabel ? (
          <>
            <Link
              href={target.href}
              className="lib-press"
              style={{
                marginTop: 18, padding: 15, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                background: "var(--lib-gold-cta)", color: "#1D1813",
                fontFamily: "var(--font-body)", fontSize: 14, fontWeight: 800, letterSpacing: "0.02em",
              }}
            >
              {nextLabel} <span aria-hidden="true">→</span>
            </Link>
            <p style={{ textAlign: "center", fontFamily: "var(--font-body)", fontSize: 13, fontWeight: 500, color: "rgba(245,239,224,0.72)", margin: "11px 0 0" }}>
              {target.course.title} · {target.ready ? "final test" : `Lesson ${target.lessonNumber} of ${target.total}`}
            </p>
          </>
        ) : (
          <p style={{ textAlign: "center", fontFamily: "var(--font-body)", fontSize: 14, color: "rgba(245,239,224,0.72)", margin: "18px 0 0", lineHeight: 1.5 }}>
            You&rsquo;ve finished every course here. New ones are on the way.
          </p>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {brandNew ? (
          <div className="mp-night" style={{ padding: "22px 24px", borderRadius: 20, background: "var(--lib-plum-island)", boxShadow: "inset 0 0 0 0.5px rgba(201,169,97,0.4)" }}>
            <p style={{ fontFamily: "var(--font-body)", fontSize: 11.5, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--brass)", margin: 0 }}>Your path starts here</p>
            <p style={{ fontFamily: "var(--font-body)", fontSize: 14, lineHeight: 1.6, color: "var(--lib-on-plum)", margin: "10px 0 0" }}>
              Finish your first lesson and this fills in — the days you&rsquo;ve learned, cards to review, and the topics you want more practice on.
            </p>
          </div>
        ) : (
          <div style={{ visibility: loaded ? "visible" : "hidden" }} aria-hidden={!loaded}>
            <HistoryStrip lessonsDone={eng.ctx.lessonsCompleted} daysThisMonth={activeDaysThisMonth(active)} active={active} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
              <StatBlock
                href="/library/review" eyebrow="Review due" eyebrowColor="#c9a961" count={dueCount}
                caption="cards ready now" background="var(--forest)" border="1px solid rgba(123,160,85,0.42)"
              />
              <StatBlock
                href="/library/review?scope=weak" eyebrow="Weak spots" eyebrowColor="#d4b878" count={weakCount}
                caption="topics to shore up" background="var(--oxblood-deep)" border="1px solid rgba(181,101,74,0.42)"
              />
            </div>
          </div>
        )}
        <Link href="/library/progress" style={{ marginTop: 14, fontFamily: "var(--font-ui)", fontSize: 13, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--brass)", alignSelf: "flex-start" }}>
          All your progress →
        </Link>
      </div>

      {alsoInProgress.length > 0 && (
        <div style={{ gridColumn: "1 / -1" }}>
          <p style={{ fontFamily: "var(--font-ui)", fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700, color: "var(--faint)", margin: "6px 0 12px" }}>Jump back in</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 }}>
            {alsoInProgress.map(({ course, p }) => {
              const total = courseLessons(course).length;
              const done = p.completedLessonIds?.length ?? 0;
              return (
                <Link key={course.id} href={`/library/${course.id}`} className="mp-card-lift" style={{ display: "block", padding: "14px 16px", borderRadius: 16, background: "var(--card)", border: "1px solid var(--hair)", color: "inherit" }}>
                  <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "var(--fg)" }}>{course.title}</span>
                  <span style={{ display: "block", fontSize: 12, color: "var(--muted)", marginTop: 3 }}>
                    Lesson {Math.min(done + 1, total)} of {total} · <span style={{ color: "var(--brass)", fontWeight: 700 }}>Continue →</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

