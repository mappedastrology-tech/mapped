"use client";

import DollyAvatar from "@/components/DollyAvatar";
import type { DollyTopic } from "@/lib/dollyTopics";
import { QUICK_STARTS } from "@/lib/dollyStarters";
import FolderTiles from "./FolderTiles";
import { Icon } from "./icons";

/**
 * Dolly's first page. The chat box is the biggest thing on it, because
 * starting to talk is what the page is for; the folders sit under it.
 *
 * `composer` is the page's own text box, passed in, so there is one text box
 * and one set of keyboard rules wherever it is drawn.
 */
export default function DollyHome({ name, composer, note, finePrint, last, bottomInset, onAsk, onFolder, onAll }: {
  name: string | null;
  composer: React.ReactNode;
  note: React.ReactNode;
  /** Who the reader is talking to. The same line sits under the chat. */
  finePrint: React.ReactNode;
  last: { title: string; art: React.ReactNode; open: () => void } | null;
  bottomInset: number;
  onAsk: (question: string) => void;
  onFolder: (topic: DollyTopic) => void;
  onAll: () => void;
}) {
  return (
    <div className="dl-noscroll relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-1" style={{ paddingBottom: Math.max(14, bottomInset) }}>
      <div className="mx-auto w-full" style={{ maxWidth: 620 }}>
        <section aria-label="Start a chat" className="dl-rise" style={{ background: "var(--dl-hero)", color: "var(--dl-hero-ink)", border: "1px solid var(--dl-hero-edge)", borderRadius: 28, padding: "20px 16px 16px", boxShadow: "0 8px 22px rgba(60,45,100,.13)" }}>
          <div className="flex items-center gap-3.5 px-1 pb-[15px]">
            <span className="shrink-0 rounded-full" style={{ padding: 3, border: "1.5px solid var(--dl-cta)" }}><DollyAvatar size={52} /></span>
            <p style={{ fontFamily: "var(--font-serif)", fontSize: 24, lineHeight: 1.1, margin: 0 }}>
              What&rsquo;s sitting<br />with you{name ? `, ${name}` : ""}?
            </p>
          </div>
          {composer}
        </section>

        {note}

        <div role="group" aria-label="Quick starts" className="dl-noscroll flex gap-2 overflow-x-auto -mr-4 pr-4 mt-2.5 lg:flex-wrap">
          {QUICK_STARTS.map((q, i) => (
            <button
              key={q.label} type="button" onClick={() => onAsk(q.text)} title={q.text} aria-label={`Ask: ${q.text}`}
              className="shrink-0 transition-transform active:scale-[0.98]"
              style={{ minHeight: 44, borderRadius: 22, padding: "0 16px", fontFamily: "var(--font-ui)", fontSize: 13, fontWeight: 500, background: `var(--dl-c${i + 1})`, color: `var(--dl-c${i + 1}-ink)` }}
            >
              {q.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between mt-2">
          <h2 style={{ fontFamily: "var(--font-heading)", fontSize: 14, letterSpacing: "0.09em", color: "var(--dl-acc)", margin: 0 }}>YOUR CHATS</h2>
          <button type="button" onClick={onAll} className="min-h-[44px] px-1" style={{ fontFamily: "var(--font-ui)", fontSize: 12.5, fontWeight: 600, color: "var(--dl-acc)" }}>See all</button>
        </div>
        <FolderTiles onOpen={onFolder} />

        {last && (
          <button
            type="button" onClick={last.open}
            className="w-full text-left flex items-center gap-3 mt-2.5 transition-transform active:scale-[0.99]"
            style={{ background: "var(--dl-card)", border: "1px solid var(--dl-edge)", borderRadius: 20, padding: "11px 16px", minHeight: 62 }}
          >
            <span className="shrink-0 flex justify-center" style={{ width: 38 }}>{last.art}</span>
            <span className="flex-1 min-w-0">
              <span className="block truncate" style={{ fontFamily: "var(--font-serif)", fontSize: 17, lineHeight: 1.2, color: "var(--dl-ink)" }}>{last.title}</span>
              <span className="block" style={{ fontFamily: "var(--font-ui)", fontSize: 12.5, color: "var(--dl-soft)", marginTop: 2 }}>Pick up where you left off</span>
            </span>
            <span style={{ color: "var(--dl-soft)" }}><Icon name="chevron" size={16} /></span>
          </button>
        )}
        <div className="mt-4 px-6">{finePrint}</div>
      </div>
    </div>
  );
}
