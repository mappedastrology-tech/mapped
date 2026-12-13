/**
 * Tarot Card Database — all 78 cards with keywords, correspondences, and spread
 * definitions. The meanings themselves come from tarotMeanings.ts.
 */

import { REVERSAL_RATE } from "./tarotDraw";
import { tarotMeanings } from "./tarotMeanings";

/* ═══════════════════════════════════════════
   Types
   ═══════════════════════════════════════════ */

export type Suit = "major" | "wands" | "cups" | "swords" | "pentacles";

export interface TarotCard {
  id: string;                // e.g. "major-0", "wands-1", "cups-queen"
  name: string;              // e.g. "The Fool", "Ace of Wands"
  number: number;            // 0-21 for major, 1-14 for minor (11=Page,12=Knight,13=Queen,14=King)
  suit: Suit;
  arcana: "major" | "minor";
  uprightKeywords: string[];
  reversedKeywords: string[];
  uprightMeaning: string;
  reversedMeaning: string;
  element?: string;          // Fire, Water, Air, Earth
  planet?: string;           // Astrological association
  zodiac?: string;           // Zodiac sign association
}

export interface SpreadPosition {
  name: string;
  description: string;
  x: number;   // 0-100 percentage for layout
  y: number;   // 0-100 percentage for layout
}

export interface TarotSpread {
  id: string;
  name: string;
  cardCount: number;
  description: string;
  whenToUse: string;
  positions: SpreadPosition[];
}

export interface DrawnCard {
  card: TarotCard;
  reversed: boolean;
  revealed: boolean;
  positionIndex: number;
}

export interface OracleDeck {
  id: string;
  name: string;
  description: string;
  cardCount: number;
  price: number;           // in cents
  coverColor: string;      // gradient or hex
  previewCards: string[];   // sample card names
  purchased: boolean;
}

/** A card as defined below, before its meaning is attached from tarotMeanings.ts. */
type CardBase = Omit<TarotCard, "uprightMeaning" | "reversedMeaning">;

/* ═══════════════════════════════════════════
   Major Arcana (22 cards)
   ═══════════════════════════════════════════ */

