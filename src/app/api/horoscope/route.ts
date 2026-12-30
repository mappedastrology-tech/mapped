import { NextRequest, NextResponse } from "next/server";
import { natalPointsLabel } from "@/lib/transitFormat";
import Anthropic from "@anthropic-ai/sdk";
import { createMessageResilient, CLAUDE_MODEL } from "@/lib/aiModel";
import { chartSystemContext, chartSystemFromChart } from "@/lib/astro/vedic/system";
import { AYANAMSA_LABELS, jdFromDate, toSidereal } from "@/lib/astro/vedic/ayanamsa";
import { getSunLongitude } from "@/lib/astro/currentSky";
import { NO_BIRTH_TIME_NOTE } from "@/lib/chartForAi";
import { SIGN_NAMES } from "@/lib/astro/constants";

import { withCors, corsPreflight } from "@/lib/cors";
export const runtime = "nodejs";

/**
 * POST /api/horoscope
 *
 * Generate a personalized daily horoscope using the user's FULL birth chart
 * plus today's real celestial data (moon phase, planetary day, zodiac season,
 * nakshatra, current transits).
 *
 * Returns: { horoscope: string, vibes: string[], avoid: string[] }
 *
 * The horoscope is grounded in actual astronomical data — no generic sun-sign
 * fluff. Claude is instructed to ONLY reference placements that exist in the
 * provided chart data.
 */

const SIGN_FULL: Record<string, string> = {
  Ari: "Aries", Tau: "Taurus", Gem: "Gemini", Can: "Cancer",
  Leo: "Leo", Vir: "Virgo", Lib: "Libra", Sco: "Scorpio",
  Sag: "Sagittarius", Cap: "Capricorn", Aqu: "Aquarius", Pis: "Pisces",
};

function expandSign(s: string): string {
  if (/ or /.test(s ?? "")) return s.split(" or ").map(expandSign).join(" or ");
  return SIGN_FULL[s] || SIGN_FULL[s?.slice(0, 3)] || s;
}

interface ChartData {
  unknownTime?: boolean;
  bigThree?: { sun: string; moon: string; rising: string };
  planets?: { name: string; sign: string; position: number; house: string | null; retrograde: boolean }[];
  houses?: { number: number; sign: string; position: number }[];
  specialPoints?: { name: string; sign: string; position: number; house: string | null }[];
  aspects?: { planet1: string; planet2: string; aspect: string; orb: number }[];
  // The system the positions are in (from the chart row) — sidereal charts
  // get sidereal transits and must be read as sidereal.
  zodiacSystem?: string;
  ayanamsa?: string;
  houseSystem?: string;
  nodeType?: string;
}

interface CelestialData {
  moonPhase: string;
  moonIllumination: number;
  zodiacSeason: string;
  seasonElement: string;
  planetaryDay: string;
  planetaryDayPlanet: string;
  nakshatra: string;
  nakshatraQuality: string;
}

interface TransitData {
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

interface HoroscopeRequest {
  chart: ChartData;
  celestial: CelestialData;
  transits?: TransitData;
  userName?: string;
  userId?: string;
  lordOfTheYear?: {
    planet: string;
    profectionHouse: number;
    profectionSign: string;
  };
}

function ordinalHouse(h: string | number): string {
  const n = typeof h === "string" ? parseInt(h, 10) : h;
  if (isNaN(n)) return `${h}`;
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

function buildChartBlock(chart: ChartData, userName?: string): string {
  const lines: string[] = [];
  lines.push(`## ${userName || "User"}'s Birth Chart`);

  if (chart.bigThree) {
    if (chart.unknownTime || !chart.bigThree.rising) {
      lines.push(`Sun in ${expandSign(chart.bigThree.sun)}, Moon in ${expandSign(chart.bigThree.moon)}.`, `IMPORTANT, and it overrides every instruction about rising signs and houses: ${NO_BIRTH_TIME_NOTE}`);
    } else {
      lines.push(`Big Three: ${expandSign(chart.bigThree.sun)} Sun, ${expandSign(chart.bigThree.moon)} Moon, ${expandSign(chart.bigThree.rising)} Rising`);
    }
  }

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
      lines.push(`- ${sp.name}: ${expandSign(sp.sign)}${house}`);
    }
  }

