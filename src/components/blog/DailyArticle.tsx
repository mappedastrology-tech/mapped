/**
 * The day's post at /blog/[slug]. This look was chosen on Dec 30 2026: a
 * calendar and a do-and-wait pair, on a dated line down the page, with few
 * pictures.
 *
 * It is built to be found and quoted. The short answer is the first thing
 * after the title, every heading is a question a person would type, the first
 * sentence under it answers it, and dates are a real table. Everything is in
 * the page as text (nothing waits for a tap), and the Article, FAQPage and
 * BreadcrumbList data says the same as the screen.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import BlogShell from "@/components/blog/BlogShell";
import DraftBanner from "@/components/blog/DraftBanner";
import JumpSpy from "@/components/blog/JumpSpy";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { publishedExplainers, termSlug } from "@/lib/blog/explainers";
import { artAlt, calendarMonths, ymdParts } from "@/lib/blog/daily";
import type { Guide, GuideDate, GuideSection } from "@/lib/blog/guides";
import { termLinker } from "@/lib/blog/linkTerms";
import { abs, jsonLdText } from "@/lib/blog/structured";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const spoken = (ymd: string) => { const [, m, d] = ymdParts(ymd); return `${MONTHS[m - 1]} ${d}`; };
const anchor = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default async function DailyArticle({ g, more }: { g: Guide; more: { href: string; title: string }[] }) {
  const all = await publishedExplainers();
  const bySlug = new Map(all.map((x) => [x.slug, x]));
  const related = (g.related ?? []).map((t) => bySlug.get(termSlug(t))).filter((x): x is NonNullable<typeof x> => !!x);
  const link = termLinker(all);
  const url = `/blog/${g.slug}`;
  const sections = g.explainer_sections ?? [];
  const faq = g.faq ?? [];

  const org = { "@type": "Organization", name: "Mapped", url: abs("/") };
  const jsonLd = [
    {
      "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.dek || g.answer, abstract: g.answer,
      datePublished: g.published_at, dateModified: g.updated_at, mainEntityOfPage: abs(url), url: abs(url), inLanguage: "en-US", isAccessibleForFree: true,
      image: [abs(`/share/article/${g.slug}`), ...(g.hero_image ? [abs(g.hero_image)] : [])], author: org, publisher: { ...org, logo: { "@type": "ImageObject", url: abs("/icon-512.png") } },
      about: related.map((r) => ({ "@type": "DefinedTerm", name: r.term, url: abs(`/glossary/${r.slug}`) })),
    },
    {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: [{ q: g.title, a: g.answer }, ...faq].map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Blog", item: abs("/blog") },
        { "@type": "ListItem", position: 2, name: g.term, item: abs(url) },
      ],
    },
  ];
  const updated = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "long", day: "numeric", year: "numeric" }).format(new Date(g.updated_at));

  // Neighbours of the same shape share a block: the line down the page, or the do and wait pair.
  const blocks: { shape: "dates" | "pair" | "line"; items: GuideSection[] }[] = [];
  for (const s of sections) {
    const shape = s.dates?.length ? "dates" : s.panel ? "pair" : "line";
    const last = blocks[blocks.length - 1];
    if (last && last.shape === shape && shape !== "dates") last.items.push(s); else blocks.push({ shape, items: [s] });
  }

  return (
    <BlogShell>
      <DraftBanner status={g.status} />
      <JumpSpy />
      <article className="mw-wrap mw-daily">
        <header className="mw-hero">
          <div className="mw-hero-in">
            <div>
              <nav className="mw-crumbs" aria-label="Breadcrumb"><Link href="/blog">Blog</Link> · {g.term}</nav>
              <h1>{g.title}</h1>
              {g.dek ? <p className="mw-dek">{g.dek}</p> : null}
              <p className="mt-4 text-[13px] mw-crumbs">Updated <time dateTime={g.updated_at}>{updated}</time> · By Mapped</p>
            </div>
            {g.hero_image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={g.hero_image} alt={artAlt(g.hero_image, g.term)} width={260} height={260} fetchPriority="high" className={`mw-hero-art w-[260px] h-auto${g.hero_image.includes("new-moon") ? " mw-art-glow" : ""}`} />
            ) : null}
          </div>
          <div className="mw-hero-ans" id="short-answer">
            <h2>The short answer</h2>
            <p>{g.answer}</p>
          </div>
        </header>

        <nav className="mw-toc" aria-label="On this page">
          {sections.map((s) => <a key={s.heading} href={`#${anchor(s.heading)}`}>{s.nav ?? s.heading}</a>)}
          {faq.length > 0 ? <a href="#common-questions">Questions</a> : null}
        </nav>

        {blocks.map(({ shape, items }) => {
          const key = items[0].heading;
          if (shape === "dates") return <Dates key={key} s={items[0]} link={link} />;
          if (shape === "pair") {
            return (
              <div key={key} className="mw-pair">
                {items.map((s) => (
                  <section key={s.heading} id={anchor(s.heading)} className={`mw-panel mw-${s.panel}`}>
                    {s.when ? <p className="mw-tag">{s.when}</p> : null}
                    <h2>{s.heading}</h2>
                    <Body text={s.body} link={link} />
                  </section>
                ))}
              </div>
            );
          }
          return (
            <div key={key} className="mw-line">
              {items.map((s) => (
                <div key={s.heading} className="mw-at">
                  <p className="mw-label">{s.when ? <b>{s.when}</b> : null}{s.sub ? <span>{s.sub}</span> : null}</p>
                  <section id={anchor(s.heading)} className={s.art ? "mw-panel mw-pic" : "mw-panel"}>
                    <div>
                      <h2>{s.heading}</h2>
                      <Body text={s.body} link={link} />
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {s.art ? <img src={s.art.src} alt={s.art.alt} width={150} height={170} loading="lazy" /> : null}
                  </section>
                </div>
              ))}
            </div>
          );
        })}

        {faq.length > 0 && (
          <section id="common-questions">
            <h2 className="mw-h2">Common questions</h2>
            <div className="mw-qs">{faq.map((f) => <div key={f.q}><h3>{f.q}</h3><p>{f.a}</p></div>)}</div>
          </section>
        )}
        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mw-serif mw-fg text-[24px] text-center">New to these terms?</h2>
            <div className="mw-chips mt-3 justify-center">{related.map((r) => <Link key={r.slug} href={`/glossary/${r.slug}`}>{r.term}</Link>)}</div>
          </section>
        )}
        {more.length > 0 && (
          <nav className="mw-next" aria-label="Read next">
            <h2 className="mw-serif mw-fg text-center">Read next</h2>
            <ul>{more.map((m) => <li key={m.href}><Link href={m.href}>{m.title}</Link></li>)}</ul>
          </nav>
        )}
        <div className="mt-12"><SubscribeForm tone="dark" source={`article:${g.slug}`} /></div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }} />
    </BlogShell>
  );
}

type Linker = (text: string) => ReactNode;

/** Paragraphs, and lists where every line starts with "- ". A list line that opens with a short sentence shows it in bold. */
function Body({ text, link }: { text: string; link: Linker }) {
  return (
    <div className="mw-body">
      {text.split(/\n\n+/).map((block) => {
        const lines = block.split("\n");
        if (!lines.every((l) => l.startsWith("- "))) return <p key={block}>{link(block)}</p>;
        return (
          <ul key={block}>
            {lines.map((l) => {
              const m = /^- ([^.:?!]{1,32}[.:?!]) (.+)$/.exec(l);
              return <li key={l}>{m ? <><b>{m[1]}</b> {link(m[2])}</> : link(l.slice(2))}</li>;
            })}
          </ul>
        );
      })}
    </div>
  );
}

