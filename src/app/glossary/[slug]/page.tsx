/**
 * /glossary/[slug] — one explainer. Built for search and for AI answers: the
 * question is the heading, the direct answer comes first in its own box, the
 * follow-up questions are subheadings, and the page carries Article, FAQPage,
 * DefinedTerm and BreadcrumbList data that matches what is on screen.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogShell from "@/components/blog/BlogShell";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { CATEGORY_NAMES, publishedExplainer, publishedExplainers, termSlug } from "@/lib/blog/explainers";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const e = await publishedExplainer(slug);
  if (!e) return { title: "Not found — Mapped" };
  return {
    title: `${e.title} — Mapped`,
    description: e.dek || e.answer.slice(0, 155),
    alternates: { canonical: `/glossary/${e.slug}` },
    openGraph: { title: e.title, description: e.dek || e.answer, type: "article" },
  };
}

const line = "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)";

export default async function ExplainerPage({ params }: Params) {
  const { slug } = await params;
  const e = await publishedExplainer(slug);
  if (!e) notFound();

  // Only link related terms that actually have a page.
  const all = await publishedExplainers();
  const bySlug = new Map(all.map((x) => [x.slug, x]));
  const related = (e.related ?? []).map((t) => bySlug.get(termSlug(t))).filter((x): x is NonNullable<typeof x> => !!x && x.slug !== e.slug);

  const jsonLd = [
    {
      "@context": "https://schema.org", "@type": "Article", headline: e.title, description: e.dek || e.answer,
      datePublished: e.published_at, dateModified: e.updated_at,
      author: { "@type": "Organization", name: "Mapped" }, publisher: { "@type": "Organization", name: "Mapped" },
      about: { "@type": "DefinedTerm", name: e.term, description: e.answer, inDefinedTermSet: "/glossary" },
    },
    {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: [{ q: e.title, a: e.answer }, ...(e.faq ?? [])].map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Glossary", item: "/glossary" },
        { "@type": "ListItem", position: 2, name: e.term, item: `/glossary/${e.slug}` },
      ],
    },
  ];

  return (
    <BlogShell>
      <article className="max-w-3xl mx-auto px-5 pt-8">
        <nav className="text-[13px]" style={{ color: "var(--foreground-muted)" }}>
          <Link href="/glossary" className="underline underline-offset-2">Glossary</Link>
          {e.category && CATEGORY_NAMES[e.category] ? <> · {CATEGORY_NAMES[e.category]}</> : null}
        </nav>
        <h1 className="mt-4 text-[40px] sm:text-[48px] leading-[1.05] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{e.title}</h1>

        <div className="mt-6 rounded-[18px] px-5 py-5" style={{ background: "#14110E", color: "#EDE6D6" }}>
          <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: "#c9a961", fontFamily: "var(--font-editorial)" }}>The short answer</p>
          <p className="mt-2 text-[18px] leading-relaxed">{e.answer}</p>
        </div>

        {(e.explainer_sections ?? []).map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="text-[26px] leading-[1.15] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{s.heading}</h2>
            <p className="mt-2 text-[17px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{s.body}</p>
          </section>
        ))}

        {(e.faq ?? []).length > 0 && (
          <section className="mt-10">
            <h2 className="text-[26px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Common questions</h2>
            {e.faq.map((f) => (
              <details key={f.q} className="py-3" style={{ borderTop: line }}>
                <summary className="cursor-pointer text-[17px] text-foreground">{f.q}</summary>
                <p className="mt-2 text-[16px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{f.a}</p>
              </details>
            ))}
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="text-[20px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Read next</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {related.map((r) => (
                <Link key={r.slug} href={`/glossary/${r.slug}`} className="rounded-full px-3.5 py-1.5 text-[14px]" style={{ border: "1px solid var(--brass)", color: "var(--brass)" }}>{r.term}</Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-12"><SubscribeForm tone="dark" source={`glossary:${e.slug}`} /></div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </BlogShell>
  );
}
