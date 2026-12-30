/**
 * /vedic-birth-chart: a free chart page, for anyone, no account, built on the /birth-chart
 * model. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import CalcShell from "@/components/calculators/CalcShell";
import VedicCalculator from "@/components/calculators/VedicCalculator";
import VedicGuide, { VedicIntro } from "@/components/calculators/VedicGuide";
import { VEDIC_ANSWER, VEDIC_QUESTIONS } from "@/lib/calculators/vedicCopy";
import { chartPageData } from "@/lib/calculators/pageData";
import { shareAs } from "@/lib/shareImage";

const TITLE = "Free Vedic Birth Chart Calculator (Kundli)";
const DESCRIPTION = "Make your free Vedic birth chart. Find your birth star (nakshatra), your Vedic Moon sign and why your sign may change, in words a beginner can follow.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/vedic-birth-chart" },
  ...shareAs("page", "vedic-birth-chart", "Make your Vedic birth chart", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Your chart" },
  { href: "#what", label: "What it is" },
  { href: "#change", label: "Will my sign change?" },
  { href: "#stars", label: "Birth stars" },
  { href: "#planets", label: "Planets" },
  { href: "#read", label: "How to read it" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = chartPageData({
    path: "/vedic-birth-chart", title: "Make your Vedic birth chart", description: DESCRIPTION, tool: "Mapped Vedic birth chart calculator",
    term: "Vedic birth chart", otherNames: ["Kundli", "Janam kundli", "Sidereal chart"], answer: VEDIC_ANSWER, questions: VEDIC_QUESTIONS,
  });
  return (
    <CalcShell jumps={JUMPS}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <VedicCalculator intro={<VedicIntro />} />
      <VedicGuide />
    </CalcShell>
  );
}
