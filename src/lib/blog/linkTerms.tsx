/**
 * Links the first time a post uses a glossary word to that word's page. One
 * link per word per page, so the text stays easy to read. Pass the same
 * `linker` to every paragraph on the page.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import type { Explainer } from "@/lib/blog/explainers";

type Term = Pick<Explainer, "term" | "slug">;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Words that are also everyday English, so they are never linked from the text. */
const STRICT = new Set(["square", "elements", "houses", "aspects", "compatibility", "opposition", "eclipse", "transits"]);

export function termLinker(terms: Term[], limit = 12) {
  const used = new Set<string>();
  // Longest first, so "Mars retrograde" wins over "Retrograde".
  const list = [...terms].sort((a, b) => b.term.length - a.term.length).filter((t) => !STRICT.has(t.slug));
  if (!list.length) return (text: string): ReactNode => text;
  const re = new RegExp(`\\b(${list.map((t) => esc(t.term.replace(/s$/, ""))).join("|")})(s?)\\b`, "gi");
  const find = (w: string) => list.find((t) => t.term.replace(/s$/, "").toLowerCase() === w.toLowerCase());
  return function linkTerms(text: string): ReactNode {
    const out: ReactNode[] = [];
    let last = 0;
    for (const m of text.matchAll(re)) {
      const t = find(m[1]);
      if (!t || used.has(t.slug) || used.size >= limit) continue;
      used.add(t.slug);
      out.push(text.slice(last, m.index), <Link key={t.slug} href={`/glossary/${t.slug}`} className="mw-term">{m[0]}</Link>);
      last = m.index + m[0].length;
    }
    return out.length ? [...out, text.slice(last)] : text;
  };
}
