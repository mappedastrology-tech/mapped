/**
 * /numerology-chart: a free chart page, for anyone, no account, built on the /birth-chart
 * model. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import CalcShell from "@/components/calculators/CalcShell";
import NumerologyChartCalculator from "@/components/calculators/NumerologyChartCalculator";
import NumerologyChartGuide, { NumerologyChartIntro } from "@/components/calculators/NumerologyChartGuide";
import { NUMEROLOGY_CHART_ANSWER, NUMEROLOGY_CHART_QUESTIONS } from "@/lib/calculators/nameNumbersCopy";
import { chartPageData } from "@/lib/calculators/pageData";
import { shareAs } from "@/lib/shareImage";

const TITLE = "Free Numerology Chart: Name and Birthday Numbers";
const DESCRIPTION = "Enter your full name and birthday to see your expression, life path and birthday numbers, what they mean and how each one is added up. Free, no account.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/numerology-chart" },
  ...shareAs("page", "numerology-chart", "Read the numbers in your name", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Your numbers" },
  { href: "#what", label: "What it is" },
  { href: "#letters", label: "Letter chart" },
  { href: "#example", label: "By hand" },
  { href: "#five", label: "The five numbers" },
  { href: "#expression", label: "Expression" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = chartPageData({
    path: "/numerology-chart", title: "Read the numbers in your name", description: DESCRIPTION, tool: "Mapped numerology chart calculator",
    term: "Numerology chart", otherNames: ["Name numerology"], answer: NUMEROLOGY_CHART_ANSWER, questions: NUMEROLOGY_CHART_QUESTIONS,
  });
  return (
    <CalcShell jumps={JUMPS}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <NumerologyChartCalculator intro={<NumerologyChartIntro />} />
      <NumerologyChartGuide />
    </CalcShell>
  );
}
