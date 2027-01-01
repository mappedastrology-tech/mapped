/**
 * /glossary/[slug] — one explainer. Built for search and for AI answers: the
 * question is the heading, the direct answer comes first in its own box, the
 * follow-up questions are subheadings, and the page carries Article, FAQPage,
 * DefinedTerm and BreadcrumbList data that matches what is on screen.
 */
import type { Metadata } from "next";
import { shareAs } from "@/lib/shareImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogShell from "@/components/blog/BlogShell";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import DraftBanner from "@/components/blog/DraftBanner";
import JumpSpy from "@/components/blog/JumpSpy";
import { isWide, wordArt } from "@/lib/blog/wordArt";
import { artAlt } from "@/lib/blog/artAlt";
import { postsUsing } from "@/lib/blog/guides";
import { abs, jsonLdText } from "@/lib/blog/structured";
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
    ...shareAs("word", e.slug, e.title, e.dek || e.answer, e.updated_at),
  };
}

export default async function ExplainerPage({ params }: Params) {
  const { slug } = await params;
  const e = await publishedExplainer(slug);
  if (!e) notFound();

  // Only link related terms that actually have a page.
  const all = await publishedExplainers();
  const bySlug = new Map(all.map((x) => [x.slug, x]));
  const related = (e.related ?? []).map((t) => bySlug.get(termSlug(t))).filter((x): x is NonNullable<typeof x> => !!x && x.slug !== e.slug);

  const posts = await postsUsing(e.term);

  const jsonLd = [
    {
      "@context": "https://schema.org", "@type": "Article", headline: e.title, description: e.dek || e.answer,
      datePublished: e.published_at, dateModified: e.updated_at,
      mainEntityOfPage: abs(`/glossary/${e.slug}`), url: abs(`/glossary/${e.slug}`), image: abs(`/share/word/${e.slug}`),
      author: { "@type": "Organization", name: "Mapped", url: abs("/") }, publisher: { "@type": "Organization", name: "Mapped", url: abs("/") },
      about: { "@type": "DefinedTerm", name: e.term, description: e.answer, inDefinedTermSet: abs("/glossary") },
    },
    {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: [{ q: e.title, a: e.answer }, ...(e.faq ?? [])].map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Glossary", item: abs("/glossary") },
        { "@type": "ListItem", position: 2, name: e.term, item: abs(`/glossary/${e.slug}`) },
      ],
    },
  ];

  const sections = e.explainer_sections ?? [];
  const anchor = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const updated = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "long", day: "numeric", year: "numeric" }).format(new Date(e.updated_at));

  // The almanac page Taylor picked on Dec 17 2026 for chart lessons and the glossary (blog.css).
  return (
    <BlogShell>
      <DraftBanner status={e.status} />
      <JumpSpy />
      <article className="mw-lesson">
        <header className="mw-band">
          <div className="mw-band-in">
            <div>
              <nav className="mw-crumbs">
                <Link href="/glossary">Glossary</Link>
                {e.category && CATEGORY_NAMES[e.category] ? <> · {CATEGORY_NAMES[e.category]}</> : null}
              </nav>
              <h1>{e.title}</h1>
              {e.dek ? <p className="mt-3 text-[19px] leading-relaxed">{e.dek}</p> : null}
              <p className="mt-3 text-[13px]">Updated {updated} · By Mapped</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={wordArt(e.slug, e.term, e.category)} alt={artAlt(wordArt(e.slug, e.term, e.category), e.term)} width={200} height={200} className={`mw-band-art mw-art-glow w-[200px] h-auto aspect-square ${isWide(wordArt(e.slug, e.term, e.category)) ? "object-contain !rounded-none p-[11px] min-[821px]:p-[30px]" : "object-cover"}`} />
          </div>
        </header>

        <div className="mw-almanac">
          <aside className="mw-aside">
            <nav aria-label="On this page">
              <a href="#short-answer">The short answer</a>
              {sections.map((x, i) => <a key={x.heading} href={`#${anchor(x.heading)}`}>{i + 1} · {x.heading}</a>)}
              {(e.faq ?? []).length > 0 ? <a href="#common-questions">Common questions</a> : null}
            </nav>
          </aside>

          <div>
            <div id="short-answer" className="mw-card mw-answer mw-lesson-answer">
              <p className="mw-kick">The short answer</p>
              <p className="mw-fg">{e.answer}</p>
            </div>
            {sections.map((x, i) => (
              <section key={x.heading} id={anchor(x.heading)} className="mw-lesson-sec">
                <p className="mw-num">{String(i + 1).padStart(2, "0")}</p>
                <h2>{x.heading}</h2>
                <p>{x.body}</p>
              </section>
            ))}

            {(e.faq ?? []).length > 0 && (
              <section id="common-questions">
                <h2 className="mw-h2">Common questions</h2>
                <div className="mw-faq">
                  {e.faq.map((f, i) => (
                    <details key={f.q} open={i < 2}>
                      <summary>{f.q}</summary>
                      <p>{f.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {related.length > 0 && (
              <section className="mt-10">
                <h2 className="mw-serif mw-fg text-[24px] text-center">Read next</h2>
                <div className="mw-chips mt-3 justify-center">
                  {related.map((r) => <Link key={r.slug} href={`/glossary/${r.slug}`}>{r.term}</Link>)}
                </div>
              </section>
            )}

            {posts.length > 0 && (
              <section className="mt-10">
                <h2 className="mw-serif mw-fg text-[24px] text-center">Posts that use this word</h2>
                <ul className="mw-uses">
                  {posts.map((p) => <li key={p.href}><Link href={p.href}><b>{p.title}</b><span>{p.dek}</span></Link></li>)}
                </ul>
              </section>
            )}

            <div className="mt-12"><SubscribeForm tone="dark" source={`glossary:${e.slug}`} /></div>
          </div>
        </div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }} />
    </BlogShell>
  );
}
