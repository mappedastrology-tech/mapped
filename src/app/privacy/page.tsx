import type { Metadata } from "next";
import Link from "next/link";
import LegalShell, { LegalH2 } from "@/components/LegalShell";
import AdTrackingChoice from "@/components/AdTrackingChoice";

/*
 * ⚠️ REVIEW BEFORE LAUNCH (with legal counsel):
 *   - Confirm the operating legal entity name (trade name "Mapped") and, if
 *     required in your market, a mailing address. Owner is based in Medina, TX.
 *   - Minimum age is 18 everywhere (decided Dec 9 2026), matching the Terms and the sign-up check.
 *   - Verify each named sub-processor is current.
 * This is a solid, app-specific starting draft — not a substitute for legal advice.
 */

export const metadata: Metadata = {
  title: "Privacy Policy — Mapped",
  description: "How Mapped collects, uses, and protects your data.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" updated="December 27, 2026">
      <p>
        This Privacy Policy explains how Mapped (&ldquo;Mapped,&rdquo; &ldquo;we,&rdquo; &ldquo;us&rdquo;) collects,
        uses, and protects your information when you use our astrology app and website (the &ldquo;Service&rdquo;).
        By using the Service, you agree to this Policy.
      </p>

      <LegalH2>Information we collect</LegalH2>
      <p>
        <strong>Account information.</strong> Your email address, a password (stored only in hashed form by our
        authentication provider), and your name or display name. If you sign in with Google or Apple, we receive basic
        profile information from that provider (your name and email, or the private relay address Apple gives you).
      </p>
      <p>
        <strong>Birth data.</strong> To calculate your birth chart we collect your birth date, birth time, and
        birth location (city/coordinates). Birth time and location can be sensitive, so we treat them carefully
        and use them only to provide the Service.
      </p>
      <p>
        <strong>People you add (&ldquo;connections&rdquo;).</strong> If you add family, friends, or partners to
        compare charts, you provide their name and birth details. You are responsible for having any necessary
        permission to add another person&rsquo;s information, and you agree to use it only for your personal,
        non-commercial use of the Service.
      </p>
      <p>
        <strong>Content you create.</strong> Journal entries, tarot and ritual activity, saved readings,
        preferences, and any bug reports or feedback you submit (including an optional screenshot of your screen
        and basic device details, if you choose to attach them). If you report one of Dolly&rsquo;s replies, we
        keep a copy of that reply, the reason you chose and any note you add, so we can review it.
      </p>
      <p>
        <strong>Payment information.</strong> On the web, subscriptions and decks are processed by Stripe. In the
        iPhone and Android apps they are processed by Apple (App Store) or Google (Google Play), or by Stripe if
        the app offers it and you choose it. RevenueCat confirms the App Store and Google Play purchases for us. We never see or store your full card number — these companies handle
        payment details directly and share only limited information (such as what you bought and whether a
        subscription is active) with us.
      </p>
      <p>
        <strong>AI usage records.</strong> For each AI request we record which feature it was, when, and how much
        it cost, so we can apply the usage limits in our Terms. These records hold counts and costs, not what you
        wrote.
      </p>
      <p>
        <strong>Technical information.</strong> Like most apps, we and our hosting provider automatically receive
        information such as your IP address, device and browser type, and basic usage and error logs, used to
        operate, secure, and improve the Service.
      </p>

      <p>
        <strong>The weekly email.</strong> If you sign up for the week ahead, we keep your email address, the
        Sun, Moon and Rising signs you choose, and your first name if you give it. We use them only to write and send
        that email, which you can stop at any time with the unsubscribe link in every issue. We keep a record of which
        weeks we emailed you so nobody gets the same email twice. We also note how you found the sign-up box: the page
        you were on and first arrived at, the site that sent you, and the label on the link you followed, if it had one.
      </p>

      <LegalH2>How we use your information</LegalH2>
      <p>
        We use your information to: calculate and personalize your charts and readings; run the app&rsquo;s
        AI-assisted features (see below); maintain your account and sync your data across devices; process
        subscriptions; respond to support and bug reports; keep the Service secure; and improve our features.
      </p>

      <LegalH2>AI-assisted readings</LegalH2>
      <p>
        Several features &mdash; your daily horoscope, Dolly, journal prompts and reflections, palm readings, the
        ritual wizard and chart interpretations &mdash; are generated with the help of a third-party AI provider,
        Anthropic. Producing a reading means sending it the information that reading is based on. What that
        includes depends on the feature:
      </p>
      <p>
        &bull; <strong>Your chart and the current sky</strong> &mdash; birth date, time and place, the resulting
        placements, and live transits.<br />
        &bull; <strong>Your first name</strong>, so a reading can address you.<br />
        &bull; <strong>What you write to Dolly</strong>, and the recent conversation, so she can follow a thread.<br />
        &bull; <strong>Your journal entries.</strong> When you talk to Dolly, your entries are sent with your
        question &mdash; their full text, dates, titles and moods, newest first &mdash; so she can answer from what
        you have actually written rather than from a fragment of it. If you have written a great deal, the most
        recent fill the space available and she is told how many older ones exist. Entries you <em>burn</em> are
        never stored and never sent. A journal <em>reflection</em> sends the entries in the period being reflected
        on.<br />
        &bull; <strong>Your latest tarot or oracle pull</strong>, including any note you wrote about it.<br />
        &bull; <strong>The rest of what you have in Mapped, when you talk to Dolly.</strong> So she can answer from
        all of it: your numerology numbers (worked out from the full name you gave the Numerology tab), your Human
        Design and Chinese zodiac, the compatibility already calculated for the people you have saved, your recent
        tarot pulls, the rituals you did and how they felt, your palm-reading results, your personality matches,
        your journal reflections, what you have studied in Learn and the day&rsquo;s horoscope. Only your own
        account&rsquo;s records are read, and never your payments, devices, location or email.<br />
        &bull; <strong>People you have saved as connections.</strong> When you ask about a relationship, that
        person&rsquo;s name, their relationship to you and their birth chart are sent as part of the question.
        They are not Mapped users and have not agreed to this, so please only save people whose birth details you
        are comfortable using this way.<br />
        &bull; <strong>A summary Dolly keeps about you.</strong> So she can remember across conversations, Mapped
        stores a short, evolving note about what is going on in your life, written by the AI from your own
        messages. It is sent with each new conversation. You can see and delete it from Account settings, and
        deleting your account deletes it.<br />
        &bull; <strong>A photo of your palm</strong>, if you use palm reading. It is sent for the reading and is
        not stored on our servers afterwards.
      </p>
      <p>
        We do not send your email address, password or payment details to the AI provider, and we do not use your
        content to train any model of our own. Please review the AI provider&rsquo;s own privacy terms for how
        they handle data processed through their API.
      </p>
      <p>
        Dolly is software, not a person, and not a counsellor, therapist or medical service. Readings are for
        reflection and entertainment. If you are struggling, please contact a real support service &mdash; in the
        US, the 988 Suicide &amp; Crisis Lifeline is available by call or text at any hour; elsewhere,{" "}
        <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">findahelpline.com</a>{" "}
        lists free services by country.
      </p>

      <LegalH2>Service providers we share data with</LegalH2>
      <p>
        We do not sell your personal information. We share it only with service providers that help us run the
        Service, under agreements that limit their use of it:
      </p>
      <p>
        &bull; <strong>Supabase</strong> — database, authentication, and file storage.<br />
        &bull; <strong>Anthropic</strong> — AI generation of readings, as described above.<br />
        &bull; <strong>Stripe</strong> — subscription and payment processing on the web, and in the apps when you choose to pay with it.<br />
        &bull; <strong>Apple and Google</strong> — payment processing for purchases made in the iPhone and Android apps.<br />
        &bull; <strong>RevenueCat</strong> — confirming in-app purchases and keeping them linked to your account.<br />
        &bull; <strong>Netlify</strong> — application hosting and content delivery.<br />
        &bull; <strong>OpenStreetMap / Nominatim</strong> — finding a birthplace that isn&rsquo;t in our own city list. The name goes to them only when you press &ldquo;Search a bigger list&rdquo;.<br />
        &bull; <strong>Resend</strong> — sending email, including the weekly email if you sign up for it.<br />
        &bull; <strong>Google, Meta and TikTok</strong> — website analytics and measuring our ads, on the website only,
        as described under Cookies and local storage.<br />
        &bull; <strong>Email and push delivery</strong> — to send you transactional messages and, if you opt in,
        push notifications.
      </p>
      <p>
        We may also disclose information if required by law, to protect our rights or users&rsquo; safety, or as
        part of a business transfer (e.g., merger or acquisition).
      </p>

      <LegalH2>Cookies and local storage</LegalH2>
      <p>
        We use essential cookies and your device&rsquo;s local storage to keep you signed in and to remember
        your preferences, cached readings, and copies of things like journal entries so the app works quickly and
        offline. Signing out of a shared device, or deleting your account, clears them.
      </p>
      <p>
        <strong>On our website only</strong> (never inside the iPhone or Android app), we use Google Analytics to
        count visits and see which pages people read and where they came from. When we run ads, we also use the
        Meta (Instagram and Facebook), TikTok and Google Ads pixels to measure whether those ads lead people to sign
        up. These tools set cookies and send the pages you visit and sign-up events to those companies. Google
        Analytics also counts which of our buttons you tap and when you make a chart or start a checkout. We never
        send these companies your name, email, birth details, chart, journal or conversations with Dolly. Under some
        state laws, including in Texas and California, this can count as sharing your information for targeted
        advertising. You can turn the ad pixels off below, and we turn them off automatically if your browser sends a
        Global Privacy Control signal.
      </p>
      <AdTrackingChoice />

      <LegalH2>Data retention and deletion</LegalH2>
      <p>
        We keep your information for as long as your account is active. You can delete your account at any time
        from Settings, which deletes your personal data from our systems (some information may persist briefly in
        backups or where retention is legally required). You can also delete it without the app, or read exactly
        what is deleted, on our{" "}
        <Link href="/delete-account" className="text-terracotta hover:text-terracotta-light transition-colors">
          account deletion page
        </Link>
        . You can also remove individual connections, journal entries, and other content within the app.
      </p>

      <LegalH2>Your rights</LegalH2>
      <p>
        Depending on where you live, you may have rights to access, correct, delete, or export your personal
        information, and to object to or restrict certain processing. You can exercise many of these directly in
        the app (editing your data, deleting your account) or by contacting us at the address below. We will not
        discriminate against you for exercising these rights.
      </p>

      <LegalH2>Children</LegalH2>
      <p>
        Mapped is for adults 18 and over, everywhere. Sign-up will not create an account for a birth date under 18,
        and Dolly is told to stop and point anyone who says they are under 18 to a trusted adult. We do not
        knowingly collect personal information from anyone under 18. If you believe someone under 18 has given us
        information, please contact us and we will delete it.
      </p>

      <LegalH2>Security and international transfers</LegalH2>
      <p>
        We use reasonable technical and organizational measures to protect your information, but no method of
        storage or transmission is completely secure. Our providers store and process data in the United States;
        if you access the Service from elsewhere, your information may be transferred to and processed in the U.S.
      </p>

      <LegalH2>Changes to this Policy</LegalH2>
      <p>
        We may update this Policy from time to time. If we make material changes, we will update the date above
        and, where appropriate, notify you in the app.
      </p>

      <LegalH2>Contact</LegalH2>
      <p>
        Questions about this Policy or your data? Email us at{" "}
        <a href="mailto:mappedastrology@gmail.com" className="text-terracotta hover:text-terracotta-light transition-colors">
          mappedastrology@gmail.com
        </a>
        , or write to Mapped, 170 Mesa Verde Rd, Medina, TX 78055, USA.
      </p>
    </LegalShell>
  );
}
