/**
 * What Dolly needs in front of her for one question.
 *
 * She can see everything a person keeps in Mapped (asked for Dec 14 2026), and
 * until now all of it travelled with every message: each person's whole chart,
 * six people's transits, the full Human Design chart, the guide to every
 * screen. Someone with nine people on their map paid for nine charts to ask
 * what the sky is doing today.
 *
 * Now the chart, the numbers and a line about each person always travel, and
 * the long sections travel when the question calls for them. Two things keep
 * that from making her forget:
 *
 *   1. This file leans towards sending. A question it can't place, or one in
 *      another language, gets everything about them. One about "we" with
 *      nobody named gets everybody.
 *   2. Whatever was left out is listed for her, and she can open it herself
 *      before she answers (OPEN_SECTION_TOOL, run by lib/dolly/replyStream).
 *
 * Pure and synchronous, so it is tested without a model.
 */

export const OPENABLE_SECTIONS = ["people", "journal", "human_design", "activity", "horoscope", "app_guide"] as const;
export type OpenableSection = (typeof OPENABLE_SECTIONS)[number];

/** A section shorter than this always travels: leaving it out would save next to nothing. */
export const SMALL_SECTION_CHARS = 2_500;

export interface PlanPerson { name: string; relationship?: string | null }
export interface PlanTurn { role: string; content: string }

export interface ContextPlan {
  sections: ReadonlySet<OpenableSection>;
  /** Whose full chart and compatibility to send. Names as saved. */
  people: readonly string[];
  /** Whether those people's transits come too. */
  peopleTransits: boolean;
  /** True when the question couldn't be placed and everything was sent. */
  unsure: boolean;
}

// ── Reading the question ──────────────────────────────────────────────────────

/** How far back a follow-up ("and him?", "why?") can point. */
const LOOK_BACK_TURNS = 4;

const TOPIC: Record<Exclude<OpenableSection, "people">, RegExp> = {
  journal: /\b(journal\w*|diary|wrote|written|writing|entry|entries|reflect\w*|feel\w*|felt|mood\w*|emotion\w*|lately|recently|patterns?|repeat\w*|stuck|stress\w*|anxi\w*|overwhelm\w*|sad|lonely|angry|anger|cry\w*|grie\w*|tired|burn ?out|burnt|going on|on my mind|struggl\w*|blind spot|about me|about myself|who i am|know me|remember|this year|this month|past few)\b/i,
  human_design: /\b(human design|body ?graph|hd|my type|strategy|authority|profile|gates?|channels?|cent(?:er|re)s?|incarnation|not[- ]self|signature|generator|projector|manifest(?:or|ing generator)|reflector|sacral|splenic|spleen|solar plexus|circuit\w*|open or defined|defined|undefined|deconditioning|decid\w*|decision\w*|choos\w*|choice\w*|should i|energy|who i am|about myself|about me)\b/i,
  activity: /\b(tarot|oracle|cards?|pull\w*|drew|spreads?|decks?|readings?|reversed|rituals?|spells?|ceremon\w*|palms?|hands?|heart line|head line|life line|fate line|archetypes?|spirit animal|animals?|deit\w*|god|goddess\w*|characters?|match\w*|courses?|lessons?|class\w*|stud\w*|learn\w*|certificates?|quiz\w*|reflections?|patterns?|repeat\w*|history|done|been doing|practice\w*|who i am|about myself|about me|know me|remember|(?:ace|two|three|four|five|six|seven|eight|nine|ten|page|knight|queen|king) of (?:cups|swords|wands|pentacles))\b/i,
  horoscope: /\b(horoscope\w*|today\w*|tonight|this morning|daily|my day|right now|lean in|lean into|avoid|go easy|home screen|the app said|it said|my reading|sky|week)\b/i,
  app_guide: /\b(app|mapped|screens?|pages?|tabs?|menus?|buttons?|icons?|settings?|accounts?|notif\w*|reminders?|remind me|alerts?|subscri\w*|free trial|my (?:plan|trial)|refund\w*|billing|export\w*|download\w*|upload\w*|delete\w*|(?:log|sign) (?:in|out)|password|bug|broken|not working|doesn'?t work|won'?t (?:load|open|save)|wizard|rectif\w*|astrocartography|deck store|what can you|where (?:do|can|is|are|did) (?:i|the|my)|(?:how (?:do|can|would) i|how to|can i|can you) (?:add|edit|change|remove|save|share|see|find|use|turn|cancel|get to|open|set|track|invite|connect|send|print|switch|update|buy|look up))\b/i,
};

