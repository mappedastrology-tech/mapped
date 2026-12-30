"use client";

import { MAIN_TOPICS, TOPIC_INFO, type DollyTopic } from "@/lib/dollyTopics";
import FolderArt from "./FolderArt";

/**
 * The four main folders. Small on the first page, where the chat box comes
 * first; larger and counted on the Chats page.
 */
export default function FolderTiles({ counts, large = false, onOpen }: {
  /** Left out until the chats have loaded, so a folder never says 0 by mistake. */
  counts?: Partial<Record<string, number>>;
  large?: boolean;
  onOpen: (topic: DollyTopic) => void;
}) {
  return (
    <div className={large ? "grid grid-cols-2 lg:grid-cols-4 gap-2.5" : "grid grid-cols-4 gap-2"}>
      {MAIN_TOPICS.map((t, i) => {
        const n = counts?.[t] ?? 0;
        const said = counts ? `${n} ${n === 1 ? "chat" : "chats"}` : "";
        return (
          <button
            key={t} type="button" onClick={() => onOpen(t)}
            aria-label={said ? `${TOPIC_INFO[t].label}, ${said}` : `${TOPIC_INFO[t].label} chats`}
            className={`relative overflow-hidden transition-transform active:scale-[0.98] ${large ? "flex flex-col items-start text-left" : "flex flex-col items-center justify-end"}`}
            style={{
              background: `var(--dl-c${i + 1})`, color: `var(--dl-c${i + 1}-ink)`,
              borderRadius: large ? 20 : 16,
              ...(large ? { height: 112, padding: "13px 15px" } : { height: 88, padding: "0 2px 9px", gap: 5 }),
            }}
          >
            {large ? (
              <>
                <span className="block" style={{ fontFamily: "var(--font-serif)", fontSize: 20, lineHeight: 1.05 }}>{TOPIC_INFO[t].label}</span>
                <span className="block" style={{ fontFamily: "var(--font-ui)", fontSize: 12, marginTop: 4 }}>{said}</span>
                <FolderArt folder={t} size={t === "tarot" ? 86 : 62} className="absolute"
                  style={t === "tarot" ? { right: 16, bottom: -14, transform: "rotate(8deg)" } : { right: 12, bottom: 8 }} />
              </>
            ) : (
              <>
                <FolderArt folder={t} size={t === "tarot" ? 50 : 42} />
                <span style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, fontWeight: 500, lineHeight: 1.1 }}>{TOPIC_INFO[t].label}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