const MAJOR_ARCANA: CardBase[] = [
  {
    id: "major-0", name: "The Fool", number: 0, suit: "major", arcana: "major",
    uprightKeywords: ["new beginnings", "innocence", "spontaneity", "free spirit", "leap of faith"],
    reversedKeywords: ["recklessness", "fear of change", "naivety", "stagnation"],
    element: "Air", planet: "Uranus",
  },
  {
    id: "major-1", name: "The Magician", number: 1, suit: "major", arcana: "major",
    uprightKeywords: ["manifestation", "willpower", "resourcefulness", "skill", "concentration"],
    reversedKeywords: ["manipulation", "untapped potential", "trickery", "poor planning"],
    element: "Air", planet: "Mercury",
  },
  {
    id: "major-2", name: "The High Priestess", number: 2, suit: "major", arcana: "major",
    uprightKeywords: ["intuition", "mystery", "inner voice", "subconscious", "divine feminine"],
    reversedKeywords: ["secrets", "disconnected from intuition", "withdrawal", "silence"],
    element: "Water", planet: "Moon",
  },
  {
    id: "major-3", name: "The Empress", number: 3, suit: "major", arcana: "major",
    uprightKeywords: ["abundance", "nurturing", "fertility", "nature", "sensuality"],
    reversedKeywords: ["dependence", "smothering", "creative block", "neglect"],
    element: "Earth", planet: "Venus",
  },
  {
    id: "major-4", name: "The Emperor", number: 4, suit: "major", arcana: "major",
    uprightKeywords: ["authority", "structure", "stability", "discipline", "leadership"],
    reversedKeywords: ["domination", "rigidity", "tyranny", "lack of control"],
    element: "Fire", zodiac: "Aries",
  },
  {
    id: "major-5", name: "The Hierophant", number: 5, suit: "major", arcana: "major",
    uprightKeywords: ["tradition", "conformity", "spiritual wisdom", "mentorship", "institutions"],
    reversedKeywords: ["rebellion", "subversion", "unorthodoxy", "questioning beliefs"],
    element: "Earth", zodiac: "Taurus",
  },
  {
    id: "major-6", name: "The Lovers", number: 6, suit: "major", arcana: "major",
    uprightKeywords: ["love", "harmony", "partnership", "choices", "alignment"],
    reversedKeywords: ["disharmony", "imbalance", "misalignment", "bad choices"],
    element: "Air", zodiac: "Gemini",
  },
  {
    id: "major-7", name: "The Chariot", number: 7, suit: "major", arcana: "major",
    uprightKeywords: ["determination", "willpower", "victory", "control", "momentum"],
    reversedKeywords: ["lack of direction", "aggression", "no control", "obstacles"],
    element: "Water", zodiac: "Cancer",
  },
  {
    id: "major-8", name: "Strength", number: 8, suit: "major", arcana: "major",
    uprightKeywords: ["courage", "inner strength", "patience", "compassion", "gentle power"],
    reversedKeywords: ["self-doubt", "weakness", "insecurity", "raw emotion"],
    element: "Fire", zodiac: "Leo",
  },
  {
    id: "major-9", name: "The Hermit", number: 9, suit: "major", arcana: "major",
    uprightKeywords: ["introspection", "solitude", "inner guidance", "searching", "wisdom"],
    reversedKeywords: ["isolation", "loneliness", "withdrawal", "lost"],
    element: "Earth", zodiac: "Virgo",
  },
  {
    id: "major-10", name: "Wheel of Fortune", number: 10, suit: "major", arcana: "major",
    uprightKeywords: ["change", "cycles", "fate", "luck", "turning point"],
    reversedKeywords: ["bad luck", "resistance to change", "breaking cycles", "stagnation"],
    planet: "Jupiter",
  },
  {
    id: "major-11", name: "Justice", number: 11, suit: "major", arcana: "major",
    uprightKeywords: ["fairness", "truth", "law", "cause and effect", "accountability"],
    reversedKeywords: ["injustice", "dishonesty", "unfairness", "avoidance"],
    element: "Air", zodiac: "Libra",
  },
  {
    id: "major-12", name: "The Hanged Man", number: 12, suit: "major", arcana: "major",
    uprightKeywords: ["surrender", "new perspective", "letting go", "pause", "sacrifice"],
    reversedKeywords: ["stalling", "resistance", "indecision", "needless sacrifice"],
    element: "Water", planet: "Neptune",
  },
  {
    id: "major-13", name: "Death", number: 13, suit: "major", arcana: "major",
    uprightKeywords: ["endings", "transformation", "transition", "letting go", "rebirth"],
    reversedKeywords: ["resistance to change", "fear of endings", "stagnation", "holding on"],
    element: "Water", zodiac: "Scorpio",
  },
  {
    id: "major-14", name: "Temperance", number: 14, suit: "major", arcana: "major",
    uprightKeywords: ["balance", "moderation", "patience", "harmony", "alchemy"],
    reversedKeywords: ["imbalance", "excess", "lack of harmony", "impatience"],
    element: "Fire", zodiac: "Sagittarius",
  },
  {
    id: "major-15", name: "The Devil", number: 15, suit: "major", arcana: "major",
    uprightKeywords: ["shadow self", "attachment", "addiction", "materialism", "bondage"],
    reversedKeywords: ["liberation", "release", "breaking free", "reclaiming power"],
    element: "Earth", zodiac: "Capricorn",
  },
  {
    id: "major-16", name: "The Tower", number: 16, suit: "major", arcana: "major",
    uprightKeywords: ["sudden change", "upheaval", "revelation", "destruction", "awakening"],
    reversedKeywords: ["avoidance", "fear of change", "delayed disaster", "resisting breakdown"],
    element: "Fire", planet: "Mars",
  },
  {
    id: "major-17", name: "The Star", number: 17, suit: "major", arcana: "major",
    uprightKeywords: ["hope", "renewal", "inspiration", "serenity", "faith"],
    reversedKeywords: ["despair", "disconnection", "lack of faith", "hopelessness"],
    element: "Air", zodiac: "Aquarius",
  },
  {
    id: "major-18", name: "The Moon", number: 18, suit: "major", arcana: "major",
    uprightKeywords: ["illusion", "fear", "subconscious", "intuition", "shadow"],
    reversedKeywords: ["clarity", "releasing fear", "truth emerging", "confusion lifting"],
    element: "Water", zodiac: "Pisces",
  },
  {
    id: "major-19", name: "The Sun", number: 19, suit: "major", arcana: "major",
    uprightKeywords: ["joy", "success", "vitality", "warmth", "positivity"],
    reversedKeywords: ["temporary setback", "inner child wounded", "overly optimistic", "burnout"],
    element: "Fire", planet: "Sun",
  },
  {
    id: "major-20", name: "Judgement", number: 20, suit: "major", arcana: "major",
    uprightKeywords: ["reflection", "reckoning", "awakening", "purpose", "calling"],
    reversedKeywords: ["self-doubt", "refusal of calling", "harsh self-judgment", "avoidance"],
    element: "Fire", planet: "Pluto",
  },
  {
    id: "major-21", name: "The World", number: 21, suit: "major", arcana: "major",
    uprightKeywords: ["completion", "wholeness", "achievement", "fulfillment", "integration"],
    reversedKeywords: ["incompletion", "shortcuts", "unfinished business", "almost there"],
    element: "Earth", planet: "Saturn",
  },
];

