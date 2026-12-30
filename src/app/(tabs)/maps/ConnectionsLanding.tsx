"use client";

/**
 * ConnectionsLanding — the first screen of the Connections tab (/maps).
 *
 * A family tree at the top: you, large, and a labelled row of people for each group
 * (Partner, Family, Friends), every one a button you can tap. Under it the
 * same people in cards, one card per group, each person on a row big enough
 * to read and tap: their name, and under it who they are to you (Father,
 * Brother, Friend). That relationship line is what tells apart two people
 * with the same name, such as a father and a son.
 *
 * On a laptop (lg+) the cards sit three across: Partner and Your places, then
 * Family, then Friends.
 *
 * Presentational only — data and navigation live in the Maps page.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import ConnectionsTree, { GROUP_COLORS, type TreePerson, type TreeYou } from "./ConnectionsTree";

const GROUP_META: Record<string, { color: string }> = {
  circle: { color: GROUP_COLORS.circle },
  origin: { color: GROUP_COLORS.origin },
  friend: { color: GROUP_COLORS.friend },
};
const PLACES_COLOR = "#c9a961";

const ADD_OPTIONS: { cat: string; label: string; hint: string }[] = [
  { cat: "circle", label: "Your Home", hint: "Partner & children" },
  { cat: "origin", label: "Origin Family", hint: "Parents, siblings…" },
  { cat: "friend", label: "Friend", hint: "Anyone else" },
];

export type LandingPerson = TreePerson;

export default function ConnectionsLanding({
  people,
  onSelectPerson,
  onSelectSelf,
  onSelectGroup,
  onAdd,
  onOpenPlaces,
  onOpenYear,
  onEditChart,
  you,
}: {
  people: LandingPerson[];
  you: TreeYou;
  onSelectPerson: (id: string) => void;
  onSelectSelf: () => void;
  onSelectGroup: (group: string) => void;
  onAdd: (category: string) => void;
  onOpenPlaces: () => void;
  onOpenYear: () => void;
  onEditChart: () => void;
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

  return (
    <div className="w-full">
      {/* ── Title and Add ── */}
      <div className="flex items-center justify-between px-4 pt-4 pb-4 lg:px-0 lg:pt-6 lg:pb-4" style={{ gap: 12 }}>
        <div className="min-w-0">
          <h1 className="text-[31px] lg:text-[44px]" style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, lineHeight: 1.05, color: "#f3ead8" }}>
            Your <i style={{ color: "#e2c785" }}>connections</i>
          </h1>
          <p className="hidden lg:block" style={{ margin: "6px 0 0", fontFamily: "var(--font-ui)", fontSize: 15, color: "#c9bda5" }}>Click anyone to see more about them.</p>
        </div>
        <div ref={addRef} className="relative" style={{ zIndex: 20, flex: "0 0 auto" }}>
          <button onClick={() => setAddOpen((v) => !v)} aria-expanded={addOpen} aria-haspopup="menu" style={{ display: "flex", alignItems: "center", gap: 7, height: 44, padding: "0 16px", borderRadius: 999, background: "#c9a961", color: "#21170d", border: "none", cursor: "pointer", fontFamily: "var(--font-ui)", fontSize: 14, fontWeight: 700, boxShadow: "0 8px 22px rgba(201,169,97,.35)" }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            <span className="lg:hidden">Add</span><span className="hidden lg:inline">Add someone</span>
          </button>
          {addOpen && (
            <div role="menu" style={{ position: "absolute", right: 0, top: 52, width: 220, borderRadius: 16, background: "rgba(20,26,42,.97)", border: "1px solid rgba(201,169,97,.22)", boxShadow: "0 14px 40px rgba(0,0,0,.5)", overflow: "hidden" }}>
              {ADD_OPTIONS.map((o) => (
                <button key={o.cat} role="menuitem" onClick={() => { setAddOpen(false); onAdd(o.cat); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "11px 14px", minHeight: 48, background: "none", border: "none", borderBottom: "1px solid rgba(232,223,196,.08)", cursor: "pointer", color: "#e8dfc4" }}>
                  <span style={{ fontFamily: "var(--font-ui)", fontSize: 14, fontWeight: 600, display: "block" }}>{o.label}</span>
                  <span style={{ fontFamily: "var(--font-ui)", fontSize: 12, color: "#b5a682" }}>{o.hint}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Family tree: tap anyone to open them ── */}
      <div className="px-3 lg:px-0">
        <ConnectionsTree
          people={people}
          homeLabel={homeLabel}
          you={you}
          onOpenYear={onOpenYear}
          onEditChart={onEditChart}
          onSelectPerson={onSelectPerson}
          onSelectSelf={onSelectSelf}
          onOpenPlaces={onOpenPlaces}
        />
      </div>

      {/* ── People ── */}
      <div className="px-4 pt-3.5 lg:px-0 lg:pt-5">
        {people.length === 0 ? (
          <p style={{ margin: "8px 4px 16px", fontFamily: "var(--font-ui)", fontSize: 15, lineHeight: 1.5, color: "#cdbfa6" }}>
            Add the people in your life and they&rsquo;ll join your tree. Use the Add button at the top.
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
