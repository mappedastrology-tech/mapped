/**
 * The sky brief and the checker for blog drafts.
 *
 *   npx tsx scripts/blog-check.ts sky 2027-02-01 2027-03-01
 *       prints every event between two Central dates, the signs that notice it
 *       most, and which part of life each one lands in for all twelve risings.
 *   npx tsx scripts/blog-check.ts check draft.json [glossary-slugs.txt]
 *       fills in a draft's computed parts (events, times, signs) and prints
 *       what is wrong with it. Exits 1 if anything must be fixed.
 *
 * A post is only as good as its sky, so no date, sign or house in one is
 * taken from memory: the draft names the event, and this looks it up.
 */
import { listOf, signLines } from "../src/lib/blog/moon";
import { readFileSync, writeFileSync } from "node:fs";
import { SIGNS } from "../src/lib/astro/skyCalendar";
import { artAlt } from "../src/lib/blog/artAlt";
import { skyEventsBetween, centralWhen, whoFeelsIt, weekStartCentral, type SkyEvent } from "../src/lib/weekAhead/sky";
import { areaFor, houseOf, placedEvents, readingOf, LIFE_AREAS } from "../src/lib/blog/bySign";
import { termSlug, STARTER_TERMS } from "../src/lib/blog/explainers";
import type { GuideSection } from "../src/lib/blog/guides";