/* ═══════════════════════════════════════════
   Minor Arcana Helper
   ═══════════════════════════════════════════ */

function minorCard(suit: "wands" | "cups" | "swords" | "pentacles", number: number, name: string, up: string[], rev: string[]): CardBase {
  return {
    id: `${suit}-${number}`, name, number, suit, arcana: "minor",
    uprightKeywords: up, reversedKeywords: rev,
    element: suit === "wands" ? "Fire" : suit === "cups" ? "Water" : suit === "swords" ? "Air" : "Earth",
  };
}

/* ═══════════════════════════════════════════
   Wands (Fire) — action, passion, creativity
   ═══════════════════════════════════════════ */

const WANDS: CardBase[] = [
  minorCard("wands", 1, "Ace of Wands",
    ["inspiration", "new opportunity", "creative spark", "potential", "passion"],
    ["delays", "missed opportunity", "lack of motivation", "creative block"]),
  minorCard("wands", 2, "Two of Wands",
    ["planning", "future vision", "decisions", "discovery", "progress"],
    ["fear of the unknown", "lack of planning", "playing it safe", "indecision"]),
  minorCard("wands", 3, "Three of Wands",
    ["expansion", "foresight", "momentum", "exploration", "growth"],
    ["delays", "frustration", "obstacles to progress", "limited vision"]),
  minorCard("wands", 4, "Four of Wands",
    ["celebration", "homecoming", "harmony", "community", "milestone"],
    ["tension at home", "transition", "instability", "lack of support"]),
  minorCard("wands", 5, "Five of Wands",
    ["conflict", "competition", "tension", "disagreement", "struggle"],
    ["avoiding conflict", "inner tension", "compromise", "resolution"]),
  minorCard("wands", 6, "Six of Wands",
    ["victory", "recognition", "confidence", "success", "public praise"],
    ["ego", "fall from grace", "private achievement", "self-doubt despite success"]),
  minorCard("wands", 7, "Seven of Wands",
    ["perseverance", "defense", "standing your ground", "courage", "challenge"],
    ["overwhelmed", "giving up", "exhaustion", "losing ground"]),
  minorCard("wands", 8, "Eight of Wands",
    ["speed", "momentum", "swift action", "movement", "progress"],
    ["delays", "frustration", "waiting", "scattered energy"]),
  minorCard("wands", 9, "Nine of Wands",
    ["resilience", "persistence", "grit", "boundaries", "last stand"],
    ["exhaustion", "paranoia", "overwhelm", "stubbornness"]),
  minorCard("wands", 10, "Ten of Wands",
    ["burden", "responsibility", "hard work", "overwhelm", "carrying too much"],
    ["release", "delegation", "burnout", "letting go of burdens"]),
  minorCard("wands", 11, "Page of Wands",
    ["enthusiasm", "exploration", "discovery", "free spirit", "new ideas"],
    ["impatience", "lack of direction", "scattered energy", "hasty"]),
  minorCard("wands", 12, "Knight of Wands",
    ["action", "adventure", "impulsiveness", "energy", "passion"],
    ["recklessness", "haste", "scattered", "volatile temper"]),
  minorCard("wands", 13, "Queen of Wands",
    ["confidence", "independence", "warmth", "determination", "vibrancy"],
    ["jealousy", "selfishness", "demanding", "insecurity masked by bravado"]),
  minorCard("wands", 14, "King of Wands",
    ["leadership", "vision", "honor", "entrepreneurial", "bold decisions"],
    ["impulsiveness", "tyranny", "ruthlessness", "overbearing"]),
];

