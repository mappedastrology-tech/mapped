/**
 * A moon phase post at /blog/[slug]: a New Moon, a Full Moon or a quarter. It
 * follows the Moon down the page, from the night itself to the next big moon,
 * with what to do on each date. The ritual has its own section across the
 * page, and after it comes the tarot pull a free account gets for this moon.
 *
 * Like the day's post it is built to be found and quoted: the short answer
 * first, headings that are questions, everything in the page as text, and the
 * same structured data as the screen.
 */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { ReactNode } from "react";
import "./moon.css";
import BlogShell from "@/components/blog/BlogShell";
import DraftBanner from "@/components/blog/DraftBanner";
import JumpSpy from "@/components/blog/JumpSpy";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { publishedExplainers, termSlug } from "@/lib/blog/explainers";
import type { Guide, GuideSection, MoonFacts } from "@/lib/blog/guides";
import { termLinker } from "@/lib/blog/linkTerms";
import { eveningOf, inZone, introOf, listOf, moonArt, moonName, moonPull, moonShape, moonWords, noticeMost, signLines, step, type SignLine } from "@/lib/blog/moon";
import { articleData, jsonLdText } from "@/lib/blog/structured";

const anchor = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const PANELS = ["#B4BDD8", "#c9a961", "#d99b7a", "#FFFCF5"];
const FOUR = ["#c9a961", "#B4BDD8", "#d99b7a", "#EDE6D6"];
const ZONES = [["Pacific", "America/Los_Angeles"], ["Mountain", "America/Denver"], ["Central", "America/Chicago"], ["Eastern", "America/New_York"]];
const signArt = (s: string) => `/signs/sign.${s.toLowerCase()}.webp`;

export default async function MoonArticle({ g, moon, more }: { g: Guide; moon: MoonFacts; more: { href: string; title: string }[] }) {
  const all = await publishedExplainers();
  const bySlug = new Map(all.map((x) => [x.slug, x]));
  const related = (g.related ?? []).map((t) => bySlug.get(termSlug(t))).filter((x): x is NonNullable<typeof x> => !!x);
  const link = termLinker(all);
  const faq = g.faq ?? [];
  const sections = g.explainer_sections ?? [];
  const has = (role: GuideSection["role"]) => sections.find((s) => s.role === role);
  const mean = has("mean"), ritual = has("ritual"), signs = has("signs");
  const stops = sections.filter((s) => !s.role);
  const lines = signLines(signs);
  const { most, rest } = noticeMost(lines, moon.sign);

  const shape = moonShape(moon.at);
  const name = moonName(shape);
  const night = inZone(moon.at, { weekday: "long", month: "long", day: "numeric" });
  const pull = moonPull(moon.at, shape);
  const updated = inZone(g.updated_at, { month: "long", day: "numeric", year: "numeric" });
  const jumps = [
    ["When", "when"], ...(mean ? [[mean.nav ?? "What it means", anchor(mean.heading)]] : []), ...(ritual ? [["Ritual", anchor(ritual.heading)]] : []), ["Tarot", "tarot"],
    ...(stops[0] ? [["After", anchor(stops[0].heading)]] : []), ...(signs ? [[signs.nav ?? "Your sign", anchor(signs.heading)]] : []), ...(faq.length ? [["Questions", "common-questions"]] : []),
  ];

  return (
    <BlogShell>
      <DraftBanner status={g.status} />
      <JumpSpy />
      <article className="mw-moon">
        <div className="w">
          <header className="hero">
            <div>
              <nav className="k" aria-label="Breadcrumb"><Link href="/blog">Blog</Link> · {g.term}</nav>
              <h1>{g.title}</h1>
              {g.dek ? <p>{g.dek}</p> : null}
              {ritual ? <a className="go" href={`#${anchor(ritual.heading)}`}>Go to the ritual</a> : null}
              <p className="up">Updated <time dateTime={g.updated_at}>{updated}</time> · By Mapped</p>
            </div>
            <div className="pic">
              <img className="m" src={moonArt(shape)} alt={`A painting of the ${name}`} width={390} height={390} fetchPriority="high" />
              <img className="g" src={signArt(moon.sign)} alt={`A drawing for ${moon.sign}`} width={250} height={250} />
            </div>
          </header>

          <section id="when" className="p top">
            <div id="short-answer"><h2>The short answer</h2><p>{g.answer}</p></div>
            <div className="zc">
              <h3><time dateTime={moon.at}>{night}</time></h3>
              <div className="zones">{ZONES.map(([n, tz]) => <div key={n}><small>{n}</small><b>{new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(moon.at))}</b></div>)}</div>
            </div>
          </section>

          <nav className="mw-toc" aria-label="On this page">{jumps.map(([label, id]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav>

          {mean ? (
            <div className="path">
              <Stop shape={shape} label={inZone(moon.at, { month: "long", day: "numeric" })} sub={shape === 0 ? "The Moon is dark" : moonWords(shape)} color="#FFFCF5" s={mean} link={link} />
            </div>
          ) : null}
          {ritual ? <RitualPanel s={ritual} night={night} link={link} /> : null}
          <Tarot pull={pull} />
          {stops.length ? (
            <div className="path">
              {stops.map((s, i) => {
                const at = s.day ? moonShape(eveningOf(s.day)) : shape;
                return <Stop key={s.heading} shape={at} label={s.day ? inZone(eveningOf(s.day), { month: "long", day: "numeric" }) : s.when ?? "After"} sub={s.sub ?? moonWords(at)} color={PANELS[i % 4]} s={s} link={link} />;
              })}
            </div>
          ) : null}

          {signs && lines.length ? (
            <section id={anchor(signs.heading)} className="p sg">
              <h2>{signs.heading}</h2>
              {introOf(signs.body).map((p) => <p key={p}>{p}</p>)}
              <h3>These four notice it most</h3>
              <ul className="most">{most.map((l, i) => <li key={l.sign} style={{ background: FOUR[i] }}><Sign l={l} size={130} /></li>)}</ul>
              <h3>The other eight</h3>
              <ul className="rest">{rest.map((l) => <li key={l.sign}><Sign l={l} size={72} /></li>)}</ul>
            </section>
          ) : null}

          {faq.length > 0 && (
            <section id="common-questions" className="faq">
              <h2>Common questions</h2>
              <div>{faq.map((f) => <div key={f.q}><h3>{f.q}</h3><p>{f.a}</p></div>)}</div>
            </section>
          )}
          <div className="ends">
            {related.length > 0 && (
              <section>
                <h2>New to these terms?</h2>
                <div className="mw-chips">{related.map((r) => <Link key={r.slug} href={`/glossary/${r.slug}`}>{r.term}</Link>)}</div>
              </section>
            )}
            {more.length > 0 && (
              <nav aria-label="Read next">
                <h2>Read next</h2>
                <ul>{more.map((m) => <li key={m.href}><Link href={m.href}>{m.title}</Link></li>)}</ul>
              </nav>
            )}
          </div>
          <div className="mt-8"><SubscribeForm tone="dark" source={`article:${g.slug}`} /></div>
        </div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(articleData(g, related)) }} />
    </BlogShell>
  );
}

