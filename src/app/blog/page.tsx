/**
 * /blog — the front of the blog, in the plain paper look Taylor picked on
 * Dec 22 2026: a pinned side panel (search, find by topic, find by your sign,
 * Mapped Weekly) beside every post in date order: the newest as a big
 * highlighted card, the rest as square cards, newest first (her asks, Dec 22).
 * Website only (parked out of the app build, see scripts/build-app.mjs),
 * rendered on request so a post shows up the moment it is published.
 */
import type { Metadata } from "next";
import { shareAs } from "@/lib/shareImage";
import Link from "next/link";
import PaperShell from "@/components/blog/PaperShell";
import PaperSearch, { type SearchItem } from "@/components/blog/PaperSearch";
import { publishedMonths, publishedPosts, ymdCentral } from "@/lib/blog/posts";
import { publishedGuides, holidayFromSlug, holidayArt } from "@/lib/blog/guides";
import { publishedExplainers } from "@/lib/blog/explainers";
import { groupOf, termLabel, tornEdge, SIGNS, signGlyph } from "@/lib/blog/paper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Mapped Blog: the week ahead, holidays and chart lessons — Mapped",
  description: "Read what the sky is doing this week, learn the old holidays, and find out how to read your own chart.",
  alternates: { canonical: "/blog" },
  ...shareAs("page", "blog", "The Mapped Blog: the week ahead, holidays and chart lessons", "Read what the sky is doing this week, learn the old holidays, and find out how to read your own chart."),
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
  const [weeks, holidays, lessons, words, months, articles] = await Promise.all([
    publishedPosts(), publishedGuides("holiday"), publishedGuides("lesson"), publishedExplainers(), publishedMonths(), publishedGuides("article"),
  ]);
  // The sign tiles open whichever by-sign post went up last, the week's or the month's.
  const latest = [...weeks.slice(0, 1), ...months.slice(0, 1)].sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))[0];
  const count = (slugs: string[]) => words.filter((w) => slugs.includes(w.slug)).length;
  const inGroup = (k: ReturnType<typeof groupOf>) => words.filter((w) => groupOf(w) === k).length;

  const topics = [
    { name: "The month by sign", art: "/moons/new-moon.webp", href: months[0] ? `/blog/${months[0].slug}` : "#newest", n: months.length },
    { name: "This week's sky", art: "/moons/full-moon.webp", href: weeks[0] ? `/blog/${weeks[0].slug}` : "#newest", n: weeks.length },
    { name: "Holidays and rituals", art: "/images/learn/almanac-yule.webp", href: "/holidays", n: holidays.length },
    { name: "Chart lessons", art: "/images/learn/num-7.webp", href: "/astrology", n: lessons.length },
    { name: "Moon phases", art: "/moons/waxing-crescent.webp", href: "/glossary#group-sky", n: count(MOON_WORDS) },
    { name: "Planets", art: "/planets/saturn.webp", href: "/glossary#group-planets", n: inGroup("planets") },
    { name: "Signs", art: "/signs/sign.leo.webp", href: "/glossary#group-basics", n: count(SIGN_WORDS) },
    { name: "Other systems", art: "/images/learn/crystal-ball.webp", href: "/glossary#group-other", n: inGroup("other") },
  ].filter((t) => t.n > 0);

  // Today's date in Central time, as YYYY-MM-DD, to compare with a holiday's day.
  const todayCentral = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
  /** Only the post that went up today is called "Today's post"; the ones before it are daily posts. */
  const isToday = (iso: string) => ymdCentral(new Date(iso)) === todayCentral;
  const newest = [
    ...months.map((p) => ({ key: p.id, kind: "Month by sign", href: `/blog/${p.slug}`, title: p.title, dek: p.dek, art: p.hero_image || "/moons/new-moon.webp", tone: "#1E2740", at: p.published_at ?? p.updated_at, past: false })),
    ...articles.map((g) => ({ key: g.id, kind: isToday(g.published_at ?? g.updated_at) ? "Today's post" : "Daily post", href: `/blog/${g.slug}`, title: g.title, dek: g.dek, art: g.hero_image || "/images/learn/almanac-sunday-sun.webp", tone: "#4A5C8C", at: g.published_at ?? g.updated_at, past: false })),
    ...weeks.map((p) => ({ key: p.id, kind: "This week's sky", href: `/blog/${p.slug}`, title: p.title, dek: p.dek, art: p.hero_image || "/moons/full-moon.webp", tone: "#6e4a3c", at: p.published_at ?? p.updated_at, past: false })),
    ...holidays.map((g) => {
      const h = holidayFromSlug(g.slug);
      return { key: g.id, kind: "Holiday", href: `/holidays/${g.slug}`, title: g.title, dek: g.dek, art: h ? holidayArt(h.holiday).hero : "/rituals/pp-long-night.webp", tone: "#1a2548", at: g.published_at ?? g.updated_at, past: !!g.occurs_on && g.occurs_on < todayCentral };
    }),
    ...lessons.map((g) => ({ key: g.id, kind: "Chart lesson", href: `/astrology/${g.slug}`, title: g.title, dek: g.dek, art: lessonArt(g.slug), tone: "#2e3b5e", at: g.published_at ?? g.updated_at, past: false })),
  ]
    // A holiday whose day has passed drops behind everything else, so last
    // week's Yule post doesn't sit at the top as if it were still coming
    // (Dec 22 launch check). Otherwise newest first.
    .sort((a, b) => Number(a.past) - Number(b.past) || (b.at ?? "").localeCompare(a.at ?? ""));

  const tz = "America/Chicago";
  const dayFmt = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: tz });

  const search: SearchItem[] = [
    ...newest.map((p) => ({ label: p.title, href: p.href, hint: p.kind, text: p.dek })),
    ...words.map((w) => ({ label: termLabel(w), href: `/glossary/${w.slug}`, hint: "Glossary", text: w.answer })),
  ];

  const signTiles = latest ? (
    <>
      <p className="pp-kick">Find by your sign</p>
      <p className="pp-side-note">Tap your Sun or Rising sign.</p>
      <div className="pp-signs">
        {SIGNS.map((s, i) => (
          <Link key={s} href={`/blog/${latest.slug}#${s.toLowerCase()}`}><i aria-hidden="true">{signGlyph(i)}</i>{s}</Link>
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
          <Paper seed={5} className="pp-hero pp-hero-slim">
            <Art src="/images/learn/sparkle-stars-sketch.webp" style={{ left: 50, top: 24, width: 80, height: 80 }} />
            <Art src="/images/learn/paper-sun.webp" style={{ right: 40, top: 20, width: 110, height: 96 }} />
            <h1>The Mapped Blog</h1>
            <p>Read what the sky is doing this week, learn the old holidays, and find out how to read your own chart.</p>
          </Paper>

          <section id="newest" className="pp-sec" aria-label="All posts, newest first">
            {newest.length === 0 ? (
              <p>The first week ahead is on its way. Sign up for Mapped Weekly and it&rsquo;ll come to your inbox when the first issue goes out.</p>
            ) : (
              <>
                <Link href={newest[0].href} className="pp-feature">
                  <div className="pp-feature-art" style={{ background: newest[0].tone }}><img src={newest[0].art} alt="" /></div>
                  <div className="pp-feature-in">
                    <p className="pp-kick">Newest post</p>
                    <p className="pp-entry-meta">
                      {newest[0].at && <time dateTime={newest[0].at}>{dayFmt.format(new Date(newest[0].at))}</time>}
                      <span className="pp-entry-kind">{newest[0].kind}</span>
                    </p>
                    <h2>{newest[0].title}</h2>
                    {newest[0].dek && <p className="pp-entry-dek">{newest[0].dek}</p>}
                    <span className="pp-feature-btn">Read the post</span>
                  </div>
                </Link>
                {newest.length > 1 && (
                  <>
                    <h2 className="pp-month-h pp-grid-h">More posts</h2>
                    <div className="pp-squares">
                      {newest.slice(1).map((p) => (
                        <Link key={p.key} href={p.href} className="pp-square">
                          <div className="pp-square-art" style={{ background: p.tone }}><img src={p.art} alt="" loading="lazy" /></div>
                          <div className="pp-square-in">
                            <p className="pp-entry-meta">
                              {p.at && <time dateTime={p.at}>{dayFmt.format(new Date(p.at))}</time>}
                              <span className="pp-entry-kind">{p.kind}</span>
                            </p>
                            <h3>{p.title}</h3>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </section>

          {signTiles && <section className="pp-sec pp-phone">{signTiles}</section>}
          <div className="pp-phone">{weekly}</div>
        </main>
      </div>
    </PaperShell>
  );
}