/* ═══════════════════════════════════════════
   Cups (Water) — emotions, relationships, intuition
   ═══════════════════════════════════════════ */

const CUPS: CardBase[] = [
  minorCard("cups", 1, "Ace of Cups",
    ["new love", "compassion", "emotional beginning", "creativity", "intuition"],
    ["emotional loss", "blocked feelings", "emptiness", "repressed emotions"]),
  minorCard("cups", 2, "Two of Cups",
    ["connection", "partnership", "mutual attraction", "unity", "balance"],
    ["imbalance", "broken communication", "disconnection", "tension in relationship"]),
  minorCard("cups", 3, "Three of Cups",
    ["celebration", "friendship", "community", "joy", "gathering"],
    ["overindulgence", "gossip", "isolation", "superficial connections"]),
  minorCard("cups", 4, "Four of Cups",
    ["apathy", "contemplation", "dissatisfaction", "meditation", "reevaluation"],
    ["awareness", "acceptance", "renewed motivation", "seizing opportunity"]),
  minorCard("cups", 5, "Five of Cups",
    ["grief", "loss", "regret", "disappointment", "mourning"],
    ["acceptance", "moving on", "finding peace", "forgiveness"]),
  minorCard("cups", 6, "Six of Cups",
    ["nostalgia", "innocence", "childhood memories", "reunion", "simplicity"],
    ["stuck in the past", "unrealistic memories", "naivety", "clinging"]),
  minorCard("cups", 7, "Seven of Cups",
    ["fantasy", "illusion", "choices", "wishful thinking", "imagination"],
    ["clarity", "alignment", "overwhelm clearing", "choosing wisely"]),
  minorCard("cups", 8, "Eight of Cups",
    ["walking away", "disillusionment", "seeking truth", "leaving behind", "courage to move on"],
    ["fear of change", "stagnation", "avoidance", "clinging to comfort"]),
  minorCard("cups", 9, "Nine of Cups",
    ["wish fulfillment", "contentment", "satisfaction", "gratitude", "emotional fulfillment"],
    ["complacency", "dissatisfaction", "materialism", "unfulfilled wishes"]),
  minorCard("cups", 10, "Ten of Cups",
    ["harmony", "family", "emotional fulfillment", "happiness", "love"],
    ["broken family", "misalignment", "disconnection", "unmet emotional needs"]),
  minorCard("cups", 11, "Page of Cups",
    ["creative opportunity", "curiosity", "intuitive message", "youthful love", "sensitivity"],
    ["emotional immaturity", "creative block", "escapism", "insecurity"]),
  minorCard("cups", 12, "Knight of Cups",
    ["romance", "charm", "imagination", "idealism", "following the heart"],
    ["moodiness", "unrealistic expectations", "jealousy", "emotional manipulation"]),
  minorCard("cups", 13, "Queen of Cups",
    ["compassion", "emotional security", "calm", "intuition", "nurturing"],
    ["emotional manipulation", "codependence", "insecurity", "overwhelm"]),
  minorCard("cups", 14, "King of Cups",
    ["emotional balance", "diplomacy", "calmness", "wisdom", "generosity"],
    ["emotional suppression", "manipulation", "moodiness", "volatility beneath surface"]),
];

/* ═══════════════════════════════════════════
   Swords (Air) — intellect, truth, conflict
   ═══════════════════════════════════════════ */