  if (chart.houses?.length) {
    lines.push("\nHouse cusps:");
    for (const h of chart.houses) {
      lines.push(`- House ${h.number}: ${expandSign(h.sign)} at ${Math.floor(h.position)}°`);
    }
  }

  if (chart.aspects?.length) {
    lines.push("\nNatal aspects:");
    for (const a of chart.aspects.slice(0, 15)) {
      const orb = typeof a.orb === "number" ? ` (${a.orb.toFixed(1)}° orb)` : "";
      lines.push(`- ${a.planet1 || "?"} ${a.aspect || "?"} ${a.planet2 || "?"}${orb}`);
    }
  }

  return lines.join("\n");
}

function buildCelestialBlock(celestial: CelestialData, chart: ChartData): string {
  // "Zodiac season" is the TROPICAL Sun sign. For a sidereal reader, name the
  // sidereal Sun sign instead so the prompt never mixes the two zodiacs.
  const sys = chartSystemFromChart(chart);
  let seasonLine = `Zodiac season: ${celestial.zodiacSeason} (${celestial.seasonElement} element)`;
  if (sys.zodiacSystem === "sidereal") {
    const now = new Date();
    const sunSid = toSidereal(getSunLongitude(now), jdFromDate(now), sys.ayanamsa);
    seasonLine = `The Sun is in sidereal ${expandSign(SIGN_NAMES[Math.floor(sunSid / 30)])} (${AYANAMSA_LABELS[sys.ayanamsa]} ayanamsa)`;
  }
  return [
    "## Today's Sky (real astronomical data)",
    `Moon phase: ${celestial.moonPhase} (${celestial.moonIllumination}% illuminated)`,
    seasonLine,
    `Planetary day: ${celestial.planetaryDay} — ruled by ${celestial.planetaryDayPlanet}`,
    `Nakshatra (lunar mansion): ${celestial.nakshatra} — ${celestial.nakshatraQuality}`,
  ].join("\n");
}

function buildTransitBlock(transits: TransitData): string {
  if (!transits?.transitAspects?.length) return "";

  const lines: string[] = [];
  lines.push(`\n## Current Transits (${transits.transitDate || "today"})`);

  const outerPlanets = ["Pluto", "Neptune", "Uranus", "Saturn", "Jupiter"];
  const major = transits.transitAspects.filter(a => outerPlanets.includes(a.transitPlanet));
  const minor = transits.transitAspects.filter(a => !outerPlanets.includes(a.transitPlanet));

  if (major.length) {
    lines.push("\nMajor transits (long-term themes):");
    for (const a of major) {
      const orb = typeof a.orb === "number" ? ` (${a.orb.toFixed(1)}° orb)` : "";
      lines.push(`- Transit ${a.transitPlanet} in ${expandSign(a.transitSign || "")} ${a.aspect} natal ${natalPointsLabel(a)}${orb}${a.transitHouse ? `, house ${a.transitHouse}` : ""}`);
    }
  }

  if (minor.length) {
    lines.push("\nCurrent activations (short-term):");
    for (const a of minor.slice(0, 8)) {
      const orb = typeof a.orb === "number" ? ` (${a.orb.toFixed(1)}° orb)` : "";
      lines.push(`- Transit ${a.transitPlanet} in ${expandSign(a.transitSign || "")} ${a.aspect} natal ${natalPointsLabel(a)}${orb}`);
    }
  }

  return lines.join("\n");
}

