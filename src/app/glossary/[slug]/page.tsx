/**
 * /glossary/[slug] — one explainer. Built for search and for AI answers: the
 * question is the heading, the direct answer comes first in its own box, the
 * follow-up questions are subheadings, and the page carries Article, FAQPage,
 * DefinedTerm and BreadcrumbList data that matches what is on screen.
 */
import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/shareImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogShell from "@/components/blog/BlogShell";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import DraftBanner from "@/components/blog/DraftBanner";
import JumpSpy from "@/components/blog/JumpSpy";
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
    openGraph: { title: e.title, description: e.dek || e.answer, type: "article", images: [SHARE_IMAGE] },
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
            <img src={termArt(e.slug, e.term, e.category)} alt="" width={200} height={200} className="mw-band-art mw-art-glow w-[200px] h-auto aspect-square object-cover" />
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

            <div className="mt-12"><SubscribeForm tone="dark" source={`glossary:${e.slug}`} /></div>
          </div>
        </div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </BlogShell>
  );
}

const PLANETS: [RegExp, string][] = [
  [/venus/i, "/planets/venus.webp"], [/mars/i, "/planets/mars.webp"], [/mercury/i, "/planets/mercury.webp"],
  [/saturn/i, "/planets/saturn.webp"], [/jupiter/i, "/planets/jupiter.webp"],
  [/new moon|void/i, "/moons/new-moon.webp"], [/full moon|eclipse/i, "/moons/full-moon.webp"],
  [/moon|node/i, "/images/learn/almanac-monday-moon.webp"], [/sun|solar|birth chart|big three/i, "/images/learn/almanac-sunday-sun.webp"],
];
const BY_CATEGORY: Record<string, string> = {
  "signs-and-houses": "/signs/sign.libra.webp", planets: "/planets/jupiter.webp", timing: "/moons/waxing-crescent.webp",
  relationships: "/planets/venus.webp", "other-systems": "/signs/sign.pisces.webp", basics: "/images/learn/almanac-sunday-sun.webp",
};

/**
 * Words whose planet or group picture would be wrong (Chiron and the aspect
 * words showed Jupiter, Human Design showed Pisces). Each gets a painting that
 * fits: the Moon phase that matches the aspect (new Moon is the Sun and Moon
 * together, first quarter a square, full Moon an opposition), the dark
 * crescent for Lilith, a sunset for the Descendant.
 */
const BY_SLUG: Record<string, string> = {
  conjunction: "/moons/new-moon.webp", square: "/moons/first-quarter.webp", opposition: "/moons/full-moon.webp",
  trine: "/moons/waxing-gibbous.webp", aspects: "/images/cosmic-eye.webp", stellium: "/images/parchment-stars-pair.webp",
  "born-on-the-cusp": "/images/zodiac-wheel-fragment-1.webp", descendant: "/images/cloud-sunset-pink.webp",
  chiron: "/images/learn/chiron-centaur.webp", "black-moon-lilith": "/moons/waning-crescent.webp",
  "human-design": "/images/learn/chakra-crown.webp", "vedic-astrology": "/images/learn/chakra-third-eye.webp",
  "life-path-number": "/images/learn/num-7.webp", "personal-year-number": "/images/learn/num-1.webp",
  "chinese-zodiac": "/images/crystal-ball.webp", retrograde: "/images/learn/almanac-wednesday-mercury.webp",
};

/** The app's painting for a glossary term: its own where it has one, then its planet or Moon phase, otherwise one for its group. */
function termArt(slug: string, term: string, category?: string | null): string {
  if (BY_SLUG[slug]) return BY_SLUG[slug];
  const hit = PLANETS.find(([re]) => re.test(term));
  return hit ? hit[1] : BY_CATEGORY[category ?? ""] ?? "/images/learn/almanac-sunday-sun.webp";
}