type Linker = (text: string) => ReactNode;

function Words({ s, link }: { s: GuideSection; link: Linker }) {
  const list = listOf(s.body);
  return (
    <>
      {introOf(s.body).map((p) => <p key={p}>{link(p)}</p>)}
      {list.length ? <ul className="ls">{list.map((l) => <li key={l}>{link(l)}</li>)}</ul> : null}
    </>
  );
}

function Stop({ shape, label, sub, color, s, link }: { shape: number; label: string; sub: string; color: string; s: GuideSection; link: Linker }) {
  return (
    <section className="stop" id={anchor(s.heading)}>
      <div className="sm"><img src={moonArt(shape)} alt="" width={176} height={176} loading="lazy" /><b>{label}</b><span>{sub}</span></div>
      <div className="p" style={{ background: color }}><h2>{s.heading}</h2><Words s={s} link={link} /></div>
    </section>
  );
}

function RitualPanel({ s, night, link }: { s: GuideSection; night: string; link: Linker }) {
  const steps = listOf(s.body).map(step);
  return (
    <section className="rt" id={anchor(s.heading)}>
      <div className="rt-top">
        {s.art ? <img className="rt-bg" src={s.art.src} alt={s.art.alt} width={960} height={1200} loading="lazy" /> : null}
        <p className="k">The ritual for {night}{s.sub ? `, ${s.sub}` : ""}</p>
        {s.name ? <p className="rt-n">{s.name}</p> : null}
        <h2>{s.heading}</h2>
        {introOf(s.body).map((p) => <p key={p}>{link(p)}</p>)}
      </div>
      <ol className={`rt-s n${steps.length}`}>{steps.map((x, i) => <li key={x.text}><i aria-hidden="true">{i + 1}</i><h3>{x.name}</h3><p>{x.text}</p></li>)}</ol>
    </section>
  );
}

/** Asks the reader to make a free account and pull. What it says a free account gets comes from the app's own rules (lib/tarotSpecialDays). */
function Tarot({ pull }: { pull: ReturnType<typeof moonPull> }) {
  const low = (t: string) => t[0].toLowerCase() + t.slice(1);
  return (
    <section className="tr" id="tarot">
      <div>
        <p className="k">After the ritual</p>
        <h2>{pull ? `What tarot pull goes with this ${pull.name}?` : "What tarot card should you pull tonight?"}</h2>
        {pull ? (
          <>
            <p>Mapped has a {pull.name} pull with three cards. They show {low(pull.cards[0])}, {low(pull.cards[1])}, and {low(pull.cards[2])}.</p>
            <p>It is free with a Mapped account, and it is open from {pull.from} to {pull.to}.</p>
          </>
        ) : (
          <>
            <p>Pull one card and ask what needs your attention this week. Mapped tells you what your card means.</p>
            <p>A free Mapped account gets one card a day.</p>
          </>
        )}
        <div className="tr-b">
          <Link href="/welcome?next=%2Ftarot">Make a free account</Link>
          <Link href="/welcome?mode=signin&next=%2Ftarot">I already have one</Link>
        </div>
      </div>
      <ul className={pull ? "n3" : "n1"}>
        {(pull?.cards ?? ["Your card"]).map((c) => <li key={c}><img src="/tarot/classic/backside.webp" alt="A face-down tarot card" width={300} height={533} loading="lazy" /><span>{c}</span></li>)}
      </ul>
    </section>
  );
}

function Sign({ l, size }: { l: SignLine; size: number }) {
  return <><img src={signArt(l.sign)} alt="" width={size} height={size} loading="lazy" /><div><h4>{l.sign}</h4><b>{l.area}</b><p>{l.text}</p></div></>;
}
