/**
 * /transit-chart: a free chart page, for anyone, no account, built on the /birth-chart
 * model. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import CalcShell from "@/components/calculators/CalcShell";
import TransitCalculator from "@/components/calculators/TransitCalculator";
import TransitGuide, { TransitIntro } from "@/components/calculators/TransitGuide";
import { TRANSIT_ANSWER, TRANSIT_QUESTIONS } from "@/lib/calculators/transitCopy";
import { chartPageData } from "@/lib/calculators/pageData";
import { shareAs } from "@/lib/shareImage";

const TITLE = "Free Transit Chart: See Your Birth Chart Today";
const DESCRIPTION = "See which planets are touching your birth chart today, what each one may feel like, when it began and when it ends. Free, with no account needed.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/transit-chart" },
  ...shareAs("page", "transit-chart", "See your chart today", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Your chart today" },
  { href: "#what", label: "What it is" },
  { href: "#long", label: "How long they last" },
  { href: "#read", label: "How to read them" },
  { href: "#big", label: "The big ones" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = chartPageData({
    path: "/transit-chart", title: "See your chart today", description: DESCRIPTION, tool: "Mapped transit chart calculator",
    term: "Transit chart", otherNames: ["Astrology transits", "Transits"], answer: TRANSIT_ANSWER, questions: TRANSIT_QUESTIONS,
  });
  return (
    <CalcShell jumps={JUMPS}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <TransitCalculator intro={<TransitIntro />} />
      <TransitGuide />
    </CalcShell>
  );
}
