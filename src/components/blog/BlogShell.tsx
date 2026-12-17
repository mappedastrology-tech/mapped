/**
 * The public website's frame for the blog, glossary and newsletter pages: a
 * slim top bar and a footer. Server component with no data of its own.
 *
 * Before the app launches (lib/launch) the call to action is Mapped Weekly
 * email; after, it is the app.
 *
 * Sits on the app's own backgrounds (blog.css): the night sky on a dark
 * desktop, the starfield on a dark phone, the parchment in light.
 */
import Link from "next/link";
import "./blog.css";
import { appLaunched } from "@/lib/launch";
import HomeLink from "@/components/HomeLink";

export default function BlogShell({ children }: { children: React.ReactNode }) {
  const launched = appLaunched();
  return (
    <div className="mw">
      <div className="mw-bg" aria-hidden="true" />
      <header className="mw-top">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between gap-3">
          <HomeLink className="text-[24px] mw-fg" style={{ fontFamily: "var(--font-almanac)" }}>
            <i>mapp</i><b style={{ fontFamily: "var(--font-body)" }}>ed.</b>
          </HomeLink>
          <nav className="flex items-center gap-4 text-[14px]">
            <Link href="/blog" className="hidden sm:inline mw-fg2">Weekly outlook</Link>
            <Link href="/holidays" className="hidden md:inline mw-fg2">Holidays</Link>
            <Link href="/astrology" className="hidden md:inline mw-fg2">Learn your chart</Link>
            <Link href="/glossary" className="hidden sm:inline mw-fg2">Glossary</Link>
            <Link href="/tarot-pull" className="hidden sm:inline mw-fg2">Pull a card</Link>
            {launched
              ? <Link href="/onboarding" className="rounded-full px-3.5 py-1.5 font-semibold" style={{ background: "#c9a961", color: "#14110E" }}>Get my chart</Link>
              : <Link href="/newsletter" className="rounded-full px-3.5 py-1.5 font-semibold" style={{ background: "#c9a961", color: "#14110E" }}>Get Mapped Weekly</Link>}
          </nav>
        </div>
      </header>
      {children}
      <footer className="mw-foot mt-16 py-8 px-5 text-center text-[13px]">
        <Link href="/blog" className="underline underline-offset-2">Weekly outlook</Link> · <Link href="/holidays" className="underline underline-offset-2">Holidays and rituals</Link> · <Link href="/astrology" className="underline underline-offset-2">Learn your chart</Link> · <Link href="/glossary" className="underline underline-offset-2">Glossary</Link> · <Link href="/tarot-pull" className="underline underline-offset-2">Free tarot pull</Link> · <Link href="/newsletter" className="underline underline-offset-2">Mapped Weekly</Link> · <Link href="/privacy" className="underline underline-offset-2">Privacy</Link> · <Link href="/terms" className="underline underline-offset-2">Terms</Link>
      </footer>
    </div>
  );
}
