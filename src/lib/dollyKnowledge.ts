/**
 * Dolly's reference knowledge for one question.
 *
 * Until Dec 2026 this queried the kb_passages table (562 distilled book
 * passages) with an any-word full-text search, which pulled unrelated
 * passages for most questions outside astrology and never reached the app's
 * own content. It now searches lib/dolly/knowledgeIndex — the book passages
 * plus the tarot meanings, numerology, Human Design, rituals and
 * correspondences, the Learn courses, the Library, the glossary and the
 * practice notes — in memory, with a relevance floor.
 *
 * The kb_passages table stays in the database (nothing else reads it); the
 * passages Dolly searches are the same rows, exported to
 * lib/dolly/bookPassages.json by scripts/ingest/exportPassagesJson.mjs.
 */
import { buildKnowledgeBlock } from "@/lib/dolly/knowledgeIndex";

/**
 * The question to search with. A short follow-up ("and reversed?", "what
 * about for my sister?") carries little on its own, so the previous thing
 * they asked is searched alongside it.
 */
export function knowledgeQuery(message: string, history: { role: string; content: string }[] = []): string {
  const m = (message || "").trim();
  if (m.length >= 60) return m;
  const prev = [...history].reverse().find((h) => h?.role === "user" && typeof h.content === "string" && h.content.trim());
  return prev ? `${m} ${prev.content.slice(0, 300)}` : m;
}

/**
 * The knowledge block for this question, or "" when nothing in the library is
 * a good match (she then answers from her own general knowledge). Never
 * throws: retrieval must never break a conversation.
 */
export function retrieveDollyKnowledge(
  message: string,
  history: { role: string; content: string }[] = [],
  opts: { limit?: number; budget?: number } = {},
): string {
  try {
    return buildKnowledgeBlock(knowledgeQuery(message, history), opts);
  } catch {
    return "";
  }
}
