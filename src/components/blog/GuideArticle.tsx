/**
 * One holiday post or chart lesson. Both open with the short answer and keep
 * the question-shaped headings, jump links, common questions and glossary
 * links that search engines and AI assistants quote, and carry Article,
 * FAQPage and BreadcrumbList data matching what is on screen (HowTo for each
 * ritual). The looks are the ones Taylor picked on Dec 17 2026 (blog.css):
 *   holiday  a navy header panel, then the rituals as a plan through the day,
 *            each with a heart that saves it to the app's Rituals page
 *   lesson   an almanac page: a navy band, an "At a glance" box with the
 *            contents beside it, numbered sections and a chart wheel
 */
import Link from "next/link";
import BlogShell from "@/components/blog/BlogShell";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { publishedExplainers, termSlug } from "@/lib/blog/explainers";
import { holidayArt, ritualArt, holidayFromSlug, holidayMomentCentral, LESSON_TOPICS, type Guide } from "@/lib/blog/guides";
import { webRitualId } from "@/lib/savedRituals";
import { SaveRitualButton, SavedCount } from "@/components/blog/SaveRitualButton";
import DraftBanner from "@/components/blog/DraftBanner";
import JumpSpy from "@/components/blog/JumpSpy";
import { abs, jsonLdText } from "@/lib/blog/structured";
import { termLinker } from "@/lib/blog/linkTerms";

/** Navy and brass accents (Taylor's pick for holidays), one for each ritual in a holiday plan. */
const BRAND_RING = ["#c9a961", "#B4BDD8", "#9AA6C8", "#d4b878"];

