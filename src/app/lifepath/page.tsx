/**
 * /lifepath: the free numerology calculator, for anyone, no account.
 *
 * The signed-in app's own page is /numerology; someone signed in who lands
 * here still gets the calculator, and its last panel opens their page in the
 * app instead of offering an account. Website only: parked out of the app build.
 */
import type { Metadata } from "next";
import { shareAs } from "@/lib/shareImage";
import CalcShell from "@/components/calculators/CalcShell";
import LifePathCalculator from "@/components/calculators/LifePathCalculator";
import LifePathGuide, { LifePathIntro } from "@/components/calculators/LifePathGuide";
import { LIFE_PATH_QUESTIONS } from "@/lib/calculators/numerologyCopy";

const TITLE = "Free Numerology Calculator: Find Your Life Path Number";
const DESCRIPTION = "Enter your birthday to see your life path number, what it says about you and what this year is good for. It’s free, with no account needed.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/lifepath" },
  ...shareAs("page", "lifepath", "Find your life path number", DESCRIPTION),
};

const JUMPS = [
  { href: "#calculator", label: "Calculator" },
  { href: "#what", label: "What it is" },
  { href: "#numbers", label: "All the numbers" },
  { href: "#questions", label: "Questions" },
];

export default function Page() {
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebApplication", name: "Mapped numerology calculator", description: DESCRIPTION, applicationCategory: "LifestyleApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
      { "@type": "FAQPage", mainEntity: LIFE_PATH_QUESTIONS.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
    ],
  };
  return (
    <CalcShell jumps={JUMPS}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <LifePathCalculator intro={<LifePathIntro />} />
      <LifePathGuide />
    </CalcShell>
  );
}