const SWORDS: CardBase[] = [
  minorCard("swords", 1, "Ace of Swords",
    ["clarity", "truth", "breakthrough", "new idea", "mental clarity"],
    ["confusion", "miscommunication", "chaos", "harsh truths"]),
  minorCard("swords", 2, "Two of Swords",
    ["indecision", "stalemate", "difficult choice", "avoidance", "blocked emotions"],
    ["information overload", "lesser of two evils", "no right answer", "forced choice"]),
  minorCard("swords", 3, "Three of Swords",
    ["heartbreak", "grief", "sorrow", "painful truth", "betrayal"],
    ["recovery", "forgiveness", "releasing pain", "healing"]),
  minorCard("swords", 4, "Four of Swords",
    ["rest", "recovery", "contemplation", "stillness", "retreat"],
    ["restlessness", "burnout", "refusing to rest", "forced recovery"]),
  minorCard("swords", 5, "Five of Swords",
    ["conflict", "defeat", "winning at a cost", "dishonor", "betrayal"],
    ["reconciliation", "moving on", "forgiveness", "choosing peace"]),
  minorCard("swords", 6, "Six of Swords",
    ["transition", "moving on", "leaving behind", "calm after storm", "mental shift"],
    ["resistance to change", "unfinished business", "baggage", "stuck in limbo"]),
  minorCard("swords", 7, "Seven of Swords",
    ["deception", "strategy", "stealth", "getting away with something", "shortcuts"],
    ["confession", "coming clean", "conscience", "getting caught"]),
  minorCard("swords", 8, "Eight of Swords",
    ["trapped", "victim mentality", "self-imposed restriction", "helplessness", "overthinking"],
    ["freedom", "release", "empowerment", "new perspective"]),
  minorCard("swords", 9, "Nine of Swords",
    ["anxiety", "nightmares", "worry", "guilt", "mental anguish"],
    ["hope", "reaching out", "recovery", "worst is over"]),
  minorCard("swords", 10, "Ten of Swords",
    ["rock bottom", "endings", "betrayal", "crisis", "painful conclusion"],
    ["recovery", "regeneration", "rising up", "worst is behind you"]),
  minorCard("swords", 11, "Page of Swords",
    ["curiosity", "mental energy", "vigilance", "new ideas", "communication"],
    ["gossip", "hasty decisions", "deception", "all talk no action"]),
  minorCard("swords", 12, "Knight of Swords",
    ["ambition", "fast action", "determination", "direct communication", "assertive"],
    ["aggression", "impulsiveness", "no tact", "rushing in without thinking"]),
  minorCard("swords", 13, "Queen of Swords",
    ["clear boundaries", "independence", "direct communication", "intellectual power", "truth"],
    ["cold", "cruel", "bitter", "overly critical"]),
  minorCard("swords", 14, "King of Swords",
    ["intellectual authority", "truth", "ethics", "clear thinking", "fair judgment"],
    ["manipulation", "tyranny", "misuse of power", "cold rationality"]),
];

/* ═══════════════════════════════════════════
   Pentacles (Earth) — material, work, finances
   ═══════════════════════════════════════════ */

