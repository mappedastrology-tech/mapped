import type { Metadata } from "next";
import LegalShell, { LegalH2 } from "@/components/LegalShell";

/*
 * ⚠️ REVIEW BEFORE LAUNCH (with legal counsel):
 *   - Governing law is set to Texas, USA (owner is based in Medina, TX).
 *   - Confirm the operating legal entity name (currently the trade name "Mapped")
 *     and your actual refund/cancellation terms.
 *   - Minimum age is 18 everywhere (decided Dec 9 2026); keep it in step with the Privacy Policy and the sign-up check (lib/age.ts).
 * This is a solid, app-specific starting draft — not a substitute for legal advice.
 */

export const metadata: Metadata = {
  title: "Terms of Service — Mapped",
  description: "The terms that govern your use of Mapped: accounts, plans, payments, refunds and what you can expect from us.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service" updated="December 27, 2026">
      <p>
        These Terms of Service (&ldquo;Terms&rdquo;) govern your use of Mapped (the &ldquo;Service&rdquo;). By
        creating an account or using the Service, you agree to these Terms and to our{" "}
        <a href="/privacy" className="text-terracotta hover:text-terracotta-light transition-colors">Privacy Policy</a>.
        If you do not agree, please do not use the Service.
      </p>

      <LegalH2>1. Who can use Mapped</LegalH2>
      <p>
        Mapped is for adults. You must be at least 18 years old and able to form a binding contract to use the
        Service. Sign-up asks for your birth date and will not create an account for anyone under 18, and if we
        learn that an account belongs to someone under 18 we will close it and delete its data.
      </p>

      <LegalH2>2. What Mapped is — and isn&rsquo;t</LegalH2>
      <p>
        Mapped provides astrology-based content for self-reflection, insight, and entertainment. <strong>It is not
        professional advice.</strong> Nothing in the Service is medical, mental-health, legal, financial, or other
        professional advice, and it should not be used as a substitute for consulting a qualified professional.
        Decisions you make based on the Service are your own responsibility. If you are in crisis or need help,
        please contact a qualified professional or your local emergency services.
      </p>

      <LegalH2>3. Your account</LegalH2>
      <p>
        You are responsible for the accuracy of the information you provide and for keeping your account secure.
        Keep your password confidential, and let us know promptly if you believe your account has been
        compromised. You are responsible for activity that happens under your account.
      </p>

      <LegalH2>4. Subscriptions and payments</LegalH2>
      <p>
        Some features require a paid subscription (Mapped+ or Mapped Complete), and some oracle decks are sold
        separately. New accounts get the first 7 days of Mapped+ free, with no card needed; when the trial ends
        you are not charged unless you choose to subscribe.
      </p>
      <p>
        On the web, payments are processed by Stripe. In the iPhone and Android apps, they are processed by Apple
        (App Store) or Google (Google Play) under their terms, or by Stripe if the app offers it and you choose it.
        You manage or cancel a subscription where you paid for it: in your Apple or Google account settings, or for
        Stripe, in your Mapped account. Subscriptions renew automatically at the end of each billing period until
        you cancel. You can cancel at any time, and your paid access continues until the end of the current period.
        Except where required by law, fees already paid are non-refundable; refunds for purchases made through
        Apple or Google are handled by them under their own policies. We may change prices on a going-forward basis
        with notice.
      </p>

      <LegalH2>5. Your content and the people you add</LegalH2>
      <p>
        You keep ownership of the content you create, such as journal entries and saved readings. You grant us a
        limited license to store and process that content solely to operate and provide the Service to you. When
        you add another person&rsquo;s birth details as a connection, you confirm that you have any necessary
        permission to do so and that you will use their information only for your personal use of the Service.
      </p>

      {/*
        Where usage limits belong.
        The plan copy used to say "Unlimited Dolly — ask as much as you like,
        subject to fair use", which was false; a stint naming the exact daily
        figure on the pricing card replaced one problem with another, since no
        subscription quotes a message count and doing so reads as a ration.
        The figures live here, linked from the paywall and from account
        settings, and the app says plainly when someone actually reaches one.
      */}
      <LegalH2>6. Limits on AI features</LegalH2>
      <p>
        Dolly, the ritual wizard, journal reflections, palm readings and horoscopes are generated by a
        third-party AI provider, and each request costs us money. Dolly is software, not a person. AI-generated
        content can be wrong, and you can report any reply from inside the app. So that the Service stays available and
        affordable for everyone, paid plans include generous but finite usage rather than unlimited usage.
      </p>
      <p>
        There is a per-day cap on how many messages you can send Dolly and how many rituals the wizard will
        generate, and a monthly ceiling on total AI use across the Service. The great majority of subscribers
        never come near either. These figures are set to keep the Service sustainable and we may adjust them;
        we will not reduce them in a way that materially changes what you are paying for without telling you
        first. If you do reach a limit, the app will say so clearly and tell you when it resets, and everything
        in Mapped that isn&rsquo;t AI-generated keeps working.
      </p>
      <p>
        These limits exist to prevent abuse and runaway cost, not to meter ordinary use. Automated, scripted or
        bulk access to the AI features is not permitted &mdash; see Acceptable use below.
      </p>

      <LegalH2>7. Acceptable use</LegalH2>
      <p>
        Please don&rsquo;t misuse the Service. You agree not to: break the law; infringe others&rsquo; rights;
        attempt to access accounts or data that aren&rsquo;t yours; probe, scrape, overload, or disrupt the
        Service; reverse-engineer or copy it; or use it to harass or harm others.
      </p>

      <LegalH2>8. Intellectual property</LegalH2>
      <p>
        The Service, including its software, design, text, and original content, is owned by Mapped and protected
        by intellectual-property laws. We grant you a personal, non-exclusive, non-transferable license to use the
        Service for your own non-commercial use, subject to these Terms.
      </p>

      <LegalH2>9. Disclaimers</LegalH2>
      <p>
        The Service is provided &ldquo;as is&rdquo; and &ldquo;as available,&rdquo; without warranties of any kind,
        whether express or implied, including fitness for a particular purpose and non-infringement. We do not
        warrant that the Service will be uninterrupted, error-free, or that any reading or insight is accurate,
        reliable, or suitable for any purpose. Astrology content is for entertainment and reflection only.
      </p>

      <LegalH2>10. Limitation of liability</LegalH2>
      <p>
        To the fullest extent permitted by law, Mapped and its providers will not be liable for any indirect,
        incidental, special, consequential, or punitive damages, or for any loss of data, profits, or goodwill,
        arising from your use of the Service. Our total liability for any claim relating to the Service will not
        exceed the greater of the amount you paid us in the 12 months before the claim or US $50.
      </p>

      <LegalH2>11. Termination</LegalH2>
      <p>
        You may stop using the Service and delete your account at any time. We may suspend or terminate your access
        if you violate these Terms or to protect the Service or other users. Sections that by their nature should
        survive termination (such as disclaimers and limitations of liability) will continue to apply.
      </p>

      <LegalH2>12. Changes to these Terms</LegalH2>
      <p>
        We may update these Terms from time to time. If we make material changes, we will update the date above
        and, where appropriate, notify you in the app. Continuing to use the Service after changes take effect
        means you accept the updated Terms.
      </p>

      <LegalH2>13. Governing law</LegalH2>
      <p>
        These Terms are governed by the laws of the State of Texas, United States, without regard to its
        conflict-of-laws rules. You agree that any dispute relating to these Terms or the Service will be resolved
        in the state or federal courts located in Texas, unless applicable law requires otherwise.
      </p>

      <LegalH2>14. Contact</LegalH2>
      <p>
        Questions about these Terms? Email us at{" "}
        <a href="mailto:mappedastrology@gmail.com" className="text-terracotta hover:text-terracotta-light transition-colors">
          mappedastrology@gmail.com
        </a>
        , or write to Mapped, 170 Mesa Verde Rd, Medina, TX 78055, USA.
      </p>
    </LegalShell>
  );
}
