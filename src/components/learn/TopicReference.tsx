"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { LearnDomain, ReferenceEntry } from "@/lib/learn/types";
import { DOMAINS } from "@/lib/learn/registry";
import { searchReference, referenceByDomain } from "@/lib/learn/reference";
import { entryArt, entryLabel, librarySections, type LibrarySection } from "@/lib/learn/librarySections";
import { Icon } from "@/components/dolly/icons";
import { Art, SERIF, SectionTitle, UI, toneStyle, type Tone } from "./learnUi";

/** The search field, the same on the Library's first page and inside a topic. */
export function SearchField({ value, onChange, placeholder, inPanel = false }: { value: string; onChange: (v: string) => void; placeholder: string; inPanel?: boolean }) {
  return (
    <div className="dl-composer flex items-center" style={{ gap: 10, minHeight: 50, borderRadius: 25, padding: "0 6px 0 18px", background: inPanel ? "var(--dl-field)" : "var(--dl-card)", color: inPanel ? "var(--dl-field-hint)" : "var(--dl-soft)", boxShadow: "0 0 0 1px var(--ln-edge)" }}>
      <Icon name="search" size={18} />
      <input
        type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        autoComplete="off" autoCorrect="off" spellCheck={false}
        className={`flex-1 min-w-0 bg-transparent outline-none ${inPanel ? "dl-field-text" : "ln-search"}`}
        style={{ fontFamily: UI, fontSize: 16, color: inPanel ? "var(--dl-field-ink)" : "var(--dl-ink)" }}
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"><Icon name="close" size={16} /></button>
      )}
    </div>
  );
}

/** Entries as rows on one panel. `where` names the topic, for a search across all of them. */
export function EntryRows({ entries, onOpen, where = false, category = false }: { entries: ReferenceEntry[]; onOpen: (e: ReferenceEntry) => void; where?: boolean; category?: boolean }) {
  return (
    <div style={{ ...toneStyle("cream"), borderRadius: 20, padding: "2px 15px" }}>
      {entries.map((e, i) => {
        const art = entryArt(e) ?? (where ? DOMAINS.find((d) => d.id === e.domain)?.cover : undefined);
        const lead = where ? DOMAINS.find((d) => d.id === e.domain)?.title : category ? e.category : undefined;
        return (
          <button key={e.id} type="button" onClick={() => onOpen(e)} className="w-full text-left flex items-center active:opacity-75 transition-opacity" style={{ gap: 12, minHeight: 60, padding: "8px 0", borderTop: i ? "1px solid var(--dl-line)" : undefined, color: "inherit" }}>
            {art && <span className="shrink-0 flex justify-center" style={{ width: 42 }}><Art src={art} size={38} /></span>}
            <span className="flex-1 min-w-0">
              <span className="block" style={{ fontFamily: SERIF, fontSize: 18, lineHeight: 1.15 }}>
                {entryLabel(e)}
                {e.safety && <span style={{ fontFamily: UI, fontSize: 11.5, fontWeight: 600, color: "var(--dl-acc)", marginLeft: 8 }}>Safety note</span>}
              </span>
              <span className="block truncate" style={{ fontFamily: UI, fontSize: 13, color: "var(--dl-soft)", marginTop: 2 }}>{lead ? `${lead}. ` : ""}{e.summary}</span>
            </span>
            <Icon name="chevron" size={16} />
          </button>
        );
      })}
    </div>
  );
}

