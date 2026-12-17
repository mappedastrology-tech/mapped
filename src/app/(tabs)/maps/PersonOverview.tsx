"use client";

/**
 * PersonOverview — the first tab of a person's page in Connections.
 *
 * One look at who they are across the three systems the app reads:
 * their big three in astrology, their Life Path and Birthday numbers in
 * numerology, and their type, strategy, authority and profile in Human
 * Design. A button at the top goes on to how the two of you fit.
 *
 * Numerology here uses the birth date only. Name numbers need a full birth
 * name, and connections are usually saved under a first name, so they are
 * left out rather than shown wrong. Human Design needs a known birth time
 * and place; without one the section says what to add.
 */

import { useMemo, type ReactNode } from "react";
import { computeNumerology } from "@/lib/numerology";
import { getArchetype, masterLabel } from "@/lib/numerologyMeanings";
import { computeHumanDesign } from "@/lib/humanDesign";
import { SIGN_FULL } from "@/lib/knowledge";

export default function PersonOverview({
  name,
  birthDate,
  birthTime,
  unknownTime,
  latitude,
  longitude,
  timezone,
  bigThree,
  fitLabel,
  onOpenFit,
  onEdit,
}: {
  name: string;
  birthDate: string;
  birthTime: string | null;
  unknownTime: boolean;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
  bigThree: { sun: string; moon: string; rising: string } | null;
  /** "How you two fit" or, for a partner, "Your compatibility". */
  fitLabel: string;
  onOpenFit: () => void;
  onEdit: () => void;
}) {
  const first = name.split(" ")[0] || name;

  const numbers = useMemo(() => (birthDate ? computeNumerology(name || "x", birthDate) : null), [name, birthDate]);

  const hd = useMemo(() => {
    if (unknownTime || !birthTime || !birthDate || latitude == null || longitude == null) return null;
    try {
      return computeHumanDesign({ birthDate, birthTime: birthTime.slice(0, 5), latitude, longitude, timezone });
    } catch {
      return null;
    }
  }, [birthDate, birthTime, unknownTime, latitude, longitude, timezone]);

  const lp = numbers ? getArchetype(numbers.lifePath.value) : null;
  const bday = numbers ? getArchetype(numbers.birthday.value) : null;

  const section = (title: string, body: ReactNode) => (
    <section className="rounded-2xl bg-card/45 border border-foreground/15 p-4 mb-3">
      <h3 className="text-[11px] uppercase tracking-widest text-brass font-semibold mb-3">{title}</h3>
      {body}
    </section>
  );

  const fact = (label: string, value: string, note?: string) => (
    <div className="flex items-baseline justify-between gap-3 py-1.5 border-t border-foreground/10 first:border-t-0 first:pt-0">
      <span className="text-muted text-sm">{label}</span>
      <span className="text-right">
        <span className="text-foreground text-sm font-medium">{value}</span>
        {note && <span className="block text-muted text-xs">{note}</span>}
      </span>
    </div>
  );

  const missing = (text: string) => (
    <p className="text-muted text-sm">
      {text}{" "}
      <button onClick={onEdit} className="underline underline-offset-2 hover:text-foreground">Add it</button>
    </p>
  );

  return (
    <div>
      <button
        onClick={onOpenFit}
        className="w-full flex items-center justify-between rounded-2xl px-4 py-3.5 mb-4 bg-terracotta/15 border border-terracotta/25 text-left active:scale-[0.99] transition-all"
      >
        <span>
          <span className="block text-foreground font-semibold text-[15px]">{fitLabel}</span>
          <span className="block text-muted text-xs mt-0.5">Where you and {first} click, and where you clash</span>
        </span>
        <span aria-hidden="true" className="text-terracotta text-xl">›</span>
      </button>

      {section("Astrology", bigThree ? (
        <div>
          {fact("Sun", SIGN_FULL[bigThree.sun] ?? bigThree.sun, "Who they are at the core")}
          {fact("Moon", SIGN_FULL[bigThree.moon] ?? bigThree.moon, "What they need to feel safe")}
          {fact("Rising", unknownTime || !bigThree.rising ? "Needs a birth time" : SIGN_FULL[bigThree.rising] ?? bigThree.rising, "How they come across")}
        </div>
      ) : missing(`${first}'s chart isn't calculated yet.`))}

      {section("Numerology", numbers && lp ? (
        <div>
          <p className="text-foreground text-[15px] font-semibold">
            Life Path {masterLabel(numbers.lifePath.value)} · {lp.title}
          </p>
          <p className="text-muted text-sm mt-1 leading-relaxed">{lp.essence}</p>
          <p className="text-muted text-sm mt-2"><span className="text-foreground">Gifts:</span> {lp.strengths}</p>
          {bday && (
            <div className="mt-3 pt-3 border-t border-foreground/10">
              {fact("Birthday number", `${numbers.birthday.value} · ${bday.title}`)}
            </div>
          )}
        </div>
      ) : missing(`Numerology needs ${first}'s birth date.`))}

      {section("Human Design", hd ? (
        <div>
          <p className="text-foreground text-[15px] font-semibold">{hd.type}</p>
          <div className="mt-2">
            {fact("Strategy", hd.strategy)}
            {fact("Authority", hd.authorityName)}
            {fact("Profile", hd.profile, hd.profileName)}
            {fact("At their best", hd.signature)}
            {fact("When off track", hd.notSelf)}
          </div>
        </div>
      ) : missing(
        unknownTime || !birthTime
          ? `Human Design needs ${first}'s birth time.`
          : `Human Design needs ${first}'s birthplace.`,
      ))}
    </div>
  );
}
