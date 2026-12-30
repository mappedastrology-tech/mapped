/**
 * /humandesign: the free human design calculator, for anyone, no account.
 *
 * The videos say and show this exact address. The signed-in app's own
 * page is /human-design; someone signed in who lands here still gets the
 * calculator, and its last panel opens their page in the app instead of
 * offering an account. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import { shareAs } from "@/lib/shareImage";
import CalcShell from "@/components/calculators/CalcShell";
import HumanDesignCalculator from "@/components/calculators/HumanDesignCalculator";
import HumanDesignGuide, { HumanDesignIntro } from "@/components/calculators/HumanDesignGuide";
import { HD_QUESTIONS } from "@/lib/calculators/humanDesignCopy";

const TITLE = "Free Human Design Calculator: Find Your Type";
const DESCRIPTION = "Enter your birth date, time and city to see which of the five human design types you are and what it means for you. It’s free, with no account needed.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/humandesign" },
  ...shareAs("page", "humandesign", "Find your human design type", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Calculator" },
  { href: "#what", label: "What it is" },
  { href: "#types", label: "The five types" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebApplication", name: "Mapped human design calculator", description: DESCRIPTION, applicationCategory: "LifestyleApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
      { "@type": "FAQPage", mainEntity: HD_QUESTIONS.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
    ],
  };
  return (
    <CalcShell jumps={JUMPS} look="clay">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <HumanDesignCalculator intro={<HumanDesignIntro />} />
      <HumanDesignGuide />
    </CalcShell>
  );
}
