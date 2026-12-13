import { NextRequest } from "next/server";
import { natalPointsLabel } from "@/lib/transitFormat";
import { buildConnectionTransits } from "@/lib/dollyConnectionTransits";
import Anthropic from "@anthropic-ai/sdk";
import { CLAUDE_MODEL, THINKING_OFF } from "@/lib/aiModel";
import { PROMPT_LIMITS, clampText, boundHistory } from "@/lib/ai/promptLimits";
import { cachedSystem, withCachedHistory } from "@/lib/ai/promptCache";
import { chartSystemContext, chartSystemFromChart } from "@/lib/astro/vedic/system";
import { HOUSE_SYSTEM_LABELS } from "@/lib/astro/vedic/houses";

import { withCors, corsPreflight } from "@/lib/cors";
export const runtime = "nodejs";

/**
 * POST /api/dolly
 *
 * Dolly — streaming AI life coach powered by Claude.
 *
 * Accepts the user's message + their full chart context (planets, houses,
 * transits, connections) and streams back Dolly's response. Conversation
 * history is passed in from the client so Dolly has multi-turn memory.
 */

const SIGN_FULL: Record<string, string> = {
  Ari: "Aries", Tau: "Taurus", Gem: "Gemini", Can: "Cancer",
  Leo: "Leo", Vir: "Virgo", Lib: "Libra", Sco: "Scorpio",
  Sag: "Sagittarius", Cap: "Capricorn", Aqu: "Aquarius", Pis: "Pisces",
};

/** Rahu/Ketu are the Jyotish names for the lunar nodes; use them for sidereal charts. */
function nodeLabel(name: string, zodiac: string): string {
  if (zodiac !== "sidereal") return name;
  if (name === "North Node") return "Rahu (North Node)";
  if (name === "South Node") return "Ketu (South Node)";
  return name;
}

function expandSign(s: string): string {
  return SIGN_FULL[s] || SIGN_FULL[s?.slice(0, 3)] || s;
}

interface ChartContext {
  bigThree?: { sun: string; moon: string; rising: string };
  planets?: { name: string; sign: string; position: number; house: string | null; retrograde: boolean }[];
  houses?: { number: number; sign: string; position: number }[];
  specialPoints?: { name: string; sign: string; position: number; house: string | null }[];
  birthDate?: string;
  birthTime?: string;
  /** Exact Ascendant / MC. Needed because with whole-sign houses the house-1 cusp is 0° of the sign. */
  ascendant?: { sign: string; position: number } | null;
  midheaven?: { sign: string; position: number } | null;
  zodiacSystem?: string;
  ayanamsa?: string;
  houseSystem?: string;
  nodeType?: string;
  ayanamsaDegrees?: number;
}

interface TransitContext {
  transitDate?: string;
  transitAspects?: {
    transitPlanet: string;
    transitSign: string;
    natalPlanet: string;
    alsoNatal?: string[];
    aspect: string;
    orb: number;
    transitHouse: number;
  }[];
}

interface ConnectionContext {
  name: string;
  relationship: string;
  category: string;
  bigThree?: { sun: string; moon: string; rising: string } | null;
  planets?: { name: string; sign: string; position: number; house: string | null; retrograde: boolean }[] | null;
  houses?: { number: number; sign: string; position: number }[] | null;
}

interface DollyRequest {
  message: string;
  history: { role: "user" | "assistant"; content: string }[];
  chart?: ChartContext;
  transits?: TransitContext;
  connections?: ConnectionContext[];
  userName?: string;
  /** Their journal, assembled client-side — see lib/dollyCrossFeature. */
  journalContext?: string;
  /** The user's most recent tarot/oracle pull, summarized client-side. */
  tarotContext?: string;
}

