/**
 * The website's homepage. Taylor approved this page as the "Mapped homepage,
 * final" mock on Dec 16, 2026; the copy here is hers to change.
 *
 * Rendered on the server so search engines and AI tools read every word. The
 * moving parts (the reading card, the Dolly chat, Your Map, the example days
 * and the three things to try) are small client pieces in HomeDemos.tsx, and
 * their example content is in homeExamples.ts.
 *
 * Dark mode is the app's night sky with brass, and light mode is its day
 * paper with periwinkle; both follow the app's own theme setting. The page
 * has its own header and footer so the blog pages keep theirs.
 *
 * The plans only show once the app launches (lib/launch). The email box
 * sends people to make their chart, and the account step is where they can
 * ask for the Sunday email.
 *
 * Copy rules are Taylor's: complete sentences, no setup-then-reversal, no
 * phrases that carry no information, no em dashes.
 */

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import "./home.css";
import { StartForm, ReadingCard, DollyDemo, YourMap, ExampleDays, TarotTile, LifePathTile, MoonTile } from "./HomeDemos";

/** The headline's sub-line, in Taylor's words. Used in the page's metadata too. */
export const HOME_LINE = "Get a full reading of your chart, numerology and human design, plus a detailed reading of every relationship in your life.";

/** Stars over the sky photo, placed the same way on every visit. */
function stars() {
  let seed = 20260710;
  const r = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: 90 }, () => {
    const z = (r() * 1.7 + 0.6).toFixed(1);
    return { left: `${(r() * 100).toFixed(2)}%`, top: `${(r() * 100).toFixed(2)}%`, width: `${z}px`, height: `${z}px`, ["--d" as string]: `${(r() * 3 + 2.4).toFixed(1)}s`, ["--dl" as string]: `${(-r() * 4).toFixed(1)}s` };
  });
}
const STARS = stars();

const PLANS = [
  { name: "Free", price: "$0", per: "Free for good", items: ["Your birth chart, read for you", "The daily Almanac", "Your journal", "The Library’s lessons"], cta: "Make your free chart" },
  { name: "Mapped+", price: "$11.11", month: true, per: "or $100 a year", hi: true, items: ["Dolly, every day", "A daily horoscope written for your chart", "Your relationship’s own chart", "Unlimited tarot pulls", "Rituals made for your chart"], cta: "Get Mapped+" },
  { name: "Mapped Complete", price: "$22.22", month: true, per: "or $200 a year", items: ["Everything in Mapped+", "Three times the time with Dolly", "Everyone in your life on your map", "Every tarot and oracle deck"], cta: "Get Mapped Complete" },
];

export default function MarketingHome({ launched }: { launched: boolean }) {
  return (
    <div className="mh">
      <div className="mh-sky" aria-hidden>
        <div className="photo" /><div className="tex" />
        {STARS.map((s, i) => <span key={i} style={s} />)}
      </div>

      <div className="mh-page">
        <nav className="mh-nav">
          <div className="w">
            <Link href="/" className="mh-logo" aria-label="Mapped home">
              <img className="ld" src="/logo-dark.webp" alt="mapped." height={30} />
              <img className="ll" src="/logo-light.webp" alt="" height={30} />
            </Link>
            <Link className="lnk" href="/blog">Weekly outlook</Link>
            <Link className="lnk" href="/glossary">Glossary</Link>
            <Link className="lnk" href="/tarot-pull">Pull a tarot card</Link>
            <Link className="signin" href="/welcome?mode=signin">Sign in</Link>
            <Link className="btn" href="/onboarding">Make your free chart</Link>
          </div>
        </nav>

        <header className="mh-hero">
          <div className="w">
            <div>
              <h1>Your chart called.<br /><em>It has notes.</em></h1>
              <p className="mh-sub">{HOME_LINE}</p>
              <div style={{ marginTop: 28 }}><StartForm where="home-hero" /></div>
              <p className="mh-small">It&rsquo;s free, and you don&rsquo;t need a card.</p>
            </div>
            <div>
              <ReadingCard />
              <p className="mh-cap">Mapped compares your chart with the charts of your partner, your friends and your family.</p>
            </div>
          </div>
        </header>

        <section className="mh-s" id="features">
          <div className="w mh-two">
            <div>
              <p className="mh-eb">In the app: Ask Dolly</p>
              <h2>Meet Dolly, the guide who knows your chart.</h2>
              <p className="mh-lead">Dolly is Mapped&rsquo;s AI guide. She has read your birth chart, your numbers and the charts of everyone you add, so you can ask her about your week, your people or yourself.</p>
            </div>
            <DollyDemo />
          </div>
        </section>

        <section className="mh-s">
          <div className="w mh-two">
            <div>
              <p className="mh-eb">In the app: Maps</p>
              <h2>See how you fit with everyone in your life.</h2>
              <p className="mh-lead">Add your partner, your friends and your family. Mapped puts each person on your map and compares their chart with yours, so you can see what comes easily between you and where you&rsquo;ll need more patience.</p>
            </div>
            <YourMap />
          </div>
        </section>

        <section className="mh-s">
          <div className="w">
            <p className="mh-eb">In the app: Today and the Almanac</p>
            <h2>Know what today holds.</h2>
            <p className="mh-lead">Every morning, Mapped writes your horoscope for your chart and shows you what the day is good for and what to hold off on.</p>
            <ExampleDays />
          </div>
        </section>

        <section className="mh-s">
          <div className="w">
            <p className="mh-eb">Every system, one home</p>
            <h2>Mapped is a home for learning about your personality.</h2>
            <p className="mh-lead">Your birth chart, numerology, Human Design, tarot and the Moon all live in Mapped. Try three of them here.</p>
            <div className="mh-tiles">
              <TarotTile />
              <LifePathTile />
              <MoonTile />
            </div>
          </div>
        </section>

        {launched && (
          <section className="mh-s">
            <div className="w mh-center">
              <p className="mh-eb">Plans</p>
              <h2>Start free, and upgrade when you want more.</h2>
              <div className="mh-plans">
                {PLANS.map((p) => (
                  <div key={p.name} className={`mh-plan${p.hi ? " hi" : ""}`}>
                    <h3>{p.name}</h3>
                    <div className="price">{p.price}{p.month && <small>/month</small>}</div>
                    <div className="per">{p.per}</div>
                    <ul>{p.items.map((x) => <li key={x}>{x}</li>)}</ul>
                    <Link className="mh-pbtn" href="/onboarding">{p.cta}</Link>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="mh-s mh-last">
          <div className="w mh-center">
            <h2>Make your free chart.</h2>
            <StartForm where="home-footer" />
          </div>
        </section>

        <footer className="mh-foot">
          <div className="w">
            mapped. · <Link href="/blog">Weekly outlook</Link> · <Link href="/glossary">Glossary</Link> · <Link href="/tarot-pull">Pull a tarot card</Link> · <Link href="/newsletter">Mapped Weekly</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
