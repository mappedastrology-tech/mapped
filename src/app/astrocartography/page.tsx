/**
 * /astrocartography: a free chart page, for anyone, no account, built on the /birth-chart
 * model. The whole map is part of Mapped+, so this page draws three of its 44 lines. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import CalcShell from "@/components/calculators/CalcShell";
import PlacesCalculator from "@/components/calculators/PlacesCalculator";
import PlacesGuide, { PlacesIntro } from "@/components/calculators/PlacesGuide";
import { PLACES_ANSWER, PLACES_QUESTIONS } from "@/lib/calculators/placesCopy";
import { chartPageData } from "@/lib/calculators/pageData";
import { shareAs } from "@/lib/shareImage";

const TITLE = "Astrocartography Calculator: Find Your Places";
const DESCRIPTION = "Draw your Sun, Venus and Jupiter lines on a globe for free, see which cities they pass and read what each place may bring out in you.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/astrocartography" },
  ...shareAs("page", "astrocartography", "Find your places on the map", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Your lines" },
  { href: "#what", label: "What it is" },
  { href: "#four", label: "The four lines" },
  { href: "#planets", label: "Planets" },
  { href: "#read", label: "How to use it" },
  { href: "#time", label: "Birth time" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = chartPageData({
    path: "/astrocartography", title: "Find your places on the map", description: DESCRIPTION, tool: "Mapped astrocartography calculator",
    term: "Astrocartography", otherNames: ["Astrocartography map", "Locational astrology"], answer: PLACES_ANSWER, questions: PLACES_QUESTIONS,
  });
  return (
    <CalcShell jumps={JUMPS}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <PlacesCalculator intro={<PlacesIntro />} />
      <PlacesGuide />
    </CalcShell>
  );
}