export const GUIDE_HOME = {
  holiday: { path: "/holidays", name: "Holidays and rituals" },
  lesson: { path: "/astrology", name: "Learn your chart" },
  article: { path: "/blog", name: "Blog" },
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
  const link = termLinker(all);

  const jsonLd: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.dek || g.answer,
      datePublished: g.published_at, dateModified: g.updated_at, mainEntityOfPage: abs(url), url: abs(url), image: abs(`/share/${g.kind}/${g.slug}`),
      author: { "@type": "Organization", name: "Mapped", url: abs("/") }, publisher: { "@type": "Organization", name: "Mapped", url: abs("/") },
    },
    {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: [{ q: g.title, a: g.answer }, ...(g.faq ?? [])].map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: home.name, item: abs(home.path) },
        { "@type": "ListItem", position: 2, name: g.term, item: abs(url) },
      ],
    },
    ...(g.rituals ?? []).map((r) => ({
      "@context": "https://schema.org", "@type": "HowTo", name: r.name,
      supply: r.needs.map((n) => ({ "@type": "HowToSupply", name: n })),
      step: r.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, text: s })),
    })),
  ];

  const jsonLdScript = <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }} />;
  const anchor = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const updated = `Updated ${new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "long", day: "numeric", year: "numeric" }).format(new Date(g.updated_at))} · By Mapped`;

  const faq = (g.faq ?? []).length > 0 && (
    <section id="common-questions">
      <h2 className="mw-h2">Common questions</h2>
      <div className="mw-faq">
        {g.faq.map((f, i) => (
          <details key={f.q} open={i < 2}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
  const terms = related.length > 0 && (
    <section className="mt-10">
      <h2 className="mw-serif mw-fg text-[24px] text-center">New to these terms?</h2>
      <div className="mw-chips mt-3 justify-center">
        {related.map((r) => <Link key={r.slug} href={`/glossary/${r.slug}`}>{r.term}</Link>)}
      </div>
    </section>
  );
  const signup = <div className="mt-12"><SubscribeForm tone="dark" source={`${g.kind}:${g.slug}`} /></div>;

  if (g.kind === "lesson" || g.kind === "article") {
    const topic = g.kind === "article" ? undefined : LESSON_TOPICS.find((t) => t.topic.toLowerCase() === g.term.toLowerCase());
    const sections = g.explainer_sections ?? [];
    return (
      <BlogShell>
        <DraftBanner status={g.status} />
        <JumpSpy />
        <article className={g.kind === "article" ? "mw-lesson mw-daily" : "mw-lesson"}>
          <header className="mw-band">
            <div className="mw-band-in">
              <div>
                <nav className="mw-crumbs"><Link href={home.path}>{home.name}</Link> · {g.term}</nav>
                <h1>{g.title}</h1>
                {g.dek ? <p className="mt-3 text-[19px] leading-relaxed">{g.dek}</p> : null}
                <p className="mt-3 text-[13px]">{updated}</p>
              </div>
              {topic || g.hero_image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={topic?.art ?? g.hero_image!} alt="" width={220} height={220} className="mw-band-art mw-art-glow w-[220px] h-auto" />
              ) : null}
            </div>
          </header>

          <div className="mw-almanac">
            <aside className="mw-aside">
              {topic && (topic.house || topic.planet) ? (
                <div className="mw-glance">
                  <p className="mw-kick">At a glance</p>
                  <dl>
                    {topic.house ? <><dt>Where to look</dt><dd>Your {ordinal(topic.house)} house</dd></> : null}
                    {topic.planet ? <><dt>Planet to check</dt><dd>{cap(topic.planet)}</dd></> : null}
                    {topic.house ? <><dt>You need</dt><dd>Your birth time</dd></> : null}
                  </dl>
                </div>
              ) : null}
              <nav aria-label="On this page">
                <a href="#short-answer">The short answer</a>
                {sections.map((s, i) => <a key={s.heading} href={`#${anchor(s.heading)}`}>{i + 1} · {s.heading}</a>)}
                {(g.faq ?? []).length > 0 ? <a href="#common-questions">Common questions</a> : null}
              </nav>
            </aside>

            <div>
              <div id="short-answer" className="mw-card mw-answer mw-lesson-answer">
                <p className="mw-kick">The short answer</p>
                <p className="mw-fg">{g.answer}</p>
              </div>
              {sections.map((s, i) => (
                <section key={s.heading} id={anchor(s.heading)} className="mw-lesson-sec">
                  <p className="mw-num">{String(i + 1).padStart(2, "0")}</p>
                  <h2>{s.heading}</h2>
                  {i === 0 && topic?.house ? (
                    <div className="mw-split">
                      <p>{link(s.body)}</p>
                      <ChartWheel house={topic.house} />
                    </div>
                  ) : s.body.split(/\n\n+/).map((p) => <p key={p}>{link(p)}</p>)}
                </section>
              ))}
              {faq}
              {terms}
              {signup}
            </div>
          </div>
        </article>
        {jsonLdScript}
      </BlogShell>
    );
  }

  // Holiday
  const found = holidayFromSlug(g.slug);
  const art = found ? holidayArt(found.holiday) : { hero: "/rituals/pp-long-night.webp", scenes: ["/rituals/tier1-sunset-reflection.webp"] };
  const moment = found ? holidayMomentCentral(found.holiday, found.year) : null;
  const rituals = g.rituals ?? [];
  const ritualIds = rituals.map((r) => webRitualId(g.slug, r.name));
  const sections = g.explainer_sections ?? [];
  const postTitle = found ? `${found.holiday.name} ${found.year}` : g.term;
  return (
    <BlogShell>
      <DraftBanner status={g.status} />
      <JumpSpy />
      <article className="mw-wrap">
        <header className="mw-hero">
          <div className="mw-hero-in">
            <div>
              <nav className="mw-crumbs"><Link href={home.path}>{home.name}</Link> · {g.term}</nav>
              <h1>{g.title}</h1>
              {g.dek ? <p className="mw-dek">{g.dek}</p> : null}
              <div className="mw-facts">
                {g.occurs_on ? <div><small>Date</small><b>{longDate(g.occurs_on).replace(/, \d{4}$/, "")}</b></div> : null}
                {moment ? <div><small>{found?.holiday.key === "yule" || found?.holiday.key === "litha" ? "Solstice" : "Equinox"}</small><b>{moment} Central</b></div> : null}
                {found && found.holiday.also.length > 0 ? <div><small>Also called</small><b>{found.holiday.also.slice(0, 2).join(", ")}</b></div> : null}
                {rituals.length > 0 ? <div><small>Rituals here</small><b>{rituals.length} to try</b></div> : null}
              </div>
              <p className="mt-4 text-[13px] mw-crumbs">{updated}</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art.hero} alt="" width={260} height={260} className="mw-hero-art mw-art-glow w-[260px] h-auto" />
          </div>
        </header>

        <div id="short-answer" className="mw-card mw-answer mt-6">
          <p className="mw-kick">The short answer</p>
          <p className="mw-fg">{g.answer}</p>
        </div>
        <nav className="mw-toc" aria-label="On this page">
          {sections.map((s) => <a key={s.heading} href={`#${anchor(s.heading)}`}>{s.heading}</a>)}
          {rituals.length > 0 ? <a href="#rituals">Rituals to try</a> : null}
          {(g.faq ?? []).length > 0 ? <a href="#common-questions">Common questions</a> : null}
        </nav>

        {sections.length > 0 && (
          <div className="mw-three">
            {sections.map((s, i) => (
              <section key={s.heading} id={anchor(s.heading)} className="mw-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={art.scenes[i % art.scenes.length]} alt="" width={72} height={72} className="mw-art-glow w-[72px] h-[72px] object-contain" loading="lazy" />
                <h2>{s.heading}</h2>
                <p>{s.body}</p>
              </section>
            ))}
          </div>
        )}

        {rituals.length > 0 && (
          <section id="rituals">
            <h2 className="mw-h2">Your plan for {found?.holiday.name ?? "the day"}</h2>
            <p className="mw-sub">Do one of these, or do all of them in order.</p>
            <div className="mw-card mw-savedbar">
              <span><b className="mw-fg">Save the ones you want to try.</b> They go to Saved on the Rituals page in Mapped.</span>
              <span className="mw-muted"><SavedCount ids={ritualIds} /></span>
            </div>
            {rituals.map((r, i) => (
              <div key={r.name} className="mw-stop" style={{ ["--b-c" as string]: BRAND_RING[i % BRAND_RING.length] }}>
                <div className="mw-when"><b>{r.when || `Ritual ${i + 1}`}</b><small>{r.time}</small></div>
                <div className="mw-rail"><i /></div>
                <div className="mw-card mw-step">
                  <div>
                    <h3>{r.name}</h3>
                    {r.needs.length > 0 ? <p className="mt-2 text-[14px] mw-fg2"><b className="mw-fg">You need:</b> {r.needs.join(", ")}</p> : null}
                    <ol>{r.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                    {r.note ? <span className="mw-safe">{r.note}</span> : null}
                    <div>
                      <SaveRitualButton id={ritualIds[i]} content={{
                        title: r.name, description: g.answer, steps: r.steps, duration: r.time,
                        toolsNeeded: r.needs, note: r.note, from: { title: postTitle, url },
                      }} />
                    </div>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ritualArt(r, art.scenes[i % art.scenes.length])} alt="" width={110} height={110} className="mw-art-glow w-[110px] h-auto" loading="lazy" />
                </div>
              </div>
            ))}
          </section>
        )}

        {faq}
        {terms}
        {signup}
      </article>
      {jsonLdScript}
    </BlogShell>
  );
}

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * A chart wheel with the house to look at filled in. Houses run counter-
 * clockwise from the Rising on the left, so the 1st sits just below the left
 * end of the middle line and the 7th just above the right end.
 */
function ChartWheel({ house }: { house: number }) {
  const c = 120, r = 108;
  const pt = (deg: number, rad = r) => {
    const a = (deg * Math.PI) / 180;
    return [c - rad * Math.cos(a), c + rad * Math.sin(a)] as const;
  };
  // House n spans (n-1)*30 to n*30 degrees, measured from the left point going down and round.
  const [x1, y1] = pt((house - 1) * 30);
  const [x2, y2] = pt(house * 30);
  const [lx, ly] = pt((house - 0.5) * 30, 76);
  return (
    <figure className="mw-wheel">
      <svg viewBox="0 0 240 240" width="100%" role="img" aria-label={`A birth chart wheel cut into twelve houses, with the ${ordinal(house)} house filled in.`}>
        <circle cx={c} cy={c} r={r} fill="#1a2548" stroke="#9AA6C8" strokeWidth={1.5} />
        <path d={`M${c} ${c} L${x1} ${y1} A${r} ${r} 0 0 0 ${x2} ${y2} Z`} fill="#c9a961" opacity={0.9} />
        {Array.from({ length: 6 }, (_, i) => {
          const [ax, ay] = pt(i * 30); const [bx, by] = pt(i * 30 + 180);
          return <line key={i} x1={ax} y1={ay} x2={bx} y2={by} stroke="#9AA6C8" strokeWidth={i === 0 ? 2 : 1} opacity={i === 0 ? 1 : 0.7} />;
        })}
        <circle cx={c} cy={c} r={40} fill="#1E2740" stroke="#9AA6C8" />
        <text x={lx} y={ly + 5} fill="#14110E" fontFamily="DM Sans" fontWeight={700} fontSize={16} textAnchor="middle">{house}</text>
        <text x={14} y={112} fill="#B4BDD8" fontFamily="DM Sans" fontSize={10}>Rising</text>
      </svg>
      <figcaption>The {ordinal(house)} house on a chart wheel.</figcaption>
    </figure>
  );
}
