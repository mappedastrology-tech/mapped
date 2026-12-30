/**
 * /chinese-zodiac: a free chart page, for anyone, no account, built on the /birth-chart
 * model. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import CalcShell from "@/components/calculators/CalcShell";
import ChineseZodiacCalculator from "@/components/calculators/ChineseZodiacCalculator";
import ChineseZodiacGuide, { ChineseZodiacIntro } from "@/components/calculators/ChineseZodiacGuide";
import { CHINESE_ZODIAC_ANSWER, CHINESE_ZODIAC_QUESTIONS } from "@/lib/calculators/chineseZodiacCopy";
import { chartPageData } from "@/lib/calculators/pageData";
import { shareAs } from "@/lib/shareImage";

const TITLE = "Chinese Zodiac Calculator: Your Animal and Element";
const DESCRIPTION = "Enter your birthday to find your Chinese zodiac animal and element, checked against the real date of Chinese New Year the year you were born. Free, no account.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/chinese-zodiac" },
  ...shareAs("page", "chinese-zodiac", "Find your Chinese zodiac animal", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Your animal" },
  { href: "#what", label: "What it is" },
  { href: "#animals", label: "The twelve animals" },
  { href: "#years", label: "Years" },
  { href: "#elements", label: "Elements" },
  { href: "#matches", label: "Matches" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = chartPageData({
    path: "/chinese-zodiac", title: "Find your Chinese zodiac animal", description: DESCRIPTION, tool: "Mapped Chinese zodiac calculator",
    term: "Chinese zodiac", otherNames: ["Shengxiao", "Chinese horoscope"], answer: CHINESE_ZODIAC_ANSWER, questions: CHINESE_ZODIAC_QUESTIONS,
  });
  return (
    <CalcShell jumps={JUMPS}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <ChineseZodiacCalculator intro={<ChineseZodiacIntro />} />
      <ChineseZodiacGuide />
    </CalcShell>
  );
}
