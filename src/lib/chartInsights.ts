/**
 * Chart Insights — human-readable interpretations for chart analysis findings.
 *
 * Each function takes raw analysis results and returns interpretation text
 * in plain language. No astro-jargon without explanation.
 */

import { HOUSE_THEMES, PLANET_THEMES, calledAs, calledMid, themesOf } from "./chartWheel/themes";

/* ─── Types ─── */

export interface PatternInterpretation {
  title: string;
  emoji: string;
  summary: string;
  detail: string;
}

export interface CriticalDegreeInterpretation {
  title: string;
  summary: string;
}

export interface DignityInterpretation {
  label: string;
  emoji: string;
  summary: string;
}

export interface MoonPhaseInterpretation {
  emoji: string;
  title: string;
  summary: string;
}

export interface SectInterpretation {
  title: string;
  summary: string;
}

export interface BalanceInterpretation {
  summary: string;
}

export interface HouseInterpretation {
  summary: string;
}

export interface AngularInterpretation {
  summary: string;
}

export interface RetrogradeInterpretation {
  summary: string;
}

/* ─── 1. Pattern Interpretations ─── */

const PATTERNS: Record<string, PatternInterpretation> = {
  stellium: {
    title: "Concentrated power",
    emoji: "🔥",
    summary:
      "When 3+ planets cluster in one sign or house, that area of life gets ALL your energy.",
    detail:
      "It's your superpower and your obsession. The house and sign where the stellium falls is where you pour everything — talent, attention, anxiety, ambition. Other areas of life might feel neglected because this one demands so much of you. The upside: unmatched depth and expertise in that domain. The downside: tunnel vision.",
  },
  "t-square": {
    title: "Productive tension",
    emoji: "⚡",
    summary:
      "Three planets locked in a triangle of friction. The apex planet is where all the pressure lands.",
    detail:
      "And where your biggest growth happens. T-squares are restless — they won't let you coast. The two planets in opposition create a constant push-pull, and the apex planet gets squeezed by both sides. It's uncomfortable, but it's the engine that drives achievement. Most high-performers have one. You don't get to relax here — but you get to be extraordinary.",
  },
  "grand-trine": {
    title: "Natural talent",
    emoji: "🌊",
    summary:
      "Three planets flowing effortlessly in the same element. This is what comes easy to you.",
    detail:
      "Almost too easy. Grand trines represent gifts you were born with — abilities that feel so natural you might not even recognize them as special. The risk is coasting: because this energy flows without effort, you may never fully develop it. The trine needs a challenge (usually from a square or opposition elsewhere) to activate its potential. Without friction, talent stays latent.",
  },
  yod: {
    title: "A pointed calling",
    emoji: "☝️",
    summary:
      "Two planets funnel their energy into one focal point through uncomfortable angles.",
    detail:
      "You can't ignore what the Yod points to — it's your mission, whether you like it or not. The apex planet feels fated, non-negotiable. The two base planets cooperate to push energy toward it through awkward angles that demand constant adjustment. People with Yods often feel a sense of purpose they can't quite articulate until midlife. It's not comfortable. It is meaningful.",
  },
  kite: {
    title: "Talent with direction",
    emoji: "🪁",
    summary:
      "A grand trine that actually goes somewhere, thanks to an opposition that gives it purpose.",
    detail:
      "You have gifts AND the drive to use them. The opposition creates tension within the flowing trine — a specific goal or relationship that channels all that effortless energy toward something concrete. This is one of the most productive patterns in a chart: natural ability plus motivation. The planet opposite the apex of the kite is your focal point — where everything comes together.",
  },
  "grand-cross": {
    title: "The pressure cooker",
    emoji: "✚",
    summary:
      "Four planets in maximum tension. Everything pulls in a different direction.",
    detail:
      "It's exhausting and it produces extraordinary people. A grand cross is two oppositions that also square each other — cardinal, fixed, or mutable. The pressure is constant and comes from all sides. There's no easy release valve. But the people who carry this pattern develop incredible resilience, resourcefulness, and multi-dimensional competence. You learn to hold contradictions because you have no other choice.",
  },
  "mystic-rectangle": {
    title: "Structured flow",
    emoji: "🔷",
    summary:
      "Two oppositions held together by trines and sextiles. Tension exists, but it's productive.",
    detail:
      "Like a well-designed bridge — it carries weight precisely because of how the forces balance. The oppositions provide awareness and drive; the trines and sextiles provide outlets and resolution. This pattern gives you the ability to see both sides of any situation AND find workable solutions. It's practical wisdom built into your chart's architecture.",
  },
};

