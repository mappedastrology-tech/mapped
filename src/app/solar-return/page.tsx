/**
 * /solar-return: a free chart page, for anyone, no account, built on the /birth-chart
 * model. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import CalcShell from "@/components/calculators/CalcShell";
import SolarReturnCalculator from "@/components/calculators/SolarReturnCalculator";
import SolarReturnGuide, { SolarReturnIntro } from "@/components/calculators/SolarReturnGuide";
import { SOLAR_RETURN_ANSWER, SOLAR_RETURN_QUESTIONS } from "@/lib/calculators/solarReturnCopy";
import { chartPageData } from "@/lib/calculators/pageData";
import { shareAs } from "@/lib/shareImage";

const TITLE = "Free Solar Return Chart Calculator With Meanings";
const DESCRIPTION = "Find the exact minute your birthday year began and read what it’s about, from the rising sign to where your attention goes. Free, no account needed.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/solar-return" },
  ...shareAs("page", "solar-return", "See what this birthday year is about", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Your year" },
  { href: "#what", label: "What it is" },
  { href: "#day", label: "The real day" },
  { href: "#rising", label: "Rising signs" },
  { href: "#houses", label: "Houses" },
  { href: "#read", label: "How to read it" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = chartPageData({
    path: "/solar-return", title: "See what this birthday year is about", description: DESCRIPTION, tool: "Mapped solar return calculator",
    term: "Solar return chart", otherNames: ["Solar return", "Birthday chart"], answer: SOLAR_RETURN_ANSWER, questions: SOLAR_RETURN_QUESTIONS,
  });
  return (
    <CalcShell jumps={JUMPS}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <SolarReturnCalculator intro={<SolarReturnIntro />} />
      <SolarReturnGuide />
    </CalcShell>
  );
}
