/**
 * /glossary — every published explainer, in the plain paper look Taylor picked
 * on Dec 22 2026: a pinned side panel (search, jump to a letter, find by
 * group, Mapped Weekly), the five groups as paper strips with a button for
 * each word, then every word A to Z on its own paper note with the first
 * sentence of its answer. Public, no account needed, website only.
 */
import type { Metadata } from "next";
import { shareAs } from "@/lib/shareImage";
import Link from "next/link";
import PaperShell from "@/components/blog/PaperShell";
import PaperSearch from "@/components/blog/PaperSearch";
import { publishedExplainers, type Explainer } from "@/lib/blog/explainers";
import { GLOSSARY_GROUPS, groupOf, groupName, termArt, termLabel, firstSentence, tornEdge } from "@/lib/blog/paper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Astrology glossary for beginners — Mapped",
  description: "Short answers to the astrology questions beginners ask most: rising signs, houses, transits, retrogrades and more.",
  alternates: { canonical: "/glossary" },
  ...shareAs("page", "glossary", "Astrology glossary for beginners", "Short answers to the astrology questions beginners ask most: rising signs, houses, transits, retrogrades and more."),
};

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

function Paper({ seed, className, children }: { seed: number; className?: string; children: React.ReactNode }) {
  return <div className={`pp-tear ${className ?? ""}`}><div className="pp-paper" style={{ clipPath: tornEdge(seed) }}>{children}</div></div>;
}

export default async function GlossaryIndex() {
  const items = (await publishedExplainers()).slice().sort((a, b) => termLabel(a).localeCompare(termLabel(b)));
  const groups = GLOSSARY_GROUPS.map((g) => ({ ...g, items: items.filter((i) => groupOf(i) === g.key) })).filter((g) => g.items.length > 0);
  const byLetter = new Map<string, Explainer[]>();
  for (const i of items) {
    const L = termLabel(i)[0].toUpperCase();
    byLetter.set(L, [...(byLetter.get(L) ?? []), i]);
  }
  const search = items.map((i) => ({ label: termLabel(i), href: `/glossary/${i.slug}`, hint: groupName(groupOf(i)), text: i.answer }));

  const jsonLd = {
    "@context": "https://schema.org", "@type": "DefinedTermSet", name: "Mapped astrology glossary",
    hasDefinedTerm: items.map((i) => ({ "@type": "DefinedTerm", name: i.term, description: i.answer, url: `/glossary/${i.slug}` })),
  };

  const weekly = (
    <div className="pp-weekly">
      <p className="pp-kick">Mapped Weekly</p>
      <h3>Plan your week with the sky in mind.</h3>
      <Link href="/newsletter">Get Mapped Weekly</Link>
    </div>
  );

  return (
    <PaperShell active="glossary">
      <div className="pp-wrap">
        <aside className="pp-side" aria-label="Find a word">
          <div className="pp-side-quick">
            <PaperSearch items={search} placeholder={`Search ${items.length} words`} />
            <p className="pp-kick">Jump to a letter</p>
            <nav className="pp-letters" aria-label="Jump to a letter">
              {ALPHA.map((L) => byLetter.has(L)
                ? <a key={L} href={`#letter-${L.toLowerCase()}`}>{L}</a>
                : <span key={L} aria-hidden="true">{L}</span>)}
            </nav>
          </div>
          <p className="pp-kick">Find by group</p>
          <ul className="pp-rows">
            {groups.map((g) => (
              <li key={g.key}><a href={`#group-${g.key}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.art} alt="" width={38} height={38} loading="lazy" />
                <span>{g.name}</span><small>{g.items.length}</small>
              </a></li>
            ))}
          </ul>
          {weekly}
        </aside>

        <main className="pp-main">
          <Paper seed={3} className="pp-hero">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/learn/halftone-eye.webp" alt="" style={{ left: 26, top: 14, width: 140, height: 84 }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/learn/cosmic-eye.webp" alt="" style={{ left: 30, bottom: 16, width: 120, height: 120 }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/learn/sparkle-stars-sketch.webp" alt="" style={{ right: 40, top: 16, width: 90, height: 90 }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/learn/dried-flower-branch-mauve.webp" alt="" style={{ right: 4, bottom: 0, width: 110, height: 170 }} />
            <h1>The Mapped Glossary</h1>
            <p>Every astrology word you keep seeing, answered in a few sentences, for people who have never opened a birth chart.</p>
          </Paper>

          {items.length === 0 ? (
            <p className="pp-sec">The first explainers are being written. Sign up for Mapped Weekly and we&rsquo;ll send the week ahead while they&rsquo;re on the way.</p>
          ) : (
            <>
              <section className="pp-sec" aria-labelledby="by-group">
                <h2 id="by-group" className="pp-kick">Find a word by group</h2>
                <div className="pp-groups">
                  {groups.map((g, gi) => (
                    <div key={g.key} id={`group-${g.key}`} className="pp-group">
                      <Paper seed={11 + gi}>
                        <div className="pp-group-art" aria-hidden="true">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {g.accent ? <img src={g.accent} alt="" style={{ left: 0, top: 0, width: 60, height: 60 }} loading="lazy" /> : null}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={g.art} alt="" style={{ left: 18, top: 14, width: 124, height: 124 }} loading="lazy" />
                        </div>
                        <div>
                          <h3>{g.name}<small>{g.items.length} {g.items.length === 1 ? "word" : "words"}</small></h3>
                          <p>{g.blurb}</p>
                          <div className="pp-pills">
                            {g.items.map((i) => <Link key={i.slug} href={`/glossary/${i.slug}`}>{termLabel(i)}</Link>)}
                          </div>
                        </div>
                      </Paper>
                    </div>
                  ))}
                </div>
              </section>

              <section className="pp-sec" aria-labelledby="a-to-z">
                <h2 id="a-to-z" className="pp-kick">Every word, A to Z</h2>
                {ALPHA.filter((L) => byLetter.has(L)).map((L) => (
                  <div key={L} id={`letter-${L.toLowerCase()}`} className="pp-letter">
                    <div className="pp-letter-h" aria-hidden="true">{L}</div>
                    <div className="pp-notes">
                      {byLetter.get(L)!.map((i, n) => (
                        <article key={i.slug} className="pp-note">
                          <Paper seed={40 + n + L.charCodeAt(0)}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={termArt(i)} alt="" width={90} height={90} loading="lazy" />
                            <h3>{termLabel(i)}</h3>
                            <span className="pp-chiplabel">{groupName(groupOf(i))}</span>
                            <p>{firstSentence(i.answer)}</p>
                            <span className="pp-more" aria-hidden="true">Read the full answer →</span>
                            <Link href={`/glossary/${i.slug}`} className="pp-cover" aria-label={`Read the full answer: ${i.title}`} />
                          </Paper>
                        </article>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}

          <div className="pp-phone">{weekly}</div>
        </main>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </PaperShell>
  );
}
