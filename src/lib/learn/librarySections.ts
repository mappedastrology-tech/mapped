import type { LearnDomain, ReferenceEntry } from "./types";
import { referenceByDomain } from "./reference";

/**
 * How a Library topic is laid out: a few named sections with a button for each,
 * in the order you would learn them, instead of one A to Z list of 140 rows.
 *
 * Topics that are one long list of the same kind of thing (stones, herbs, oils)
 * go by letter. Every entry lands in exactly one section; anything no section
 * claims goes to the last one, so a new category can never disappear.
 */

export interface LibrarySection {
  id: string;
  /** The word on the pinned button. */
  chip: string;
  title: string;
  /** One line that says what these are, for someone who has never met them. */
  note?: string;
  /** "art" is a grid of pictures, "cards" is tarot, "rows" is a list. */
  view: "art" | "cards" | "rows";
  entries: ReferenceEntry[];
}

interface Rule {
  id: string; chip: string; title: string; note?: string; view?: LibrarySection["view"];
  cats: string[];
  /** Names (or starts of names) in the order to show them. Others follow, A to Z. */
  order?: readonly string[];
}

const RANKS = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"];
const suit = (s: string, note: string): Rule => ({
  id: s.toLowerCase(), chip: s, title: s, note, view: "cards", cats: [`Minor Arcana · ${s}`], order: RANKS.map((r) => `${r} of`),
});

