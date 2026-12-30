/**
 * /llms.txt — a plain-text map of the public site for AI assistants, in the
 * llms.txt convention: what Mapped is, and links to every page worth citing.
 * Website only (parked out of the app build).
 */
import { publishedMonths, publishedPosts } from "@/lib/blog/posts";
import { publishedExplainers } from "@/lib/blog/explainers";
import { publishedGuides } from "@/lib/blog/guides";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mapped-astrology.netlify.app";

export async function GET() {
  const [posts, terms, holidays, lessons, months, articles] = await Promise.all([
    publishedPosts(12), publishedExplainers(), publishedGuides("holiday"), publishedGuides("lesson"), publishedMonths(12), publishedGuides("article"),
  ]);
  const lines = [
    "# Mapped",
    "",
    "> Mapped is an astrology app that reads the sky against a person's own birth chart and explains it for beginners. It covers Western and Vedic astrology, relationships, numerology and Human Design. Mapped publishes a free weekly astrology outlook, a beginner's astrology glossary, lessons on reading a birth chart, and posts on the witch's holidays with simple rituals.",
    "",
    "## Weekly outlook",
    `- [All weekly outlooks](${SITE_URL}/blog): the week's sky and what it means, published each week`,
    ...posts.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.dek}`),
    "",
    "## The month by sign",
    ...months.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.answer || p.dek}`),
    "",
    "## Daily posts",
    ...articles.slice(0, 60).map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.answer || p.dek}`),
    "",
    "## Glossary",
    `- [Astrology glossary](${SITE_URL}/glossary): beginner explanations of astrology terms`,
    ...terms.map((t) => `- [${t.title}](${SITE_URL}/glossary/${t.slug}): ${t.answer}`),
    "",
    "## Learn your chart",
    `- [Chart lessons](${SITE_URL}/astrology): where to look in a birth chart for love, marriage, career, creativity and more`,
    ...lessons.map((l) => `- [${l.title}](${SITE_URL}/astrology/${l.slug}): ${l.answer}`),
    "",
    "## Free charts and calculators",
    `- [Birth chart calculator](${SITE_URL}/birth-chart): enter a birth date, time and city to see a whole birth chart (natal chart), with the sign and house of all ten planets and what each one means. Also explains what a birth chart is and how to read one, with a worked example. Free, no account needed.`,
    `- [Human design calculator](${SITE_URL}/humandesign): enter a birth date, time and city to see which of the five human design types someone is, what it means and how they make decisions. Free, no account needed.`,
    `- [Numerology calculator](${SITE_URL}/lifepath): enter a birthday to see someone’s life path number, birthday number and personal year, what they mean and how they are worked out. Free, no account needed.`,
    `- [Sun, Moon and rising sign calculator](${SITE_URL}/zodiac): enter a birth date, time and city to see someone’s Sun, Moon and rising signs and what each one means. Works without a birth time. Free, no account needed.`,
    `- [Chinese zodiac calculator](${SITE_URL}/chinese-zodiac): enter a birthday to see someone’s Chinese zodiac animal and element, worked out from the real date of Chinese New Year that year. Has a table of every Chinese New Year from 1936 to 2031. Free, no account needed.`,
    `- [Compatibility chart (synastry)](${SITE_URL}/compatibility-chart): enter two people’s birth details to compare their birth charts, for couples, friends or family. Free, no account needed.`,
    `- [Composite chart calculator](${SITE_URL}/composite-chart): blend two people’s birthdays into one chart that describes the relationship. Free, no account needed.`,
    `- [Vedic birth chart calculator](${SITE_URL}/vedic-birth-chart): enter a birth date, time and city to see someone’s nakshatra (birth star), Vedic Moon sign and whole sidereal chart. Lists all 27 nakshatras. Free, no account needed.`,
    `- [Solar return calculator](${SITE_URL}/solar-return): find the exact minute the Sun returns each year and what that birthday year is about. Needs a birth time. Free, no account needed.`,
    `- [Transit chart](${SITE_URL}/transit-chart): see which planets are touching someone’s birth chart today and when each transit begins and ends. Free, no account needed.`,
    `- [Astrocartography calculator](${SITE_URL}/astrocartography): draws someone’s Sun, Venus and Jupiter lines on a globe and names the closest city to each. Needs a birth time. Free on this page; the whole map of 44 lines is part of Mapped+, with a free seven-day trial.`,
    `- [Numerology chart](${SITE_URL}/numerology-chart): enter a full birth name and birthday to see the expression, life path and birthday numbers with the adding shown. Free, no account needed.`,
    `- [Birth Moon phase calculator](${SITE_URL}/birth-moon-phase): see which Moon phase someone was born under, how much of it was lit and what it’s said to mean. Free, no account needed.`,
    `- [Birth time finder](${SITE_URL}/find-birth-time): for people who don’t know their birth time: which sign was rising at each hour of the day they were born, and where the real time may be written down. Free, no account needed.`,
    "",
    "## Holidays and rituals",
    `- [The witch's holidays](${SITE_URL}/holidays): the eight sabbats of the Wheel of the Year, with simple rituals`,
    ...holidays.map((h) => `- [${h.title}](${SITE_URL}/holidays/${h.slug}): ${h.answer}`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