export function getPatternInterpretation(
  pattern: string
): PatternInterpretation | undefined {
  return PATTERNS[pattern.toLowerCase()];
}

/* ─── 2. Critical Degree Interpretations ─── */

export function getCriticalDegreeInterpretation(
  type: string,
  planet: string,
  sign: string
): CriticalDegreeInterpretation {
  const The = calledAs(planet), the = calledMid(planet), is = PLANET_THEMES[planet]?.is ?? `what ${the} stands for`;
  switch (type.toLowerCase()) {
    case "anaretic":
      return {
        title: "Last call",
        summary: `${The} was at the very last degree of ${sign} when you were born, about to change signs. You may feel in a hurry about ${is}, a bit like the last few minutes of a test. You may also find that you already know more about them than you think.`,
      };
    case "zero":
    case "zero-degree":
      return {
        title: "Fresh start",
        summary: `${The} had only just moved into ${sign} when you were born. With ${is}, you may feel like it's your first day at a new job: keen, a little awkward, and learning as you go. That beginner's feeling keeps you curious.`,
      };
    case "critical":
    case "critical-cardinal":
      return {
        title: "Turning point",
        summary: `Each sign has 30 degrees, and older astrology books mark a few of them as standing out. ${The} sits at one in a starter sign, a sign that likes to begin things. When something new starts in your life, it often has to do with ${is}.`,
      };
    case "critical-fixed":
      return {
        title: "Power degree",
        summary: `Each sign has 30 degrees, and older astrology books mark a few of them as standing out. ${The} sits at one in a sustainer sign, a sign that keeps going. You tend to stay with your choices about ${is}, so take your time before you say yes.`,
      };
    case "critical-mutable":
      return {
        title: "Crossroads",
        summary: `Each sign has 30 degrees, and older astrology books mark a few of them as standing out. ${The} sits at one in an adapter sign, a sign that likes to keep its options open. Your bigger choices often have to do with ${is}, and it's fine to change your mind.`,
      };
    case "cazimi":
      return {
        title: "Hidden gift",
        summary: `${The} was almost exactly where the Sun was when you were born, which is rare. Astrologers usually read a planet near the Sun as harder to notice, but one this close counts as a strength. ${The}'s themes are ${is}, and you may be better at them than you realize.`,
      };
    case "combust":
      return {
        title: "Overshadowed",
        summary: `${The} was very close to the Sun in the sky when you were born. The Sun is so bright that nobody could have seen it. The Sun stands for who you are, so ${is} can feel like just who you are. You may not notice them until someone else points them out.`,
      };
    case "under-the-beams":
      return {
        title: "In the Sun's shadow",
        summary: `${The} was near enough to the Sun that it was hard to see when you were born. ${The}'s themes are ${is}. They matter to you, and it can take some effort to get them across to other people.`,
      };
    default:
      return {
        title: "Notable degree",
        summary: `${planet} in ${sign} sits at a significant degree that adds emphasis to this placement.`,
      };
  }
}

/* ─── 3. Dignity Interpretations ─── */