function ArtGrid({ entries, tone, onOpen }: { entries: ReferenceEntry[]; tone: Tone; onOpen: (e: ReferenceEntry) => void }) {
  return (
    <div className="grid grid-cols-4" style={{ ...toneStyle(tone), borderRadius: 22, padding: "10px 6px", rowGap: 4 }}>
      {entries.map((e) => {
        const art = entryArt(e);
        return (
          <button key={e.id} type="button" onClick={() => onOpen(e)} className="flex flex-col items-center justify-start min-w-0 transition-transform active:scale-95" style={{ padding: "7px 1px", color: "inherit" }}>
            <span className="flex items-center justify-center" style={{ height: 48 }}>{art && <Art src={art} size={44} />}</span>
            <span className="text-center" style={{ fontFamily: UI, fontSize: 12.5, fontWeight: 500, lineHeight: 1.2, marginTop: 6 }}>{entryLabel(e).replace(/ Chakra$/, "")}</span>
          </button>
        );
      })}
    </div>
  );
}

function CardGrid({ entries, suit, onOpen }: { entries: ReferenceEntry[]; suit?: string; onOpen: (e: ReferenceEntry) => void }) {
  return (
    <div className="grid grid-cols-4" style={{ ...toneStyle("lav"), borderRadius: 22, padding: "12px 8px", gap: "12px 4px" }}>
      {entries.map((e) => (
        <button key={e.id} type="button" onClick={() => onOpen(e)} aria-label={e.name} className="flex flex-col items-center min-w-0 transition-transform active:scale-95" style={{ color: "inherit" }}>
          <Art src={entryArt(e) ?? "/images/tarot/backside.webp"} size={104} />
          <span className="text-center" style={{ fontFamily: UI, fontSize: 12, fontWeight: 500, lineHeight: 1.2, marginTop: 6 }}>{suit ? e.name.replace(` of ${suit}`, "") : e.name}</span>
        </button>
      ))}
    </div>
  );
}

/** Which section the reader has scrolled to, for the pinned row. */
function useSection(sections: LibrarySection[], pinned: React.RefObject<HTMLDivElement | null>, on: boolean) {
  const [at, setAt] = useState(sections[0]?.id ?? "");
  useEffect(() => {
    if (!on) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = (pinned.current?.getBoundingClientRect().bottom ?? 0) + 24;
      let now = sections[0]?.id ?? "";
      for (const s of sections) {
        const el = document.getElementById(`lib-${s.id}`);
        if (el && el.getBoundingClientRect().top <= line) now = s.id;
      }
      setAt(now);
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(read); };
    // Captured, so it hears the phone's own scroll box as well as a laptop's window.
    window.addEventListener("scroll", queue, { capture: true, passive: true });
    read();
    return () => { window.removeEventListener("scroll", queue, { capture: true }); cancelAnimationFrame(frame); };
  }, [sections, pinned, on]);
  return [at, setAt] as const;
}

/**
 * Inside a Library topic (picked Dec 29 2026): search, a pinned row of the
 * topic's sections, and each section on a panel of its own.
 */
