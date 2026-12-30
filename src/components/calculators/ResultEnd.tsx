/** The end of a free result: a way back into the app for members, and what an account adds for everyone else. */
import Link from "next/link";
import type { ComponentProps } from "react";
import type { Visit } from "./ChartTool";
import WaitingInside from "./WaitingInside";

const FINE = "We’ll fill in the birthday you just gave, so you only type it once. Accounts are for people 18 and over.";
export const FINE_PAIR = "We’ll fill in your own birthday, so you only type it once. A free account holds one other person, and you’d add them inside. Accounts are for people 18 and over.";

export default function ResultEnd({ visit, member, from, fine = FINE, ...waiting }: {
  visit: Visit; from: string; fine?: string; member: { title: string; text: string; href: string; button: string };
} & Omit<ComponentProps<typeof WaitingInside>, "href" | "fine" | "onSignup">) {
  if (visit.signedIn) return (
    <section className="calc-panel join" id="account">
      <div><h2>{member.title}</h2><p>{member.text}</p></div>
      <div><Link className="btn" href={member.href}>{member.button}</Link></div>
    </section>
  );
  return <WaitingInside {...waiting} href={`/onboarding?from=${from}`} fine={fine} onSignup={visit.onSignup} />;
}
