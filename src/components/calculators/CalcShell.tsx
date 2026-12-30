/**
 * The frame for the free calculator pages: the website's shared header, the
 * homepage's own sky and footer (components/home/home.css), and a contents row
 * that stays pinned while scrolling. Server-rendered, so search engines read
 * every word.
 */
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import "@/components/home/home.css";
import OpenOnJump from "./OpenOnJump";
import "./calc.css";

export default function CalcShell({ jumps, look, children }: { jumps: { href: string; label: string }[]; look?: "clay"; children: React.ReactNode }) {
  return (
    <div className={look ? `mh calc calc-${look}` : "mh calc"}>
      <div className="mh-sky" aria-hidden><div className="photo" /><div className="tex" /></div>
      <div className="mh-page">
        <SiteHeader />
        <nav className="calc-jump" aria-label="On this page">
          <div className="calc-jump-in">{jumps.map((j) => <a key={j.href} href={j.href}>{j.label}</a>)}</div>
        </nav>
        <main className="w calc-main">{children}</main>
        <OpenOnJump />
        <footer className="mh-foot">
          <div className="w">
            mapped. · <Link href="/blog">Blog</Link> · <Link href="/glossary">Glossary</Link> · <Link href="/tarot-pull">Pull a tarot card</Link> · <Link href="/newsletter">Mapped Weekly</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
