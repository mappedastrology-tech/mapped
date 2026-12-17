"use client";

/**
 * ConnectionsLanding — the first screen of the Connections tab (/maps).
 *
 * A short night sky at the top with the whole constellation in it, then the
 * people in your orbit in night-sky cards, one card per group, each person on
 * a row big enough to read and tap: their name, and under it who they are to
 * you (Father, Brother, Friend).
 *
 * It replaced landing straight on the pannable NightSky. That map had to zoom
 * out to fit a phone, which took names down to about 6px, and it showed first
 * names only, so a father and a son with the same name were two identical
 * stars. The relationship line under every name is what tells them apart. The
 * pannable map is still here: the corner button on the sky opens it full
 * screen.
 *
 * On a laptop (lg+) the cards sit three across under a wide sky: Partner and
 * Your places, then Family, then Friends.
 *
 * Presentational only — data and navigation live in the Maps page.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { SkyPerson } from "./NightSky";

/**
 * Group colours. Lighter than the NightSky originals so names and borders
 * read on the night-sky cards (the old #7A8AB8 friends blue was too dim for
 * text on this background).
 */
const GROUP_META: Record<string, { label: string; color: string }> = {
  circle: { label: "Partner", color: "#d9a191" },
  origin: { label: "Family", color: "#aab5d8" },
  friend: { label: "Friends", color: "#93a5d6" },
};
const PLACES_COLOR = "#c9a961";

const ADD_OPTIONS: { cat: string; label: string; hint: string }[] = [
  { cat: "circle", label: "Your Home", hint: "Partner & children" },
  { cat: "origin", label: "Origin Family", hint: "Parents, siblings…" },
  { cat: "friend", label: "Friend", hint: "Anyone else" },
];

/** More stars than this and the sky drops the names under them; the cards below always have them. */
const SKY_NAMES_UP_TO = 12;

export interface LandingPerson extends SkyPerson {
  /** Who they are to you, as picked when they were added: "Father", "Brother", "Friend". */
  relation: string;
}

type Pt = { x: number; y: number };
type SkyStar = { id: string; name: string; color: string; group: string; at: Pt };

/**
 * Lay the constellation out in percentages of the sky box, so it fits a phone
 * band and a laptop band alike without zooming. You in the middle, your home
 * above, family to the left, friends to the right, your places below.
 */
function skyLayout(people: LandingPerson[]): { stars: SkyStar[]; firstOf: Record<string, Pt> } {
  const groups: Record<string, LandingPerson[]> = { circle: [], origin: [], friend: [] };
  people.forEach((p) => (groups[p.group] || groups.friend).push(p));
  const stars: SkyStar[] = [];
  const firstOf: Record<string, Pt> = {};

  // Your home: a short row across the top.
  const home = groups.circle;
  home.forEach((p, i) => {
    const span = Math.min(30, (home.length - 1) * 12);
    const x = home.length === 1 ? 50 : 50 - span / 2 + (span * i) / (home.length - 1);
    stars.push({ id: p.id, name: p.name, color: GROUP_META.circle.color, group: "circle", at: { x, y: 10 } });
  });
  if (home.length) firstOf.circle = stars[0].at;

  // Family left, friends right. Each side is one chain that steps outward from
  // You and zigzags between rows, so the threads never cross and neighbouring
  // names sit on different rows instead of on top of each other.
  const side = (g: "origin" | "friend", near: number, far: number) => {
    const arr = groups[g];
    if (!arr.length) return;
    const rowsY = arr.length > 8 ? [26, 50, 74] : [32, 68];
    arr.forEach((p, i) => {
      const t = arr.length === 1 ? 0 : i / (arr.length - 1);
      const x = near + (far - near) * t;
      const y = rowsY[i % rowsY.length];
      stars.push({ id: p.id, name: p.name, color: GROUP_META[g].color, group: g, at: { x, y } });
    });
    firstOf[g] = stars[stars.length - arr.length].at;
  };
  side("origin", 37, 9);
  side("friend", 63, 91);
  return { stars, firstOf };
}

