"use client";

/**
 * The homepage's live parts: this week's outlook and the newest glossary
 * pages. Read in the browser with the public key (the database only returns
 * published rows), so the homepage itself can stay a fast static page.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

interface Post { slug: string; title: string; dek: string; hero_image: string | null; sections: { at: string; heading: string; plainName: string }[] }
interface Term { slug: string; title: string }

function weekday(iso: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", weekday: "long" }).format(new Date(iso));
}

export function LatestOutlook() {
  const [post, setPost] = useState<Post | null | undefined>(undefined);
  useEffect(() => {
    supabase.from("blog_posts").select("slug, title, dek, hero_image, sections").eq("kind", "week-ahead").eq("status", "published")
      .order("published_at", { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => setPost((data as Post) ?? null), () => setPost(null));
  }, []);

  if (post === undefined) return <div className="h-[260px]" aria-hidden />;
  if (!post) {
    return (
      <p className="text-[17px]" style={{ color: "#c4b8a0" }}>
        The first weekly outlook comes out on Sunday morning. Sign up and it will be in your inbox.
      </p>
    );
  }
  return (
    <Link href={`/blog/${post.slug}`} className="block group">
      <h3 className="text-[30px] sm:text-[36px] leading-[1.08]" style={{ fontFamily: "var(--font-display)", color: "#EDE6D6" }}>
        {post.title.replace(/^The week ahead:\s*/i, "")}
      </h3>
      <p className="mt-3 text-[16px] max-w-[34em]" style={{ color: "#c4b8a0" }}>{post.dek}</p>
      <ul className="mt-6">
        {post.sections.slice(0, 4).map((s) => (
          <li key={s.at} className="grid grid-cols-[110px_1fr] gap-4 py-3" style={{ borderTop: "1px solid #3a332b" }}>
            <span className="text-[12px] uppercase tracking-[0.12em] pt-1" style={{ color: "#c9a961" }}>{weekday(s.at)}</span>
            <span>
              <span className="block text-[18px]" style={{ fontFamily: "var(--font-display)", color: "#EDE6D6" }}>{s.heading}</span>
              <span className="block text-[14px]" style={{ color: "#a89c84" }}>{s.plainName}</span>
            </span>
          </li>
        ))}
      </ul>
      <span className="inline-block mt-5 text-[15px] font-semibold underline underline-offset-4" style={{ color: "#c9a961" }}>Read the whole week</span>
    </Link>
  );
}

export function NewestTerms() {
  const [terms, setTerms] = useState<Term[]>([]);
  useEffect(() => {
    supabase.from("blog_posts").select("slug, title").eq("kind", "explainer").eq("status", "published")
      .order("published_at", { ascending: true }).limit(8)
      .then(({ data }) => setTerms((data as Term[]) ?? []), () => setTerms([]));
  }, []);
  if (!terms.length) return null;
  return (
    <ul className="mt-6 grid sm:grid-cols-2 gap-x-8">
      {terms.map((t) => (
        <li key={t.slug} style={{ borderTop: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
          <Link href={`/glossary/${t.slug}`} className="block py-3 text-[17px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{t.title}</Link>
        </li>
      ))}
    </ul>
  );
}