const RULES: Partial<Record<LearnDomain, Rule[]>> = {
  astrology: [
    { id: "signs", chip: "Signs", title: "The 12 signs", note: "The style each planet in your chart takes on.", view: "art", cats: ["Zodiac sign"],
      order: ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"] },
    { id: "planets", chip: "Planets", title: "The planets", note: "Each one is a part of you, like your drive or your moods.", view: "art", cats: ["Planet"],
      order: ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"] },
    { id: "houses", chip: "Houses", title: "The 12 houses", note: "The areas of life, like home, work and love.", cats: ["House"],
      order: ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth"] },
    { id: "aspects", chip: "Aspects", title: "Aspects", note: "The angles planets make to each other, and whether they help or push.", cats: ["Aspect", "Aspects / Method"],
      order: ["Conjunction", "Sextile", "Square", "Trine", "Opposition"] },
    { id: "points", chip: "Points", title: "Points and asteroids", note: "Spots in a chart that aren't planets, like your rising sign.", cats: ["Point / angle", "Calculated chart points", "Chart points", "Asteroid"],
      order: ["Ascendant", "Midheaven", "Descendant", "Imum", "North Node", "South Node", "Lunar Nodes", "Chiron", "Black Moon"] },
    { id: "elements", chip: "Elements", title: "Elements and modes", note: "How the signs group together, by nature and by pace.", cats: ["Element", "Modality"],
      order: ["Fire", "Earth", "Air", "Water", "Cardinal", "Fixed", "Mutable"] },
    { id: "strength", chip: "Strength", title: "Planet strength", note: "How at home a planet is in the sign it's in.", cats: ["Classical technique"], order: ["Essential Dignity"] },
    { id: "timing", chip: "Timing", title: "Timing", note: "Ways astrologers see which part of a chart is active, and when.", cats: ["Timing Technique", "Predictive technique", "Timing / Method", "Annual chart"], order: ["Transit"] },
    { id: "stars", chip: "Stars", title: "Fixed stars", note: "Bright stars that astrologers have watched for centuries.", cats: ["Fixed star", "Fixed stars", "Stars"], order: ["Fixed Stars", "Royal Stars"] },
    { id: "vedic", chip: "Vedic", title: "Vedic astrology", note: "India's own astrology, which measures the sky another way.", cats: ["Vedic"] },
    { id: "esoteric", chip: "Esoteric", title: "Esoteric astrology", note: "A spiritual branch of astrology about the soul's path.", cats: ["Esoteric"], order: ["Esoteric Astrology"] },
    { id: "more", chip: "More", title: "Reading a chart", note: "Shapes, methods and ideas for putting it all together.", cats: [] },
  ],
  tarot: [
    { id: "major", chip: "Major Arcana", title: "Major Arcana", note: "The 22 big cards, about turning points.", view: "cards", cats: ["Major Arcana"],
      order: ["The Fool", "The Magician", "The High Priestess", "The Empress", "The Emperor", "The Hierophant", "The Lovers", "The Chariot", "Strength", "The Hermit", "Wheel", "Justice", "The Hanged", "Death", "Temperance", "The Devil", "The Tower", "The Star", "The Moon", "The Sun", "Judgement", "The World"] },
    suit("Cups", "Feelings, love and family."),
    suit("Pentacles", "Money, work, home and the body."),
    suit("Swords", "Thoughts, words and hard choices."),
    suit("Wands", "Energy, ideas and drive."),
  ],
  numerology: [
    { id: "yours", chip: "Your numbers", title: "Your numbers", note: "The numbers worked out from your birthday and your name.", cats: ["Chart position"], order: ["Life Path"] },
    { id: "core", chip: "0 to 9", title: "0 to 9", note: "What each single number stands for.", cats: ["Core number"] },
    { id: "master", chip: "Master", title: "Master numbers", note: "11, 22 and 33, which are read as they are and not added up.", cats: ["Master number"] },
    { id: "karmic", chip: "Karmic debt", title: "Karmic debt numbers", note: "Four numbers that point to a lesson worth more work.", cats: ["Karmic debt number"] },
    { id: "angel", chip: "Angel", title: "Angel numbers", note: "Repeated numbers people notice on clocks and signs.", cats: ["Angel number"] },
    { id: "more", chip: "More", title: "How it's worked out", cats: [] },
  ],
  chakras: [
    { id: "seven", chip: "The seven", title: "The seven chakras", note: "Energy centers along the spine, from the base to the top of the head.", view: "art", cats: ["Chakra"],
      order: ["Root", "Sacral", "Solar", "Heart", "Throat", "Third", "Crown"] },
    { id: "beyond", chip: "Beyond", title: "Beyond the seven", note: "Two centers some modern teachers add, below the feet and above the head.", cats: ["Transpersonal chakra"] },
    { id: "more", chip: "The subtle body", title: "The subtle body", note: "The bigger idea the chakras come from.", cats: [], order: ["The Subtle Body"] },
  ],
  almanac: [
    { id: "phases", chip: "Moon phases", title: "Moon phases", note: "How the Moon's shape changes over about a month.", view: "art", cats: ["Moon phase"],
      order: ["New", "Waxing Crescent", "First", "Waxing Gibbous", "Full", "Waning Gibbous", "Last", "Waning Crescent"] },
    { id: "moons", chip: "Full moons", title: "Full moons by name", note: "Every full moon has an old name tied to the season.", cats: ["Full moon names", "Lunar cycle"] },
    { id: "wheel", chip: "Wheel of the Year", title: "Wheel of the Year", note: "Eight festivals spread across the seasons.", view: "art", cats: ["Wheel of the Year"],
      order: ["Imbolc", "Ostara", "Beltane", "Litha", "Lughnasadh", "Mabon", "Samhain", "Yule"] },
    { id: "seasons", chip: "Seasons", title: "Solstices and equinoxes", note: "The four turning points of the Sun's year.", cats: ["Solstice & equinox"], order: ["Spring", "Summer", "Autumn", "Winter"] },
    { id: "days", chip: "Days", title: "Days of the week", note: "Each day belongs to a planet.", cats: ["Planetary days"],
      order: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] },
    { id: "eclipses", chip: "Eclipses", title: "Eclipses", note: "When the Sun, Moon and Earth line up.", cats: ["Eclipses & nodes"] },
    { id: "more", chip: "More", title: "More", cats: [] },
  ],
  meditation: [
    { id: "ways", chip: "Ways to sit", title: "Ways to meditate", note: "Techniques you can try on your own.", cats: ["Technique"] },
    { id: "breath", chip: "Breathing", title: "Breathing", note: "Patterns that slow you down.", cats: ["Breathwork"] },
    { id: "traditions", chip: "Traditions", title: "Traditions", note: "Older practices with a home of their own.", cats: ["Tradition", "Contemplative ritual practice"] },
    { id: "ideas", chip: "Ideas", title: "Everyday ideas", note: "What comes up for nearly everyone who sits.", cats: ["Concept"] },
    { id: "more", chip: "Buddhist and Taoist", title: "Buddhist and Taoist ideas", note: "Teachings that meditation grew up with.", cats: [] },
  ],
  dreams: [
    { id: "common", chip: "Common dreams", title: "Common dreams", note: "The ones nearly everybody has.", cats: ["Common scenario"] },
    { id: "animals", chip: "Animals", title: "Animals", cats: ["Animals"] },
    { id: "places", chip: "Places", title: "Places and weather", cats: ["Places & elements"] },
    { id: "people", chip: "People", title: "People", cats: ["People & figures"] },
    { id: "objects", chip: "Objects", title: "Objects", cats: ["Objects"] },
    { id: "more", chip: "Life and death", title: "Life and death", note: "Often about change, and rarely about the thing itself.", cats: ["Death & transformation"] },
  ],
  runes: [
    { id: "first", chip: "First eight", title: "The first eight", note: "The runes come in three families of eight, called aettir.", view: "art", cats: ["Elder Futhark · First Aett"],
      order: ["Fehu", "Uruz", "Thurisaz", "Ansuz", "Raidho", "Kenaz", "Gebo", "Wunjo"] },
    { id: "second", chip: "Second eight", title: "The second eight", view: "art", cats: ["Elder Futhark · Second Aett"],
      order: ["Hagalaz", "Nauthiz", "Isa", "Jera", "Eihwaz", "Perthro", "Algiz", "Sowilo"] },
    { id: "third", chip: "Third eight", title: "The third eight", view: "art", cats: ["Elder Futhark · Third Aett"],
      order: ["Tiwaz", "Berkano", "Ehwaz", "Mannaz", "Laguz", "Ingwaz", "Dagaz", "Othala"] },
    { id: "more", chip: "More", title: "More", cats: [] },
  ],
};

function arrange(entries: ReferenceEntry[], order?: readonly string[]): ReferenceEntry[] {
  if (!order) return entries;
  const rank = (e: ReferenceEntry) => { const i = order.findIndex((o) => e.name.startsWith(o)); return i < 0 ? order.length : i; };
  // referenceByDomain is already A to Z, and sort is stable, so ties stay A to Z.
  return [...entries].sort((a, b) => rank(a) - rank(b));
}

export function librarySections(domain: LearnDomain): LibrarySection[] {
  const all = referenceByDomain(domain);
  const rules = RULES[domain];
  if (!rules) {
    const letters = new Map<string, ReferenceEntry[]>();
    for (const e of all) {
      const l = e.name[0].toUpperCase();
      letters.set(l, [...(letters.get(l) ?? []), e]);
    }
    return [...letters].map(([l, entries]) => ({ id: `letter-${l.toLowerCase()}`, chip: l, title: l, view: "rows" as const, entries }));
  }
  const claimed = new Set(rules.flatMap((r) => r.cats));
  return rules
    .map((r, i) => {
      const last = i === rules.length - 1;
      const mine = all.filter((e) => r.cats.includes(e.category ?? "") || (last && !claimed.has(e.category ?? "")));
      return { id: r.id, chip: r.chip, title: r.title, note: r.note, view: r.view ?? ("rows" as const), entries: arrange(mine, r.order) };
    })
    .filter((s) => s.entries.length > 0);
}

/* ── Pictures ───────────────────────────────────────────────────────────── */

const PLANETS: Record<string, string> = {
  Sun: "/images/learn/almanac-sunday-sun.webp", Moon: "/images/learn/almanac-monday-moon.webp",
  Mercury: "/planets/mercury.webp", Venus: "/planets/venus.webp", Mars: "/planets/mars.webp", Jupiter: "/planets/jupiter.webp",
  Saturn: "/planets/saturn.webp", Uranus: "/planets/uranus.webp", Neptune: "/planets/neptune.webp", Pluto: "/planets/pluto.webp",
};
const ANIMALS: Record<string, string> = {
  Bear: "bear", Bird: "dove", Butterfly: "butterfly", Cat: "cat", Dog: "dog", Fish: "koi", Horse: "horse", Lion: "lion", Owl: "owl", Snake: "snake", "Snake bite": "snake", Spider: "spider", Wolf: "wolf",
};

/** The entry's own picture, or one the app already has for the same thing. */
export function entryArt(e: ReferenceEntry): string | undefined {
  if (e.image) return e.image;
  if (e.domain === "astrology" && e.category === "Planet") return PLANETS[e.name];
  if (e.domain === "astrology" && e.category === "Element") return `/ritual%20icons/${e.name.toLowerCase()}.webp`;
  if (e.domain === "dreams" && ANIMALS[e.name]) return `/animals/animal.${ANIMALS[e.name]}.webp`;
  return undefined;
}

/** "1 — The Leader" reads "1: The Leader" on a row, and a rune drops its symbol under its own picture. */
export function entryLabel(e: ReferenceEntry): string {
  const name = e.name.replace(/\s+—\s+/, ": ");
  return e.domain === "runes" ? name.split(" ")[0] : name;
}
