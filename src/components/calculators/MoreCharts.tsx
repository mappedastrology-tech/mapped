/** Links between the chart pages, so each one leads to the others. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

export const FREE_CHARTS = [
  { href: "/birth-chart", name: "Birth chart", art: "/images/learn/almanac-sunday-sun.webp", text: "See where every planet was when you were born." },
  { href: "/zodiac", name: "Sun, Moon and rising signs", art: "/moons/full-moon.webp", text: "Find the three signs people look at first." },
  { href: "/humandesign", name: "Human design", art: "/images/learn/chakra-crown.webp", text: "Find your type and how you make good decisions." },
  { href: "/lifepath", name: "Life path number", art: "/images/learn/num-7.webp", text: "Turn your birthday into a number and read what it means." },
  { href: "/chinese-zodiac", name: "Chinese zodiac", art: "/zodiac/zodiac.goat.webp", text: "Find your animal, your element and what your next year is like." },
  { href: "/compatibility-chart", name: "Compatibility chart", art: "/planets/venus.webp", text: "Compare your chart with someone else’s." },
  { href: "/composite-chart", name: "Relationship chart", art: "/images/learn/parchment-stars-pair.webp", text: "Blend two birthdays into one chart for the pair of you." },
  { href: "/solar-return", name: "Birthday year chart", art: "/images/learn/paper-sun.webp", text: "See what this year of your life is about." },
  { href: "/transit-chart", name: "Your chart today", art: "/planets/saturn.webp", text: "See which planets are touching your chart right now." },
  { href: "/astrocartography", name: "Places map", art: "/images/learn/cosmic-eye.webp", text: "Find the cities your planets passed over." },
  { href: "/vedic-birth-chart", name: "Vedic birth chart", art: "/images/learn/chakra-third-eye.webp", text: "Find your birth star and your Vedic signs." },
  { href: "/numerology-chart", name: "Numerology chart", art: "/images/learn/num-3.webp", text: "Read the numbers in your full name." },
  { href: "/birth-moon-phase", name: "Birth Moon phase", art: "/moons/waxing-crescent.webp", text: "See the Moon as it looked the night you were born." },
  { href: "/find-birth-time", name: "Find your birth time", art: "/images/learn/crystal-ball.webp", text: "Narrow it down when nobody wrote it down." },
];

/** The three that fit best after each page. The rest are linked underneath. */
const NEXT: Record<string, string[]> = {
  "/birth-chart": ["/transit-chart", "/compatibility-chart", "/astrocartography"],
  "/zodiac": ["/birth-chart", "/chinese-zodiac", "/find-birth-time"],
  "/humandesign": ["/birth-chart", "/lifepath", "/birth-moon-phase"],
  "/lifepath": ["/numerology-chart", "/chinese-zodiac", "/birth-chart"],
  "/chinese-zodiac": ["/zodiac", "/lifepath", "/vedic-birth-chart"],
  "/compatibility-chart": ["/composite-chart", "/birth-chart", "/chinese-zodiac"],
  "/composite-chart": ["/compatibility-chart", "/birth-chart", "/solar-return"],
  "/solar-return": ["/transit-chart", "/lifepath", "/birth-chart"],
  "/transit-chart": ["/solar-return", "/birth-chart", "/birth-moon-phase"],
  "/astrocartography": ["/birth-chart", "/solar-return", "/find-birth-time"],
  "/vedic-birth-chart": ["/birth-chart", "/birth-moon-phase", "/transit-chart"],
  "/numerology-chart": ["/lifepath", "/birth-chart", "/humandesign"],
  "/birth-moon-phase": ["/zodiac", "/birth-chart", "/transit-chart"],
  "/find-birth-time": ["/zodiac", "/birth-chart", "/birth-moon-phase"],
};

export default function MoreCharts({ here }: { here: string }) {
  const first = NEXT[here];
  return (
    <section className="calc-sec" id="more-charts">
      <h2>More charts to try</h2>
      <div className="calc-more">
        {first.map((href) => FREE_CHARTS.find((c) => c.href === href)!).map((c) => (
          <Link key={c.href} href={c.href}>
            <img src={c.art} alt="" width={64} height={64} loading="lazy" />
            <span><b>{c.name}</b>{c.text}</span>
          </Link>
        ))}
      </div>
      <nav className="calc-panel calc-rest" aria-label="Every other chart">
        <div className="calc-chips">{FREE_CHARTS.filter((c) => c.href !== here && !first.includes(c.href)).map((c) => <Link key={c.href} href={c.href}>{c.name}</Link>)}</div>
      </nav>
    </section>
  );
}