export default function TopicReference({ domain, onOpen }: { domain: LearnDomain; onOpen: (e: ReferenceEntry) => void }) {
  const [query, setQuery] = useState("");
  const pinned = useRef<HTMLDivElement>(null);
  const sections = useMemo(() => librarySections(domain), [domain]);
  const searching = query.trim().length > 0;
  const found = useMemo(() => (searching ? searchReference(query, domain) : []), [query, searching, domain]);
  const [at, setAt] = useSection(sections, pinned, !searching);
  const title = DOMAINS.find((d) => d.id === domain)?.title ?? "";
  const letters = sections[0]?.id.startsWith("letter-");

  useEffect(() => {
    const box = pinned.current?.firstElementChild as HTMLElement | null;
    const chip = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && chip) box.scrollTo({ left: chip.offsetLeft - (box.clientWidth - chip.offsetWidth) / 2 });
  }, [at]);

  const jump = (id: string) => {
    const el = document.getElementById(`lib-${id}`);
    if (!el) return;
    el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
    setAt(id);
  };

  return (
    <>
      <div className="relative max-w-lg mx-auto" style={{ padding: "2px 14px 12px" }}>
        <SearchField value={query} onChange={setQuery} placeholder={`Search ${title.toLowerCase()}`} />
      </div>
      {!searching && sections.length > 1 && (
        <nav ref={pinned} aria-label="Sections" className="ln-pinned">
          <div className="dl-noscroll relative max-w-lg mx-auto flex overflow-x-auto" style={{ gap: 7, padding: "8px 14px" }}>
            {sections.map((s) => {
              const on = at === s.id;
              return (
                <button key={s.id} type="button" onClick={() => jump(s.id)} aria-current={on ? "true" : undefined} className="shrink-0 whitespace-nowrap flex items-center justify-center"
                  style={{ minHeight: 44, minWidth: 44, borderRadius: 22, padding: letters ? "0 12px" : "0 16px", fontFamily: UI, fontSize: 14, fontWeight: on ? 600 : 500, ...toneStyle(on ? "lav" : "cream"), ...(on ? { boxShadow: "0 0 0 1.5px var(--ln-ring)" } : {}) }}>
                  {s.chip}
                </button>
              );
            })}
          </div>
        </nav>
      )}
      <div className="relative max-w-lg mx-auto" style={{ padding: "0 14px" }}>
        {searching ? (
          <SearchResults entries={found} query={query} suggestions={referenceByDomain(domain).slice(0, 6)} onOpen={onOpen} category />
        ) : sections.map((s, i) => (
          <section key={s.id} id={`lib-${s.id}`} tabIndex={-1} aria-label={s.title} className="outline-none" style={{ scrollMarginTop: "calc(var(--lib-topbar, 77px) + 68px)" }}>
            <SectionTitle style={{ margin: "18px 2px 8px" }}>{s.title}</SectionTitle>
            {s.note && <p style={{ fontFamily: UI, fontSize: 13.5, lineHeight: 1.45, color: "var(--dl-soft)", margin: "-3px 2px 9px" }}>{s.note}</p>}
            {s.view === "art" ? <ArtGrid entries={s.entries} tone={i % 2 ? "peach" : "lav"} onOpen={onOpen} />
              : s.view === "cards" ? <CardGrid entries={s.entries} suit={s.id === "major" ? undefined : s.title} onOpen={onOpen} />
              : <EntryRows entries={s.entries} onOpen={onOpen} category={letters} />}
          </section>
        ))}
      </div>
    </>
  );
}

/** What a search found, or a few real entries when it found nothing. */
export function SearchResults({ entries, query, suggestions, onOpen, where, category, limit = 60 }: {
  entries: ReferenceEntry[]; query: string; suggestions: ReferenceEntry[]; onOpen: (e: ReferenceEntry) => void; where?: boolean; category?: boolean; limit?: number;
}) {
  if (entries.length === 0) {
    return (
      <div role="status" style={{ ...toneStyle("cream"), borderRadius: 20, padding: "17px 17px 18px", marginTop: 14 }}>
        <p style={{ fontFamily: SERIF, fontSize: 20, margin: "0 0 3px" }}>Nothing for “{query.trim()}” yet</p>
        <p style={{ fontFamily: UI, fontSize: 13.5, color: "var(--dl-soft)", margin: "0 0 12px" }}>Check the spelling, or open one of these.</p>
        <div className="flex flex-wrap" style={{ gap: 8 }}>
          {suggestions.map((e) => (
            <button key={e.id} type="button" onClick={() => onOpen(e)} style={{ minHeight: 44, padding: "0 16px", borderRadius: 22, fontFamily: UI, fontSize: 14, fontWeight: 500, ...toneStyle("lav") }}>{entryLabel(e)}</button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <>
      <p role="status" style={{ fontFamily: UI, fontSize: 13, color: "var(--dl-soft)", margin: "14px 3px 8px" }}>
        {entries.length} {entries.length === 1 ? "match" : "matches"}{entries.length > limit ? `, and here are the closest ${limit}` : ""}
      </p>
      <EntryRows entries={entries.slice(0, limit)} onOpen={onOpen} where={where} category={category} />
    </>
  );
}