export function getDignityInterpretation(
  planet: string,
  dignity: string,
  sign: string
): DignityInterpretation {
  switch (dignity.toLowerCase()) {
    case "domicile":
      return {
        label: "At home",
        emoji: "🏠",
        summary: `${planet} in ${sign} is in its own territory. It operates at full strength, comfortable and effective. Think of it as a chef in their own kitchen — every tool is where it should be, every recipe is second nature. This planet does its job well without extra effort.`,
      };
    case "exaltation":
      return {
        label: "Honored guest",
        emoji: "👑",
        summary: `${planet} in ${sign} is elevated, empowered, performing at its best. Like being given the keynote speech — this planet shines here. The sign brings out the highest expression of what the planet can do. It's not home, but it's the place where it's most celebrated.`,
      };
    case "detriment":
      return {
        label: "Working against the grain",
        emoji: "🔧",
        summary: `${planet} in ${sign} is in uncomfortable territory — the opposite of where it's strongest. It still works, but it has to work harder. The friction creates character. You might handle ${PLANET_THEMES[planet]?.is ?? "it"} in your own way, or feel like you're doing them the hard way. That's not failure — it's originality forged under pressure.`,
      };
    case "fall":
      return {
        label: "Struggling",
        emoji: "🪨",
        summary: `${planet} in ${sign} is at its lowest conventional power. It covers ${PLANET_THEMES[planet]?.is ?? "part of your life"}, and these can take you longer to feel good at than they take other people. What you learn by practicing, nobody can take from you.`,
      };
    default:
      return {
        label: "Peregrine",
        emoji: "🧭",
        summary: `${planet} in ${sign} has no special dignity — it's a wanderer, operating on its own terms. Not strengthened, not weakened. It expresses itself neutrally, shaped more by aspects and house placement than by sign affinity.`,
      };
  }
}

/* ─── 4. Moon Phase Interpretations ─── */

const MOON_PHASES: Record<string, MoonPhaseInterpretation> = {
  "new-moon": {
    emoji: "🌑",
    title: "The Seed",
    summary:
      "You were born at a beginning. Your life pattern is about initiating, starting fresh, planting seeds others will harvest. You're a natural pioneer — instinctive, subjective, driven by impulse rather than precedent. You trust your gut because you have to; there's no map where you're going.",
  },
  "waxing-crescent": {
    emoji: "🌒",
    title: "The Sprout",
    summary:
      "You were born into momentum. Your life is about pushing forward against resistance, building something from a tiny impulse into reality. There's a struggle here — the seed is breaking through soil — but also unstoppable determination. You don't quit when things get hard; you push harder.",
  },
  "first-quarter": {
    emoji: "🌓",
    title: "The Builder",
    summary:
      "You were born at a crisis point. Your life involves decisive action, turning points, and the courage to commit when others hesitate. You're built for moments that require choice — the kind where you can't go back. Indecision is your enemy; action is your medicine.",
  },
  "waxing-gibbous": {
    emoji: "🌔",
    title: "The Refiner",
    summary:
      "You were born in the polishing phase. Your life is about perfecting, analyzing, and preparing something for its moment in the spotlight. You see what's almost right and know exactly how to fix it. Your gift is refinement — taking the good and making it great.",
  },
  "full-moon": {
    emoji: "🌕",
    title: "The Illuminator",
    summary:
      "You were born at maximum light. Your life is about relationships, awareness, and bringing things to their fullest expression. You live out loud — your internal world is visible to others whether you intend it or not. Objectivity and partnership are your path to self-knowledge.",
  },
  "waning-gibbous": {
    emoji: "🌖",
    title: "The Teacher",
    summary:
      "You were born in the sharing phase. Your life is about distributing wisdom, mentoring, and giving back what you've learned. You process experience by explaining it — to yourself and others. Knowledge isn't real to you until you've shared it.",
  },
  "last-quarter": {
    emoji: "🌗",
    title: "The Revolutionary",
    summary:
      "You were born at another crisis. Your life involves tearing down what no longer works and clearing space for what comes next. You have an instinct for what's outlived its usefulness — systems, beliefs, relationships. You're the one who says 'this isn't working' when everyone else is still pretending.",
  },
  balsamic: {
    emoji: "🌘",
    title: "The Mystic",
    summary:
      "You were born in the dark of the moon. Your life is about endings, release, and preparing the soil for the next cycle. You carry old-soul energy — a sense that you've been here before and you're tying up loose ends. Solitude feeds you. You see what others miss because you're looking at a different layer of reality.",
  },
};

