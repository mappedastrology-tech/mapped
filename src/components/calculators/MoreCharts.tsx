/** Links between the free chart pages, so each one leads to the others. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

export const FREE_CHARTS = [
  { href: "/birth-chart", name: "Birth chart", art: "/images/learn/almanac-sunday-sun.webp", text: "See where every planet was when you were born." },
  { href: "/zodiac", name: "Sun, Moon and rising signs", art: "/moons/full-moon.webp", text: "Find the three signs people look at first." },
  { href: "/humandesign", name: "Human design", art: "/images/learn/chakra-crown.webp", text: "Find your type and how you make good decisions." },
  { href: "/lifepath", name: "Life path number", art: "/images/learn/num-7.webp", text: "Turn your birthday into a number and read what it means." },
];

export default function MoreCharts({ here }: { here: string }) {
  return (
    <section className="calc-sec" id="more">
      <h2>More free charts</h2>
      <div className="calc-more">
        {FREE_CHARTS.filter((c) => c.href !== here).map((c) => (
          <Link key={c.href} href={c.href}>
            <img src={c.art} alt="" width={64} height={64} loading="lazy" />
            <span><b>{c.name}</b>{c.text}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