const HOROSCOPE_SYSTEM_PROMPT = `You are the daily horoscope writer for Mapped, an astrology app that gives real, grounded readings — not generic fluff.

## Your task
Write a personalized daily horoscope that tells this person what today is likely to feel like, what it means for them, and what to do with it. The reader has never opened a birth chart. They read astrology to find out what is coming and what they are supposed to do with it, not to learn what the planets did.

## Structure — TWO PARTS

**Part 1: What today is like for everyone (1-2 sentences)**
Say what today's sky means in everyday life, not what it is. Use the planet counts, clusters and moon phase below to work out the theme, then state the theme. Do not report the mechanics ("Five planets are in Aries", "the Moon is waxing"). Say what that feels like and what it is good or bad for ("A lot of people will feel impatient today, and it's a good day to start something you've been putting off").

**Part 2: What it means for you (2-3 sentences)**
Make it personal. Use their rising sign to work out which area of life today's theme lands in (home, work, love, money, friends and so on), and which of their own planets are being touched. Then tell them, in plain words, what that is likely to stir up and one concrete thing to do or not do about it.

## How to think about it
1. Work out the big picture from the data: where planets are clustered, the moon phase, and what is changing today.
2. Their rising sign decides which area of life that lands in. Work out the area, then talk about the area, never the house number.
3. Synthesize. One story about one area of life beats a list of influences.
4. Every sentence should either tell them something about their day or tell them what to do. If a sentence does neither, cut it.

## Voice
- Second person ("you"). Warm, steady and direct, with a dry sense of humor when it fits. Never sassy, never scolding, never a quip at the reader's expense.
- Every line is a complete sentence with a subject and a verb. No fragments.
- No astrology jargon in the body, headline, vibes or avoid. A complete beginner should understand every word. No "stellium," "opposition," "trine," "square," "house" numbers, "transit," "natal," "conjunct," "sextile," "ascendant," "retrograde," or any other technical term.
- No mood words that carry no information: no "cosmic weather," "energy," "the universe is asking," "lean in," "magic," "vibrations," "the stars align." If you catch yourself writing one, replace it with what actually happens in the person's day.
- Avoid the setup-then-reversal pattern ("It's not X, it's Y." / "X says one thing. Y disagrees."). Just say the thing.
- BAD: "The sun opposes your Scorpio stellium from across the sky. This cosmic tension between earthy stability and your deep water nature creates a powerful pull."
- GOOD: "You'll feel pulled between keeping things steady at home and finally saying the thing you've been holding back. Say it early in the day, while you still feel calm, rather than tonight when you're tired."
- No emojis. 3-5 sentences for the horoscope.

## Headline
- The "headline" is one short, complete sentence (4-9 words) that says the day's main point plainly, the way a friend would text it.
- Examples: "Today is good for hard conversations.", "Money questions come up at work.", "You'll want to cancel plans, and that's fine.", "Someone owes you an answer today."
- No jargon, no planets, no signs, and no poetic fragments ("The slow unraveling" is not acceptable).

## Vibes & Avoid
- "vibes" = 3-4 very short instructions for what to do today, each a complete imperative sentence ("Ask for the extra day.", "Eat lunch away from your desk."). Plain language a friend would use.
- "avoid" = 3-4 very short warnings, each a complete imperative sentence ("Don't reply to that email tonight."). Gentle, never doom.
- Both must connect to the actual chart + sky data but use ZERO jargon. Not "honor your Scorpio intensity" but "trust your gut even when it's uncomfortable."
- These should feel like advice from someone who knows you well, not an astrology textbook.

## CRITICAL: Variety & avoiding repetition
- If the user has a stellium (3+ planets in one sign/house), do NOT default to that house theme every day. The stellium is always there — it's background noise. Focus on what's DIFFERENT today: which transits are hitting OTHER parts of the chart? What's the moon activating that ISN'T the stellium?
- Rotate your focus across different life areas. If yesterday might have been about relationships, today should be about creativity, work, inner world, or something else.
- The day's story comes from what's CHANGING (transits, moon phase), not what's permanently strong in the chart.
- Only mention the stellium house if a specific transit is actively hitting planets IN that stellium today.

## CRITICAL: Accuracy
- ONLY reference placements that appear in the chart data below. If you say "your Venus in the 5th house," Venus MUST be in the 5th house.
- HOUSE NUMBERS: Each planet line includes a [HOUSE: Nth] tag. When you reference which house a planet is in, you MUST use the EXACT house number from that tag. Copy it directly — do not estimate, round, or infer house numbers.
- When mentioning transits, distinguish clearly: "Venus is moving through Taurus right now" (transit) vs "your natal Venus" (birth chart).
- Never fabricate placements. If unsure, focus on what you CAN see in the data.

## Output format
Respond with ONLY valid JSON, no markdown, no explanation:
{"headline":"...","horoscope":"...","vibes":["...","...","..."],"avoid":["...","...","..."]}`;