export function getMoonPhaseInterpretation(
  phase: string
): MoonPhaseInterpretation | undefined {
  return MOON_PHASES[phase.toLowerCase().replace(/\s+/g, "-")];
}

/* ─── 5. Sect Interpretation ─── */

export function getSectInterpretation(isDayChart: boolean): SectInterpretation {
  if (isDayChart) {
    return {
      title: "Day chart",
      summary:
        "You were born during the day, so the Sun is your guide. Jupiter is your luckiest planet — your best source of opportunities and growth. Mars is the planet that asks the most of you, so anger, rushing and conflict are where the hard lessons show up. Saturn is steadier for you than for people born at night. You thrive when things are clear, visible, and out in the open. Conscious effort works better for you than intuition alone.",
    };
  }
  return {
    title: "Night chart",
    summary:
      "You were born at night, so the Moon is your guide. Venus is your luckiest planet — your best source of pleasure, connection, and grace. Saturn is the planet that asks the most of you, so limits, delays and self-doubt are where the hard lessons show up. Mars is easier for you to use well than for people born during the day. You thrive on intuition, subtlety, and emotional intelligence. You read between the lines better than most.",
  };
}

/* ─── 6. Balance Interpretations ─── */

/** Two that are equally strong. Naming only one of them told nearly 3 in 10 people half the story. */
const tied = (what: string, keys: string[], text: Record<string, string>) =>
  `Your two strongest ${what} are tied: ${keys.join(" and ")}.\n\n${keys.map((k) => text[k]).join("\n\n")}`;
/** The words the bars beside this text use. */
const MODE_NAME: Record<string, string> = { cardinal: "starter", fixed: "sustainer", mutable: "adapter" };

const ELEMENT_DOMINANT: Record<string, string> = {
  fire:
    "You lead with passion, action, and inspiration. You might burn hot and fast — quick to ignite, quick to move on. Your energy is contagious but it needs fuel and direction to sustain.",
  earth:
    "You're practical, grounded, results-oriented. You build things that last. The tangible world is where you feel most real — what you can touch, measure, and produce. Patience is your secret weapon.",
  air:
    "You're intellectual, social, idea-driven. You connect dots others miss and communicate with natural ease. Your mind moves fast; the challenge is landing somewhere long enough to build.",
  water:
    "You're emotionally intelligent, intuitive, empathetic. You feel everything — yours and everyone else's. Your depth is your power, but you need boundaries to keep from drowning in other people's weather.",
};

const ELEMENT_LACKING: Record<string, string> = {
  fire:
    "Initiative and confidence need conscious cultivation. You might hesitate where others leap, or struggle to advocate for yourself. The fix isn't faking boldness — it's finding what genuinely lights you up and letting that be your engine.",
  earth:
    "Grounding and follow-through are growth areas. Great ideas might stay ideas; practical details might bore you. Building routines and honoring the physical world (body, finances, schedules) is your work.",
  air:
    "Communication and objectivity require effort. You might feel things deeply but struggle to articulate them, or get so caught up in experience that perspective is hard to find. Writing things down helps.",
  water:
    "Emotional attunement and vulnerability are your edge work. You might intellectualize feelings or push through discomfort without processing it. Learning to sit with emotion — without fixing, explaining, or escaping — is where your growth lives.",
};

