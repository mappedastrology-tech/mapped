/**
 * Ready answers, for questions whose answer is the same for everyone.
 *
 * "What does the Tower mean?" has one true answer whoever asks it, and it was
 * being written from scratch, with the asker's whole life attached, every
 * time. Those few questions are answered from here and cost nothing. Everything
 * else goes to Dolly.
 *
 * THE RULE IS: WHEN IN DOUBT, DOLLY ANSWERS. A ready answer is given only when
 *   - the whole message is the question. One extra word ("my", "right now",
 *     "I pulled") means it's about them, and the match fails;
 *   - it isn't theirs: not a card they pulled, not a sign in their big three,
 *     not their own Life Path or Human Design type, not a Saturn return at 29;
 *   - nothing in the conversation is already about it;
 *   - nothing they've said, now or earlier, could be someone struggling.
 *
 * The route calls this AFTER the crisis check, the AI permission, the budget
 * and the daily limit, so those all work as they do for any other message.
 *
 * Tarot and number text comes straight from the app's own meanings. The rest
 * is in savedAnswersText.
 */
import { mightNeedSupport } from "@/lib/crisis";
import { isCertain } from "@/lib/dollyUntimed";
import { SIGN_FULL, expandSign, type ChartContext } from "@/lib/dollyContext";
import { ALL_CARDS } from "@/lib/tarot";
import { tarotMeanings } from "@/lib/tarotMeanings";
import { CORE_ARCHETYPES } from "@/lib/numerologyMeanings";
import type { DollyMeta } from "@/lib/dollyReply";
import {
  HD_TYPE_ANSWERS, HOUSE_ANSWERS, IDEA_ANSWERS, LIFE_PATH_NOTES, PLANET_ANSWERS, SIGN_ANSWERS,
} from "@/lib/dolly/savedAnswersText";

/** The name a ready answer goes by in ai_usage. It has no tokens, so it costs nothing. */
export const SAVED_ANSWER_MODEL = "saved-answer";

export interface SavedAnswerContext {
  message: string;
  history?: readonly { role: string; content: string }[];
  chart?: ChartContext | null;
  /** The latest pull as the device sent it, plus the cards in their saved pulls. */
  tarotContext?: string;
  pulledCards?: readonly string[];
  lifePath?: number | null;
  humanDesignType?: string | null;
  now?: Date;
}

export interface SavedAnswer {
  id: string;
  meta: Partial<DollyMeta>;
  body: string;
}

// ── Reading the question ──────────────────────────────────────────────────────

