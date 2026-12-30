/**
 * /zodiac: the free Sun, Moon and rising sign calculator, for anyone, no
 * account. Someone signed in still gets the calculator, and its last panel
 * opens their own chart. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import { shareAs } from "@/lib/shareImage";
import CalcShell from "@/components/calculators/CalcShell";
import BigThreeCalculator from "@/components/calculators/BigThreeCalculator";
import BigThreeGuide, { BigThreeIntro } from "@/components/calculators/BigThreeGuide";
import { BIG_THREE_QUESTIONS } from "@/lib/calculators/bigThreeCopy";

const TITLE = "Sun, Moon and Rising Sign Calculator (Free)";
const DESCRIPTION = "Enter your birth date, time and city to find your Sun, Moon and rising signs and what each one says about you. It’s free, with no account needed.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/zodiac" },
  ...shareAs("page", "zodiac", "Find your Sun, Moon and rising signs", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Calculator" },
  { href: "#what", label: "What it is" },
  { href: "#signs", label: "The twelve signs" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebApplication", name: "Mapped Sun, Moon and rising sign calculator", description: DESCRIPTION, applicationCategory: "LifestyleApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
      { "@type": "FAQPage", mainEntity: BIG_THREE_QUESTIONS.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
    ],
  };
  return (
    <CalcShell jumps={JUMPS}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <BigThreeCalculator intro={<BigThreeIntro />} />
      <BigThreeGuide />
    </CalcShell>
  );
}
