/**
 * /blog — the front of the blog, in the plain paper look Taylor picked on
 * Dec 22 2026: a pinned side panel (search, find by topic, find by your sign,
 * Mapped Weekly), six subject cards on torn paper, then the newest posts.
 * Website only (parked out of the app build, see scripts/build-app.mjs),
 * rendered on request so a post shows up the moment it is published.
 */
import type { Metadata } from "next";
import Link from "next/link";
import PaperShell from "@/components/blog/PaperShell";
import PaperSearch, { type SearchItem } from "@/components/blog/PaperSearch";
import { publishedPosts } from "@/lib/blog/posts";
import { publishedGuides, holidayFromSlug, holidayArt } from "@/lib/blog/guides";
import { publishedExplainers } from "@/lib/blog/explainers";
import { groupOf, termLabel, tornEdge, SIGNS, signGlyph } from "@/lib/blog/paper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Mapped Blog: the week ahead, holidays and chart lessons — Mapped",
  description: "Read what the sky is doing this week, learn the old holidays, and find out how to read your own chart.",
  alternates: { canonical: "/blog" },
};

function Paper({ seed, className, children }: { seed: number; className?: string; children: React.ReactNode }) {
  return <div className={`pp-tear ${className ?? ""}`}><div className="pp-paper" style={{ clipPath: tornEdge(seed) }}>{children}</div></div>;
}

/* eslint-disable @next/next/no-img-element */
function Art({ src, style }: { src: string; style: React.CSSProperties }) {
  return <img src={src} alt="" style={style} loading="lazy" />;
}

/** A picture for each chart lesson, so the newest posts don't all show the same books. */
const LESSON_ART: [RegExp, string][] = [
  [/love|venus|romance/, "/planets/venus.webp"],
  [/marriage|partner/, "/images/learn/watercolor-botanical-arrangement.webp"],
  [/career|work|money/, "/images/learn/almanac-saturday-saturn.webp"],
  [/creativ|fame/, "/images/learn/almanac-sunday-sun.webp"],
];
const lessonArt = (slug: string) => LESSON_ART.find(([re]) => re.test(slug))?.[1] ?? "/images/learn/num-7.webp";

const MOON_WORDS = ["full-moon", "new-moon", "eclipse", "void-of-course-moon"];
const SIGN_WORDS = ["sun-sign", "moon-sign", "rising-sign", "big-three", "elements", "modalities"];

