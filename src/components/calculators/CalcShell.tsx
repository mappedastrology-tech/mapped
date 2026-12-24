/**
 * The frame for the free calculator pages: the homepage's own sky, header and
 * footer (components/home/home.css), with a contents row that stays pinned
 * while scrolling. Server-rendered, so search engines read every word.
 *
 * The header here is a copy of the homepage's. Swap it for the shared site
 * header once that lands on main.
 */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import "@/components/home/home.css";
import "./calc.css";

export default function CalcShell({ jumps, children }: { jumps: { href: string; label: string }[]; children: React.ReactNode }) {
  return (
    <div className="mh calc">
      <div className="mh-sky" aria-hidden><div className="photo" /><div className="tex" /></div>
      <div className="mh-page">
        <nav className="mh-nav" aria-label="Main">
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
        <nav className="calc-jump" aria-label="On this page">
          <div className="calc-jump-in">{jumps.map((j) => <a key={j.href} href={j.href}>{j.label}</a>)}</div>
        </nav>
        <main className="w calc-main">{children}</main>
        <footer className="mh-foot">
          <div className="w">
            mapped. · <Link href="/blog">Weekly outlook</Link> · <Link href="/glossary">Glossary</Link> · <Link href="/tarot-pull">Pull a tarot card</Link> · <Link href="/newsletter">Mapped Weekly</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
