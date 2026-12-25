/**
 * Dolly's knowledge search — one ranked index over everything Mapped knows.
 *
 * Before (Jul–Dec 2026) Dolly's only reference was the 562 distilled book
 * passages in the kb_passages table, searched with an OR full-text query that
 * matched any word. Two things went wrong:
 *   1. The books cover astrology, Vedic astrology, crystals, herbs, meditation
 *      and magic history — nothing on tarot, numerology, Human Design,
 *      palmistry or modern witchcraft — so a question on those pulled
 *      unrelated passages ("what does the Tower card mean" returned Zen).
 *   2. The app's own content never reached her at all: the 78 tarot meanings,
 *      the numerology and Human Design meanings, the glossary, the ritual
 *      library and correspondences, the Learn courses and the Library.
 *
 * Now one in-process index covers all of it, ranked with BM25 (title and
 * keywords weighted above body text), a bonus when a document's name appears
 * in the question ("the tower", "life path 7", "saturn return"), a nudge
 * toward the subject the question is about, and a relevance floor so weak
 * matches are left out instead of padding the prompt. It runs in memory: no
 * database round trip, no migration, and it works offline in tests.
 *
 * Everything here is written as Mapped's own knowledge; source books are not
 * named, and Dolly is told not to cite them.
 */
import bookPassages from "./bookPassages.json";
import { PRACTICE_NOTES } from "./practiceKnowledge";
import researchNotes from "./researchNotes.json";
import { ALL_REFERENCE } from "@/lib/learn/reference";
import { ALL_COURSES } from "@/lib/learn/registry";
import type { LessonBlock } from "@/lib/learn/types";
import { ALL_CARDS } from "@/lib/tarot";
import { tarotMeanings } from "@/lib/tarotMeanings";
import { GLOSSARY } from "@/lib/glossary";
import * as NUM from "@/lib/numerologyMeanings";
import { CONCEPT_INFO } from "@/lib/numerologyConcepts";
import {
  GATE_CONTENT, CHANNEL_CONTENT, CENTER_CONTENT, LINE_CONTENT, TYPE_CONTENT,
  AUTHORITY_CONTENT, PROFILE_CONTENT, VARIABLE_CONTENT, HD_CONCEPTS,
} from "@/lib/humanDesign/content";
import { CIRCUITS, CIRCUIT_GROUPS, circuitOf } from "@/lib/humanDesign/circuits";
import { ALL_CROSSES } from "@/lib/humanDesign/crossNames";
import { CENTER_NAMES, TYPE_INFO, type CenterId } from "@/lib/humanDesign/data";
import { VARIABLE_TABLE } from "@/lib/humanDesign/variableTypes";
import {
  MOON_PHASES, DAYS_OF_WEEK, ELEMENTS, CHAKRAS, CANDLE_COLORS, INTENT_MAPPINGS, RITUAL_TEMPLATES,
} from "@/lib/ritualCorrespondences";
import { RITUAL_CATALOG } from "@/lib/ritualCatalog";
import { ANIMAL_GUIDE, ELEMENT_GUIDE } from "@/lib/chineseZodiacGuide";
import chineseZodiacNotes from "./chineseZodiacNotes.json";
import { getCategoryDefinitions } from "@/lib/almanacCategories";

export interface KnowledgeDoc {
  id: string;
  /** Subject: astrology, tarot, numerology, human-design, palmistry, witchcraft, rituals, crystals, … */
  domain: string;
  title: string;
  text: string;
  /** Extra search words: aliases, tags, entities. */
  keywords: string[];
}

// ── Building the documents ─────────────────────────────────────────────────

const clip = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, "") + "…");
const join = (...parts: (string | undefined | null | false)[]) => parts.filter(Boolean).join(" ");

