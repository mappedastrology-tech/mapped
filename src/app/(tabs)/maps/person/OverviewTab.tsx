"use client";

/**
 * The first tab: one line on who they are, then their three signs, their
 * numbers and their Human Design. Every line opens. The other tabs don't
 * repeat any of it. Name numbers need a full birth name, and people here are
 * usually saved under a first name, so numerology uses the birth date only.
 */
import { useMemo, type ReactNode } from "react";
import { computeNumerology } from "@/lib/numerology";
import { masterLabel } from "@/lib/numerologyMeanings";
import { computeHumanDesign } from "@/lib/humanDesign";
import { SIGN_FULL } from "@/lib/knowledge";
import { birthdayText, designText, inOneLine, numberText } from "@/lib/astro/person/overview";
import { SELF, type SignKey } from "@/lib/astro/person/signs";
import { withName } from "@/lib/astro/person/chartLinks";
import { SIGN_STARS } from "../ConnectionsTree";
import { OneArt } from "./art";
import { JumpRow, Lead, Panel, Row, Sub } from "./ui";
import type { Person } from "./types";

export function overviewTop(p: Person) {
  return { art: <OneArt sign={p.sun} />, rel: p.relationship, title: p.name, line: p.sunLabel ? `${p.first} was born on a day when the Sun changed signs, so the birth time decides between ${p.sunLabel.replace(" or ", " and ")}.` : inOneLine(p.first, p.sun, p.moon) };
}

export default function OverviewTab({ p, onEdit }: { p: Person; onEdit: () => void }) {
  const n = p.first;
  const numbers = useMemo(() => (p.birthDate ? computeNumerology(p.name || "x", p.birthDate) : null), [p.name, p.birthDate]);
  const design = useMemo(() => {
    if (p.noTime || !p.birthTime || !p.birthDate || p.latitude == null || p.longitude == null) return null;
    try {
      const d = computeHumanDesign({ birthDate: p.birthDate, birthTime: p.birthTime.slice(0, 5), latitude: p.latitude, longitude: p.longitude, timezone: p.timezone });
      const text = d && designText(d, n);
      return d && text ? { type: d.type, ...text } : null;
    } catch { return null; }
  }, [p.birthDate, p.birthTime, p.noTime, p.latitude, p.longitude, p.timezone, n]);
  const path = numbers && numberText(numbers.lifePath.value, n);
  const day = numbers && birthdayText(numbers.birthday.value, n);
  const star = p.sun ? SIGN_STARS[p.sun] : undefined;

  const add = (what: string, why: ReactNode) => (<><p>{why}</p><button type="button" className="pp-btn" onClick={onEdit}>{what}</button></>);
  const sign = (k: "Sun" | "Moon" | "Rising", s: string) => <p>{withName(SELF[k][s as SignKey], n)}</p>;
  return (
    <>
      <JumpRow items={[{ id: "pp-signs", label: "Signs" }, { id: "pp-number", label: "Life Path" }, { id: "pp-design", label: "Human Design" }]} />
      <Panel id="pp-signs" tone="s2" title={`${n} at a glance`}>
        <div className="pp-rows">
          <Row name={`Who ${n} is`} small="Sun" right={p.sun ? SIGN_FULL[p.sun] : p.sunLabel || "Not known"}>{p.sun ? sign("Sun", p.sun) : p.sunLabel ? add("Add the birth time", `The Sun changed signs on the day ${n} was born, so the birth time decides which one it is.`) : add("Add a birth date", `The Sun sign comes from ${n}'s birth date.`)}</Row>
          <Row name={`How ${n} feels`} small="Moon" right={p.moonLabel || "Not known"}>
            {p.moon ? sign("Moon", p.moon) : add("Add the birth time", `The Moon changed signs on the day ${n} was born, so the birth time decides which one it is.`)}
          </Row>
          <Row name={`How ${n} comes across`} small="Rising" right={p.rising ? SIGN_FULL[p.rising] : "Needs a time"}>
            {p.rising ? sign("Rising", p.rising) : add("Add the birth time", `The Rising sign changes about every two hours, so it needs ${n}'s birth time.`)}
          </Row>
          {star && <Row name={`${n}'s star`} small="On your map" right={star.star}><p>{star.line}</p></Row>}
        </div>
      </Panel>
      <Panel id="pp-number" tone="s1" title={numbers ? `Life Path ${masterLabel(numbers.lifePath.value)}` : "Life Path"} intro={`This number comes from ${n}'s birth date.`}>
        {path && numbers ? (
          <>
            <Lead>{path.learn}</Lead>
            <Sub>More about this</Sub>
            <div className="pp-rows">
              <Row name={`What ${n} is good at`}><p>{path.good}</p></Row>
              <Row name="What can be hard"><p>{path.hard}</p></Row>
              {day && <Row name="Birthday number" right={numbers.birthday.value}><p>{day}</p></Row>}
            </div>
          </>
        ) : add("Add a birth date", `Numerology needs ${n}'s birth date.`)}
      </Panel>
      <Panel id="pp-design" tone="s3" title="Human Design">
        {design ? (
          <>
            <p className="pp-intro">{`${n} is a ${design.type}.`}</p>
            <Lead>{`${n} ${design.works}.`}</Lead>
            <Sub>{`How ${n} works best`}</Sub>
            <div className="pp-rows">
              <Row name="Deciding" right={design.deciding.short}><p>{design.deciding.text}</p></Row>
              <Row name="Learning" right={design.learning.short}><p>{design.learning.text}</p></Row>
              <Row name="Good days" right={design.good.short}><p>{design.good.text}</p></Row>
              <Row name="Hard days" right={design.hard.short}><p>{design.hard.text}</p></Row>
            </div>
          </>
        ) : p.noTime ? add("Add the birth time", `Human Design needs ${n}'s birth time.`) : add("Add the birthplace", `Human Design needs ${n}'s birthplace.`)}
      </Panel>
    </>
  );
}
