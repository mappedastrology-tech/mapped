/**
 * /glossary — every published explainer, grouped for a beginner. Public, no
 * account needed, and website only (parked out of the app build).
 */
import type { Metadata } from "next";
import Link from "next/link";
import BlogShell from "@/components/blog/BlogShell";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { CATEGORY_NAMES, publishedExplainers, type ExplainerCategory } from "@/lib/blog/explainers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Astrology glossary for beginners — Mapped",
  description: "Plain-language answers to the astrology questions beginners ask most: rising signs, houses, transits, retrogrades and more.",
  alternates: { canonical: "/glossary" },
};

export default async function GlossaryIndex() {
  const items = await publishedExplainers();
  const groups = (Object.keys(CATEGORY_NAMES) as ExplainerCategory[])
    .map((c) => ({ c, name: CATEGORY_NAMES[c], items: items.filter((i) => (i.category || "basics") === c) }))
    .filter((g) => g.items.length > 0);

  const jsonLd = {
    "@context": "https://schema.org", "@type": "DefinedTermSet", name: "Mapped astrology glossary",
    hasDefinedTerm: items.map((i) => ({ "@type": "DefinedTerm", name: i.term, description: i.answer, url: `/glossary/${i.slug}` })),
  };

  return (
    <BlogShell>
      <main className="max-w-3xl mx-auto px-5 pt-10">
        <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: "var(--brass)", fontFamily: "var(--font-editorial)" }}>Glossary</p>
        <h1 className="mt-2 text-[44px] leading-[1.05] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Astrology, in plain words</h1>
        <p className="mt-3 text-[17px] max-w-[36em]" style={{ color: "var(--foreground-secondary)" }}>
          Short answers to the questions people ask when they start reading their own chart. Each page starts with the answer and then explains how to use it.
        </p>

        {groups.length === 0 ? (
          <p className="mt-10 text-[16px]" style={{ color: "var(--foreground-muted)" }}>The first explainers are being written. Sign up below and we&rsquo;ll send the weekly outlook while they&rsquo;re on the way.</p>
        ) : groups.map((g) => (
          <section key={g.c} className="mt-10">
            <h2 className="text-[24px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{g.name}</h2>
            <ul className="mt-2">
              {g.items.map((i) => (
                <li key={i.slug} style={{ borderTop: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
                  <Link href={`/glossary/${i.slug}`} className="block py-3.5">
                    <span className="text-[18px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{i.title}</span>
                    <span className="block mt-0.5 text-[14px]" style={{ color: "var(--foreground-muted)" }}>{i.dek}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <div className="mt-12"><SubscribeForm tone="dark" source="glossary-index" /></div>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </BlogShell>
  );
}