const PENTACLES: CardBase[] = [
  minorCard("pentacles", 1, "Ace of Pentacles",
    ["new financial opportunity", "prosperity", "abundance", "manifestation", "security"],
    ["missed opportunity", "scarcity mindset", "poor planning", "instability"]),
  minorCard("pentacles", 2, "Two of Pentacles",
    ["balance", "juggling", "adaptability", "multitasking", "time management"],
    ["overwhelm", "disorganization", "dropping the ball", "financial stress"]),
  minorCard("pentacles", 3, "Three of Pentacles",
    ["teamwork", "collaboration", "skill", "craftsmanship", "building"],
    ["lack of teamwork", "disorganization", "poor quality", "lone wolf"]),
  minorCard("pentacles", 4, "Four of Pentacles",
    ["security", "control", "conservation", "saving", "holding on"],
    ["greed", "materialism", "hoarding", "fear of loss"]),
  minorCard("pentacles", 5, "Five of Pentacles",
    ["hardship", "loss", "isolation", "worry", "financial struggle"],
    ["recovery", "end of hardship", "spiritual growth through loss", "finding support"]),
  minorCard("pentacles", 6, "Six of Pentacles",
    ["generosity", "charity", "giving and receiving", "balance of resources", "sharing"],
    ["strings attached", "debt", "one-sided generosity", "power imbalance through money"]),
  minorCard("pentacles", 7, "Seven of Pentacles",
    ["patience", "long-term view", "investment", "perseverance", "assessment"],
    ["impatience", "lack of reward", "bad investment", "wasted effort"]),
  minorCard("pentacles", 8, "Eight of Pentacles",
    ["skill development", "mastery", "dedication", "craftsmanship", "diligence"],
    ["perfectionism", "lack of motivation", "sloppy work", "dead-end effort"]),
  minorCard("pentacles", 9, "Nine of Pentacles",
    ["abundance", "luxury", "self-sufficiency", "financial independence", "reward"],
    ["overworking", "superficial success", "financial dependence", "living beyond means"]),
  minorCard("pentacles", 10, "Ten of Pentacles",
    ["legacy", "inheritance", "family wealth", "long-term security", "establishment"],
    ["family disputes", "financial failure", "broken traditions", "loss of inheritance"]),
  minorCard("pentacles", 11, "Page of Pentacles",
    ["ambition", "new venture", "studiousness", "opportunity", "goal setting"],
    ["lack of focus", "procrastination", "missed opportunity", "laziness"]),
  minorCard("pentacles", 12, "Knight of Pentacles",
    ["hard work", "reliability", "routine", "patience", "methodical progress"],
    ["stubbornness", "laziness", "boredom", "perfectionism stalling progress"]),
  minorCard("pentacles", 13, "Queen of Pentacles",
    ["nurturing", "practicality", "abundance", "home", "financial security"],
    ["smothering", "work-life imbalance", "codependence", "neglecting self"]),
  minorCard("pentacles", 14, "King of Pentacles",
    ["wealth", "business", "abundance", "discipline", "security"],
    ["greed", "materialism", "stubbornness", "financial mismanagement"]),
];

/* ═══════════════════════════════════════════
   Full Deck
   ═══════════════════════════════════════════ */

/**
 * Each card's core upright and reversed meaning lives in tarotMeanings.ts, the
 * one source of truth, so the short text on Home and the long text on the card
 * detail screen can no longer disagree.
 */
function withMeaning(c: CardBase): TarotCard {
  const m = tarotMeanings[c.id];
  if (!m) throw new Error(`tarotMeanings has no entry for ${c.id}`);
  return { ...c, uprightMeaning: m.upright, reversedMeaning: m.reversed };
}

export const ALL_CARDS: TarotCard[] = [...MAJOR_ARCANA, ...WANDS, ...CUPS, ...SWORDS, ...PENTACLES].map(withMeaning);

export function getCardById(id: string): TarotCard | undefined {
  return ALL_CARDS.find(c => c.id === id);
}

/**
 * Get the image path for a tarot card.
 * Returns the classic deck image if it exists, or null for missing cards.
 * Missing: major-3 (The Empress), major-8 (Strength), major-9 (The Hermit), major-10 (Wheel of Fortune)
 */
const MISSING_IMAGES = new Set<string>([]);

export function getCardImagePath(cardId: string): string | null {
  if (MISSING_IMAGES.has(cardId)) return null;
  return `/tarot/classic/${cardId}.webp`;
}

export const CARD_BACK_IMAGE = "/tarot/classic/backside.webp";

/** Shown under every finished reading, mobile and desktop. Same framing as palmistry. */
export const TAROT_REFLECTION_NOTE =
  "Tarot is offered for reflection and entertainment — not fact, prediction, or professional advice.";

/* ═══════════════════════════════════════════
   Spreads
   ═══════════════════════════════════════════ */