/** Midnight Central at the start of a "YYYY-MM-DD" day. */
export function centralMidnight(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  const guess = new Date(Date.UTC(y, m - 1, d, 6));
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", hourCycle: "h23" }).format(guess));
  return new Date(guess.getTime() - h * 3600000);
}
const nextMonth = (ymd: string) => { const [y, m] = ymd.split("-").map(Number); return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`; };

export function brief(from: string, to: string): string {
  const events = skyEventsBetween(centralMidnight(from), centralMidnight(to));
  const lines = events.map((e) => { const w = centralWhen(e.at); return `${w.weekday} ${w.day}, ${w.time} | ${e.weight} | ${e.label} | ${e.signs.join(", ")} | most: ${whoFeelsIt(e).join(", ")}`; });
  const placed = placedEvents(events);
  const map = SIGNS.map((s) => `${s} rising: ${placed.map((e) => `${e.label} = ${houseOf(s, e.signs[0])} (${areaFor(s, e.signs[0])})`).join("; ")}`);
  return [...lines, "", ...map].join("\n");
}

const BANNED: [RegExp, string][] = [
  [/—|–/, "a long dash"], [/\bplain (words|language)\b/i, "the phrase 'plain words'"],
  [/\b(cosmic|energies|portal|the universe wants|vibration)\b/i, "a phrase that carries no information"],
  [/\b(it'?s|that'?s|this is) not (just )?[^.]{2,40}[,;.] (it'?s|this is|but)\b/i, "a two-beat reversal"],
  [/\bthe veil\b|\bmanifest your\b/i, "a phrase that carries no information"],
];

type Draft = Record<string, unknown> & {
  kind: string; category?: string; occurs_on?: string; week_start?: string; hero_image?: string; title: string; dek: string; answer?: string; intro?: string;
  sections?: { label?: string; at?: string; heading: string; body: string; who?: string; whoSigns?: string[] }[];
  signs?: Record<string, unknown>; explainer_sections?: GuideSection[]; faq?: { q: string; a: string }[]; related?: string[]; events?: SkyEvent[];
};

const strings = (x: unknown): string[] => typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(strings) : x && typeof x === "object" ? Object.entries(x).filter(([k]) => !["at", "hero_image", "events", "slug", "src", "from", "to"].includes(k)).flatMap(([, v]) => strings(v)) : [];
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Fills in the computed parts and lists the problems. */
export function checkDraft(d: Draft, glossary: Set<string>): { draft: Draft; fix: string[]; terms: string[] } {
  const fix: string[] = [];
  const bySign = d.category === "month" || d.kind === "week-ahead";
  if (bySign) {
    const start = d.category === "month" ? d.occurs_on! : d.week_start!;
    const from = centralMidnight(start);
    const to = d.category === "month" ? centralMidnight(nextMonth(start)) : new Date(from.getTime() + 7 * 86400000);
    if (d.kind === "week-ahead" && weekStartCentral(from).getTime() !== from.getTime()) fix.push(`${start} is not a Monday`);
    d.events = skyEventsBetween(from, to);
    for (const s of d.sections ?? []) {
      const e = d.events.find((x) => x.label === s.label || x.at === s.at);
      if (!e) { fix.push(`No such event in the sky: ${s.label ?? s.heading}`); continue; }
      s.at = e.at; s.label = e.label; s.whoSigns = whoFeelsIt(e);
    }
    const placed = placedEvents(d.events);
    for (const sign of SIGNS) {
      const r = readingOf(d.signs?.[sign]);
      if (!r) { fix.push(`${sign} has no reading`); continue; }
      const text = r.body.join(" ");
      const n = words(`${r.line ?? ""} ${text}`);
      if (n < (d.category === "month" ? 110 : 60)) fix.push(`${sign} is thin (${n} words)`);
      for (const [day] of r.days ?? []) if (!d.events.some((e) => centralWhen(e.at).date === Number(day.slice(8)))) fix.push(`${sign} names ${day}, which has no event`);
      // Each placed date the reading talks about has to name the part of life the sky puts it in.
      const areaHit = placed.filter((e) => text.toLowerCase().includes(areaKey(areaFor(sign, e.signs[0]))));
      if (d.category === "month" && areaHit.length < Math.min(2, placed.length)) {
        fix.push(`${sign}: the reading doesn't name its areas (${placed.map((e) => `${e.label} is ${areaFor(sign, e.signs[0])}`).join("; ")})`);
      }
    }
    const seen = new Map<string, string>();
    for (const sign of SIGNS) for (const s of (readingOf(d.signs?.[sign])?.body ?? []).join(" ").split(/(?<=[.!?])\s+/)) {
      if (words(s) < 9) continue;
      if (seen.has(s)) fix.push(`${sign} and ${seen.get(s)} share a sentence: "${s}"`); else seen.set(s, sign);
    }
  } else {
    const n = strings([d.answer, d.explainer_sections, d.faq, d.rituals]).reduce((a, s) => a + words(s), 0);
    if (n < 450) fix.push(`The post is thin (${n} words)`);
  }
  if (d.hero_image && artAlt(d.hero_image, "").startsWith("A painting for")) fix.push(`Nothing says what ${d.hero_image} shows. Pick a picture listed in src/lib/blog/artAlt.ts`);
  if (d.category === "moon") {
    const parts = d.explainer_sections ?? [], role = (r: string) => parts.find((s) => s.role === r);
    if (!parts[0]?.moon?.at || !parts[0].moon.sign) fix.push("The first section needs moon: {at, sign}");
    for (const r of ["when", "mean", "ritual", "signs"]) if (!role(r)) fix.push(`No section has the role "${r}"`);
    if (role("ritual") && !role("ritual")!.name) fix.push("The ritual needs its name");
    if (role("ritual") && listOf(role("ritual")!.body).length < 3) fix.push("The ritual needs its steps as a list");
    if (role("signs") && signLines(role("signs")).length !== 12) fix.push("The signs section needs all twelve signs, one line each");
  }
  if (d.category === "daily" || d.category === "moon") {
    const parts = d.explainer_sections ?? [];
    if (parts.filter((s) => s.art).length > 2) fix.push("More than two pictures besides the one at the top");
    for (const s of parts) {
      if (!s.heading.endsWith("?")) fix.push(`"${s.heading}" is not a question`);
      if (!s.nav || s.nav.length > 24) fix.push(`"${s.heading}" needs a short name for the pinned links (nav, up to 24 letters)`);
      if (!s.dates && !s.when) fix.push(`"${s.heading}" needs a date or a word beside it (when)`);
      for (const p of s.body.split(/\n\n+/)) if (!p.startsWith("- ") && words(p) > 50) fix.push(`"${s.heading}" has a paragraph of ${words(p)} words; keep it to 50`);
      for (const x of s.dates ?? []) if (!x.text && (!x.from || (x.to && x.to <= x.from))) fix.push(`"${x.name}" has dates in the wrong order`);
    }
    const pair = parts.map((s) => s.panel ?? "").join(",");
    if (/do|wait/.test(pair) && !/(^|,)do,wait(,|$)/.test(pair)) fix.push("A do section and a wait section go next to each other, in that order");
  }
  if (d.dek.length > 155) fix.push(`The description is ${d.dek.length} letters; search results cut it at 155`);
  if (d.title.length > 65) fix.push(`The title is ${d.title.length} letters; keep it to 65`);
  if (!d.answer) fix.push("There is no short answer"); else if (words(d.answer) > 62) fix.push(`The short answer is ${words(d.answer)} words; keep it to 60`);
  if ((d.faq ?? []).length < 3) fix.push("Fewer than three common questions");
  for (const s of strings(d)) for (const [re, why] of BANNED) if (re.test(s)) fix.push(`Uses ${why}: "${s.slice(0, 90)}"`);
  const terms = (d.related ?? []).filter((t) => !glossary.has(termSlug(t)));
  return { draft: d, fix, terms };
}
/** The word of an area to look for in the text: "career and reputation" → "career". */
const KEYS: Record<string, string> = { "yourself and how you come across": "your sign", "conversation, learning and people nearby": "conversation", "shared money and trust": "shared money", "money and belongings": "money", "romance, fun and creative work": "romance", "friends and long-term hopes": "friends", "rest and private life": "rest", "daily work and routines": "daily work", "travel, study and belief": "travel", "home and family": "home", partnership: "partnership", "career and reputation": "career" };
const areaKey = (a: string) => KEYS[a] ?? a;
export { LIFE_AREAS };

if (process.argv[1]?.endsWith("blog-check.ts")) {
  const [, , cmd, a, b] = process.argv;
  if (cmd === "sky" && a && b) console.log(brief(a, b));
  else if (cmd === "check" && a) {
    const have = new Set(b ? readFileSync(b, "utf8").split(/\s+/).filter(Boolean) : STARTER_TERMS.map((t) => termSlug(t.term)));
    const { draft, fix, terms } = checkDraft(JSON.parse(readFileSync(a, "utf8")), have);
    writeFileSync(a, JSON.stringify(draft, null, 1));
    console.log(terms.length ? `Glossary words this post names that have no page yet: ${terms.join(", ")}` : "Every glossary word it names has a page.");
    console.log(fix.length ? `Fix these:\n- ${fix.join("\n- ")}` : "Nothing to fix.");
    if (fix.length) process.exitCode = 1;
  } else { console.log("Use: sky <from> <to> | check <draft.json> [glossary-slugs.txt]"); process.exitCode = 1; }
}