/** Learn lessons are long: split them into heading-sized pieces. */
function lessonChunks(blocks: LessonBlock[]): { heading: string | null; text: string }[] {
  const chunks: { heading: string | null; text: string }[] = [];
  let heading: string | null = null;
  let buf: string[] = [];
  const flush = () => {
    const text = buf.join(" ").replace(/\s+/g, " ").trim();
    if (text) chunks.push({ heading, text });
    buf = [];
  };
  for (const b of blocks) {
    switch (b.kind) {
      case "heading": flush(); heading = b.text; break;
      case "text": buf.push(b.text); break;
      case "callout": buf.push(join(b.title ? `${b.title}:` : "", b.text)); break;
      case "list": case "keyfacts": buf.push(b.items.join("; ") + "."); break;
      case "table": buf.push(b.rows.map((r) => r.join(" — ")).join("; ") + "."); break;
      case "explore": buf.push(b.items.map((i) => `${i.name}: ${i.blurb}`).join(" ")); break;
      case "annotated": buf.push(b.pins.map((p) => `${p.title}: ${p.body}`).join(" ")); break;
      case "case": buf.push(b.teaches.join(" ")); break;
      case "name": buf.push(b.views.map((v) => `${b.name}, ${v.label} (${v.letters === "all" ? "all letters" : v.letters}): ${v.title}. ${v.text}`).join(" ")); break;
      case "match": buf.push(b.pairs.map((p) => `${p.cue}: ${p.match}`).join("; ") + "."); break;
      case "sort": buf.push(b.groups.map((g) => `${g.name}: ${g.items.join(", ")}`).join("; ") + "."); break;
      default: break;
    }
    if (buf.join(" ").length > 900) flush();
  }
  flush();
  return chunks;
}

/** "It belongs to the Knowing circuit, in the Individual family." */
function channelFamily(key: string): string {
  const [a, b] = key.split("-").map(Number);
  const c = circuitOf(a, b);
  return c.group === "Integration" ? `It is one of the four Integration channels, which are about ${CIRCUIT_GROUPS.Integration.about}.`
    : `It belongs to the ${c.name} circuit in the ${c.group} group, which is about ${CIRCUIT_GROUPS[c.group].about}.`;
}

const LEARN_DOMAIN: Record<string, string> = { "essential-oils": "essential-oils", almanac: "almanac" };