const norm = (s: string) => s
  .toLowerCase()
  .replace(/[’‘ʼ]/g, "'")
  .replace(/[?!.,;:"“”()]+/g, " ")
  .replace(/\s+/g, " ")
  .trim();

const GREETING = /^(?:(?:hey|hi|hello|ok|okay|so|um|and|also|quick question|dolly|please)\s+)+/;

/** Each pattern takes the WHOLE message, and its group is what is being asked about. */
const ASKS: readonly RegExp[] = [
  /^what (?:does|do) (?:it mean to have )?(.+?) (?:mean|represent|symbolize|symbolise|stand for)((?: (?:in|for|when) .+| reversed| upright)?)$/,
  /^(?:what is|what's|whats|what are|what was) (?:the )?meaning of (.+?)((?: in .+)?)$/,
  /^(?:what is|what's|whats|what are) (.+?)((?: in (?:astrology|tarot|numerology|human design|a birth chart|a chart|general))?)$/,
  /^(?:can you |could you )?(?:explain|define|tell me about|explain what) (.+?)((?: in .+)?)$/,
  /^(.+?)()(?: tarot)?(?: card)? meaning$/,
];

const SUBJECTS = {
  tarot: /^(?:in tarot|in a tarot reading|in a reading|as a card)$/,
  astrology: /^(?:in astrology|in a birth chart|in a chart|in the zodiac)$/,
  numerology: /^in numerology$/,
  "human-design": /^in human design$/,
} as const;
type Subject = keyof typeof SUBJECTS;
type Facet = "reversed" | "love" | "work";

interface Ask { thing: string; subject: Subject | null; facet: Facet | null }

function readAsk(message: string): Ask | null {
  if (message.length > 90) return null;
  const q = norm(message).replace(GREETING, "");
  for (const re of ASKS) {
    const m = re.exec(q);
    if (!m) continue;
    let thing = m[1].trim();
    let tail = (m[2] ?? "").trim();
    let facet: Facet | null = null;
    let subject: Subject | null = null;
    const take = (t: string): boolean => {
      if (!t || t === "in general" || t === "upright") return true;
      if (t === "reversed") { facet = "reversed"; return true; }
      if (t === "in love" || t === "for love" || t === "in a love reading") { facet = "love"; return true; }
      if (t === "for work" || t === "for career" || t === "in a career reading") { facet = "work"; return true; }
      for (const [s, r] of Object.entries(SUBJECTS) as [Subject, RegExp][]) if (r.test(t)) { subject = s; return true; }
      return false;
    };
    // "the tower reversed in tarot": the last words can hide on either side.
    const inner = /^(.*?) (reversed|upright)$/.exec(thing);
    if (inner) { thing = inner[1]; if (!take(inner[2])) return null; }
    const both = /^(reversed|upright) (.+)$/.exec(tail);
    if (both) { take(both[1]); tail = both[2]; }
    if (!take(tail)) return null;
    return { thing: thing.replace(/^(?:the|a|an) /, "").trim(), subject, facet };
  }
  return null;
}

// ── The answers ───────────────────────────────────────────────────────────────

const ord = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
const ORDINAL_WORDS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"];
const SIGNS = Object.values(SIGN_FULL);

/** Card names that are also ordinary words. Served only when a card is plainly meant. */
const ALSO_A_WORD = new Set(["sun", "moon", "star", "world", "devil", "strength", "justice", "death", "temperance", "judgement", "judgment", "lovers", "chariot"]);

const followUp = (...q: string[]) => q.filter((s) => s.length <= 60);

function cardAnswer(ask: Ask): SavedAnswer | null {
  const named = / (?:tarot )?card$/.test(` ${ask.thing}`);
  const thing = ask.thing.replace(/ (?:tarot )?card$/, "").replace(/^judgment$/, "judgement");
  if (ask.subject && ask.subject !== "tarot") return null;
  const card = ALL_CARDS.find((c) => c.name.toLowerCase().replace(/^the /, "") === thing);
  const m = card && tarotMeanings[card.id];
  if (!card || !m) return null;
  if (ALSO_A_WORD.has(thing) && !named && ask.subject !== "tarot" && ask.facet !== "reversed") return null;
  const close = `If it turned up for you, tell me what you were asking and I'll read it with you.`;
  const text = ask.facet === "reversed" ? [m.reversed, `The advice stays the same either way up. ${m.advice}`]
    : ask.facet === "love" ? [m.love, m.upright]
      : ask.facet === "work" ? [m.career, m.upright]
        : [m.upright, `${m.love} ${m.career}`, m.reversed];
  return {
    id: `card:${card.id}${ask.facet ? `:${ask.facet}` : ""}`,
    meta: {
      tags: [{ label: card.name, kind: "card" }],
      lead: m.advice.length <= 90 ? m.advice : null,
      follow: followUp(`I pulled ${card.name}. What now?`, `How does ${card.name} fit my life right now?`),
    },
    body: [...text, close].join("\n\n"),
  };
}

/** Where the thing sits in their own chart, from the chart itself. "" when it isn't certain. */
function planetLine(chart: ChartContext | null | undefined, planet: string): string {
  const p = chart?.planets?.find((x) => x.name === planet);
  if (!chart || !p?.sign || !isCertain(chart, planet)) return "";
  const house = !chart.unknownTime && p.house ? `, in your ${ord(Number(p.house))} house` : "";
  return `Yours is in ${expandSign(p.sign)}${house}. Ask me what that means for you and I'll get into it.`;
}

function houseLine(chart: ChartContext | null | undefined, n: number): string {
  if (!chart?.houses?.length) return "";
  if (chart.unknownTime) return "";
  const cusp = chart.houses.find((h) => Number(h.number) === n);
  if (!cusp) return "";
  const inside = (chart.planets ?? []).filter((p) => Number(p.house) === n).map((p) => p.name);
  const list = inside.length > 1 ? `${inside.slice(0, -1).join(", ")} and ${inside[inside.length - 1]}` : inside[0];
  return `Yours starts in ${expandSign(cusp.sign)}${list ? `, and you have ${list} there` : ", with no planets in it"}. Ask me how that plays out for you.`;
}

function ageOf(birthDate: string | undefined, now: Date): number | null {
  const t = birthDate ? Date.parse(birthDate) : NaN;
  return Number.isFinite(t) ? (now.getTime() - t) / (365.25 * 86400000) : null;
}

function astrologyAnswer(ask: Ask, ctx: SavedAnswerContext): SavedAnswer | null {
  if (ask.subject && ask.subject !== "astrology") return null;
  if (ask.facet) return null;
  const chart = ctx.chart;
  const plain = ask.thing.replace(/^planet /, "").replace(/ (?:sign|zodiac sign)$/, "");

  const sign = SIGNS.find((s) => s.toLowerCase() === plain);
  if (sign) {
    // "What is cancer?" is a question about an illness until they say otherwise.
    if (sign === "Cancer" && plain === ask.thing && ask.subject !== "astrology") return null;
    const three = chart?.bigThree;
    if (three && [three.sun, three.moon, three.rising].some((s) => s && expandSign(s) === sign)) return null;
    const a = SIGN_ANSWERS[sign];
    const here = (chart?.planets ?? []).filter((p) => expandSign(p.sign) === sign && isCertain(chart!, p.name)).map((p) => p.name);
    return {
      id: `sign:${sign}`,
      meta: { lead: a.lead, follow: followUp(`Where does ${sign} show up in my chart?`) },
      body: [a.text, here.length === 1 ? `You have ${here[0]} there. Ask me what that means for you and I'll get into it.` : ""].filter(Boolean).join("\n\n"),
    };
  }

  const planet = Object.keys(PLANET_ANSWERS).find((p) => p.toLowerCase() === plain);
  if (planet) {
    // The Sun and Moon are also cards, and the things outside the window.
    if ((planet === "Sun" || planet === "Moon") && ask.subject !== "astrology") return null;
    const a = PLANET_ANSWERS[planet];
    return {
      id: `planet:${planet}`,
      meta: { lead: a.lead, follow: followUp(`What does my ${planet} say about me?`) },
      body: [a.text, planetLine(chart, planet)].filter(Boolean).join("\n\n"),
    };
  }

  const h = /^(\d{1,2})(?:st|nd|rd|th) house$/.exec(plain)?.[1] ?? null;
  const w = ORDINAL_WORDS.findIndex((o) => plain === `${o} house`);
  const house = h ? Number(h) : w >= 0 ? w + 1 : 0;
  if (house >= 1 && house <= 12) {
    const a = HOUSE_ANSWERS[house - 1];
    return {
      id: `house:${house}`,
      meta: { lead: a.lead, follow: followUp(`What's my ${ord(house)} house like?`) },
      body: [a.text, houseLine(chart, house)].filter(Boolean).join("\n\n"),
    };
  }

  for (const [id, a] of Object.entries(IDEA_ANSWERS)) {
    if (!a.aliases.includes(ask.thing) && !a.aliases.includes(plain)) continue;
    if (id === "saturn-return") {
      const age = ageOf(chart?.birthDate, ctx.now ?? new Date());
      // In one, or close: that is a question about their life.
      if (age != null && ((age > 26 && age < 32) || (age > 55 && age < 62))) return null;
    }
    return { id: `idea:${id}`, meta: { lead: a.lead, follow: followUp("How does that show up for me?") }, body: a.text };
  }
  return null;
}

function numberAnswer(ask: Ask, ctx: SavedAnswerContext): SavedAnswer | null {
  if (ask.facet || (ask.subject && ask.subject !== "numerology")) return null;
  const m = /^life path (?:number )?(\d{1,2})$/.exec(ask.thing);
  const n = m ? Number(m[1]) : NaN;
  const a = CORE_ARCHETYPES[n as keyof typeof CORE_ARCHETYPES];
  if (!a || !LIFE_PATH_NOTES[n] || ctx.lifePath === n) return null;
  const yours = ctx.lifePath ? `Yours is ${ctx.lifePath}, so this one is somebody else's road. Ask me about yours any time.` : "";
  return {
    id: `life-path:${n}`,
    meta: { lead: LIFE_PATH_NOTES[n], action: { label: "Open Numerology", href: "/numerology" }, follow: followUp("What does my Life Path say about me?") },
    body: [
      `In numerology the ${n} is called ${a.title}. ${a.essence}`,
      `What tends to come naturally: ${lowerFirst(a.strengths)} What it has to watch: ${lowerFirst(a.shadow)}`,
      yours,
    ].filter(Boolean).join("\n\n"),
  };
}

function humanDesignAnswer(ask: Ask, ctx: SavedAnswerContext): SavedAnswer | null {
  if (ask.facet || (ask.subject && ask.subject !== "human-design")) return null;
  const t = ask.thing.replace(/ in human design$/, "").replace(/s$/, "");
  // "What is a generator?" could be the one in the garage.
  const type = Object.keys(HD_TYPE_ANSWERS).find((k) => k.toLowerCase() === t);
  if (!type || ctx.humanDesignType === type) return null;
  if ((type === "Generator" || type === "Projector" || type === "Reflector") && ask.subject !== "human-design") return null;
  const a = HD_TYPE_ANSWERS[type];
  return {
    id: `hd:${type}`,
    meta: { lead: a.lead, action: { label: "Open Human Design", href: "/human-design" }, follow: followUp("What's my Human Design type?") },
    body: a.text,
  };
}

const lowerFirst = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);

/** Past this many turns the chat may have a beginning the route can't see. */
const MAX_TURNS_SEEN = 20;

/**
 * True when everything they've said so far is this kind of general question.
 *
 * No list of words catches everyone who is struggling ("I don't see the point
 * of anything", "my dad died yesterday"), so this doesn't try to. Once someone
 * has said anything else at all, the chat is about them, and Dolly answers.
 */
function onlyGeneralSoFar(history: NonNullable<SavedAnswerContext["history"]>): boolean {
  if (history.length > MAX_TURNS_SEEN) return false;
  return history.every((t) => {
    if (t?.role !== "user") return true;
    if (typeof t.content !== "string" || mightNeedSupport(t.content)) return false;
    const ask = readAsk(t.content);
    return !!ask && !!answerFor(ask, {});
  });
}

function answerFor(ask: Ask, ctx: Omit<SavedAnswerContext, "message">): SavedAnswer | null {
  const full = { ...ctx, message: "" };
  return cardAnswer(ask) ?? numberAnswer(ask, full) ?? humanDesignAnswer(ask, full) ?? astrologyAnswer(ask, full);
}

/** The ready answer for this message, or null when Dolly should answer. */
export function findSavedAnswer(ctx: SavedAnswerContext): SavedAnswer | null {
  const history = ctx.history ?? [];
  const ask = readAsk(ctx.message ?? "");
  if (!ask) return null;
  if (mightNeedSupport(ctx.message)) return null;
  if (!onlyGeneralSoFar(history)) return null;
  // Already being talked about: then it has a context, and that's hers to hold.
  const thing = ask.thing.replace(/ (?:tarot )?card$/, "");
  if (history.some((t) => typeof t?.content === "string" && norm(t.content).includes(thing))) return null;

  const found = answerFor(ask, ctx);
  if (!found) return null;
  if (found.id.startsWith("card:")) {
    const pulled = norm([ctx.tarotContext ?? "", ...(ctx.pulledCards ?? [])].join(" "));
    if (pulled.includes(thing)) return null; // they pulled it: it's about them
  }
  return found;
}

/** The reply as the chat expects it: the JSON line, a blank line, the prose. */
export function renderSavedAnswer(a: SavedAnswer): string {
  const meta = Object.fromEntries(Object.entries(a.meta).filter(([, v]) => (Array.isArray(v) ? v.length : v)));
  return `${JSON.stringify(meta)}\n\n${a.body}`;
}
