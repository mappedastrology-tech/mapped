/**
 * The public website's frame for the blog, glossary and newsletter pages: a
 * slim top bar and a footer. Server component with no data of its own.
 *
 * The header is the homepage's own (components/SiteHeader), with Sign in and
 * Make your free chart.
 *
 * Sits on the app's own backgrounds (blog.css): the night sky on a dark
 * desktop, the starfield on a dark phone, the parchment in light.
 */
import Link from "next/link";
import "./blog.css";
import SiteHeader from "@/components/SiteHeader";

export default function BlogShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mw">
      <div className="mw-bg" aria-hidden="true" />
      <SiteHeader />
      {children}
      <footer className="mw-foot mt-16 py-8 px-5 text-center text-[13px]">
        <Link href="/blog" className="underline underline-offset-2">Weekly outlook</Link> · <Link href="/holidays" className="underline underline-offset-2">Holidays and rituals</Link> · <Link href="/astrology" className="underline underline-offset-2">Learn your chart</Link> · <Link href="/glossary" className="underline underline-offset-2">Glossary</Link> · <Link href="/tarot-pull" className="underline underline-offset-2">Free tarot pull</Link> · <Link href="/newsletter" className="underline underline-offset-2">Mapped Weekly</Link> · <Link href="/privacy" className="underline underline-offset-2">Privacy</Link> · <Link href="/terms" className="underline underline-offset-2">Terms</Link>
      </footer>
    </div>
  );
}
