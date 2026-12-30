/**
 * /birth-chart: the free birth chart, for anyone, no account, and the page
 * that explains what a birth chart is. The model for the other chart pages.
 * Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import CalcShell from "@/components/calculators/CalcShell";
import BirthChartCalculator from "@/components/calculators/BirthChartCalculator";
import BirthChartGuide, { BirthChartIntro } from "@/components/calculators/BirthChartGuide";
import { BIRTH_CHART_ANSWER, BIRTH_CHART_QUESTIONS } from "@/lib/calculators/birthChartCopy";
import { chartPageData } from "@/lib/calculators/pageData";
import { shareAs } from "@/lib/shareImage";

const TITLE = "Free Birth Chart Calculator With Meanings | Mapped";
const DESCRIPTION = "Make your free birth chart from your birth date, time and city. See your Sun, Moon, rising sign and every planet, with what each one means. No account needed.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/birth-chart" },
  ...shareAs("page", "birth-chart", "Make your free birth chart", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Your chart" },
  { href: "#what", label: "What it is" },
  { href: "#example", label: "Example" },
  { href: "#read", label: "How to read it" },
  { href: "#planets", label: "Planets" },
  { href: "#houses", label: "Houses" },
  { href: "#time", label: "No birth time" },
  { href: "#free", label: "What’s free" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = chartPageData({
    path: "/birth-chart", title: "Make your free birth chart", description: DESCRIPTION, tool: "Mapped birth chart calculator",
    term: "Birth chart", otherNames: ["Natal chart", "Astrology chart"], answer: BIRTH_CHART_ANSWER, questions: BIRTH_CHART_QUESTIONS,
  });
  return (
    <CalcShell jumps={JUMPS} look="clay">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <BirthChartCalculator intro={<BirthChartIntro />} />
      <BirthChartGuide />
    </CalcShell>
  );
}