export default function ConnectionsLanding({
  people,
  userSun,
  hasChart,
  onSelectPerson,
  onSelectSelf,
  onSelectGroup,
  onAdd,
  onOpenPlaces,
  onOpenSky,
}: {
  people: LandingPerson[];
  userSun: string | null;
  hasChart: boolean;
  onSelectPerson: (id: string) => void;
  onSelectSelf: () => void;
  onSelectGroup: (group: string) => void;
  onAdd: (category: string) => void;
  onOpenPlaces: () => void;
  onOpenSky: () => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const addRef = useRef<HTMLDivElement>(null);

  // Close the add menu on a tap anywhere else.
  useEffect(() => {
    if (!addOpen) return;
    const off = (e: PointerEvent) => { if (!addRef.current?.contains(e.target as Node)) setAddOpen(false); };
    window.addEventListener("pointerdown", off);
    return () => window.removeEventListener("pointerdown", off);
  }, [addOpen]);

  const { stars, firstOf } = skyLayout(people);
  const showNames = stars.length <= SKY_NAMES_UP_TO;
  const YOU: Pt = { x: 50, y: 44 };
  const PLACES: Pt = { x: 50, y: 82 };
  const byGroup = (g: string) => people.filter((p) => p.group === g);
  const home = byGroup("circle");
  const homeLabel = home.length && home.every((p) => p.relation.toLowerCase() === "partner") ? "Partner" : "Your home";

  const row = (p: { id: string; name: string; relation: string }, color: string, onClick: () => void, first: boolean, icon?: ReactNode) => (
    <button
      key={p.id}
      onClick={onClick}
      className="w-full flex items-center text-left"
      style={{ gap: 13, padding: "10px 4px", minHeight: 60, background: "none", border: "none", borderTop: first ? "none" : "1px solid rgba(232,223,196,.1)", cursor: "pointer", color: "inherit" }}
    >
      <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 999, flex: "0 0 auto", display: "grid", placeItems: "center", border: `1.5px solid ${color}`, color, background: "rgba(14,18,32,.75)", boxShadow: `0 0 16px -2px ${color}`, fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 15 }}>
        {icon ?? p.name.charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate" style={{ fontFamily: "var(--font-ui)", fontSize: 16, fontWeight: 600, color: "#f4ecda", lineHeight: 1.2 }}>{p.name}</span>
        <span className="block truncate" style={{ fontFamily: "var(--font-ui)", fontSize: 13, fontWeight: 500, color: "#c9bda5", lineHeight: 1.3, marginTop: 2 }}>{p.relation}</span>
      </span>
      <span aria-hidden="true" style={{ color: "#a99e8b", fontSize: 20 }}>›</span>
    </button>
  );

  const card = (key: string, label: string, color: string, rows: ReactNode, link?: ReactNode) => (
    <section key={key} aria-label={label} className="relative overflow-hidden" style={{ borderRadius: 20, border: "1px solid rgba(226,199,133,.28)", background: "#0d1120", boxShadow: "0 14px 36px rgba(0,0,0,.45)", marginBottom: 12 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/night-sky.webp" alt="" aria-hidden="true" width={1023} height={1537} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.7 }} />
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(8,8,18,.25), rgba(8,8,18,.65))" }} />
      <div className="relative" style={{ padding: "14px 14px 4px" }}>
        <div className="flex items-baseline justify-between" style={{ marginBottom: 4 }}>
          <h2 style={{ margin: 0, fontFamily: "var(--font-ui)", fontSize: 12, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color }}>{label}</h2>
          {link}
        </div>
        <div>{rows}</div>
      </div>
    </section>
  );

  const familyCount = byGroup("origin").length;
  const friendCount = byGroup("friend").length;

  const homeCard = home.length
    ? card("circle", homeLabel, GROUP_META.circle.color, home.map((p, i) => row(p, GROUP_META.circle.color, () => onSelectPerson(p.id), i === 0)))
    : null;
  const placesCard = card(
    "places", "Your places", PLACES_COLOR,
    row({ id: "places", name: "Your places map", relation: "Where your chart lands on Earth" }, PLACES_COLOR, onOpenPlaces, true,
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z" /></svg>),
  );
  const familyCard = familyCount
    ? card("origin", `Family · ${familyCount}`, GROUP_META.origin.color,
        byGroup("origin").map((p, i) => row(p, GROUP_META.origin.color, () => onSelectPerson(p.id), i === 0)),
        <button onClick={() => onSelectGroup("origin")} style={{ background: "none", border: "none", padding: "6px 0", cursor: "pointer", fontFamily: "var(--font-ui)", fontSize: 13, fontWeight: 600, color: "#e2c785" }}>Traits &amp; patterns ›</button>)
    : null;
  const friendsCard = friendCount
    ? card("friend", `Friends · ${friendCount}`, GROUP_META.friend.color, byGroup("friend").map((p, i) => row(p, GROUP_META.friend.color, () => onSelectPerson(p.id), i === 0)))
    : null;

  const skyStar = (s: { at: Pt; color: string; label: string; size: number; onClick: () => void; inner: ReactNode; aria: string }, key: string) => (
    <button
      key={key}
      onClick={s.onClick}
      aria-label={s.aria}
      style={{ position: "absolute", left: `${s.at.x}%`, top: `${s.at.y}%`, transform: "translate(-50%,-50%)", display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", padding: 4, cursor: "pointer", color: "inherit" }}
    >
      <span style={{ position: "relative", width: s.size, height: s.size, display: "grid", placeItems: "center" }}>
        <span aria-hidden="true" style={{ position: "absolute", inset: -8, borderRadius: 999, background: `radial-gradient(circle, ${s.color}88, transparent 70%)` }} />
        <span style={{ position: "relative", width: "100%", height: "100%", borderRadius: 999, display: "grid", placeItems: "center", background: "rgba(14,18,32,.72)", border: `1.5px solid ${s.color}`, color: s.color, fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: Math.round(s.size * 0.4) }}>{s.inner}</span>
      </span>
      {s.label && (
        <span style={{ marginTop: 5, fontFamily: "var(--font-ui)", fontSize: 12, fontWeight: 600, color: "#f4ecda", whiteSpace: "nowrap", textShadow: "0 1px 8px rgba(0,0,0,.95), 0 0 2px rgba(0,0,0,.9)" }}>{s.label}</span>
      )}
    </button>
  );

  return (
    <div className="w-full">
      {/* ── Sky ── */}
      <div className="relative overflow-hidden h-[300px] lg:h-[320px] lg:rounded-3xl lg:mt-4" style={{ background: "#0E1220", borderBottom: "1px solid rgba(226,199,133,.22)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/night-sky.webp" alt="" aria-hidden="true" width={1023} height={1537} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.9 }} />
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(5,5,15,.2), rgba(5,5,15,.55))" }} />
        <div aria-hidden="true" className="hidden lg:block" style={{ position: "absolute", inset: 0, borderRadius: 24, border: "1px solid rgba(226,199,133,.26)", pointerEvents: "none" }} />

        <div className="absolute left-5 top-4 lg:left-8 lg:top-7" style={{ zIndex: 2, pointerEvents: "none" }}>
          <h1 className="text-[31px] lg:text-[44px]" style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, lineHeight: 1.05, color: "#f3ead8" }}>
            Your <i style={{ color: "#e2c785" }}>connections</i>
          </h1>
          <p className="hidden lg:block" style={{ margin: "6px 0 0", fontFamily: "var(--font-ui)", fontSize: 15, color: "#c9bda5" }}>Click a star or a name to see how you two fit.</p>
        </div>

        {/* Constellation: You, threads to the first star of each group, and the groups as chains. */}
        <div className="absolute left-0 right-0 top-[44px] bottom-[6px] lg:left-[36%] lg:right-[12%] lg:top-[10px]" style={{ zIndex: 1 }}>
          <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            {Object.entries(firstOf).map(([g, p]) => (
              <line key={`t-${g}`} x1={YOU.x} y1={YOU.y} x2={p.x} y2={p.y} stroke={GROUP_META[g].color} strokeOpacity=".5" strokeWidth="1" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
            ))}
            <line x1={YOU.x} y1={YOU.y} x2={PLACES.x} y2={PLACES.y} stroke={PLACES_COLOR} strokeOpacity=".35" strokeWidth="1" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
            {stars.map((s, i) => {
              const next = stars[i + 1];
              if (!next || next.group !== s.group) return null;
              return <line key={`c-${s.id}`} x1={s.at.x} y1={s.at.y} x2={next.at.x} y2={next.at.y} stroke={s.color} strokeOpacity=".4" strokeWidth="1" vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
          {skyStar({ at: YOU, color: "#e2c785", label: "You", size: 36, onClick: onSelectSelf, inner: <span aria-hidden="true">{"☉\uFE0E"}</span>, aria: hasChart && userSun ? `You, ${userSun} sun` : "You" }, "you")}
          {stars.map((s) => skyStar({ at: s.at, color: s.color, label: showNames ? s.name.split(" ")[0] : "", size: 26, onClick: () => onSelectPerson(s.id), inner: s.name.charAt(0).toUpperCase(), aria: s.name }, s.id))}
          {skyStar({ at: PLACES, color: PLACES_COLOR, label: "Places", size: 26, onClick: onOpenPlaces, aria: "Your places map",
            inner: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z" /></svg> }, "places")}
        </div>

        {/* Open the full, pannable sky */}
        <button onClick={onOpenSky} aria-label="Open the full sky" className="absolute right-3.5 top-3.5" style={{ zIndex: 3, width: 44, height: 44, borderRadius: 999, background: "rgba(20,26,42,.7)", border: "1px solid rgba(201,169,97,.3)", display: "grid", placeItems: "center", color: "#c9a961", cursor: "pointer" }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
        </button>

        {/* Add someone */}
        <div ref={addRef} className="absolute right-3.5 bottom-3.5" style={{ zIndex: 4 }}>
          {addOpen && (
            <div role="menu" style={{ position: "absolute", right: 0, bottom: 54, width: 220, borderRadius: 16, background: "rgba(20,26,42,.97)", border: "1px solid rgba(201,169,97,.22)", boxShadow: "0 14px 40px rgba(0,0,0,.5)", overflow: "hidden" }}>
              {ADD_OPTIONS.map((o) => (
                <button key={o.cat} role="menuitem" onClick={() => { setAddOpen(false); onAdd(o.cat); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "11px 14px", minHeight: 48, background: "none", border: "none", borderBottom: "1px solid rgba(232,223,196,.08)", cursor: "pointer", color: "#e8dfc4" }}>
                  <span style={{ fontFamily: "var(--font-ui)", fontSize: 14, fontWeight: 600, display: "block" }}>{o.label}</span>
                  <span style={{ fontFamily: "var(--font-ui)", fontSize: 12, color: "#b5a682" }}>{o.hint}</span>
                </button>
              ))}
            </div>
          )}
          <button onClick={() => setAddOpen((v) => !v)} aria-expanded={addOpen} aria-haspopup="menu" style={{ display: "flex", alignItems: "center", gap: 7, height: 44, padding: "0 16px", borderRadius: 999, background: "#c9a961", color: "#21170d", border: "none", cursor: "pointer", fontFamily: "var(--font-ui)", fontSize: 14, fontWeight: 700, boxShadow: "0 8px 22px rgba(201,169,97,.35)" }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            <span className="lg:hidden">Add</span><span className="hidden lg:inline">Add someone</span>
          </button>
        </div>
      </div>

      {/* ── People ── */}
      <div className="px-4 pt-3.5 lg:px-0 lg:pt-5">
        {people.length === 0 ? (
          <p style={{ margin: "8px 4px 16px", fontFamily: "var(--font-ui)", fontSize: 15, lineHeight: 1.5, color: "#cdbfa6" }}>
            Add the people in your life and they&rsquo;ll join your sky as stars. Use the Add button on the sky.
          </p>
        ) : null}
        {/* Phone: one column. Laptop: Partner and Your places, then Family, then Friends. */}
        <div className="grid grid-cols-1 lg:grid-cols-3 lg:gap-5 items-start">
          <div>
            {homeCard}
            <div className="hidden lg:block">{placesCard}</div>
          </div>
          <div>{familyCard}</div>
          <div>{friendsCard}</div>
        </div>
        <div className="lg:hidden">{placesCard}</div>
      </div>
    </div>
  );
}
