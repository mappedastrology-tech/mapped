/**
 * What comes after a free result: the openings of readings that carry on in a
 * free account, then what else is in there and the button. Every card is about
 * the person's own chart. Someone signed in already has all of it, so the
 * result pages show them a link to it instead.
 */
import Link from "next/link";

export interface WaitingCard { key: string; art?: React.ReactNode; from: string; title: string; reads: string; fades?: string }

const Lock = () => <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;

export default function WaitingInside({ title, intro, cards, inside, heading, button, href, fine, onSignup }: {
  title: string; intro: string; cards: WaitingCard[];
  /** What else the free account has, one line each. */
  inside: string[]; heading: string; button: string; href: string; fine: string; onSignup?: () => void;
}) {
  return (
    <>
      {cards.length > 0 && (
        <section className="calc-wait" id="more">
          <h2>{title}</h2>
          <p>{intro}</p>
          <div className="calc-wait-cards">
            {cards.map((c) => (
              <article key={c.key}>
                <div className="top">{c.art}<div><p className="calc-share">{c.from}</p><h3>{c.title}</h3></div></div>
                <p>{c.reads}</p>
                {c.fades && <p className="fade" aria-hidden="true">{c.fades}</p>}
                <Link href={href} onClick={onSignup} aria-label={`Keep reading: ${c.title}, in a free account`}><Lock />Keep reading</Link>
              </article>
            ))}
          </div>
        </section>
      )}
      <section className="calc-panel join" id="account">
        <div>
          <h2>{heading}</h2>
          <ul>{inside.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div>
          <Link className="btn" href={href} onClick={onSignup}>{button}</Link>
          <p className="calc-private">{fine}</p>
        </div>
      </section>
    </>
  );
}