export function getElementBalanceInterpretation(balance: {
  /** The strongest element, or every one that ties for it. */
  dominant: string[];
  lacking: string[];
}): BalanceInterpretation {
  const parts: string[] = [];
  if (balance.dominant.length === 1) parts.push(ELEMENT_DOMINANT[balance.dominant[0]]);
  if (balance.dominant.length === 2) parts.push(tied("elements", balance.dominant, ELEMENT_DOMINANT));
  parts.push(...balance.lacking.map((key) => `You have no planets in ${key} signs. ${ELEMENT_LACKING[key]}`));

  return { summary: parts.filter(Boolean).join("\n\n") || "Your elemental balance is relatively even — no single element dominates or is noticeably absent." };
}

const MODALITY_DOMINANT: Record<string, string> = {
  cardinal:
    "You initiate. You start things. Leadership comes naturally — you see what needs to happen and you move first. The risk: starting more than you finish, or bulldozing others in your urgency to begin.",
  fixed:
    "You sustain. You're persistent, loyal, sometimes stubborn. You finish what you start and hold the line when others waver. The risk: rigidity, resistance to necessary change, holding on past the point of usefulness.",
  mutable:
    "You adapt. You're flexible, versatile, sometimes scattered. You're the bridge between endings and beginnings — able to shift shape as circumstances demand. The risk: inconsistency, people-pleasing, losing yourself in constant adjustment.",
};

export function getModalityBalanceInterpretation(balance: {
  dominant: string[];
}): BalanceInterpretation {
  if (balance.dominant.length === 1) return { summary: MODALITY_DOMINANT[balance.dominant[0]] };
  if (balance.dominant.length === 2) return { summary: tied("modes", balance.dominant.map((m) => MODE_NAME[m]), Object.fromEntries(balance.dominant.map((m) => [MODE_NAME[m], MODALITY_DOMINANT[m]]))) };
  return { summary: "Your modality balance is relatively even — you can initiate, sustain, and adapt with roughly equal facility." };
}

/* ─── 7. House Marker Interpretations ─── */

/** What it's like to have several planets in one house. */
const HOUSE_CROWDED: Record<number, string> = {
  1: "You may think a lot about who you are and how you come across, and people tend to remember meeting you.",
  2: "Earning your own way may matter a great deal to you, and money can feel tied to how you feel about yourself.",
  3: "You may always be in the middle of a conversation, a book or an errand, and you learn by talking.",
  4: "What happens at home can decide how everything else feels, so a calm home is worth the effort.",
  5: "You need time to play, make things and be romantic, and life feels dull to you without it.",
  6: "You may feel best when you're useful, so remember that rest belongs on the list too.",
  7: "You learn a lot about yourself through other people, and big decisions feel better when you talk them over with someone.",
  8: "You may be drawn to serious subjects that other people avoid, and trust means a lot to you.",
  9: "You may always be planning the next trip or class, and you need your life to mean something.",
  10: "What you do for work may matter a lot to you, and so does being respected for it.",
  11: "You're often at your best in a group, and your friends can feel like family.",
  12: "You need more quiet than most people, and a lot goes on in your head that nobody sees.",
};

export function getHouseEmphasisInterpretation(house: number): HouseInterpretation {
  const t = HOUSE_THEMES[house];
  return { summary: t ? `This house is about ${t.is}. It shows up ${t.day}. ${HOUSE_CROWDED[house]}` : "This part of your chart gets a lot of your attention." };
}

export function getAngularPlanetInterpretation(
  planet: string,
  type: "angular" | "cadent" = "angular"
): AngularInterpretation {
  if (type === "angular") {
    return {
      summary: `${planet} sits at one of the four most powerful points in your chart — the spots that govern your identity, relationships, career, and private life. This makes ${themesOf(planet)} easy to see in you. Other people tend to notice them soon after they meet you.`,
    };
  }
  return {
    summary: `${calledAs(planet)} works behind the scenes in your chart. You tend to feel ${themesOf(planet)} more than other people see them. It matters as much as your other planets do.`,
  };
}

/* ─── 8. Retrograde Interpretations ─── */