export default async function BlogIndex() {
  const [weeks, holidays, lessons, words] = await Promise.all([
    publishedPosts(), publishedGuides("holiday"), publishedGuides("lesson"), publishedExplainers(),
  ]);
  const latest = weeks[0];
  const count = (slugs: string[]) => words.filter((w) => slugs.includes(w.slug)).length;
  const inGroup = (k: ReturnType<typeof groupOf>) => words.filter((w) => groupOf(w) === k).length;

  const topics = [
    { name: "This week's sky", art: "/moons/full-moon.webp", href: latest ? `/blog/${latest.slug}` : "#newest", n: weeks.length },
    { name: "Holidays and rituals", art: "/images/learn/almanac-yule.webp", href: "/holidays", n: holidays.length },
    { name: "Chart lessons", art: "/images/learn/num-7.webp", href: "/astrology", n: lessons.length },
    { name: "Moon phases", art: "/moons/waxing-crescent.webp", href: "/glossary#group-sky", n: count(MOON_WORDS) },
    { name: "Planets", art: "/planets/saturn.webp", href: "/glossary#group-planets", n: inGroup("planets") },
    { name: "Signs", art: "/signs/sign.leo.webp", href: "/glossary#group-basics", n: count(SIGN_WORDS) },
    { name: "Other systems", art: "/images/learn/crystal-ball.webp", href: "/glossary#group-other", n: inGroup("other") },
  ].filter((t) => t.n > 0);

  const newest = [
    ...weeks.map((p) => ({ key: p.id, kind: "This week's sky", href: `/blog/${p.slug}`, title: p.title, dek: p.dek, art: p.hero_image || "/moons/full-moon.webp", tone: "#6e4a3c", at: p.published_at ?? p.updated_at })),
    ...holidays.map((g) => {
      const h = holidayFromSlug(g.slug);
      return { key: g.id, kind: "Holiday", href: `/holidays/${g.slug}`, title: g.title, dek: g.dek, art: h ? holidayArt(h.holiday).hero : "/rituals/pp-long-night.webp", tone: "#1a2548", at: g.published_at ?? g.updated_at };
    }),
    ...lessons.map((g) => ({ key: g.id, kind: "Chart lesson", href: `/astrology/${g.slug}`, title: g.title, dek: g.dek, art: lessonArt(g.slug), tone: "#2e3b5e", at: g.published_at ?? g.updated_at })),
  ].sort((a, b) => (b.at ?? "").localeCompare(a.at ?? "")).slice(0, 6);

  const search: SearchItem[] = [
    ...newest.map((p) => ({ label: p.title, href: p.href, hint: p.kind, text: p.dek })),
    ...weeks.slice(6).map((p) => ({ label: p.title, href: `/blog/${p.slug}`, hint: "This week's sky", text: p.dek })),
    ...words.map((w) => ({ label: termLabel(w), href: `/glossary/${w.slug}`, hint: "Glossary", text: w.answer })),
  ];

  const subjects = [
    { title: "This week's sky", sub: "Every Sunday", href: latest ? `/blog/${latest.slug}` : "#newest",
      art: [{ src: "/images/learn/sparkle-stars-sketch.webp", style: { left: "6%", top: "4%", width: "26%", height: "34%" } }, { src: "/moons/full-moon.webp", style: { left: "24%", top: "14%", width: "56%", height: "76%" } }] },
    { title: "Holidays", sub: "And rituals", href: "/holidays",
      art: [{ src: "/images/learn/almanac-yule.webp", style: { left: "6%", top: "6%", width: "88%", height: "90%" } }] },
    { title: "Chart lessons", sub: "Learn your chart", href: "/astrology",
      art: [{ src: "/images/learn/crystal-ball.webp", style: { left: "2%", top: "4%", width: "36%", height: "44%" } }, { src: "/images/learn/num-7.webp", style: { left: "26%", top: "6%", width: "66%", height: "90%" } }] },
    { title: "Moon phases", sub: "New, full and between", href: "/glossary#group-sky",
      art: [{ src: "/images/learn/sparkle-stars-sketch.webp", style: { left: "4%", top: "18%", width: "26%", height: "34%" } }, { src: "/images/learn/almanac-monday-moon.webp", style: { left: "26%", top: "4%", width: "56%", height: "92%" } }] },
    { title: "Planets", sub: "What each one rules", href: "/glossary#group-planets",
      art: [{ src: "/images/learn/cloud-sunset-pink.webp", style: { left: "-2%", top: "8%", width: "50%", height: "50%" } }, { src: "/planets/saturn.webp", style: { left: "8%", top: "4%", width: "92%", height: "94%" } }] },
    { title: "Signs", sub: "All twelve", href: "/glossary#group-basics",
      art: [{ src: "/images/learn/dried-flower-branch-mauve.webp", style: { left: "6%", top: "2%", width: "30%", height: "70%" } }, { src: "/signs/sign.leo.webp", style: { left: "28%", top: "8%", width: "66%", height: "90%" } }] },
  ];

  const signTiles = latest ? (
    <>
      <p className="pp-kick">Find by your sign</p>
      <p className="pp-side-note">Tap your Sun or Rising sign.</p>
      <div className="pp-signs">
        {SIGNS.map((s, i) => (
          <Link key={s} href={`/blog/${latest.slug}?sign=${s}#signs`}><i aria-hidden="true">{signGlyph(i)}</i>{s}</Link>
        ))}
      </div>
    </>
  ) : null;

  const weekly = (
    <div className="pp-weekly">
      <p className="pp-kick">Mapped Weekly</p>
      <h3>Plan your week with the sky in mind.</h3>
      <Link href="/newsletter">Get Mapped Weekly</Link>
    </div>
  );

  return (
    <PaperShell active="blog">
      <div className="pp-wrap">
        <aside className="pp-side" aria-label="Find a post">
          <div className="pp-side-quick">
            <PaperSearch items={search} placeholder="Search the blog" />
            <p className="pp-kick">Find by topic</p>
            <ul className="pp-rows pp-topic-rows">
              {topics.map((t) => (
                <li key={t.name}><Link href={t.href}>
                  <img src={t.art} alt="" width={38} height={38} loading="lazy" />
                  <span>{t.name}</span><small>{t.n}</small>
                </Link></li>
              ))}
            </ul>
            <nav className="pp-quickrow" aria-label="Topics">
              {topics.map((t) => <Link key={t.name} href={t.href}>{t.name}</Link>)}
            </nav>
          </div>
          {signTiles}
          {weekly}
        </aside>

        <main className="pp-main">
          <Paper seed={5} className="pp-hero">
            <Art src="/images/learn/sparkle-stars-sketch.webp" style={{ left: 60, top: 40, width: 100, height: 100 }} />
            <Art src="/images/learn/cosmic-eye.webp" style={{ left: 50, bottom: 30, width: 120, height: 120 }} />
            <Art src="/images/learn/paper-sun.webp" style={{ right: 30, top: 24, width: 150, height: 130 }} />
            <Art src="/images/learn/dried-flower-branch-mauve.webp" style={{ right: 0, bottom: 0, width: 100, height: 170 }} />
            <h1>The Mapped Blog</h1>
            <p>Read what the sky is doing this week, learn the old holidays, and find out how to read your own chart.</p>
          </Paper>

          <section className="pp-sec" aria-labelledby="subjects">
            <h2 id="subjects" className="pp-kick">Start with a subject</h2>
            <div className="pp-subjects">
              {subjects.map((s, i) => (
                <Link key={s.title} href={s.href} className="pp-subject">
                  <Paper seed={21 + i}>
                    <div className="pp-subj-art" aria-hidden="true">{s.art.map((a) => <Art key={a.src} src={a.src} style={a.style} />)}</div>
                    <div className="pp-label"><Paper seed={61 + i}><b>{s.title}</b><small>{s.sub}</small></Paper></div>
                  </Paper>
                </Link>
              ))}
            </div>
          </section>

          {signTiles && <section className="pp-sec pp-phone">{signTiles}</section>}

          <section id="newest" className="pp-sec" aria-labelledby="newest-h">
            <h2 id="newest-h" className="pp-kick">Newest posts</h2>
            {newest.length === 0 ? (
              <p>The first week ahead is on its way. Sign up for Mapped Weekly and it&rsquo;ll be in your inbox on Sunday.</p>
            ) : (
              <div className="pp-posts">
                {newest.map((p) => (
                  <Link key={p.key} href={p.href} className="pp-post">
                    <div className="pp-post-art" style={{ background: p.tone }}><img src={p.art} alt="" loading="lazy" /></div>
                    <div className="pp-post-in">
                      <p className="pp-kick">{p.kind}</p>
                      <h3>{p.title}</h3>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <div className="pp-phone">{weekly}</div>
        </main>
      </div>
    </PaperShell>
  );
}
