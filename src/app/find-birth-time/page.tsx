/**
 * /find-birth-time: a free chart page, for anyone, no account, built on the /birth-chart
 * model. Narrowing the time down is part of Mapped+; this page does the free half. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import CalcShell from "@/components/calculators/CalcShell";
import FindTimeCalculator from "@/components/calculators/FindTimeCalculator";
import FindTimeGuide, { FindTimeIntro } from "@/components/calculators/FindTimeGuide";
import { FIND_TIME_ANSWER, FIND_TIME_QUESTIONS } from "@/lib/calculators/findTimeCopy";
import { chartPageData } from "@/lib/calculators/pageData";
import { shareAs } from "@/lib/shareImage";

const TITLE = "How to Find Your Birth Time: Free Rising Sign Finder";
const DESCRIPTION = "Don’t know your birth time? See which sign was rising at each hour of the day you were born, which one sounds like you, and where the real time may be written.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/find-birth-time" },
  ...shareAs("page", "find-birth-time", "Find your birth time", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Your day" },
  { href: "#what", label: "How to find it" },
  { href: "#where", label: "Where to look" },
  { href: "#signs", label: "Rising signs" },
  { href: "#rectify", label: "Rectification" },
  { href: "#without", label: "Without a time" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = chartPageData({
    path: "/find-birth-time", title: "Find your birth time", description: DESCRIPTION, tool: "Mapped birth time finder",
    term: "Birth time", otherNames: ["Birth time rectification"], answer: FIND_TIME_ANSWER, questions: FIND_TIME_QUESTIONS,
  });
  return (
    <CalcShell jumps={JUMPS}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <FindTimeCalculator intro={<FindTimeIntro />} />
      <FindTimeGuide />
    </CalcShell>
  );
}