/** Subjects she can answer from what always travels plus the knowledge search. */
const ALWAYS_COVERED = /\b(chart|natal|placements?|planets?|sun|moon|rising|ascendant|midheaven|mercury|venus|mars|jupiter|saturn|uranus|neptune|pluto|chiron|lilith|nodes?|juno|ceres|vesta|pallas|aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces|houses?|aspects?|transits?|retrogrades?|eclipses?|full moon|new moon|sky|zodiac|astrolog\w*|numerolog\w*|life path|personal (?:year|month|day)|expression number|soul urge|chinese zodiac|year of the|career|work|job|money|purpose|love|dating|single|birthday|solar return|profection\w*|stellium|yod|trine|square|dominant|element|crystals?|herbs?|oils?|chakras?|runes?|dreams?|meditat\w*|candles?|altar|sabbat|yule|samhain|beltane|solstice|equinox)\b/i;

/** Someone other than them is in the question. */
const ABOUT_PEOPLE = /\b(relationships?|partners?|husband|wife|spouse|boyfriend|girlfriend|fianc[eé]e?|ex|exes|crush|marriage|married|compatib\w*|synastry|composite|famil\w*|parents?|mom|mum|mam[aá]|mother|dad|father|sisters?|brothers?|siblings?|daughters?|sons?|kids?|child(?:ren)?|cousins?|aunts?|uncles?|grand\w+|niece|nephew|friends?|friendship\w*|roommates?|boss|co-?workers?|in-laws?|everyone|everybody|people|whose|who (?:should|would|do|among|in my)|between us|we|us|our|ours|he|him|his|she|her|hers|they|them|their|both|together|argument|argu\w*|fight\w*|break ?up|conversation)\b/i;

/** Words that point at the whole map rather than one person. */
const WHOLE_MAP = /\b(everyone|everybody|all of (?:them|us)|people in my life|my people|my map|famil\w*|parents|siblings|friends|kids|children|who(?:se)?|most compatible|compatib\w* with)\b/i;

const TIMING = /\b(when|now|lately|today|tonight|tomorrow|this|next|week|month|year|20\d\d|going|coming|upcoming|soon|season|timing|transits?|sky|forecast|retrograde|eclipse|happening|dealing|doing|okay|up with|through)\b/i;

/** A message with none of these and several words is most likely not in English. */
const ENGLISH = /\b(the|a|an|is|are|am|was|were|do|does|did|i|i'?m|me|my|you|your|it|to|of|in|on|for|and|or|but|what|what'?s|how|why|who|when|where|which|should|can|could|would|will|have|has|about|with|tell|help|yes|no|ok|okay|thanks?|please|more|that|this)\b/i;

/** Nothing in it but "go on": what it needs is whatever the last answer was about. */
const BARE = /^(?:(?:hi|hey|hello|good (?:morning|afternoon|evening|night)|hm+|mhm|ye[sap]h?|yep|no|nope|ok(?:ay)?|sure|thanks?|thank you|wow|lol|ha(?:ha)*|really|please|(?:tell me|say) more|more|go on|continue|keep going|and|why|how so|how come|what else|what do you mean|i see|got it|cool|nice|love that|interesting|dolly|so much|that|about that)[\s.,!?…]*)+$/i;

