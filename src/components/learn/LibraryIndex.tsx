"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ReferenceEntry } from "@/lib/learn/types";
import { DOMAINS } from "@/lib/learn/registry";
import { ALL_REFERENCE, domainsWithReference, findEntryByName, referenceByDomain, searchReference } from "@/lib/learn/reference";
import { entryArt } from "@/lib/learn/librarySections";
import { loadMySigns, type MySign } from "@/lib/learn/mySky";
import { Art, SERIF, SectionTitle, TONES, TitleBar, UI, toneStyle } from "./learnUi";
import { SearchField, SearchResults } from "./TopicReference";
import ReferenceSheet from "./ReferenceSheet";

interface Start { entry: ReferenceEntry; role: string }
const pick = (name: string, domain: ReferenceEntry["domain"], role: string): Start[] => {
  const entry = findEntryByName(name, domain);
  return entry ? [{ entry, role }] : [];
};
/** For someone with no saved chart: three good first things to read. */
const FIRST = [...pick("Sun", "astrology", "A planet"), ...pick("The Fool", "tarot", "A tarot card"), ...pick("Full Moon", "almanac", "A Moon phase")];
const SUGGESTED = [...FIRST.map((f) => f.entry), ...pick("Rose Quartz", "crystals", "").map((f) => f.entry)];

/**
 * The Library's first page (picked Dec 29 2026): one search over everything,
 * your own signs, then every topic with its picture.
 */
export default function LibraryIndex() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<ReferenceEntry | null>(null);
  // null until the chart has been looked for, so the row doesn't swap under a finger.
  const [signs, setSigns] = useState<MySign[] | null>(null);
  useEffect(() => {
    let live = true;
    loadMySigns().then((s) => { if (live) setSigns(s); });
    return () => { live = false; };
  }, []);

  const topics = useMemo(() => { const has = domainsWithReference(); return DOMAINS.filter((d) => has.has(d.id)); }, []);
  const mine = useMemo(() => (signs ?? []).flatMap((s) => pick(s.sign, "astrology", s.role)), [signs]);
  const starts = mine.length ? mine : FIRST;
  const searching = query.trim().length > 0;
  const found = useMemo(() => (searching ? searchReference(query) : []), [query, searching]);

  return (
    <main className="min-h-screen lib-felt ln dl">
      <div aria-hidden="true" className="ln-sky" />
      <div className="relative max-w-lg mx-auto">
        <TitleBar title="Library" back="/library" backLabel="Back to Learn" />
        <div style={{ padding: "0 14px 96px" }}>
          <section style={{ ...toneStyle("lav"), borderRadius: 26, padding: "16px 16px 17px", marginTop: 2 }}>
            <h2 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 24, lineHeight: 1.1, margin: "0 3px 12px" }}>What do you want to look up?</h2>
            <SearchField inPanel value={query} onChange={setQuery} placeholder="Try rose quartz or full moon" />
          </section>

          {searching ? (
            <SearchResults entries={found} query={query} suggestions={SUGGESTED} onOpen={setOpen} where />
          ) : (
            <>
              <div style={{ visibility: signs ? "visible" : "hidden" }}>
              <SectionTitle>{mine.length ? "From your chart" : "Good places to start"}</SectionTitle>
              <div className="grid grid-cols-3" style={{ gap: 9 }}>
                {starts.map(({ entry, role }) => {
                  const art = entryArt(entry);
                  return (
                    <button key={role} type="button" onClick={() => setOpen(entry)} className="flex flex-col items-center text-center transition-transform active:scale-[0.97]" style={{ ...toneStyle("cream"), borderRadius: 18, padding: "11px 5px 12px" }}>
                      <span className="flex items-center justify-center" style={{ height: 56 }}>{art && <Art src={art} size={50} />}</span>
                      <span style={{ fontFamily: SERIF, fontSize: 18.5, lineHeight: 1.1, marginTop: 6 }}>{entry.name}</span>
                      <span style={{ fontFamily: UI, fontSize: 12, color: "var(--dl-soft)", marginTop: 2 }}>{role}</span>
                    </button>
                  );
                })}
              </div>
              </div>

              <SectionTitle side={`${ALL_REFERENCE.length} entries`}>All topics</SectionTitle>
              <div className="grid grid-cols-2" style={{ gap: 10 }}>
                {topics.map((d, i) => (
                  <Link key={d.id} href={`/library/d/${d.id}`} className="relative overflow-hidden block transition-transform active:scale-[0.98]" style={{ ...toneStyle(TONES[i % TONES.length]), borderRadius: 20, height: 96, padding: "12px 14px" }}>
                    <span className="block" style={{ fontFamily: SERIF, fontSize: 19.5, lineHeight: 1.08 }}>{d.title}</span>
                    <span className="block" style={{ fontFamily: UI, fontSize: 12.5, marginTop: 3 }}>{referenceByDomain(d.id).length} entries</span>
                    {d.cover && (
                      <Art src={d.cover} size={d.id === "tarot" ? 84 : 46} className="absolute"
                        style={d.id === "tarot" ? { right: 14, bottom: -22, transform: "rotate(7deg)" } : { right: 13, bottom: 9 }} />
                    )}
                  </Link>
                ))}
              </div>
              <p className="text-center" style={{ fontFamily: UI, fontSize: 12.5, lineHeight: 1.5, color: "var(--dl-soft)", margin: "20px 14px 0" }}>
                For learning and reflection. It isn’t medical, legal or financial advice.
              </p>
            </>
          )}
        </div>
      </div>
      <ReferenceSheet entry={open} onClose={() => setOpen(null)} onOpenEntry={setOpen} />
    </main>
  );
}