const RETROGRADES: Record<string, string> = {
  mercury:
    "You process differently. Internal thinker, often brilliant but misunderstood communicator. You revise and refine ideas others rush through. Your first draft isn't your best — your third is. You might say things backward, think in spirals, or need extra time to articulate what you know. That's not a deficit; it's depth.",
  venus:
    "You love differently. Your relationship patterns don't follow the standard script. You may revisit past relationships or have unconventional values around beauty, pleasure, and connection. What you find attractive, how you show affection, what you consider worthy — it's all slightly off the beaten path. That's not broken; it's original.",
  mars:
    "You assert differently. Your anger goes inward before it goes outward. You're strategic rather than impulsive, but that bottled energy needs release. You might struggle with direct confrontation or find that your drive operates in bursts rather than steady flames. Physical outlets and conscious anger work are essential, not optional.",
  jupiter:
    "You grow differently. Expansion happens internally before it shows externally. You might question conventional definitions of success or feel that abundance comes in waves rather than steady accumulation. Your philosophical development is rich but private.",
  saturn:
    "You structure differently. Authority and discipline are things you had to figure out on your own terms — external rules never quite fit. You might bloom later in life, or find that your relationship to responsibility is complex and self-directed.",
};

export function getRetrogradeInterpretation(
  planet: string
): RetrogradeInterpretation {
  const key = planet.toLowerCase();
  return {
    summary: RETROGRADES[key] || `${calledAs(planet)} looked like it was moving backward when you were born. You tend to work through ${themesOf(planet)} privately, and go back over them more than once, before other people see it.`,
  };
}

/* ─── 9. Other Markers ─── */

export function getMutualReceptionInterpretation(planet1: string, sign1: string, planet2: string, sign2: string): { title: string; summary: string } {
  return {
    title: "Planets helping each other",
    summary: `Every sign has a planet that looks after it. ${calledAs(planet1)} is in ${sign1}, which ${calledMid(planet2)} looks after, and ${calledMid(planet2)} is in ${sign2}, which ${calledMid(planet1)} looks after. It's like two friends who have keys to each other's homes. ${calledAs(planet1)} stands for ${PLANET_THEMES[planet1]?.short}. ${calledAs(planet2)} stands for ${PLANET_THEMES[planet2]?.short}. When one of these is going badly in your life, time spent on the other often helps.`,
  };
}

export function getFinalDispositorInterpretation(planet: string): { title: string; summary: string } {
  return {
    title: "Your chart's boss",
    summary: `Every sign has a planet that looks after it. If you follow that trail from each of your planets, you always end up at ${calledMid(planet)}, so ${calledMid(planet)} has a say in everything. When you make time for ${PLANET_THEMES[planet]?.is ?? `what ${planet} stands for`}, the rest of your life tends to run better. When you neglect them, other things can feel harder too. About one chart in five has a single planet in charge like this.`,
  };
}

export function getSingletonInterpretation(planet: string, type: string): { title: string; summary: string } {
  const group = type === "element" ? "Each sign belongs to one of four groups called elements: fire, earth, air and water. Your other planets are all in the other three"
    : type === "modality" ? "Each sign is a starter, a sustainer or an adapter. Your other planets are all in the other two groups"
    : "Your other planets are all on the other side of your chart";
  return {
    title: "The odd one out",
    summary: `${group}, and ${calledMid(planet)} is alone in its own. Astrologers read a planet like that as carrying extra weight, because it does that whole job by itself. You may lean on it a lot, or feel that this part of you doesn't quite match the rest. Both are normal.`,
  };
}

export function getUnaspectedInterpretation(planet: string): { title: string; summary: string } {
  return {
    title: "A planet on its own",
    summary: `Most planets sit at angles that link them to other planets, so the parts of you they stand for work together. ${calledAs(planet)} has none of the main links in your chart, so it works separately. That doesn't make it weak. It tends to be fully on or fully off, because nothing else in your chart steadies it or sets it going. Some people build a real strength out of a planet like this, because it isn't mixed with anything else.`,
  };
}
