/**
 * /composite-chart: a free chart page, for anyone, no account, built on the /birth-chart
 * model. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import CalcShell from "@/components/calculators/CalcShell";
import CompositeCalculator from "@/components/calculators/CompositeCalculator";
import CompositeGuide, { CompositeIntro } from "@/components/calculators/CompositeGuide";
import { COMPOSITE_ANSWER, COMPOSITE_QUESTIONS } from "@/lib/calculators/compositeCopy";
import { chartPageData } from "@/lib/calculators/pageData";
import { shareAs } from "@/lib/shareImage";

const TITLE = "Free Composite Chart Calculator With Meanings";
const DESCRIPTION = "Blend two birthdays into one composite chart and read what your relationship is about, for couples, friends and family. Free, with no account needed.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/composite-chart" },
  ...shareAs("page", "composite-chart", "Make one chart for the two of you", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Your chart" },
  { href: "#what", label: "What it is" },
  { href: "#halfway", label: "How it’s made" },
  { href: "#signs", label: "The twelve signs" },
  { href: "#compare", label: "Synastry or composite" },
  { href: "#read", label: "How to read it" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = chartPageData({
    path: "/composite-chart", title: "Make one chart for the two of you", description: DESCRIPTION, tool: "Mapped composite chart calculator",
    term: "Composite chart", otherNames: ["Relationship chart"], answer: COMPOSITE_ANSWER, questions: COMPOSITE_QUESTIONS,
  });
  return (
    <CalcShell jumps={JUMPS} look="clay">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <CompositeCalculator intro={<CompositeIntro />} />
      <CompositeGuide />
    </CalcShell>
  );
}