// Server-side daily cache keyed by user_id + date
// Uses Supabase horoscope_cache table for cross-device consistency
async function getCachedHoroscope(userId: string, dateStr: string) {
  try {
    const { createClient } = await import("@supabase/supabase-js");
    // Server-side only: use the service role so this table can have strict RLS
    // (no public/anon access). Falls back to anon if the service key is unset.
    const sb = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data } = await sb
      .from("horoscope_cache")
      .select("response")
      .eq("user_id", userId)
      .eq("date", dateStr)
      .single();
    return data?.response || null;
  } catch { return null; }
}

async function setCachedHoroscope(userId: string, dateStr: string, response: object) {
  try {
    const { createClient } = await import("@supabase/supabase-js");
    // Server-side only: use the service role so this table can have strict RLS
    // (no public/anon access). Falls back to anon if the service key is unset.
    const sb = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    await sb
      .from("horoscope_cache")
      .upsert({ user_id: userId, date: dateStr, response }, { onConflict: "user_id,date" });
  } catch { /* best effort */ }
}

async function handlePOST(request: NextRequest) {
  // Require a signed-in user; derive their id from the verified token (never the body).
  const { getAuthedUserId } = await import("@/lib/apiAuth");
  const userId = await getAuthedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  // Consent before anything personal reaches the AI provider
  // (Guideline 5.1.2(i)). This route sends data too, so it asks too.
  const { guardAiConsent } = await import("@/lib/ai/consent");
  const consentRefusal = await guardAiConsent(userId);
  if (consentRefusal) return consentRefusal;

  // Rate limit per user (durable across workers when Redis is configured).
  const { checkRateLimitDurable } = await import("@/lib/rateLimit");
  const { allowed } = await checkRateLimitDurable(`horoscope:${userId}`, 5, 60 * 60 * 1000);
  if (!allowed) {
    return NextResponse.json({ error: "Rate limited. Horoscope should be cached — try refreshing." }, { status: 429 });
  }

  // Tier gate + monthly spend ceiling.
  const { guardAi, meterMessage } = await import("@/lib/ai/meter");
  const denied = await guardAi(userId, "horoscope");
  if (denied) return denied;

  try {
    const body: HoroscopeRequest = await request.json();
    const { chart, celestial, transits, userName, lordOfTheYear } = body;

    // Check server-side cache (cross-device consistency)
    // Use the client's local date if provided, so all devices in the same timezone
    // get the same horoscope regardless of when they hit the UTC boundary.
    const localDate = (body as unknown as Record<string, unknown>).localDate as string | undefined;
    const todayStr = (localDate && /^\d{4}-\d{2}-\d{2}$/.test(localDate))
      ? localDate
      : new Date().toISOString().slice(0, 10);
    const forceRefresh = (body as unknown as Record<string, unknown>).forceRefresh === true;
    if (userId && !forceRefresh) {
      const cached = await getCachedHoroscope(userId, todayStr);
      if (cached) {
        return NextResponse.json(cached);
      }
    }

    if (!chart?.bigThree) {
      return NextResponse.json(
        { error: "No chart data provided." },
        { status: 400 }
      );
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "This is unavailable right now — this one is on us, not you. Please try again shortly." },
        { status: 500 }
      );
    }

    // Build the context
    const contextParts: string[] = [];
    // Which zodiac the numbers are in, first — so the reading never mixes systems.
    contextParts.push(chartSystemContext(chart));
    contextParts.push(buildChartBlock(chart, userName));
    contextParts.push(buildCelestialBlock(celestial, chart));
    if (transits) contextParts.push(buildTransitBlock(transits));

    // Add Lord of the Year context if available
    if (lordOfTheYear) {
      const loyBlock = [
        "\n## Lord of the Year (Annual Profection)",
        `This person is in a ${lordOfTheYear.profectionHouse}${["st","nd","rd"][lordOfTheYear.profectionHouse-1] || "th"} house profection year.`,
        `Their Lord of the Year is ${lordOfTheYear.planet} (rules ${expandSign(lordOfTheYear.profectionSign)}).`,
        `IMPORTANT: If today's transits involve ${lordOfTheYear.planet} in any way, lead with that — "${lordOfTheYear.planet} is your year, and today..." framing. Transits to the Lord of the Year hit harder and are more personally significant this year.`,
      ].join("\n");
      contextParts.push(loyBlock);
    }

    // Add variety hint to prevent repetitive stellium focus
    const LIFE_THEMES = [
      "identity, appearance, personal energy",
      "money, self-worth, what you value",
      "communication, siblings, learning, short trips",
      "home, family, roots, inner world",
      "creativity, romance, fun, self-expression",
      "health, routines, work, daily life",
      "relationships, partnerships, one-on-one connections",
      "transformation, intimacy, shared resources, endings",
      "travel, higher learning, beliefs, expansion",
      "career, public image, ambition, legacy",
      "friends, community, hopes, future vision",
      "spirituality, solitude, dreams, the unconscious",
    ];
    const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
    const themeIndex = dayOfYear % 12;
    const varietyHint = `\n\n## Today's focus suggestion\nToday, try to center the reading around themes of: ${LIFE_THEMES[themeIndex]}. Only override this if a transit is STRONGLY hitting a different area (within 1° orb).`;

    const fullSystem = `${HOROSCOPE_SYSTEM_PROMPT}\n\n---\n\n${contextParts.join("\n\n")}${varietyHint}`;

    const client = new Anthropic({ apiKey });

    const response = await createMessageResilient(client, {
      max_tokens: 512,
      system: fullSystem,
      messages: [
        {
          role: "user",
          content: `Write today's daily horoscope for ${userName || "this person"}. Remember: JSON only, grounded in the actual chart data above.`,
        },
      ],
    });

    // Bill before the parsing below can bail out — the tokens were spent
    // whether or not the JSON turned out to be usable.
    await meterMessage(userId, "horoscope", response, CLAUDE_MODEL);

    // Extract the text content
    const textBlock = response.content.find(b => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json(
        { error: "No response from AI." },
        { status: 500 }
      );
    }

    // Parse the JSON response
    let parsed: { headline: string; horoscope: string; vibes: string[]; avoid: string[] };
    try {
      // Strip any markdown fencing if Claude added it despite instructions
      let raw = textBlock.text.trim();
      if (raw.startsWith("```")) {
        raw = raw.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
      }
      parsed = JSON.parse(raw);
    } catch {
      console.error("Failed to parse horoscope JSON:", textBlock.text);
      return NextResponse.json(
        { error: "Failed to parse horoscope response." },
        { status: 500 }
      );
    }

    // Validate shape
    if (!parsed.headline) parsed.headline = "Your day";
    if (!parsed.horoscope || !Array.isArray(parsed.vibes) || !Array.isArray(parsed.avoid)) {
      return NextResponse.json(
        { error: "Invalid horoscope format." },
        { status: 500 }
      );
    }

    const result = {
      headline: parsed.headline,
      horoscope: parsed.horoscope,
      vibes: parsed.vibes.slice(0, 4),
      avoid: parsed.avoid.slice(0, 4),
      generatedAt: new Date().toISOString(),
    };

    // Cache server-side for cross-device consistency
    if (userId) {
      setCachedHoroscope(userId, todayStr, result);
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error("Horoscope error:", errMsg, error);
    // Don't leak internal/provider error detail to the client.
    return NextResponse.json(
      { error: "Couldn't generate your horoscope right now." },
      { status: 500 }
    );
  }
}

export const POST = withCors(handlePOST);
export const OPTIONS = corsPreflight;
