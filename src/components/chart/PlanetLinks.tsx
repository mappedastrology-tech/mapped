"use client";

/**
 * How one planet gets along with the others, and what each pairing means for
 * you. Every meaning is on the page already, so nobody has to leave a reading to
 * find it. The small link under each one goes to the other planet.
 */
import type { ReactNode } from "react";
import { PLANET_JOB } from "@/lib/chartWheel/words";
import { LINK_GROUPS, withThe, type LinkKind, type PlanetLink } from "@/lib/chartWheel/links";

const TONE: Record<LinkKind, string> = { easy: "peach", beside: "plum", pulls: "clay" };

export default function PlanetLinks({ name, links, art, go }: { name: string; links: PlanetLink[]; art: (planet: string) => ReactNode; go: (planet: string) => void }) {
  if (!links.length) return null;
  return (
    <>
      <section className="hd-paper hd-panel">
        <h3 className="cs-title">How it gets along with your other planets</h3>
        <p className="mt-3 text-[15.5px] leading-[1.55]">Each planet stands for a part of you. Some sit at angles that link them together, and {withThe(name)} is linked to {links.length === 1 ? "one other planet" : "these"} in your chart.</p>
      </section>
      {LINK_GROUPS.map((g) => {
        const own = links.filter((l) => l.kind === g.kind);
        return own.length > 0 && (
          <section key={g.kind} className={`hd-${TONE[g.kind]} hd-panel cs-links`} data-links={g.kind}>
            <h4>{g.title}</h4>
            <p>{g.about}</p>
            <ul>
              {own.map((l) => (
                <li key={l.other} className="hd-rule">
                  <div className="cs-arted">{art(l.other)}<div><h5>With {withThe(l.other)}</h5><p className="cs-job">{PLANET_JOB[l.other]}</p></div></div>
                  <p>{l.text}</p>
                  <button type="button" onClick={() => go(l.other)}>Read about {withThe(l.other)} <span aria-hidden="true">›</span></button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
