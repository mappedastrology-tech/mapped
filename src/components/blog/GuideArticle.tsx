/**
 * One holiday post or chart lesson, laid out like a glossary page: the
 * question as the heading, the short answer first, then sections, rituals
 * (holidays only), common questions and related glossary pages. Carries
 * Article, FAQPage and BreadcrumbList data that matches what is on screen, and
 * HowTo data for each ritual.
 */
import Link from "next/link";
import BlogShell from "@/components/blog/BlogShell";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { publishedExplainers, termSlug } from "@/lib/blog/explainers";
import type { Guide } from "@/lib/blog/guides";

const line = "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)";

export const GUIDE_HOME = {
  holiday: { path: "/holidays", name: "Holidays and rituals" },
  lesson: { path: "/astrology", name: "Learn your chart" },
} as const;

/** "Monday, December 21, 2026" for a "YYYY-MM-DD" calendar date. */
export function longDate(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" })
    .format(new Date(Date.UTC(y, m - 1, d, 12)));
}

export default async function GuideArticle({ g }: { g: Guide }) {
  const home = GUIDE_HOME[g.kind];
  const all = await publishedExplainers();
  const bySlug = new Map(all.map((x) => [x.slug, x]));
  const related = (g.related ?? []).map((t) => bySlug.get(termSlug(t))).filter((x): x is NonNullable<typeof x> => !!x);
  const url = `${home.path}/${g.slug}`;

  const jsonLd: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.dek || g.answer,
      datePublished: g.published_at, dateModified: g.updated_at, mainEntityOfPage: url,
      author: { "@type": "Organization", name: "Mapped" }, publisher: { "@type": "Organization", name: "Mapped" },
    },
    {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: [{ q: g.title, a: g.answer }, ...(g.faq ?? [])].map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: home.name, item: home.path },
        { "@type": "ListItem", position: 2, name: g.term, item: url },
      ],
    },
    ...(g.rituals ?? []).map((r) => ({
      "@context": "https://schema.org", "@type": "HowTo", name: r.name,
      supply: r.needs.map((n) => ({ "@type": "HowToSupply", name: n })),
      step: r.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, text: s })),
    })),
  ];

  return (
    <BlogShell>
      <article className="max-w-3xl mx-auto px-5 pt-8">
        <nav className="text-[13px]" style={{ color: "var(--foreground-muted)" }}>
          <Link href={home.path} className="underline underline-offset-2">{home.name}</Link>
          {g.occurs_on ? <> · {longDate(g.occurs_on)}</> : null}
        </nav>
        <h1 className="mt-4 text-[40px] sm:text-[48px] leading-[1.05] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{g.title}</h1>

        <div className="mt-6 rounded-[18px] px-5 py-5" style={{ background: "#14110E", color: "#EDE6D6" }}>
          <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: "#c9a961", fontFamily: "var(--font-editorial)" }}>The short answer</p>
          <p className="mt-2 text-[18px] leading-relaxed">{g.answer}</p>
        </div>

        {(g.explainer_sections ?? []).map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="text-[26px] leading-[1.15] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{s.heading}</h2>
            <p className="mt-2 text-[17px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{s.body}</p>
          </section>
        ))}

        {(g.rituals ?? []).length > 0 && (
          <section className="mt-10">
            <h2 className="text-[26px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Rituals to try</h2>
            {g.rituals.map((r) => (
              <div key={r.name} className="mt-4 rounded-2xl px-5 py-4" style={{ background: "var(--background-card)" }}>
                <h3 className="text-[21px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{r.name}</h3>
                <p className="mt-0.5 text-[13px] font-semibold" style={{ color: "var(--brass)" }}>{r.time}</p>
                {r.needs.length > 0 && (
                  <p className="mt-2 text-[15px]" style={{ color: "var(--foreground-secondary)" }}><b className="text-foreground">You need:</b> {r.needs.join(", ")}</p>
                )}
                <ol className="mt-2 list-decimal pl-5 space-y-1.5 text-[16px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>
                  {r.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
                {r.note ? <p className="mt-2 text-[14px] italic" style={{ color: "var(--foreground-muted)" }}>{r.note}</p> : null}
              </div>
            ))}
          </section>
        )}

        {(g.faq ?? []).length > 0 && (
          <section className="mt-10">
            <h2 className="text-[26px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Common questions</h2>
            {g.faq.map((f) => (
              <details key={f.q} className="py-3" style={{ borderTop: line }}>
                <summary className="cursor-pointer text-[17px] text-foreground">{f.q}</summary>
                <p className="mt-2 text-[16px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{f.a}</p>
              </details>
            ))}
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="text-[20px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>New to these terms?</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {related.map((r) => (
                <Link key={r.slug} href={`/glossary/${r.slug}`} className="rounded-full px-3.5 py-1.5 text-[14px]" style={{ border: "1px solid var(--brass)", color: "var(--brass)" }}>{r.term}</Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-12"><SubscribeForm tone="dark" source={`${g.kind}:${g.slug}`} /></div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </BlogShell>
  );
}

