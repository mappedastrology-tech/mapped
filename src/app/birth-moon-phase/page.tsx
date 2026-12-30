/**
 * /birth-moon-phase: a free chart page, for anyone, no account, built on the /birth-chart
 * model. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import CalcShell from "@/components/calculators/CalcShell";
import MoonPhaseCalculator from "@/components/calculators/MoonPhaseCalculator";
import MoonPhaseGuide, { MoonPhaseIntro } from "@/components/calculators/MoonPhaseGuide";
import { MOON_PHASE_ANSWER, MOON_PHASE_QUESTIONS } from "@/lib/calculators/moonPhaseCopy";
import { chartPageData } from "@/lib/calculators/pageData";
import { shareAs } from "@/lib/shareImage";

const TITLE = "What Moon Phase Was I Born Under? Free Calculator";
const DESCRIPTION = "Enter your birthday, time and city to see the Moon as it looked when you were born, how much was lit and what that phase says about you. Free, no account.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/birth-moon-phase" },
  ...shareAs("page", "birth-moon-phase", "What Moon were you born under?", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Your Moon" },
  { href: "#what", label: "What it is" },
  { href: "#phases", label: "The eight phases" },
  { href: "#time", label: "Birth time" },
  { href: "#calendar", label: "Calendars" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = chartPageData({
    path: "/birth-moon-phase", title: "What Moon were you born under?", description: DESCRIPTION, tool: "Mapped birth Moon phase calculator",
    term: "Birth Moon phase", otherNames: ["Natal Moon phase", "Lunar phase at birth"], answer: MOON_PHASE_ANSWER, questions: MOON_PHASE_QUESTIONS,
  });
  return (
    <CalcShell jumps={JUMPS}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <MoonPhaseCalculator intro={<MoonPhaseIntro />} />
      <MoonPhaseGuide />
    </CalcShell>
  );
}