function buildDocs(): KnowledgeDoc[] {
  const docs: KnowledgeDoc[] = [];
  const add = (d: KnowledgeDoc) => { if (d.text.trim()) docs.push({ ...d, text: d.text.replace(/\s+/g, " ").trim() }); };

  // Practice notes: witchcraft, palmistry, how-to for tarot/numerology/HD/astrology.
  for (const n of PRACTICE_NOTES) add({ id: n.id, domain: n.domain, title: n.title, text: n.text, keywords: n.keywords });

  // Researched notes (Dec 2026): palmistry, tarot practice and Golden Dawn
  // correspondences, numerology methods, the Chinese zodiac, Human Design,
  // witchcraft history and practice, astrology cycles. Each fact was confirmed
  // by at least three independent sources and checked again by a second and,
  // where corrected, a third reviewer; sources are in docs/dolly-knowledge-sources.md.
  for (const n of researchNotes as { id: string; domain: string; title: string; text: string; keywords: string[] }[]) {
    add({ id: n.id, domain: n.domain, title: n.title, text: n.text, keywords: n.keywords });
  }

  // The distilled book passages.
  (bookPassages as { domain: string; topic: string | null; title: string; body: string; keywords: string[]; entities: string[] }[])
    .forEach((p, i) => add({
      id: `book-${i}`,
      domain: p.domain === "magic" || p.domain === "manifestation" ? "witchcraft" : p.domain,
      title: p.title,
      text: p.body,
      keywords: [...(p.keywords ?? []), ...(p.entities ?? []), p.topic ?? ""],
    }));

  // Tarot: one document per card, from the app's single source of meanings.
  const cardNames = new Set<string>();
  for (const c of ALL_CARDS) {
    const m = tarotMeanings[c.id];
    cardNames.add(c.name.toLowerCase());
    add({
      id: `tarot-${c.id}`,
      domain: "tarot",
      title: `${c.name} (tarot card)`,
      text: m
        ? join(`Upright: ${m.upright}`, `Reversed: ${m.reversed}`, `Love: ${m.love}`, `Work: ${m.career}`, `Advice: ${m.advice}`,
          [c.element && `Element ${c.element}`, c.planet && `planet ${c.planet}`, c.zodiac && `sign ${c.zodiac}`].filter(Boolean).join(", "))
        : join(`Upright: ${c.uprightMeaning}`, `Reversed: ${c.reversedMeaning}`),
      keywords: [c.name, ...c.uprightKeywords, ...c.reversedKeywords, c.suit, c.arcana === "major" ? "major arcana" : "minor arcana", "card", "tarot"],
    });
  }

  // The Library (reference encyclopedia) — tarot cards are covered above.
  for (const e of ALL_REFERENCE) {
    if (e.domain === "tarot" && cardNames.has(e.name.toLowerCase())) continue;
    add({
      id: `ref-${e.id}`,
      domain: e.domain,
      title: e.name,
      text: join(e.summary, e.fields.map((f) => `${f.label}: ${f.value}`).join(". ") + ".", e.safety ? `Safety: ${e.safety}` : ""),
      keywords: [...(e.aka ?? []), ...(e.tags ?? []), e.category ?? ""],
    });
  }

  // Glossary.
  for (const g of GLOSSARY) add({ id: `gloss-${g.term}`, domain: "astrology", title: g.term, text: g.full || g.short, keywords: [g.category] });

  // Numerology meanings.
  for (const [k, a] of Object.entries(NUM.CORE_ARCHETYPES)) {
    add({ id: `num-arch-${k}`, domain: "numerology", title: `The number ${a.number}: ${a.title}`,
      text: join(a.essence, `Strengths: ${a.strengths}`, `Shadow: ${a.shadow}`), keywords: [String(a.number), a.keyword, "number"] });
  }
  const positions: [string, Record<number, string>, string[]][] = [
    ["Life Path", NUM.LIFE_PATH, ["life path"]],
    ["Expression (Destiny) number", NUM.EXPRESSION, ["expression", "destiny"]],
    ["Soul Urge (Heart's Desire) number", NUM.SOUL_URGE, ["soul urge", "heart's desire"]],
    ["Personality number", NUM.PERSONALITY, ["personality"]],
    ["Birthday number", NUM.BIRTHDAY, ["birthday"]],
    ["Maturity number", NUM.MATURITY, ["maturity"]],
    ["Personal Year", NUM.PERSONAL_YEAR, ["personal year"]],
    ["Pinnacle", NUM.PINNACLE, ["pinnacle"]],
    ["Challenge number", NUM.CHALLENGE, ["challenge"]],
    ["Karmic Lesson", NUM.KARMIC_LESSON, ["karmic lesson", "missing number"]],
    ["Hidden Passion", NUM.HIDDEN_PASSION, ["hidden passion"]],
    ["Balance number", NUM.BALANCE, ["balance"]],
    ["Subconscious Self", NUM.SUBCONSCIOUS_SELF, ["subconscious self"]],
    ["Bridge number", NUM.BRIDGE, ["bridge"]],
  ];
  for (const [label, map, kws] of positions) {
    for (const [n, text] of Object.entries(map)) {
      add({ id: `num-${label}-${n}`, domain: "numerology", title: `${label} ${n}`, text, keywords: [...kws, n, "numerology"] });
    }
  }
  for (const [n, d] of Object.entries(NUM.KARMIC_DEBT)) {
    add({ id: `num-debt-${n}`, domain: "numerology", title: `Karmic debt ${n}: ${d.title}`, text: d.text, keywords: ["karmic debt", n] });
  }
  for (const [k, text] of Object.entries(CONCEPT_INFO)) add({ id: `num-concept-${k}`, domain: "numerology", title: `Numerology: ${k.replace(/([A-Z])/g, " $1").toLowerCase()}`, text, keywords: ["numerology"] });
  for (const [k, text] of Object.entries(NUM.SYSTEM_NOTES)) add({ id: `num-system-${k}`, domain: "numerology", title: `Numerology: ${k.replace(/([A-Z])/g, " $1").toLowerCase()}`, text, keywords: ["numerology"] });

  // Human Design.
  for (const t of Object.values(TYPE_CONTENT)) {
    add({ id: `hd-type-${t.type}`, domain: "human-design", title: `${t.type} (Human Design type)`,
      text: join(t.description, `Strategy: ${t.strategyDetail}`, `Signature: ${t.signatureDetail}`, `Not-self: ${t.notSelfDetail}`, `In practice: ${t.application}`, `Aura: ${TYPE_INFO[t.type as keyof typeof TYPE_INFO].aura.toLowerCase()}.`),
      keywords: [t.type, "type", "human design"] });
  }
  for (const a of Object.values(AUTHORITY_CONTENT)) add({ id: `hd-auth-${a.id}`, domain: "human-design", title: `${a.name} (Human Design authority)`, text: join(a.description, `How to decide: ${a.howToDecide}`), keywords: [a.name, "authority", "decision"] });
  for (const p of Object.values(PROFILE_CONTENT)) add({ id: `hd-profile-${p.key}`, domain: "human-design", title: `Profile ${p.key} ${p.name}`, text: join(p.description, p.application), keywords: [p.key, p.name, "profile"] });
  for (const c of Object.values(CENTER_CONTENT)) add({ id: `hd-center-${c.id}`, domain: "human-design", title: `${c.name} center`, text: join(c.role, `Defined: ${c.defined}`, `Living it well when defined: ${c.whenDefinedApp}`, `Open: ${c.open}`, `Living it well when open: ${c.whenOpenApp}`, `Question to ask yourself when open: ${c.openQuestion}`), keywords: [c.name, "center", ...["open", "undefined", "defined"].flatMap((k) => [k, `${k} ${CENTER_NAMES[c.id as CenterId].split(" / ")[0]}`]), ...c.name.split(" / ").map((n) => `${n} center`)] });
  for (const ch of Object.values(CHANNEL_CONTENT)) add({ id: `hd-channel-${ch.key}`, domain: "human-design", title: `Channel ${ch.key}: ${ch.name}`, text: join(ch.description, channelFamily(ch.key)), keywords: [ch.key, "channel"] });
  for (const g of Object.values(GATE_CONTENT)) add({ id: `hd-gate-${g.number}`, domain: "human-design", title: g.name, text: join(`Keynote: ${g.keynote}.`, g.description), keywords: [`gate ${g.number}`, String(g.number), "gate"] });
  for (const g of Object.values(GATE_CONTENT)) add({ id: `hd-gate-lines-${g.number}`, domain: "human-design", title: `Gate ${g.number}, line by line`, text: Object.entries(g.lines).map(([l, t]) => `Line ${l}: ${t}`).join(" "), keywords: [`gate ${g.number}`, ...Object.keys(g.lines).flatMap((l) => [`gate ${g.number} line ${l}`, `${g.number}.${l}`])] });
  for (const l of Object.values(LINE_CONTENT)) add({ id: `hd-line-${l.line}`, domain: "human-design", title: `Line ${l.line}: ${l.name}`, text: l.description, keywords: ["line", String(l.line), "profile"] });
  for (const v of Object.values(VARIABLE_CONTENT)) add({ id: `hd-var-${v.key}`, domain: "human-design", title: `${v.name} (Human Design variable)`, text: join(v.description, `Left: ${v.leftMeaning}`, `Right: ${v.rightMeaning}`), keywords: [v.key, "variable", "arrows"] });
  for (const [key, options] of Object.entries(VARIABLE_TABLE)) {
    const name = VARIABLE_CONTENT[key].name;
    add({ id: `hd-var-options-${key}`, domain: "human-design", title: `The six kinds of ${name} (Human Design variable)`,
      text: Object.values(options).map((o) => `${o.name} (left arrow ${o.left}, right arrow ${o.right}): ${o.description}`).join(" "),
      keywords: [key, `${name.split(" /")[0].toLowerCase()} type`, "variable", "arrows", ...Object.values(options).map((o) => o.name)] });
  }
  add({ id: "hd-open-questions", domain: "human-design", title: "The not-self question for each open center",
    text: `Each open center comes with a question that shows when other people's energy is steering you. ${Object.values(CENTER_CONTENT).map((c) => `${c.name.split(" /")[0]}: ${c.openQuestion}`).join(" ")} They are for noticing, not for judging yourself.`,
    keywords: ["not-self question", "not-self questions", "open center questions", "open centers", "undefined centers", "conditioning"] });
  for (const c of CIRCUITS) add({ id: `hd-circuit-${c.name}`, domain: "human-design", title: `The ${c.name} circuit and its channels`,
    text: join(`The ${c.name} circuit is about ${c.about}.`, `Its channels are ${c.channels.map(([a, b]) => `${a}-${b} (${CHANNEL_CONTENT[`${a}-${b}`].name.replace(/^The Channel of /, "")})`).join(", ")}.`,
      c.group === "Integration" ? "Some teachers count these four channels with the Individual group and others keep them apart." : `It belongs to the ${c.group} group, whose keynote is ${CIRCUIT_GROUPS[c.group].keynote}.`),
    keywords: ["circuit", "circuitry", "channels", c.group, `${c.name.toLowerCase()} circuit`] });
  add({ id: "hd-circuit-list", domain: "human-design", title: "Which channels belong to which circuit",
    text: CIRCUITS.map((c) => `${c.group}${c.group === "Integration" ? "" : `, ${c.name}`}: ${c.channels.map((ch) => ch.join("-")).join(", ")}.`).join(" "),
    keywords: ["circuit list", "channels in circuit", "individual circuit", "collective circuit", "tribal circuit"] });
  for (const c of ALL_CROSSES) add({ id: `hd-cross-${c.angle}-${c.name}`, domain: "human-design", title: `${c.angle} ${c.name}`,
    text: join(`Someone has this cross when their conscious Sun is in gate ${c.sunGates.join(", ").replace(/, (\d+)$/, " or $1")} and their profile belongs to the ${c.angle} group.`,
      `Its theme is read from those gates: ${c.sunGates.map((g) => `${g} is ${GATE_CONTENT[g].keynote.toLowerCase().replace(/\.$/, "")}`).join("; ")}.`),
    keywords: [c.name.toLowerCase()] });
  for (const [k, text] of Object.entries(HD_CONCEPTS)) add({ id: `hd-concept-${k}`, domain: "human-design", title: `Human Design: ${k.replace(/([A-Z])/g, " $1").toLowerCase()}`, text, keywords: ["human design", k, ...(k === "personalityDesign" ? ["conscious and unconscious", "conscious side", "unconscious side"] : [])] });

  // Ritual correspondences.
  for (const m of MOON_PHASES) add({ id: `corr-moon-${m.phase}`, domain: "rituals", title: `${m.phase} (ritual timing)`,
    text: join(`Energy: ${m.energy}.`, `Best for: ${m.bestFor.join(", ")}.`, `Avoid: ${m.avoid.join(", ")}.`, `Mood: ${m.mood}.`, `Ritual types: ${m.ritualTypes.join(", ")}.`),
    keywords: [m.phase, "moon phase", "moon", "ritual"] });
  for (const d of DAYS_OF_WEEK) add({ id: `corr-day-${d.day}`, domain: "rituals", title: `${d.day} correspondences (${d.planet})`,
    text: join(`Ruled by ${d.planet}.`, `Colors: ${d.colors.join(", ")}.`, `Metal: ${d.metal}.`, `Stones: ${d.stones.join(", ")}.`, `Herbs: ${d.herbs.join(", ")}.`, `Oils: ${d.oils.join(", ")}.`, `Best for: ${d.bestFor.join(", ")}.`, `Avoid: ${d.avoid.join(", ")}.`),
    keywords: [d.day, d.planet, "day of the week", "correspondences"] });
  for (const e of ELEMENTS) add({ id: `corr-el-${e.element}`, domain: "rituals", title: `${e.element} element correspondences`,
    text: join(`Direction ${e.direction}, season ${e.season}, time ${e.timeOfDay}.`, `Signs: ${e.signs.join(", ")}.`, `Colors: ${e.colors.join(", ")}.`, `Stones: ${e.stones.join(", ")}.`, `Herbs: ${e.herbs.join(", ")}.`, `Oils: ${e.oils.join(", ")}.`, `Tools: ${e.tools.join(", ")}.`, `Tarot suit: ${e.tarotSuit}.`, `Intentions: ${e.intentions.join(", ")}.`),
    keywords: [e.element, "element", "correspondences"] });
  for (const c of CHAKRAS) add({ id: `corr-chakra-${c.number}`, domain: "chakras", title: `${c.name} chakra (${c.sanskrit})`,
    text: join(`Location: ${c.location}. Color: ${c.color}. Element: ${c.element}. Planet: ${c.planet}. Mantra: ${c.mantra}.`, `Stones: ${c.stones.join(", ")}.`, `Oils: ${c.oils.join(", ")}.`, `Herbs: ${c.herbs.join(", ")}.`, `Intentions: ${c.intentions.join(", ")}.`, `Signs of imbalance (in tradition): ${c.imbalanceSigns}`),
    keywords: [c.name, c.sanskrit, "chakra"] });
  add({ id: "corr-candles", domain: "witchcraft", title: "Candle color correspondences", text: CANDLE_COLORS.map((c) => `${c.color} (${c.planet}; ${c.element}): ${c.intentions.join(", ")}`).join(". ") + ".", keywords: ["candle colors", "candle", "color"] });
  for (const i of INTENT_MAPPINGS) add({ id: `corr-intent-${i.category}`, domain: "rituals", title: `Rituals to ${i.label.toLowerCase()}`,
    text: join(`${i.function}.`, `Planets: ${i.planets.join(", ")}.`, `Chakras: ${i.chakras.join(", ")}.`, `Suits rituals like: ${i.defaultTemplates.join(", ")}.`),
    keywords: [...i.keywords, i.label, "intention"] });
  for (const t of RITUAL_TEMPLATES) add({ id: `corr-tpl-${t.id}`, domain: "rituals", title: t.name,
    text: join(t.description, t.requiredTools.length ? `Tools: ${t.requiredTools.join(", ")}.` : "No tools needed.", `${t.minMinutes} to ${t.maxMinutes} minutes.`, `Best moon phases: ${t.bestMoonPhases.join(", ")}.`),
    keywords: ["ritual", "template"] });

  // The ritual library itself.
  for (const r of RITUAL_CATALOG) {
    add({
      id: `ritual-${r.id}`,
      domain: "rituals",
      title: `${r.title} (Mapped ritual)`,
      text: join(r.description, r.toolsNeeded?.length ? `Tools: ${r.toolsNeeded.join(", ")}.` : "",
        r.bestTiming ? `Timing: ${r.bestTiming}.` : "", `Duration: ${r.duration}.`,
        `Steps: ${clip(r.steps.join(" "), 420)}`, r.affirmation ? `Affirmation: ${r.affirmation}` : ""),
      keywords: [r.category, r.element, r.mood, ...(r.bestPhases ?? []), r.signSpecific ?? "", r.eventType ?? "", "ritual"],
    });
  }

  // Learn courses, in heading-sized pieces.
  for (const course of ALL_COURSES) {
    for (const mod of course.modules ?? []) {
      for (const lesson of mod.lessons) {
        lessonChunks(lesson.blocks).forEach((ch, i) => add({
          id: `learn-${course.id}-${lesson.id}-${i}`,
          domain: LEARN_DOMAIN[course.domain] ?? course.domain,
          title: ch.heading ? `${lesson.title}: ${ch.heading}` : lesson.title,
          text: ch.text,
          keywords: [course.title, mod.title],
        }));
      }
    }
  }

  // Chinese zodiac.
  // The profile pop-up's own guide, so Dolly and the pop-up say the same thing.
  for (const [animal, g] of Object.entries(ANIMAL_GUIDE)) add({ id: `cz-${animal}`, domain: "chinese-zodiac", title: `${animal} (Chinese zodiac)`,
    text: [g.summary, g.strengths, g.watchOuts, g.yearTheme].join(" "), keywords: [animal, `year of the ${animal.toLowerCase()}`, "personality"] });
  for (const [el, text] of Object.entries(ELEMENT_GUIDE)) add({ id: `cz-el-${el}`, domain: "chinese-zodiac", title: `${el} element (Chinese zodiac)`, text, keywords: [el, "element"] });
  // Researched Chinese zodiac notes (Dec 16, 2026): the twelve animals and
  // their element versions, Tai Sui and the 2026 and 2027 years, the branch
  // relationships, Lunar New Year customs, correspondences, other traditions
  // and the honest answer on science. Three-source research, a second
  // independent check, and a third on every note the second check changed;
  // sources in docs/chinese-zodiac-sources.md.
  for (const n of chineseZodiacNotes as { id: string; domain: string; title: string; text: string; keywords: string[] }[]) {
    add({ id: n.id, domain: n.domain, title: n.title, text: n.text, keywords: n.keywords });
  }

  // Almanac categories.
  try {
    for (const c of getCategoryDefinitions()) add({ id: `alm-${c.id}`, domain: "almanac", title: `${c.name} (Almanac category)`, text: join(c.description, `Read from ${c.planet}.`, c.moonSigns.favorable.length ? `Moon signs tradition favors: ${c.moonSigns.favorable.join(", ")}.` : ""), keywords: [c.name, c.domain, "almanac", "best day"] });
  } catch { /* almanac definitions are optional for search */ }

  return docs;
}

