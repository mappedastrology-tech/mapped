/**
 * /compatibility-chart: a free chart page, for anyone, no account, built on the /birth-chart
 * model. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import CalcShell from "@/components/calculators/CalcShell";
import CompatibilityCalculator from "@/components/calculators/CompatibilityCalculator";
import CompatibilityGuide, { CompatibilityIntro } from "@/components/calculators/CompatibilityGuide";
import { COMPATIBILITY_ANSWER, COMPATIBILITY_QUESTIONS } from "@/lib/calculators/compatibilityCopy";
import { chartPageData } from "@/lib/calculators/pageData";
import { shareAs } from "@/lib/shareImage";

const TITLE = "Birth Chart Compatibility Calculator (Free Synastry)";
const DESCRIPTION = "Compare two birth charts for free. See where you and a partner, friend or relative get along easily and where you need patience. Nothing is saved.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/compatibility-chart" },
  ...shareAs("page", "compatibility-chart", "Compare your birth charts", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Your charts" },
  { href: "#what", label: "What it is" },
  { href: "#signs", label: "Sun signs" },
  { href: "#first", label: "What matters most" },
  { href: "#read", label: "How to read it" },
  { href: "#angles", label: "Angles" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = chartPageData({
    path: "/compatibility-chart", title: "Compare your birth charts", description: DESCRIPTION, tool: "Mapped compatibility chart",
    term: "Compatibility chart", otherNames: ["Synastry chart", "Relationship compatibility chart"], answer: COMPATIBILITY_ANSWER, questions: COMPATIBILITY_QUESTIONS,
  });
  return (
    <CalcShell jumps={JUMPS} look="clay">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <CompatibilityCalculator intro={<CompatibilityIntro />} />
      <CompatibilityGuide />
    </CalcShell>
  );
}
