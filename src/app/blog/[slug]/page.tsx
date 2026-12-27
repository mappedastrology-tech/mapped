/**
 * /blog/[slug] — one week-ahead post. Website only (parked out of the app
 * build). Reads the published post on request; a draft or a wrong slug is a
 * plain 404.
 *
 * Laid out as cards (Taylor's pick, Dec 17 2026; styles in blog.css): a navy
 * header with the Mon to Sun strip, the week in a few lines, the sign picker,
 * then one card per event with who feels it most.
 */
import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/shareImage";
import { notFound } from "next/navigation";
import BlogShell from "@/components/blog/BlogShell";
import SignPicker from "@/components/blog/SignPicker";
import DraftBanner from "@/components/blog/DraftBanner";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import Link from "next/link";
import { publishedPost } from "@/lib/blog/posts";
import { publishedExplainers, termsMentioned } from "@/lib/blog/explainers";
import { centralWhen } from "@/lib/weekAhead/sky";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = await publishedPost(slug);
  if (!post) return { title: "Not found — Mapped" };
  return {
    title: `${post.title} — Mapped`,
    description: post.dek,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { title: post.title, description: post.dek, type: "article", images: [post.hero_image || SHARE_IMAGE] },
  };
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function BlogPost({ params }: Params) {
  const { slug } = await params;
  const post = await publishedPost(slug);
  if (!post) notFound();
  // Glossary pages for the terms this week uses, so a beginner can look one up.
  const terms = termsMentioned([post.intro, ...post.sections.map((s) => `${s.heading} ${s.body}`)].join(" "), await publishedExplainers());

  // The Mon to Sun strip: which days have something worth reading about.
  const monday = post.week_start ? new Date(`${post.week_start}T12:00:00Z`) : null;
  const busy = new Set(post.sections.map((s) => centralWhen(s.at).date));
  const strip = monday ? DAYS.map((d, i) => {
    const day = new Date(monday.getTime() + i * 86400000).getUTCDate();
    return { d, day, busy: busy.has(day) };
  }) : [];

  const jsonLd = {
    "@context": "https://schema.org", "@type": "BlogPosting",
    headline: post.title, description: post.dek, datePublished: post.published_at, dateModified: post.updated_at,
    author: { "@type": "Organization", name: "Mapped" }, publisher: { "@type": "Organization", name: "Mapped" },
    mainEntityOfPage: `/blog/${post.slug}`, image: post.hero_image || undefined,
  };
  const updated = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "long", day: "numeric", year: "numeric" }).format(new Date(post.updated_at));

  return (
    <BlogShell>
      <DraftBanner status={post.status} />
      <article className="mw-wrap">
        <header className="mw-hero">
          <div className="mw-hero-in" style={{ gridTemplateColumns: "1fr 190px" }}>
            <div>
              <nav className="mw-crumbs"><Link href="/blog">Weekly outlook</Link></nav>
              <h1>{post.title}</h1>
              <p className="mw-dek">{post.dek}</p>
              <p className="mt-4 text-[13px] mw-crumbs">Updated {updated} · By Mapped · Times are Central</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.hero_image || "/moons/full-moon.webp"} alt="" width={190} height={190} className="mw-hero-art mw-art-glow w-[190px] h-auto" />
          </div>
          {strip.length > 0 && (
            <div className="mw-strip">
              {strip.map((d) => (
                <div key={d.d} className={d.busy ? "on" : undefined}>{d.d}<b>{d.day}</b><i /></div>
              ))}
            </div>
          )}
        </header>

        <div className="mw-card mw-answer mt-6">
          <p className="mw-kick">This week in short</p>
          <p className="mw-fg">{post.intro}</p>
          {post.dates_to_know?.length ? (
            <ul className="mt-3 pl-5 list-disc space-y-1.5 text-[16px] mw-fg2">
              {post.dates_to_know.map((d) => <li key={d}>{d}</li>)}
            </ul>
          ) : null}
        </div>

        <div id="signs" className="mt-6" style={{ scrollMarginTop: 72 }}><SignPicker signs={post.signs} /></div>

        <div className="mw-events">
          {post.sections.map((s) => {
            const w = centralWhen(s.at);
            return (
              <section key={s.at} className="mw-card mw-ev" data-signs={(s.whoSigns ?? []).join(",")}>
                <div className="mw-evtop">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={eventArt(s.heading)} alt="" width={74} height={74} className="mw-art-glow" loading="lazy" />
                  <div>
                    <p className="mw-day">{w.weekday} {w.date} · {w.time}</p>
                    <h2>{s.heading}</h2>
                  </div>
                </div>
                <div><span className="mw-badge">{s.plainName}</span></div>
                <p>{s.body}</p>
                {(s.whoSigns?.length || s.who) ? (
                  <div className="mw-who"><div>
                    <small>Who feels it most</small>
                    {s.whoSigns?.length ? <div className="mw-signs">{s.whoSigns.map((x) => <span key={x}>{x}</span>)}</div> : null}
                    {s.who ? <p className="mw-fg2">{s.who}</p> : null}
                  </div></div>
                ) : null}
              </section>
            );
          })}
        </div>

        {terms.length > 0 && (
          <section className="mt-10">
            <h2 className="mw-serif mw-fg text-[24px] text-center">New to these terms?</h2>
            <div className="mw-chips mt-3 justify-center">
              {terms.map((t) => <Link key={t.slug} href={`/glossary/${t.slug}`}>{t.term}</Link>)}
            </div>
          </section>
        )}

        <div className="mt-12"><SubscribeForm tone="dark" source={`post:${post.slug}`} /></div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </BlogShell>
  );
}

const SIGN_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const PLANET_ART: Record<string, string> = {
  Mercury: "/planets/mercury.webp", Venus: "/planets/venus.webp", Mars: "/planets/mars.webp",
  Jupiter: "/planets/jupiter.webp", Saturn: "/planets/saturn.webp",
};

/** The app's painting for an event, read from its heading: a Moon phase, the sign something moves into, or the planet. */
function eventArt(heading: string): string {
  if (/new moon/i.test(heading)) return "/moons/new-moon.webp";
  if (/full moon|eclipse/i.test(heading)) return "/moons/full-moon.webp";
  const into = /(?:moves into|enters|into)\s+([A-Z][a-z]+)/.exec(heading)?.[1];
  if (into && SIGN_NAMES.includes(into)) return `/signs/sign.${into.toLowerCase()}.webp`;
  const planet = Object.keys(PLANET_ART).find((p) => heading.includes(p));
  if (planet) return PLANET_ART[planet];
  if (/\bSun\b/.test(heading)) return "/images/learn/almanac-sunday-sun.webp";
  if (/\bMoon\b/.test(heading)) return "/images/learn/almanac-monday-moon.webp";
  return "/moons/full-moon.webp";
}