export const SPREADS: TarotSpread[] = [
  {
    id: "single",
    name: "Daily Pull",
    cardCount: 1,
    description: "One card, one message. Your daily check-in with the deck.",
    whenToUse: "Every morning or whenever you need quick guidance.",
    positions: [
      { name: "The Message", description: "What the universe wants you to know today", x: 50, y: 50 },
    ],
  },
  {
    id: "three-card",
    name: "Past, Present, Future",
    cardCount: 3,
    description: "The classic three-card read. Where you've been, where you are, where you're headed.",
    whenToUse: "When you need a quick but meaningful overview of a situation.",
    positions: [
      { name: "Past", description: "What brought you here — the energy or event that set this in motion", x: 20, y: 50 },
      { name: "Present", description: "Where you are right now — the current energy surrounding you", x: 50, y: 50 },
      { name: "Future", description: "Where this is heading — the likely outcome if you stay on this path", x: 80, y: 50 },
    ],
  },
  {
    id: "yes-no",
    name: "Yes or No",
    cardCount: 3,
    description: "Three cards to answer a direct question. Majority upright = yes, majority reversed = no.",
    whenToUse: "When you have a specific yes/no question.",
    positions: [
      { name: "Factor 1", description: "The first energy weighing in on your question", x: 20, y: 50 },
      { name: "Factor 2", description: "The second energy weighing in", x: 50, y: 50 },
      { name: "Factor 3", description: "The deciding factor", x: 80, y: 50 },
    ],
  },
  {
    id: "five-card-cross",
    name: "The Cross",
    cardCount: 5,
    description: "A deeper look at a situation — what's at the center, what's influencing it from all sides.",
    whenToUse: "When three cards aren't enough but you don't need a full Celtic Cross.",
    positions: [
      { name: "The Heart", description: "The core of the situation — what this is really about", x: 50, y: 50 },
      { name: "What Crosses You", description: "The challenge or obstacle you're facing", x: 50, y: 25 },
      { name: "The Past", description: "What led to this moment", x: 20, y: 50 },
      { name: "The Future", description: "Where this is heading", x: 80, y: 50 },
      { name: "The Advice", description: "What the deck wants you to do about it", x: 50, y: 75 },
    ],
  },
  {
    id: "relationship",
    name: "Relationship Spread",
    cardCount: 6,
    description: "See both sides of a connection — what you bring, what they bring, and what's between you.",
    whenToUse: "When you want insight into a specific relationship dynamic.",
    positions: [
      { name: "You", description: "What you're bringing to this relationship right now", x: 25, y: 30 },
      { name: "Them", description: "What they're bringing to this relationship right now", x: 75, y: 30 },
      { name: "The Connection", description: "The energy between you — what binds you", x: 50, y: 50 },
      { name: "Your Challenge", description: "What you need to work on in this dynamic", x: 25, y: 70 },
      { name: "Their Challenge", description: "What they need to work on", x: 75, y: 70 },
      { name: "The Outcome", description: "Where this relationship is heading if things continue", x: 50, y: 85 },
    ],
  },
  {
    id: "horseshoe",
    name: "The Horseshoe",
    cardCount: 7,
    description: "A seven-card arc that maps a situation from past to outcome with practical guidance.",
    whenToUse: "When you want a comprehensive read without the intensity of a Celtic Cross.",
    positions: [
      { name: "The Past", description: "What happened to create this", x: 10, y: 70 },
      { name: "The Present", description: "Where you are now", x: 25, y: 40 },
      { name: "Hidden Influences", description: "What you can't see that's affecting things", x: 40, y: 20 },
      { name: "The Obstacle", description: "What stands in your way", x: 55, y: 20 },
      { name: "External Influences", description: "People or circumstances affecting the outcome", x: 70, y: 40 },
      { name: "The Advice", description: "What the deck recommends", x: 85, y: 70 },
      { name: "The Outcome", description: "Where this is heading", x: 50, y: 85 },
    ],
  },
  {
    id: "celtic-cross",
    name: "Celtic Cross",
    cardCount: 10,
    description: "The definitive spread. Ten cards that map every dimension of a situation — past, present, hopes, fears, and final outcome.",
    whenToUse: "When you need the full picture on a major question or life situation.",
    positions: [
      { name: "The Present", description: "The central theme — what this reading is really about", x: 35, y: 50 },
      { name: "The Challenge", description: "What's crossing you — the main obstacle or influence", x: 35, y: 35 },
      { name: "The Root", description: "The foundation — what's beneath the surface driving this", x: 35, y: 75 },
      { name: "Recent Past", description: "What just happened — the energy that's fading", x: 15, y: 50 },
      { name: "The Crown", description: "Your best possible outcome — what could happen", x: 35, y: 15 },
      { name: "Near Future", description: "What's coming next — the energy that's arriving", x: 55, y: 50 },
      { name: "Your Attitude", description: "How you see yourself in this situation", x: 80, y: 80 },
      { name: "External Influences", description: "How others and circumstances are affecting this", x: 80, y: 60 },
      { name: "Hopes & Fears", description: "What you secretly want and what you're afraid of", x: 80, y: 40 },
      { name: "The Outcome", description: "Where this all leads — the final card", x: 80, y: 20 },
    ],
  },
];