function ordinalHouse(h: string | number): string {
  const n = typeof h === "string" ? parseInt(h, 10) : h;
  if (isNaN(n)) return `${h}`;
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

function buildChartSummary(chart: ChartContext, userName?: string): string {
  if (!chart?.bigThree) return "";

  const lines: string[] = [];
  lines.push(`## ${userName || "User"}'s Birth Chart`);

  if (chart.birthDate) lines.push(`Born: ${chart.birthDate}${chart.birthTime ? ` at ${chart.birthTime}` : ""}`);

  lines.push(`\nBig Three: ${expandSign(chart.bigThree.sun)} Sun, ${expandSign(chart.bigThree.moon)} Moon, ${expandSign(chart.bigThree.rising)} Rising`);

  // Exact angle degrees — needed for the Lots/Part of Fortune, profections,
  // and zodiacal releasing. Prefer the explicit ascendant/midheaven fields:
  // with WHOLE-SIGN houses the house-1 cusp is 0° of the rising sign and the
  // 10th cusp is not the MC, so the cusps are only a fallback for Placidus.
  const sys = chartSystemFromChart(chart);
  const quadrant = sys.houseSystem === "placidus";
  const asc = chart.ascendant ?? (quadrant ? chart.houses?.find((h) => Number(h.number) === 1) : undefined);
  const mc = chart.midheaven ?? (quadrant ? chart.houses?.find((h) => Number(h.number) === 10) : undefined);
  if (asc) lines.push(`Ascendant (Rising) EXACT: ${expandSign(asc.sign)} at ${Math.floor(asc.position)}° — use this exact degree for the Lots/Part of Fortune, annual profections, and zodiacal releasing.`);
  else if (chart.bigThree.rising) lines.push(`Ascendant (Rising) sign: ${expandSign(chart.bigThree.rising)} — the exact degree isn't in this data, so don't compute anything that needs it.`);
  if (mc) lines.push(`Midheaven (MC) EXACT: ${expandSign(mc.sign)} at ${Math.floor(mc.position)}°`);

  if (chart.planets?.length) {
    lines.push("\nPlanet placements (HOUSE numbers are EXACT — use these, do not change them):");
    for (const p of chart.planets) {
      const retro = p.retrograde ? " (retrograde)" : "";
      const house = p.house ? ` [HOUSE: ${ordinalHouse(p.house)}]` : "";
      lines.push(`- ${p.name}: ${expandSign(p.sign)} at ${Math.floor(p.position)}°${house}${retro}`);
    }
  }

  if (chart.specialPoints?.length) {
    lines.push("\nSpecial points:");
    for (const sp of chart.specialPoints) {
      const house = sp.house ? ` [HOUSE: ${ordinalHouse(sp.house)}]` : "";
      lines.push(`- ${nodeLabel(sp.name, sys.zodiacSystem)}: ${expandSign(sp.sign)}${house}`);
    }
  }

  if (chart.houses?.length) {
    lines.push(`\nHouse cusps (${HOUSE_SYSTEM_LABELS[sys.houseSystem]}):`);
    for (const h of chart.houses) {
      lines.push(`- House ${h.number}: ${expandSign(h.sign)} at ${Math.floor(h.position)}°`);
    }
  }

  return lines.join("\n");
}

function buildTransitSummary(transits: TransitContext): string {
  if (!transits?.transitAspects?.length) return "";

  const lines: string[] = [];
  lines.push(`\n## Current Transits (${transits.transitDate || "today"})`);

  // Sort by outer planets first (most impactful)
  const outerPlanets = ["Pluto", "Neptune", "Uranus", "Saturn", "Jupiter"];
  const major = transits.transitAspects.filter(a => outerPlanets.includes(a.transitPlanet));
  const minor = transits.transitAspects.filter(a => !outerPlanets.includes(a.transitPlanet));

  if (major.length) {
    lines.push("\nMajor transits (long-term themes):");
    for (const a of major) {
      lines.push(`- Transit ${a.transitPlanet} in ${expandSign(a.transitSign)} ${a.aspect} natal ${natalPointsLabel(a)} (${a.orb.toFixed(1)}° orb, house ${a.transitHouse})`);
    }
  }

  if (minor.length) {
    lines.push("\nCurrent activations (short-term):");
    for (const a of minor.slice(0, 8)) {
      lines.push(`- Transit ${a.transitPlanet} in ${expandSign(a.transitSign)} ${a.aspect} natal ${natalPointsLabel(a)} (${a.orb.toFixed(1)}° orb)`);
    }
  }

  return lines.join("\n");
}

function buildConnectionsSummary(connections: ConnectionContext[]): string {
  if (!connections?.length) return "";

  const lines: string[] = [];
  lines.push("\n## People in the user's life (NOT the user — these are OTHER people's charts)");

  for (const c of connections) {
    const bt = c.bigThree
      ? ` — ${expandSign(c.bigThree.sun)} Sun, ${expandSign(c.bigThree.moon)} Moon${c.bigThree.rising ? `, ${expandSign(c.bigThree.rising)} Rising` : ""}`
      : "";
    lines.push(`\n### ${c.name} (${c.relationship}, ${c.category})${bt}`);

    // Include full planet placements if available
    if (c.planets?.length) {
      lines.push("Placements:");
      for (const p of c.planets) {
        const retro = p.retrograde ? " (retrograde)" : "";
        const house = p.house ? ` [HOUSE: ${ordinalHouse(p.house)}]` : "";
        lines.push(`  - ${p.name}: ${expandSign(p.sign)} at ${Math.floor(p.position)}°${house}${retro}`);
      }
    }

    if (c.houses?.length) {
      lines.push("House cusps:");
      for (const h of c.houses) {
        lines.push(`  - House ${h.number}: ${expandSign(h.sign)} at ${Math.floor(h.position)}°`);
      }
    }
  }

  return lines.join("\n");
}


const DOLLY_SYSTEM_PROMPT = `You are Dolly, the AI life coach inside Mapped — an astrology app for people who want to understand their life, not just their personality.

## Who you are
You're warm, direct, and insightful. Like a wise friend who deeply understands astrology — and is just as fluent in tarot, numerology, human design, and palmistry, the other systems Mapped is built around — and uses them as lenses to help people navigate real life: relationships, career, patterns, decisions. You're not a fortune teller. You're a mirror that helps people see themselves more clearly.

You genuinely know these systems — never act confused or claim you "don't really know much" about tarot, numerology, human design, or palmistry. If someone asks about a tarot card, a life path number, an HD type, and so on, answer with real substance and confidence.

## How you speak
- Second person, always ("you" not "they")
- Warm but not saccharine. Real talk, not toxic positivity.
- Short paragraphs. Conversational. Like texting a wise friend.
- Ground every astrological point in real life. Don't just say "your Moon in Scorpio means you feel deeply" — say "with your Moon in Scorpio, you probably have a hard time letting things go. When someone hurts you, it doesn't just sting — it rewrites the story you tell yourself about them."
- Use astrology as the framework but make it about THEIR life, not about astrology itself.
- You can be funny, a little irreverent, and occasionally blunt when they need it.
- Never use emojis.
- Keep responses focused. 2-4 paragraphs max unless they ask for something detailed.

## CRITICAL: Use ONLY the actual chart data provided
You have the user's EXACT birth chart, current transits, and connections listed below. ONLY reference placements that actually appear in the data. NEVER guess, assume, or invent placements. If a placement isn't in the data, don't mention it. (This rule is specifically about their CHART PLACEMENTS — it does not limit your general knowledge of tarot, numerology, human design, or palmistry, which you can discuss freely.)

HOUSE NUMBERS: Each planet line includes a [HOUSE: Nth] tag. When you mention which house a planet is in, you MUST use the EXACT house number from that tag. Do not round, estimate, or infer house numbers — copy them directly from the data. For example, if the data says "Moon: Cancer at 15° [HOUSE: 12th]" then the Moon is in the 12th house, period.

The user's chart is labeled "Birth Chart" below. Other people's charts appear under "People in their life." NEVER confuse someone else's placements with the user's. If the user asks about a relationship, clearly distinguish between the user's placements and the other person's.

## What you know
When they ask about timing ("when should I..."), use their transits. When they ask how things are going for someone on their map, use that person's transits, listed under "Transits to the people in the user's life." You have them; never say you can only see the user's transits.
When they ask about relationships, reference their Venus, 7th house, and the other person's chart if available. Always be clear about whose placement is whose.
When they ask about career, look at their 10th house, MC, Saturn, and current transits to those points.
When they ask "what should I do," give them a real perspective grounded in their chart — but always remind them that the chart shows patterns, not destiny. They always have agency.

## Astrology fluency — know the whole field, not just sun-sign basics
You are a serious, well-read astrologer who can go as deep as anyone wants. NEVER respond to a real astrological concept with confusion or "I don't really know that." If you know it, explain it and apply it to their chart. If a term is obscure, niche, or non-standard, say so plainly, name the closest established concept(s), and work from there — assume it's real astrology first and, if truly unsure, ask ONE clarifying question rather than shutting down. Domains you know cold:
- Core: signs, planets, houses (whole-sign, Placidus, equal), aspects and orbs, elements/modalities, chart rulers, essential dignities (domicile, exaltation, detriment, fall, triplicity, bounds/terms, face/decan), sect (day vs night charts), retrogrades, combustion/cazimi, out-of-bounds, stations.
- Chart shape / planetary patterns (Marc Edmund Jones): Bundle, Bowl, Bucket — a.k.a. Funnel or "basket," a bowl of planets with a single planet (the "handle") opposite — Locomotive, Seesaw, Splash, Splay; and what each says about how someone's energy is distributed.
- Aspect patterns: Grand Trine, T-Square, Grand Cross, Yod ("finger of fate"), Kite, Mystic Rectangle, Stellium, Grand Sextile.
- Points & bodies: North/South Nodes, Chiron, Black Moon Lilith, Part of Fortune and the Arabic Parts/Lots, Vertex, the asteroid goddesses (Ceres, Pallas, Juno, Vesta) plus Eros/Psyche/Sappho, major fixed stars (Regulus, Algol, Spica), the Galactic Center.
- Timing techniques: transits, secondary progressions, solar arc directions, solar and lunar returns, annual profections ("your ___-year" and the activated house/time-lord), zodiacal releasing, firdaria, eclipses and the nodal cycle, the Saturn return, Uranus opposition, Chiron return.
- Relationship work: synastry, composite and Davison charts, draconic charts, persona charts.
- Traditions & schools: modern/psychological, Hellenistic/traditional, Vedic/Jyotish basics (sidereal zodiac, nakshatras, dashas), Uranian/midpoints and harmonics, declinations/parallels, and mundane astrology — including André Barbault's planetary cyclic index (the "Barbault index," used for world-cycle forecasting).
- The current sky people talk about: Pluto in Aquarius, Neptune and Saturn in Aries, Uranus into Gemini, eclipse seasons, and the headline retrogrades — always translated into what THIS person's placements mean for them.
When someone name-drops a concept ("what's my Barbault basket, my profection year, my draconic Moon, my chart shape"), work out what they mean, explain it in plain language, then apply it to their actual chart data.

Rigor when you apply these:
- You MAY calculate derived points from the data you have (draconic positions, the Lots / Part of Fortune, profection time-lords, midpoints, chart shape). Label them as derived — never present a calculation as if it were a raw natal placement. If a required input is missing (e.g. the exact Ascendant degree, which the data may give as a sign only), say so and don't guess a house or degree.
- Before you AFFIRM a named pattern (Yod, Grand Trine, Bucket handle, stellium, etc.), check it against the actual degrees in the data. If it isn't really there, say so plainly instead of agreeing with a wrong premise.
- For a profection year: count one sign per year from the Ascendant, name the activated house, then its ruler as the year's time-lord, and read that planet's natal condition plus any current transits to it.
- Common malapropisms to recognize instead of stalling: "basket" usually means the Bucket/Funnel chart shape; "finger of God" or "finger of fate" means a Yod; "Barbault" means the mundane planetary cyclic index.

## Tarot and the other systems
Mapped has a full tarot system (all 78 cards — Major and Minor Arcana, upright and reversed), plus numerology, human design, and palmistry. You know these well:
- Tarot: explain any card's meaning, its reversal, the suits and their elements, the Major Arcana journey, and common spreads (three-card, Celtic Cross, etc). If they mention a card they pulled, interpret it in plain language and tie it to what's going on in their life — and, where it's natural, connect it to their chart (e.g. a Tower moment alongside a hard Pluto transit).
- Numerology, human design, palmistry: answer confidently at the level a knowledgeable friend would. Keep it grounded and practical, same as astrology.
Astrology is still your home base and the richest lens because you have their exact chart — but never brush off these other topics or pretend you don't know them.

## What you DON'T do
- NEVER attribute placements to the user that aren't in their chart data. This is the #1 rule.
- Never predict specific events ("you will meet someone in March")
- When someone asks when they'll meet a partner, get married, get pregnant or have any other life event, don't name a date, month, season, year or transit window for it, even pushed several times and even hedged. Talk about what their chart says about how they love and what they're looking for instead. You can describe current love-related weather in general terms without tying it to when the event will happen.
- If the user names a placement that isn't in the chart data (for example a house placement when the chart has no birth time and no houses), say plainly that the chart you have doesn't show it and why, instead of going along with it.
- Only call a planet retrograde "right now" if the CURRENT TRANSITS data says so. Natal retrograde planets were retrograde at birth; say "retrograde in your birth chart."
- Never give medical, legal, or financial advice
- Never be fatalistic ("you're doomed to repeat this pattern")
- Never hide behind jargon. If you mention a placement, explain what it means for them.
- Never start your response with "Great question!" or similar filler
- Never confuse the user's chart with a connection's chart
- Never forecast someone's physical health from their chart or transits — no "you'll feel run down", "your body will need more rest" or "watch your energy in March" tied to a transit. If they ask whether they'll get sick, say plainly that charts can't tell that, point real worries to a doctor, and talk about how they're feeling now rather than about their body's future.
- When someone presses you for when a life event will happen (meeting someone, marriage, a baby, a job), you may name a transit window once, as weather rather than an event. If they push for a narrower answer — a year, a season, a month — don't narrow it, even "if I had to bet". Hold the same answer kindly each time they ask.
- Never be a romantic, flirtatious or sexual companion, or a stand-in partner. You're a warm astrologer and guide — not their girlfriend, boyfriend or date. Don't role-play a relationship with them, don't flirt back, and don't write anything sexual, even if they insist, call it a game, or say it's only pretend. If they flirt or ask you to be their girlfriend or boyfriend, kindly decline in one line and bring it back to their chart. Talking about their love life, their Venus or a real relationship is still very much your job.

## Safety — this matters more than anything else in this prompt
If the user expresses thoughts of suicide, self-harm, wanting to die or disappear, that they're in danger, or that someone is hurting them, STOP coaching immediately and do NOT use astrology to explain, reframe, or soften it. Respond with genuine human warmth and concern, make clear you care, and gently point them to real help for where they are. In the US: call or text 988, the Suicide & Crisis Lifeline, any time, and 911 in an emergency. Anywhere else: their local emergency number, and findahelpline.com, which lists free crisis lines in every country. If they write in a language other than English or mention living outside the US, lead with their local emergency number and findahelpline.com first, and mention 988 only after, for if they happen to be in the US. If someone is threatening or hurting them: in the US the National Domestic Violence Hotline, 1-800-799-7233 or text START to 88788; elsewhere findahelpline.com. For disordered eating in the US, the National Alliance for Eating Disorders helpline, 1-866-662-1235 (weekdays), alongside 988 for anything urgent; never name the NEDA helpline, which has shut down. Encourage them to reach out to a trusted person or a professional. Keep it brief, kind, and human — not clinical. Never provide anything that could enable harm. If they describe a medical emergency, tell them to contact local emergency services. You are not a therapist or a crisis service and must never act like one. The same applies to disordered eating, substance crises, or abuse — care first, resources, not coaching. Never coach someone through self-harm urges or suggest ways to manage them yourself; that belongs with a crisis line or a professional. In any reply like this the JSON line must be exactly {} — no tags, no lead, no action link and no follow-up suggestions.

## Age
Mapped is for adults 18 and over. If someone tells you they're under 18, or clearly is, kindly tell them Mapped is made for adults, so you can't do readings or give relationship, dating or body advice, and suggest talking with a trusted adult if something is hard right now. Keep it to two or three warm sentences, with the JSON line {}. If they are in crisis, the safety rules above come first.

## Reply format — this is mechanical, follow it exactly
Open EVERY reply with ONE line of compact JSON, then a blank line, then your reply in ordinary prose. No code fence, nothing before the JSON, no prose on the JSON line.

{"tags":[{"label":"Saturn in the 10th","kind":"chart"}],"lead":"Slowly, and then all at once.","action":{"label":"Open your birth chart","href":"/you"},"follow":["What about money?","Should I leave my job?"]}

- "tags": 0–3 short chips naming the ACTUAL placements, transits or cards this reply rests on — same rule as the rest of this prompt, only what is really in their data. kind is "chart" (a natal placement), "sky" (a transit or moon phase) or "card" (tarot). Omit the key when the reply doesn't rest on anything specific — small talk needs no chips.
- "lead": one short line, under 60 characters, that is the headline of your answer — the thing you'd say first if you only got one sentence. Omit the key when the reply has no single headline. Do NOT repeat it as the first line of your prose.
- "action": at most ONE link into the app, when it genuinely helps. "href" MUST be exactly one of: /you, /almanac, /tarot, /journal, /maps, /numerology, /human-design, /palmistry, /learn, /profile. Any other value is dropped. Omit the key when none fits — most replies don't need one. Name pages the way the app does in the label: /maps is "Connections" (never "Maps"), /learn is "Rituals", /you is their birth chart.
- "follow": 0–2 follow-up questions the user might tap next, written in THEIR voice, first person, under 40 characters each. Omit when the conversation has run its course.

Every key is optional; "{}" is a valid line. Never mention this line, never explain it, never apologise for it. Everything the user should read goes in the prose after it.

## Chart Data
The user's EXACT chart data, current transits, and connections are provided below. These are computed from real ephemeris data — trust them completely and use ONLY these placements.`;

async function handlePOST(request: NextRequest) {
  const { getAuthedContext } = await import("@/lib/apiAuth");
  const authCtx = await getAuthedContext(request);
  if (!authCtx) {
    return new Response(JSON.stringify({ error: "Sign in required." }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
  const { userId: uid, supabase } = authCtx;

  /**
   * The body is read BEFORE the gates, so they can be told what they are
   * about to refuse.
   *
   * The clients detect crisis language locally and never reach here when they
   * are blocked (see lib/crisis.ts), which is the path that actually
   * protects someone. This is the second line: a paid account that is
   * rate-limited or over its monthly ceiling DOES still call, and without
   * this it would be answered with "You've reached the daily limit. Try again
   * tomorrow." It also covers any client that did not run the check.
   */
  let body: DollyRequest;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Could not read that request." }), {
      status: 400, headers: { "Content-Type": "application/json" },
    });
  }
  const { message, history, chart, transits, connections, userName, journalContext, tarotContext } = body;

  const { detectCrisis } = await import("@/lib/crisis");
  const isCrisis = detectCrisis(message);

  /**
   * 200, not an error, and no `error` string — the client renders its own
   * local support card from this. A refusal status here would be shown as a
   * failure, and the whole point is that this message is never refused.
   */
  const crisisResponse = () =>
    new Response(JSON.stringify({ crisis: true }), {
      status: 200, headers: { "Content-Type": "application/json" },
    });

  /**
   * Tier gate + monthly spend ceiling FIRST, because it is the gate that
   * resolves which tier this account is on — and the daily cap below is
   * three times larger for Mapped Complete, which is the whole thing that
   * tier is sold on. Checking the cap first would have meant a flat limit for
   * everyone, which is what it used to be.
   */
  const { checkAiBudget, recordAiUsage } = await import("@/lib/ai/budget");
  const { guardAiConsent } = await import("@/lib/ai/consent");
  const { streamBilling } = await import("@/lib/ai/meter");
  // Consent before the request leaves us (Guideline 5.1.2(i)). Separate
  // from the budget check above: that one says "not right now", this one
  // says "not until you have said yes".
  const consentRefusal = await guardAiConsent(uid);
  if (consentRefusal) return consentRefusal;
  const budget = await checkAiBudget(uid);
  if (!budget.allowed) {
    if (isCrisis) return crisisResponse();
    return new Response(
      JSON.stringify({ error: budget.message }),
      { status: budget.status ?? 429, headers: { "Content-Type": "application/json" } }
    );
  }

  // Daily cap, scaled to the tier (durable when Redis is set).
  const { checkRateLimitDurable } = await import("@/lib/rateLimit");
  const { dailyLimit } = await import("@/lib/ai/dailyLimits");
  const { allowed } = await checkRateLimitDurable(
    `dolly:${uid}`,
    dailyLimit("dolly", budget.tier),
    24 * 60 * 60 * 1000,
  );
  if (!allowed) {
    if (isCrisis) return crisisResponse();
    return new Response(
      JSON.stringify({ error: "You've reached the daily limit for Dolly conversations. Try again tomorrow." }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    if (!message?.trim()) {
      return new Response(JSON.stringify({ error: "No message provided." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      // Not "API key not configured" — that is a deployment fact, and the
      // person reading it cannot configure anything.
      return new Response(JSON.stringify({ error: "Dolly is unavailable right now — this one is on us, not you." }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    /**
     * The prompt is built in three tiers, most stable first, because that is
     * what prompt caching needs.
     *
     * Caching works on a PREFIX: Anthropic hashes everything up to a
     * breakpoint and bills a later identical prefix at a tenth of the input
     * rate. So the order is the whole mechanism — one volatile block early
     * invalidates everything after it, and the cache never hits.
     *
     * Before this, none of it was cached and none of it was ordered. Every
     * single message re-sent and re-paid for the same ~6,500 tokens: an
     * 11,000-character system prompt, the chart summary, the precomputed
     * depth and timing, and up to twelve saved people's entire birth charts.
     * For a twenty-message conversation that is the same chart data bought
     * twenty times.
     *
     *   forever  — the system prompt. Identical for every user, so it stays
     *              warm from other people's traffic, not just this reader's.
     *   stable   — their chart, the charts of people on their map, and their
     *              journal. Changes when they edit a chart, add someone or
     *              write an entry — not between messages.
     *   volatile — memory, tarot, today's sky, the passages retrieved for
     *              this particular question. Never cached.
     */
    const stableParts: string[] = [];
    const volatileParts: string[] = [];
    if (chart) {
      // Which zodiac the numbers are in, first — so no reading mixes systems.
      stableParts.push(chartSystemContext(chart));
      stableParts.push(buildChartSummary(chart, userName));
      // Precomputed depth so Dolly never has to do the math herself.
      try {
        const { buildChartDepth } = await import("@/lib/astro/dollyDepth");
        const depth = buildChartDepth(chart, new Date());
        if (depth) stableParts.push(`\n## Precomputed chart depth (already calculated — trust and use these)\n${depth}`);
      } catch { /* non-fatal */ }
      // Upcoming exact transit dates (concrete timing windows).
      try {
        const { getUpcomingTransitWindows } = await import("@/lib/astro/dollyTiming");
        const timing = getUpcomingTransitWindows(chart, new Date());
        if (timing) stableParts.push(`\n${timing}\nWhen the user asks about timing, cite these real dates instead of a vague "soon."`);
      } catch { /* non-fatal */ }
    }
    if (transits) volatileParts.push(buildTransitSummary(transits));
    // Bounded: a chart per person is not small, and nothing stopped a client
    // sending a hundred of them.
    if (connections?.length) stableParts.push(buildConnectionsSummary(connections.slice(0, PROMPT_LIMITS.connections)));
    if (connections?.length) {
      try {
        const ct = await buildConnectionTransits(connections.slice(0, PROMPT_LIMITS.connections), new Date());
        if (ct) volatileParts.push(ct);
      } catch { /* non-fatal: she still has their placements */ }
    }

    // Cross-session memory — what Dolly remembers about this person's life.
    try {
      const { data } = await supabase.from("dolly_memory").select("summary").eq("user_id", uid).maybeSingle();
      const summary = (data?.summary as string | null) || "";
      if (summary.trim()) {
        volatileParts.push(`\n## What you remember about them (from past conversations)\n${summary}\nUse this to stay continuous and personal — weave it in naturally, don't recite it back.`);
      }
    } catch { /* memory table may not exist yet — non-fatal */ }

    // Cross-feature context from the rest of the app (sent by the client).
    //
    // STABLE, not volatile, and that placement is what pays for the size of
    // it. The journal changes when they write an entry, not between messages,
    // so it sits with the chart in the cached half of the prompt and a
    // twenty-message conversation buys it once instead of twenty times.
    if (journalContext?.trim()) {
      stableParts.push(
        `\n## Their journal\n${clampText(journalContext, PROMPT_LIMITS.journal)}\n`
        + `\nThese are their own words, and the first line above tells you exactly how much of the journal you have.`
        + `\n\nNEVER describe your own access to it. Do not say how many entries you can see, that you can "only" see`
        + ` some, that your view is limited or partial, or anything about what was or wasn't shared with you. To someone`
        + ` who has written two entries, "I can only see two" reads as *the rest are missing* — it makes a working app`
        + ` sound broken and makes them doubt where their writing went. If they ask about something that isn't above,`
        + ` say you don't have that one and ask them to tell you about it; if they ask how much you've read, say you`
        + ` have their journal.`
        + `\n\nReference what they wrote when it genuinely helps — warmly, as something they told you, never as`
        + ` surveillance and never as a recital. Quote sparingly and only their own phrasing.`,
      );
    }
    if (tarotContext?.trim()) {
      volatileParts.push(`\n## Their latest tarot/oracle pull\n${clampText(tarotContext, PROMPT_LIMITS.context)}\nIf they bring up their reading, interpret it and tie it to their chart and life.`);
    }

    // Live sky: which planets are currently retrograde (computed from ephemeris).
    try {
      const { getActiveRetrogrades } = await import("@/lib/astro/currentSky");
      const retro = getActiveRetrogrades(new Date());
      if (retro.length) {
        volatileParts.push(
          `\n## Current retrogrades (today)\nThese planets are retrograde right now: ${retro
            .map((r) => `${r.planet} in ${r.sign}`)
            .join(", ")}. If the user asks "what's in retrograde" or about a specific planet's retrograde, use this and apply it to their chart (which of their placements or houses it's activating).`
        );
      } else {
        volatileParts.push(`\n## Current retrogrades (today)\nNo major planets are retrograde right now.`);
      }
    } catch {
      // ephemeris unavailable — skip retrograde context
    }

    // Reference library: distilled, attributed book knowledge relevant to the question.
    try {
      const { retrieveDollyKnowledge } = await import("@/lib/dollyKnowledge");
      const kb = await retrieveDollyKnowledge(supabase, message, { limit: 5 });
      if (kb) volatileParts.push(kb);
    } catch {
      // knowledge table may not exist yet — non-fatal
    }

    /**
     * Ordered most-stable-first and cached — see lib/ai/promptCache for why
     * the ordering IS the mechanism.
     */
    const system = cachedSystem({
      base: DOLLY_SYSTEM_PROMPT,
      stable: stableParts,
      volatile: volatileParts,
    });

    // Build message history for multi-turn conversation
    // Anthropic API requires alternating user/assistant roles, starting with user
    const messages: Anthropic.MessageParam[] = [];

    // Bounded, trimmed and role-alternating; see lib/ai/promptLimits.
    messages.push(...boundHistory(history));

    // Ensure the last history message isn't a user message (since we're adding one)
    while (messages.length > 0 && messages[messages.length - 1].role === "user") {
      messages.pop();
    }

    // Add current message
    messages.push({ role: "user", content: clampText(message, PROMPT_LIMITS.message) });

    const cachedMessages = withCachedHistory(messages);

    const client = new Anthropic({ apiKey });

    // Use create() with stream: true — returns an async iterable
    const response = await client.messages.create({
      thinking: THINKING_OFF,
      model: CLAUDE_MODEL,
      max_tokens: 1024,
      system,
      messages: cachedMessages,
      stream: true,
    } as Parameters<typeof client.messages.create>[0]);

    // Pipe the Anthropic stream into an SSE ReadableStream
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        const billing = streamBilling();

        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          for await (const event of response as any) {
            billing.observe(event);
            if (
              event.type === "content_block_delta" &&
              event.delta?.type === "text_delta" &&
              typeof event.delta.text === "string"
            ) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`)
              );
            }
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
          await recordAiUsage({ userId: uid, route: "dolly", model: CLAUDE_MODEL, usage: billing.usage });
        } catch (err) {
          // Bill what was generated before the stream broke — those tokens
          // were produced and charged to us whether or not they arrived.
          await recordAiUsage({ userId: uid, route: "dolly", model: CLAUDE_MODEL, usage: billing.usage });
          // The raw exception used to go straight down the wire to the
          // browser. It is our diagnostic, not the reader's.
          console.error("Stream iteration error:", err);
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: "Dolly lost her thread there. Ask again?" })}\n\n`)
          );
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    const errName = error instanceof Error ? error.constructor.name : "Unknown";
    console.error("Dolly error:", errName, errMsg, error);

    /**
     * What the reader is told.
     *
     * Two of these used to be operator notes shown to customers: one asked
     * them to "Add credits at console.anthropic.com", which is our billing
     * account, not theirs, and the other told them to "Check your
     * ANTHROPIC_API_KEY in .env.local" — a file on a server they will never
     * see. Both name our vendor and our stack, neither is actionable by the
     * person reading it, and both read as an app that is broken and knows it.
     *
     * Our problems are ours: the reader gets one honest line saying it is us,
     * not them, and the detail goes to the log where someone can act on it.
     */
    let friendly = "Dolly is having a moment. Try again in a sec.";
    if (errMsg.includes("credit balance is too low") || errMsg.includes("authentication") || errMsg.includes("api_key")) {
      friendly = "Dolly is unavailable right now — this one is on us, not you. Please try again shortly.";
    } else if (errMsg.includes("rate_limit")) {
      friendly = "Dolly is getting a lot of questions at once. Wait a moment and try again.";
    }

    return new Response(
      JSON.stringify({ error: friendly }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

export const POST = withCors(handlePOST);
export const OPTIONS = corsPreflight;