function When({ d }: { d: GuideDate }) {
  if (d.text || !d.from) return <>{d.text}</>;
  return <><time dateTime={d.from}>{spoken(d.from)}</time>{d.to ? <> to <time dateTime={d.to}>{spoken(d.to)}</time></> : null}</>;
}

function Dates({ s, link }: { s: GuideSection; link: Linker }) {
  const dates = s.dates!;
  const months = calendarMonths(dates);
  const few = months.length > 0 && months.length < 3 ? ` mw-few${months.length === 1 ? " mw-one" : ""}` : "";
  // With a calendar, the stretches are colored in the order they come and match it. A single day keeps the cream row and its red circle.
  const stretches = dates.filter((d) => d.to);
  const tone = (d: GuideDate) => (d.to && months.length ? `mw-c${stretches.indexOf(d) % 4}` : undefined);
  return (
    <section id={anchor(s.heading)} className="mw-dates">
      <h2>{s.heading}</h2>
      <Body text={s.body} link={link} />
      <div className={`mw-dates-in${few}`}>
        <table>
          <caption>All dates are in US Central time.</caption>
          <thead><tr><th scope="col">Dates</th><th scope="col">What happens</th></tr></thead>
          <tbody>
            {dates.map((d) => (
              <tr key={`${d.from ?? d.text}${d.name}`} className={tone(d)}>
                <th scope="row"><When d={d} /></th>
                <td><b>{d.name}.</b>{d.note ? ` ${d.note}` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {months.length > 0 && (
          // The table above says the same in words, so a screen reader skips the drawing.
          <div className="mw-months" aria-hidden="true" style={{ ["--n" as string]: months.length }}>
            {months.map(({ y, m }) => <Month key={`${y}-${m}`} y={y} m={m} dates={dates} tone={tone} />)}
          </div>
        )}
      </div>
    </section>
  );
}

function Month({ y, m, dates, tone }: { y: number; m: number; dates: GuideDate[]; tone: (d: GuideDate) => string | undefined }) {
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return (
    <div className="mw-month">
      <b>{MONTHS[m - 1]}</b>
      <div>
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <small key={i}>{d}</small>)}
        {Array.from({ length: lead }, (_, i) => <i key={i} />)}
        {Array.from({ length: last }, (_, i) => {
          const day = `${y}-${String(m).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
          const on = dates.find((d) => d.to && day >= d.from! && day < d.to) ?? dates.find((d) => d.to === day);
          const key = dates.some((d) => d.from === day);
          return <span key={day} className={key ? "key" : on ? `on ${tone(on)}` : undefined}>{i + 1}</span>;
        })}
      </div>
    </div>
  );
}