/* ═══════════════════════════════════════════
   Deck Shuffling & Drawing
   ═══════════════════════════════════════════ */

/** Fisher-Yates shuffle — unbiased, unlike sort(() => Math.random() - 0.5). */
export function shuffleArray<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Fisher-Yates shuffle */
export function shuffleDeck(cards: TarotCard[]): TarotCard[] {
  return shuffleArray(cards);
}

/** Draw n cards from a shuffled deck, with random reversed orientation */
export function drawCards(deck: TarotCard[], count: number): DrawnCard[] {
  return deck.slice(0, count).map((card, i) => ({
    card,
    reversed: Math.random() < REVERSAL_RATE, // a product choice — see REVERSAL_RATE
    revealed: false,
    positionIndex: i,
  }));
}

/* ═══════════════════════════════════════════
   Oracle Deck Placeholders (for Store)
   ═══════════════════════════════════════════ */

export const ORACLE_DECKS: OracleDeck[] = [
  {
    id: "shadow-work",
    name: "Shadow Work Oracle",
    description: "36 cards designed to surface what you've been avoiding. Uncomfortable but transformative.",
    cardCount: 36,
    price: 499,
    coverColor: "linear-gradient(135deg, #1a0a2e, #4a1942)",
    previewCards: ["The Mirror", "The Wound", "The Mask", "The Surrender"],
    purchased: false,
  },
  {
    id: "lunar-guidance",
    name: "Lunar Guidance",
    description: "44 cards attuned to moon phases and emotional cycles. For when you need to feel, not think.",
    cardCount: 44,
    price: 499,
    coverColor: "linear-gradient(135deg, #0a1628, #1a3a5c)",
    previewCards: ["New Moon Rising", "Full Moon Clarity", "Waning Release", "Eclipse Rebirth"],
    purchased: false,
  },
  {
    id: "cosmic-messenger",
    name: "Cosmic Messenger",
    description: "40 cards channeling planetary energy into daily guidance. Each card is tied to a celestial body.",
    cardCount: 40,
    price: 599,
    coverColor: "linear-gradient(135deg, #1a0f0a, #3d2b1f)",
    previewCards: ["Saturn's Lesson", "Venus Rising", "Mercury Retrograde", "Jupiter's Gift"],
    purchased: false,
  },
];

/* ═══════════════════════════════════════════
   Suit metadata
   ═══════════════════════════════════════════ */

export const SUIT_INFO: Record<string, { name: string; element: string; theme: string; color: string }> = {
  major: { name: "Major Arcana", element: "Spirit", theme: "Life's big lessons and turning points", color: "#c9a84c" },
  wands: { name: "Wands", element: "Fire", theme: "Action, passion, creativity, willpower", color: "#d4764e" },
  cups: { name: "Cups", element: "Water", theme: "Emotions, relationships, intuition, love", color: "#5b8fa8" },
  swords: { name: "Swords", element: "Air", theme: "Intellect, truth, conflict, decisions", color: "#8b8fa3" },
  pentacles: { name: "Pentacles", element: "Earth", theme: "Material world, finances, health, work", color: "#7d9a6b" },
};
