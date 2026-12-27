"use client";

/**
 * The search box at the top of the blog and glossary side panels. It looks
 * through the words and posts the page already has and lists the matches
 * under the box, so a reader can jump straight to one.
 */
import Link from "next/link";
import { useId, useMemo } from "react";
import { useTypedText } from "@/lib/useTypedText";

export interface SearchItem { label: string; href: string; hint?: string; text?: string }

export default function PaperSearch({ items, placeholder }: { items: SearchItem[]; placeholder: string }) {
  const { text: q, field } = useTypedText();
  const id = useId();
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const starts = items.filter((i) => i.label.toLowerCase().startsWith(s));
    const rest = items.filter((i) => !starts.includes(i) && `${i.label} ${i.text ?? ""}`.toLowerCase().includes(s));
    return [...starts, ...rest].slice(0, 8);
  }, [q, items]);
  return (
    <div className="pp-search" role="search">
      <label htmlFor={id} className="sr-only">{placeholder}</label>
      <input id={id} type="search" {...field} placeholder={placeholder} autoComplete="off" />
      <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M15 15l5.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      {q.trim().length >= 2 && (
        <ul className="pp-hits">
          {hits.length === 0 ? <li className="pp-nohit">Nothing matches that yet.</li> : hits.map((h) => (
            <li key={h.href}><Link href={h.href}><b>{h.label}</b>{h.hint && <small>{h.hint}</small>}</Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}