const RELATION_WORDS: readonly (readonly string[])[] = [
  ["mother", "mom", "mum", "mommy", "mama", "mama's", "momma"],
  ["father", "dad", "daddy", "papa", "pop"],
  ["partner", "husband", "wife", "spouse", "boyfriend", "girlfriend", "fiance", "fiancé", "fiancée", "fiancee", "other half"],
  ["sister", "sis", "sibling"],
  ["brother", "bro", "sibling"],
  ["daughter", "child", "kid"],
  ["son", "child", "kid"],
  ["grandmother", "grandma", "nana", "granny"],
  ["grandfather", "grandpa", "granddad"],
  ["friend", "best friend", "bestie"],
  ["boss", "manager"],
  ["coworker", "co-worker", "colleague"],
  ["ex", "ex-husband", "ex-wife", "ex-boyfriend", "ex-girlfriend"],
  ["cousin"], ["aunt", "auntie"], ["uncle"], ["roommate"], ["niece"], ["nephew"], ["crush"],
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const hasWord = (text: string, word: string, flags = "iu") =>
  new RegExp(`(?<![\\p{L}\\p{N}])${esc(word)}(?![\\p{L}\\p{N}])`, flags).test(text);

/** People a piece of text names, by any part of their name or by who they are. */
export function peopleNamed(text: string, people: readonly PlanPerson[]): string[] {
  if (!text) return [];
  return people.filter((p) => {
    const full = p.name?.trim();
    if (!full) return false;
    if (hasWord(text, full)) return true;
    // Any one part of the name, however it was typed. Sending a chart because
    // "will" was the verb costs half a cent; missing Will is the real mistake.
    if (full.split(/\s+/).some((part) => part.length >= 2 && hasWord(text, part))) return true;
    const rel = (p.relationship ?? "").toLowerCase().trim();
    if (!rel) return false;
    const words = RELATION_WORDS.filter((g) => g.some((w) => hasWord(rel, w))).flat();
    return [rel, ...words].some((w) => w.length >= 2 && hasWord(text, w));
  }).map((p) => p.name);
}

export function planContext(input: {
  message: string;
  history?: readonly PlanTurn[];
  people?: readonly PlanPerson[];
}): ContextPlan {
  const message = input.message ?? "";
  const people = input.people ?? [];
  const recent = (input.history ?? []).slice(-LOOK_BACK_TURNS).filter((t) => typeof t?.content === "string");
  // Topics come from their own words; her long answers mention everything and
  // would switch every section on. Names are looked for in both.
  const asked = [...recent.filter((t) => t.role === "user").map((t) => t.content), message].join("\n");
  const said = [...recent.map((t) => t.content), message].join("\n");

  const words = message.trim().split(/\s+/).filter(Boolean);
  const bare = BARE.test(message.trim());
  const foreign = !bare && words.length >= 3 && !ENGLISH.test(message);

  const sections = new Set<OpenableSection>();
  const about = bare ? said : asked;
  for (const [id, re] of Object.entries(TOPIC) as [keyof typeof TOPIC, RegExp][]) if (re.test(about)) sections.add(id);

  const namedNow = peopleNamed(message, people);
  const aboutPeople = ABOUT_PEOPLE.test(message);
  let wanted: string[] = namedNow.length ? namedNow : [];
  if (!namedNow.length) {
    const earlier = peopleNamed(said, people);
    // "What about him?" after a question about Ben means Ben. With nobody in
    // sight, "why do we keep fighting" could be about any of them.
    if (earlier.length) wanted = earlier;
    else if (aboutPeople) wanted = people.map((p) => p.name);
  }
  if (WHOLE_MAP.test(message)) wanted = people.map((p) => p.name);

  const placed = bare || sections.size > 0 || wanted.length > 0 || aboutPeople || ALWAYS_COVERED.test(asked);
  const unsure = foreign || !placed;
  if (unsure) {
    // Everything about THEM. The app guide is the one thing she opens herself:
    // it is the longest section and the same for everyone.
    for (const id of OPENABLE_SECTIONS) if (id !== "app_guide") sections.add(id);
    wanted = people.map((p) => p.name);
  }
  if (wanted.length) sections.add("people");

  return {
    sections,
    people: wanted,
    peopleTransits: wanted.length > 0 && (unsure || wanted.length <= 2 || TIMING.test(message)),
    unsure,
  };
}

// ── What was left out, and how she opens it ───────────────────────────────────

/** Same for every reader, so it is part of the shared, cached prefix. */
export const OPEN_SECTION_TOOL = {
  name: "open_section",
  description:
    "Open one more part of what this person keeps in Mapped, or the guide to the app's screens. "
    + "Use it when their question needs something listed under \"Also on file\" that isn't already in front of you. "
    + "Call it before you write anything to them. If what you have already answers the question, don't call it.",
  input_schema: {
    type: "object" as const,
    properties: {
      section: {
        type: "string",
        enum: [...OPENABLE_SECTIONS],
        description:
          "people: full charts, compatibility and transits for the people named in `names`. journal: their journal entries. "
          + "human_design: centers, channels, gates and cross. activity: tarot pulls, rituals, palm readings, personality matches, reflections, Learn. "
          + "horoscope: what the app showed them today. app_guide: how every screen in Mapped works.",
      },
      names: {
        type: "array",
        items: { type: "string" },
        description: "For people only: whose details to open, as their names appear under Also on file. Leave it out for everyone.",
      },
    },
    required: ["section"],
  },
};

/** The list of what exists, always sent, so nothing she can open is a surprise. */
export function buildOnFileList(have: Partial<Record<OpenableSection, string>>): string {
  const lines = OPENABLE_SECTIONS.filter((id) => have[id]).map((id) => `- ${id}: ${have[id]}`);
  if (!lines.length) return "";
  return "\n## Also on file\n"
    + "You have all of this. Mapped puts the parts a question needs in front of their message. If you need one that isn't there, open it with open_section first, then answer. "
    + "Never say you can't see it, never say you'd have to look it up, and never ask them to tell you something it would hold.\n"
    + lines.join("\n");
}

const OPEN_TAG = "<from_mapped>";
const CLOSE_TAG = "</from_mapped>";

/** What was picked for this question, wrapped so it can't be read as their words. */
export function wrapTurnContext(parts: readonly string[]): string {
  const text = parts.filter((p) => p?.trim()).join("\n");
  return text ? `${OPEN_TAG}\n${text}\n${CLOSE_TAG}` : "";
}

/** Their message can't open or close the block Mapped writes. */
export function stripContextTags(text: string): string {
  return text.replace(/<\/?\s*from_mapped\s*>/gi, "");
}