// ── Text processing ─────────────────────────────────────────────────────────

const STOP = new Set(("a an and are as at be been being but by can could did do does doing for from get got had has have how i i'm im if in into is it its it's just me my mine of on or our should so some than that the their them then there these they this those to too up us very was we were what whats what's when where which who why will with would you your yours about also any anything tell explain mean means meaning meant know want need like really thing things kind sort way ways work works use using used one ones much many more most dolly please hello hi hey hiya thanks thank thx ok okay lol haha yes yeah yep no nope sure cool great awesome morning evening")
  .split(" "));

const ORDINALS: Record<string, string> = {
  first: "1st", second: "2nd", third: "3rd", fourth: "4th", fifth: "5th", sixth: "6th",
  seventh: "7th", eighth: "8th", ninth: "9th", tenth: "10th", eleventh: "11th", twelfth: "12th",
};

const SYNONYMS: Record<string, string> = {
  ascendant: "rising", asc: "rising", mc: "midheaven", rx: "retrograde", retro: "retrograde",
  spells: "spell", witches: "witch", witchy: "witch", wiccan: "wicca", magick: "magic",
  smudging: "smudge", tarrot: "tarot", taro: "tarot", numbers: "number", lifepath: "life",
  palms: "palm", reading: "read", readings: "read",
  compatible: "compatibility", compatable: "compatibility",
  anxiety: "calm", anxious: "calm", stress: "calm", stressed: "calm", calming: "calm",
  sleep: "sleep", insomnia: "sleep",
};

