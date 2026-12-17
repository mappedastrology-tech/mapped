/**
 * The public website's frame for the blog, glossary and newsletter pages: a
 * slim top bar and a footer. Server component with no data of its own.
 *
 * Before the app launches (lib/launch) the call to action is the Sunday
 * email; after, it is the app.
 */
import Link from "next/link";
import { appLaunched } from "@/lib/launch";

export default function BlogShell({ children }: { children: React.ReactNode }) {
  const launched = appLaunched();
  return (
    <div className="min-h-dvh" style={{ background: "var(--background)" }}>
      <header className="sticky top-0 z-10 backdrop-blur" style={{ background: "color-mix(in srgb, var(--background) 88%, transparent)", borderBottom: "1px solid color-mix(in srgb, var(--foreground) 10%, transparent)" }}>
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="text-[24px] text-foreground" style={{ fontFamily: "var(--font-almanac)" }}>
            <i>mapp</i><b style={{ fontFamily: "var(--font-body)" }}>ed.</b>
          </Link>
          <nav className="flex items-center gap-4 text-[14px]">
            <Link href="/blog" className="hidden sm:inline" style={{ color: "var(--foreground-secondary)" }}>Weekly outlook</Link>
            <Link href="/holidays" className="hidden md:inline" style={{ color: "var(--foreground-secondary)" }}>Holidays</Link>
            <Link href="/astrology" className="hidden md:inline" style={{ color: "var(--foreground-secondary)" }}>Learn your chart</Link>
            <Link href="/glossary" className="hidden sm:inline" style={{ color: "var(--foreground-secondary)" }}>Glossary</Link>
            <Link href="/tarot-pull" className="hidden sm:inline" style={{ color: "var(--foreground-secondary)" }}>Pull a card</Link>
            {launched
              ? <Link href="/onboarding" className="rounded-full px-3.5 py-1.5 font-semibold" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>Get my chart</Link>
              : <Link href="/newsletter" className="rounded-full px-3.5 py-1.5 font-semibold" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>Get the Sunday email</Link>}
          </nav>
        </div>
      </header>
      {children}
      <footer className="mt-16 py-8 text-center text-[13px]" style={{ color: "var(--foreground-muted)", borderTop: "1px solid color-mix(in srgb, var(--foreground) 10%, transparent)" }}>
        <Link href="/blog" className="underline underline-offset-2">Weekly outlook</Link> · <Link href="/holidays" className="underline underline-offset-2">Holidays and rituals</Link> · <Link href="/astrology" className="underline underline-offset-2">Learn your chart</Link> · <Link href="/glossary" className="underline underline-offset-2">Glossary</Link> · <Link href="/tarot-pull" className="underline underline-offset-2">Free tarot pull</Link> · <Link href="/newsletter" className="underline underline-offset-2">The Sunday email</Link> · <Link href="/privacy" className="underline underline-offset-2">Privacy</Link> · <Link href="/terms" className="underline underline-offset-2">Terms</Link>
      </footer>
    </div>
  );
}
