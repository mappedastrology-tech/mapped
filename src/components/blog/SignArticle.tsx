/**
 * A post read sign by sign: the month ("January 2027 horoscope for every
 * sign") and the week ahead. Taylor's picks (Dec 17 2026): clay and lavender
 * cards on the app's own backgrounds, sign links you can press, a plain note
 * on whether to read your sun or rising sign, and jump links that stay pinned
 * while you scroll.
 *
 * All twelve readings are on the page for everyone. The older picker only
 * wrote the chosen sign into the page, so Google and AI assistants never saw
 * the other eleven.
 */
import Link from "next/link";
import BlogShell from "@/components/blog/BlogShell";
import DraftBanner from "@/components/blog/DraftBanner";
import JumpSpy from "@/components/blog/JumpSpy";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { SIGNS } from "@/lib/astro/skyCalendar";
import { publishedExplainers, termSlug, termsMentioned } from "@/lib/blog/explainers";
import { areaFor, placedEvents, readingOf, shortDay } from "@/lib/blog/bySign";
import { eventArt } from "@/lib/blog/eventArt";
import { artAlt } from "@/lib/blog/artAlt";
import { termLinker } from "@/lib/blog/linkTerms";
import { signGlyph } from "@/lib/blog/paper";
import { ymdCentral, type BlogPost } from "@/lib/blog/posts";
import { abs, jsonLdText } from "@/lib/blog/structured";
import { centralWhen, type SkyEvent } from "@/lib/weekAhead/sky";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function SignArticle({ post, more }: { post: BlogPost; more?: { href: string; title: string }[] }) {
  const month = post.category === "month";
  const url = `/blog/${post.slug}`;
  const all = await publishedExplainers();
  const bySlug = new Map(all.map((x) => [x.slug, x]));
  const link = termLinker(all);
  const events = (post.events ?? []) as unknown as SkyEvent[];
  const placed = placedEvents(events);
  const readings = SIGNS.map((s, i) => ({ s, i, r: readingOf(post.signs?.[s]) })).filter((x) => x.r);
  const name = month ? (post.term || post.title.replace(/ horoscope.*/i, "")) : post.title.replace(/^The week ahead:\s*/i, "");
  const short = post.answer || post.intro;
  const extra = post.explainer_sections ?? [];
  const faq = post.faq ?? [];
  const named = (post.related ?? []).map((t) => bySlug.get(termSlug(t))).filter((x): x is NonNullable<typeof x> => !!x);
  const terms = named.length ? named : termsMentioned([post.intro, ...post.sections.map((s) => `${s.heading} ${s.body}`)].join(" "), all);
  const updated = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "long", day: "numeric", year: "numeric" }).format(new Date(post.updated_at));

  const monday = !month && post.week_start ? new Date(`${post.week_start}T12:00:00Z`) : null;
  const busy = new Set(post.sections.map((s) => centralWhen(s.at).date));
  const strip = monday ? DAYS.map((d, i) => {
    const n = new Date(monday.getTime() + i * 86400000).getUTCDate();
    return { d, n, busy: busy.has(n) };
  }) : [];

  const jsonLd = [
    {
      "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description: post.dek,
      datePublished: post.published_at, dateModified: post.updated_at, mainEntityOfPage: abs(url), url: abs(url),
      image: abs(`/share/${month ? "month" : "week"}/${post.slug}`),
      author: { "@type": "Organization", name: "Mapped", url: abs("/") }, publisher: { "@type": "Organization", name: "Mapped", url: abs("/") },
      about: readings.map((x) => ({ "@type": "Thing", name: `${x.s} ${name} horoscope`, url: abs(`${url}#${x.s.toLowerCase()}`) })),
    },
    ...(faq.length ? [{
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    }] : []),
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Blog", item: abs("/blog") },
        { "@type": "ListItem", position: 2, name: post.title, item: abs(url) },
      ],
    },
  ];

  return (
    <BlogShell>
      <DraftBanner status={post.status} />
      <JumpSpy />
      <article className="mw-wrap">
        <header className="mw-hero">
          <div className="mw-hero-in mw-hero-sign">
            <div>
              <nav className="mw-crumbs"><Link href="/blog">Blog</Link> · {month ? "The month by sign" : "The week by sign"}</nav>
              <h1>{post.title}</h1>
              <p className="mw-dek">{post.dek}</p>
              {month && placed.length > 0 ? (
                <div className="mw-facts">
                  {placed.slice(0, 4).map((e) => <div key={e.at}><small>{shortDay(ymdCentral(new Date(e.at)))}</small><b>{e.label}</b></div>)}
                </div>
              ) : null}
              <p className="mt-4 text-[13px] mw-crumbs">Updated {updated} · By Mapped · Times are Central</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.hero_image || "/moons/full-moon.webp"} alt={artAlt(post.hero_image || "/moons/full-moon.webp", post.title)} width={210} height={210} className="mw-hero-art mw-art-glow w-[210px] h-auto" />
          </div>
          {strip.length > 0 && (
            <div className="mw-strip">
              {strip.map((d) => <div key={d.d} className={d.busy ? "on" : undefined}>{d.d}<b>{d.n}</b><i /></div>)}
            </div>
          )}
        </header>

        <div id="short-answer" className="mw-card mw-answer mt-6">
          <p className="mw-kick">{month ? "The month in short" : "This week in short"}</p>
          <p className="mw-fg">{link(short)}</p>
          {post.dates_to_know?.length ? (
            <ul className="mt-3 pl-5 list-disc space-y-1.5 text-[16px] mw-fg2">
              {post.dates_to_know.map((d) => <li key={d}>{d}</li>)}
            </ul>
          ) : null}
        </div>

        <section id="which-sign" className="mw-card mw-which">
          <h2>Which sign should you read?</h2>
          <div className="mw-which-in">
            <div><b>If you know your birth time</b><p>Read your rising sign. It decides which part of your life each date lands in, so it fits closest.</p></div>
            <div><b>If you don&rsquo;t know it</b><p>Read your sun sign, which is the one you already know from your birthday.</p></div>
            <div><b>How to find your rising sign</b><p>You need your birth date, time and city. The time is often on your birth certificate. <Link href="/onboarding" className="mw-term">Make your free chart</Link> or read <Link href="/glossary/rising-sign" className="mw-term">what a rising sign is</Link>.</p></div>
          </div>
          <div className="mw-tiles">
            {readings.map(({ s }) => (
              <a key={s} href={`#${s.toLowerCase()}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/signs/sign.${s.toLowerCase()}.webp`} alt="" width={64} height={64} loading="lazy" />
                {s}
              </a>
            ))}
          </div>
        </section>

        <nav className="mw-toc mw-signbar" aria-label="Jump to a sign">
          <a href="#key-dates">Dates</a>
          {readings.map(({ s, i }) => <a key={s} href={`#${s.toLowerCase()}`}><i aria-hidden="true">{signGlyph(i)}</i>{s}</a>)}
          {faq.length ? <a href="#common-questions">Questions</a> : null}
        </nav>

        <section id="key-dates">
          <h2 className="mw-h2">{month ? `What are the big dates in ${name}?` : "What is the sky doing this week?"}</h2>
          {post.answer ? <p className="mw-sub">{post.intro}</p> : null}
          <div className="mw-events mw-events-3">
            {post.sections.map((s) => {
              const w = centralWhen(s.at);
              return (
                <section key={s.at} className="mw-card mw-ev">
                  <div className="mw-evtop">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={eventArt(s.heading)} alt="" width={74} height={74} loading="lazy" />
                    <div>
                      <p className="mw-day">{w.weekday}, {w.day} <span>{w.time}</span></p>
                      <h3>{s.heading}</h3>
                    </div>
                  </div>
                  <div><span className="mw-badge">{s.plainName}</span></div>
                  <p>{link(s.body)}</p>
                  {s.whoSigns?.length || s.who ? (
                    <div className="mw-who"><div>
                      <small>Who notices it most</small>
                      {s.whoSigns?.length ? <div className="mw-signs">{s.whoSigns.map((x) => <a key={x} href={`#${x.toLowerCase()}`}>{x}</a>)}</div> : <p>{s.who}</p>}
                    </div></div>
                  ) : null}
                </section>
              );
            })}
          </div>
        </section>

        <h2 className="mw-h2">{name}, sign by sign</h2>
        <p className="mw-sub">Each one is written for your rising sign. Your sun sign works too.</p>
        <div className="mw-signlist">
          {readings.map(({ s, r }) => (
            <section key={s} id={s.toLowerCase()} className="mw-card mw-sign">
              <div className="mw-sign-top">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/signs/sign.${s.toLowerCase()}.webp`} alt="" width={112} height={112} loading="lazy" />
                <div>
                  <h2>{s} <span>{month ? `${name} horoscope` : "this week"}</span></h2>
                  {r!.line ? <p className="mw-sign-line">{r!.line}</p> : null}
                </div>
              </div>
              {placed.length > 0 ? (
                <>
                  <h3 className="mw-lands-h">Where it lands for you</h3>
                  <dl className="mw-lands">
                    {placed.slice(0, 4).map((e) => (
                      <div key={e.at}><dt>{shortDay(ymdCentral(new Date(e.at)))} · {e.label}</dt><dd>{cap(areaFor(s, e.signs[0]))}</dd></div>
                    ))}
                  </dl>
                </>
              ) : null}
              <div className={r!.days?.length ? "mw-sign-in" : undefined}>
                <div className="mw-sign-body">{r!.body.map((p) => <p key={p}>{link(p)}</p>)}</div>
                {r!.days?.length ? (
                  <aside>
                    <h3>Your dates</h3>
                    <ul>{r!.days.map(([d, t]) => <li key={d + t}><time dateTime={d}>{shortDay(d)}</time><span>{t}</span></li>)}</ul>
                  </aside>
                ) : null}
              </div>
            </section>
          ))}
        </div>

        {extra.map((x) => (
          <section key={x.heading} className="mw-card mw-extra">
            <h2>{x.heading}</h2>
            <p>{link(x.body)}</p>
          </section>
        ))}

        {faq.length > 0 && (
          <section id="common-questions">
            <h2 className="mw-h2">Common questions</h2>
            <div className="mw-faq">
              {faq.map((f, i) => <details key={f.q} open={i < 4}><summary>{f.q}</summary><p>{f.a}</p></details>)}
            </div>
          </section>
        )}

        {terms.length > 0 && (
          <section className="mt-10">
            <h2 className="mw-serif mw-fg text-[24px] text-center">New to these terms?</h2>
            <div className="mw-chips mt-3 justify-center">
              {terms.map((t) => <Link key={t.slug} href={`/glossary/${t.slug}`}>{t.term}</Link>)}
            </div>
          </section>
        )}
        {more?.length ? (
          <section className="mt-10">
            <h2 className="mw-serif mw-fg text-[24px] text-center">Read next</h2>
            <div className="mw-chips mt-3 justify-center">{more.map((m) => <Link key={m.href} href={m.href}>{m.title}</Link>)}</div>
          </section>
        ) : null}

        <div className="mt-12"><SubscribeForm tone="dark" source={`post:${post.slug}`} /></div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }} />
    </BlogShell>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