/** A light stemmer: enough to match plurals and simple verb forms. */
function stem(w: string): string {
  if (w.length <= 3 || /\d/.test(w)) return w;
  if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
  if (w.endsWith("sses")) return w.slice(0, -2);
  if (w.endsWith("ss") || w.endsWith("us") || w.endsWith("is")) return w;
  if (w.endsWith("es") && /(ch|sh|x|z)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s")) return w.slice(0, -1);
  if (w.endsWith("ing") && w.length > 5) return w.slice(0, -3);
  if (w.endsWith("ed") && w.length > 4) return w.slice(0, -2);
  return w;
}

export function tokenize(s: string): string[] {
  const out: string[] = [];
  for (let w of s.toLowerCase().replace(/[’']/g, "").split(/[^a-z0-9]+/)) {
    if (!w || STOP.has(w)) continue;
    w = ORDINALS[w] ?? w;
    w = SYNONYMS[w] ?? w;
    out.push(stem(w));
  }
  return out;
}

const norm = (s: string) => tokenize(s).join(" ");

// ── The index ───────────────────────────────────────────────────────────────

interface Indexed {
  doc: KnowledgeDoc;
  /** Field-weighted term frequencies. */
  tf: Map<string, number>;
  len: number;
  /** Normalized title (and title parts) for phrase bonuses. */
  names: string[];
}

interface Index {
  items: Indexed[];
  df: Map<string, number>;
  avgLen: number;
}

let INDEX: Index | null = null;

const TITLE_W = 3;
const KEYWORD_W = 2;

function buildIndex(): Index {
  const items: Indexed[] = [];
  const df = new Map<string, number>();
  let total = 0;
  for (const doc of buildDocs()) {
    const tf = new Map<string, number>();
    const bump = (t: string, w: number) => tf.set(t, (tf.get(t) ?? 0) + w);
    const body = tokenize(doc.text);
    body.forEach((t) => bump(t, 1));
    tokenize(doc.title).forEach((t) => bump(t, TITLE_W));
    doc.keywords.forEach((k) => tokenize(k).forEach((t) => bump(t, KEYWORD_W)));
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    const len = body.length + 10;
    total += len;
    const title = doc.title.replace(/\((?:tarot card|mapped ritual|human design [a-z]+|chinese zodiac|almanac category|ritual timing)\)/i, "");
    const names = [norm(title), ...title.split(/[:—–]/).map(norm), ...doc.keywords.filter((k) => k.includes(" ")).map(norm)]
      .filter((n) => n.length >= 4 && n.includes(" ") || /^[a-z]{5,}$/.test(n));
    items.push({ doc, tf, len, names: [...new Set(names)] });
  }
  return { items, df, avgLen: total / Math.max(1, items.length) };
}

function getIndex(): Index {
  if (!INDEX) INDEX = buildIndex();
  return INDEX;
}

/** Words that tell us which subject a question is about. */
const DOMAIN_HINTS: [RegExp, string[]][] = [
  [/\b(tarot|card|cards|arcana|spread|deck|reversed|oracle)\b/, ["tarot"]],
  [/\b(numerolog\w*|life path|expression number|soul urge|personal year|master number|karmic debt|angel number)\b/, ["numerology"]],
  [/\b(human design|bodygraph|generator|projector|manifestor|reflector|authority|incarnation cross|gate \d+|channel \d|not-self|circuit\w*|deconditioning|split definition|conscious and unconscious)/, ["human-design"]],
  [/\b(palm\w*|heart line|head line|life line|fate line|mount of|thumb)\b/, ["palmistry"]],
  [/\b(spell\w*|witch\w*|wicca\w*|hex\w*|curse\w*|sigil\w*|sabbat\w*|samhain|beltane|yule|altar|coven|grimoire|book of shadows|candle magic|jar spell|honey jar|cast a circle|magick|banish\w*)\b/, ["witchcraft", "rituals"]],
  [/\b(ritual\w*|ceremony|intention setting|cord cutting|moon water|correspondence\w*)\b/, ["rituals", "witchcraft"]],
  [/\b(crystal\w*|stone|stones|quartz|amethyst|tourmaline|selenite|gem\w*)\b/, ["crystals"]],
  [/\b(herb\w*|plant\w*|tea|tincture)\b/, ["herbalism"]],
  [/\b(essential oil\w*|aromatherap\w*|diffuser)\b/, ["essential-oils"]],
  [/\b(chakra\w*)\b/, ["chakras"]],
  [/\b(rune\w*|futhark)\b/, ["runes"]],
  [/\b(dream\w*|nightmare\w*)\b/, ["dreams"]],
  [/\b(meditat\w*|breathwork|mindful\w*)\b/, ["meditation"]],
  [/\b(almanac|planting|garden\w*|fishing|folk wisdom|best day)\b/, ["almanac"]],
  [/\b(chinese zodiac|year of the|rat|ox|tiger|rabbit|dragon|snake|horse|goat|monkey|rooster|dog|pig)\b/, ["chinese-zodiac"]],
  [/\b(vedic|jyotish|nakshatra\w*|dasha\w*|sidereal|rahu|ketu)\b/, ["vedic-astrology"]],
  [/\b(chart|planet\w*|house|houses|sign|signs|transit\w*|aspect\w*|retrograde|rising|natal|synastry|saturn|venus|mars|mercury|jupiter|pluto|neptune|uranus|moon|sun|zodiac)\b/, ["astrology"]],
];

export function detectDomains(q: string): Set<string> {
  const s = q.toLowerCase();
  const out = new Set<string>();
  for (const [re, ds] of DOMAIN_HINTS) if (re.test(s)) ds.forEach((d) => out.add(d));
  return out;
}

export interface SearchHit { doc: KnowledgeDoc; score: number; named?: boolean }

/**
 * Rank documents for a question. Returns only hits that clear a relevance
 * floor, best first — an empty array means "nothing in the library fits", and
 * Dolly then answers from her own general knowledge.
 */
export function searchKnowledge(query: string, opts: { limit?: number } = {}): SearchHit[] {
  const q = (query || "").slice(0, 500);
  const terms = [...new Set(tokenize(q))];
  if (!terms.length) return [];
  const { items, df, avgLen } = getIndex();
  const N = items.length;
  const qNorm = ` ${norm(q)} `;
  const domains = detectDomains(q);
  const k1 = 1.2, b = 0.75;

  const hits: SearchHit[] = [];
  for (const it of items) {
    let score = 0;
    let matched = 0;
    for (const t of terms) {
      const f = it.tf.get(t);
      if (!f) continue;
      matched++;
      const n = df.get(t) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * it.len) / avgLen)));
    }
    if (!score) continue;
    // The document's own name appears in the question: "the tower", "saturn return".
    let named = false;
    for (const name of it.names) {
      if (name && qNorm.includes(` ${name} `)) { score *= name.includes(" ") ? 1.8 : 1.35; named = true; break; }
    }
    // Covering more of the question beats repeating one word.
    score *= 0.6 + 0.4 * (matched / terms.length);
    if (domains.size) score *= domains.has(it.doc.domain) ? 1.35 : 0.8;
    hits.push({ doc: it.doc, score, named });
  }
  hits.sort((a, b) => b.score - a.score);
  if (!hits.length) return [];
  const top = hits[0].score;
  // When the question names a thing outright ("life path 7", "dragon"), keep
  // to close matches instead of padding with its neighbours (life path 4, 6…).
  const floor = Math.max(4, top * (hits[0].named ? 0.7 : 0.45));
  const perTitle = new Map<string, number>();
  const out: SearchHit[] = [];
  for (const h of hits) {
    if (h.score < floor) break;
    const key = norm(h.doc.title.replace(/\(.*?\)/g, ""));
    const seen = perTitle.get(key) ?? 0;
    if (seen >= 2) continue; // the same topic from the Library, a lesson and the glossary
    perTitle.set(key, seen + 1);
    out.push({ doc: h.doc, score: h.score });
    if (out.length >= (opts.limit ?? 6)) break;
  }
  return out;
}

/**
 * The prompt block for one question: the best-matching documents, trimmed to
 * a character budget so a broad question can't flood the prompt.
 */
export function buildKnowledgeBlock(query: string, opts: { limit?: number; budget?: number } = {}): string {
  const hits = searchKnowledge(query, { limit: opts.limit ?? 6 });
  if (!hits.length) return "";
  const budget = opts.budget ?? 4200;
  const lines: string[] = [];
  let used = 0;
  for (const h of hits) {
    const line = `- **${h.doc.title}**: ${clip(h.doc.text, 900)}`;
    if (used + line.length > budget && lines.length) break;
    lines.push(line);
    used += line.length;
  }
  return (
    `\n## Background knowledge for this question\n${lines.join("\n")}\n`
    + `This is your own knowledge, from Mapped's library. Use what's relevant, in your own words, and ignore anything that doesn't fit the question. `
    + `Never cite books, authors or "sources", never quote it word for word, and never mention that you were given it. `
    + `Where traditions differ, say so as tradition, and tie it back to their chart or their life when you can.`
  );
}

/** For tests: how many documents of each subject the index holds. */
export function knowledgeStats(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const it of getIndex().items) out[it.doc.domain] = (out[it.doc.domain] ?? 0) + 1;
  return out;
}
