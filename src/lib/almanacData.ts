/**
 * Almanac Data — daily sky data, activity guidance, and celestial observations.
 *
 * Provides deterministic, date-based almanac data for the Mapped astrology app.
 * Uses approximate astronomical formulas tuned for ~30degN latitude (central Texas).
 * Not JPL-accurate, but plausible and consistent.
 */

import {
  getMoonPhase,
  getCurrentZodiacSeason,
  getNextMoonEvents,
  PLANETARY_DAYS,
  ZODIAC_SEASONS,
  MOON_LORE,
  type MoonPhaseInfo,
  type ZodiacSeason,
  type PlanetaryDay,
  solarName,
} from "@/lib/celestialCalendar";
import { getSunriseSunset } from "@/lib/celestialMechanics";
import { moonDirectionSentence, brightDaySentence, gentleStretchSentence, midweekSentence } from "@/lib/almanacVoice";

// ─── TYPES ────────────────────────────────────────────────────────────────────

export interface TodaySky {
  sunrise: string;
  sunset: string;
  dayLengthHours: number;
  dayLengthMinutes: number;
  dayLengthDirection: "longer" | "shorter" | "equinox";
  moonPhase: MoonPhaseInfo;
  moonSign: string;
  moonSignElement: "fire" | "water" | "earth" | "air";
  sunSign: string;
  sunSignTheme: string;
  dayOfSeason: number;
  planetaryRuler: PlanetaryDay;
  voidOfCourseMoon: VoidOfCourseMoonWindow | null;
}

export interface VoidOfCourseMoonWindow {
  start: string;    // local clock, "2:15 PM" — or "yesterday 9:40 PM" if it began before today
  end: string;      // local clock, "6:42 PM" — or "1:05 AM tomorrow" if it runs past midnight
  duration: string; // whole period, e.g. "4h 27m"
  summary: string;  // "Moon void of course from 2:15 PM to 6:42 PM"
  note: string;     // what it is, as tradition — never an instruction
  startAt: Date;    // the last exact aspect
  endAt: Date;      // the ingress
  sign: string;     // sign the Moon is void in
  nextSign: string;
  lastAspect: { planet: string; aspect: string } | null;
}

export interface GoodForItem {
  activity: string;
  icon: string;
}

export interface HoldOffResult {
  items: GoodForItem[];
  reason: string;
  duration?: string;
}

export interface TonightSkyResult {
  observation: string;
  emoji: string;
}

export interface ThisMoonResult {
  name: string;
  fullDate: Date;
  origin: string;
  lore: string;
  otherNames: string[];
  daysUntilFull: number;
  dailyInsight: string;   // Changes each day — ties the moon's lore to today's sky
  moonSign: string;       // Current moon sign
  phaseLabel: string;     // e.g. "Waxing Crescent"
}

export interface ComingUpEvent {
  date: Date;
  label: string;
}

export interface GardenTips {
  bestDays: { activity: string; dates: string }[];
  localNote: string;
}

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const ZODIAC_SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
] as const;

const SIGN_ELEMENTS: Record<string, "fire" | "water" | "earth" | "air"> = {
  Aries: "fire", Taurus: "earth", Gemini: "air", Cancer: "water",
  Leo: "fire", Virgo: "earth", Libra: "air", Scorpio: "water",
  Sagittarius: "fire", Capricorn: "earth", Aquarius: "air", Pisces: "water",
};

// Moon sign now uses astronomy-engine for accuracy (see currentSky.ts)
import { getCurrentMoonSign, getSeasonDates, getSunLongitude } from "@/lib/astro/currentSky";
import {
  voidOfCourseBetween, localDayWindow, clockIn, calendarDayIn,
  stationsBetween, ingressesBetween, eclipsesBetween, retrogradeAt, retrogradePeriodsBetween,
} from "@/lib/astro/skyCalendar";
import * as Astronomy from "astronomy-engine";
import { readCategoryForDay, readActivityForDay, overallDayScore, ACTIVITY_PROFILE, type CategoryReason } from "@/lib/almanacCategories";

// ─── MOON SIGN ACTIVITIES (curated per specification) ─────────────────────────

const MOON_SIGN_ACTIVITIES: Record<string, GoodForItem[]> = {
  Aries: [
    { activity: "Starting a new project", icon: "🚀" },
    { activity: "Beginning an exercise routine", icon: "💪" },
    { activity: "Getting a haircut for growth", icon: "✂️" },
    { activity: "Having that hard conversation", icon: "🗣️" },
    { activity: "Asking directly for what you want", icon: "🎯" },
    { activity: "Trying a new sport or workout", icon: "🥊" },
    { activity: "Making the bold decision you've been circling", icon: "⚡" },
    { activity: "Tackling the hardest task first", icon: "🏁" },
  ],
  Taurus: [
    { activity: "Starting a skincare routine", icon: "🧴" },
    { activity: "Rearranging a room so it feels better", icon: "🛋️" },
    { activity: "Hosting a gathering", icon: "🍽️" },
    { activity: "Planting something", icon: "🌱" },
    { activity: "Cooking a slow, comforting meal", icon: "🍲" },
    { activity: "Tending a houseplant or herb pot", icon: "🪴" },
    { activity: "Spending unhurried time in nature", icon: "🌳" },
    { activity: "Savoring a small, sensory luxury", icon: "🕯️" },
  ],
  Gemini: [
    { activity: "Going on a first date", icon: "💬" },
    { activity: "Writing a letter you've been meaning to send", icon: "📝" },
    { activity: "Starting a creative writing project", icon: "✍️" },
    { activity: "Reaching out to someone you've lost touch with", icon: "📱" },
    { activity: "Brainstorming or mind-mapping ideas", icon: "💡" },
    { activity: "Clearing your inbox and messages", icon: "📨" },
    { activity: "Learning something new in short bursts", icon: "🧠" },
    { activity: "Running errands and short trips", icon: "🚲" },
  ],
  Cancer: [
    { activity: "Deep cleaning your space", icon: "🧹" },
    { activity: "Starting a home improvement", icon: "🏠" },
    { activity: "Cooking or preserving food", icon: "🥘" },
    { activity: "Nurturing an important relationship", icon: "💛" },
    { activity: "Looking through old photos or keepsakes", icon: "📷" },
    { activity: "Baking something from scratch", icon: "🥧" },
    { activity: "Calling family or chosen family", icon: "📞" },
    { activity: "Planning a cozy night in", icon: "🛋️" },
  ],
  Leo: [
    { activity: "Getting a tattoo or piercing", icon: "🎨" },
    { activity: "Throwing or attending a party", icon: "🎉" },
    { activity: "Working on a creative project", icon: "🎭" },
    { activity: "Expressing yourself boldly", icon: "👑" },
    { activity: "Sharing your work publicly", icon: "📣" },
    { activity: "Planning a date night", icon: "💘" },
    { activity: "Refreshing your look or wardrobe", icon: "🪞" },
    { activity: "Playing — with kids, pets, or friends", icon: "🐾" },
  ],
  Virgo: [
    { activity: "Starting a health routine", icon: "🥗" },
    { activity: "Organizing your space or schedule", icon: "📋" },
    { activity: "Deep cleaning and decluttering", icon: "✨" },
    { activity: "Sorting a drawer you've been avoiding", icon: "🗄️" },
    { activity: "Tidying up your digital files", icon: "💻" },
    { activity: "Meal prepping for the week", icon: "🍱" },
    { activity: "Making a detailed to-do list", icon: "✅" },
    { activity: "Fixing the small thing that's been bugging you", icon: "🔧" },
  ],
  Libra: [
    { activity: "Getting a beauty treatment", icon: "💅" },
    { activity: "Going on a first date", icon: "🌹" },
    { activity: "Redecorating a room", icon: "🖼️" },
    { activity: "Working on a partnership", icon: "🤝" },
    { activity: "Smoothing over a disagreement", icon: "🕊️" },
    { activity: "Writing a thoughtful thank-you note", icon: "💌" },
    { activity: "Curating something beautiful — a playlist, a shelf", icon: "🎨" },
    { activity: "Collaborating on a shared project", icon: "👥" },
  ],
  Scorpio: [
    { activity: "Asking the question under the question", icon: "🔥" },
    { activity: "Doing shadow work", icon: "🪞" },
    { activity: "Having a deep conversation", icon: "🌊" },
    { activity: "Journaling about what you're ready to release", icon: "🖋️" },
    { activity: "Clearing out an old inbox or folder", icon: "🗃️" },
    { activity: "Decluttering with ruthless honesty", icon: "🗑️" },
    { activity: "Researching something all the way down", icon: "🔎" },
    { activity: "Setting a firm boundary", icon: "🛑" },
  ],
  Sagittarius: [
    { activity: "Booking or starting travel", icon: "✈️" },
    { activity: "Starting a class or course", icon: "📚" },
    { activity: "Big-picture planning", icon: "🗺️" },
    { activity: "Doing something adventurous", icon: "🏔️" },
    { activity: "Trying food from a new cuisine", icon: "🌮" },
    { activity: "Teaching someone what you know", icon: "🎓" },
    { activity: "Reading about far-off places or big ideas", icon: "🌏" },
    { activity: "Saying yes to a spontaneous invitation", icon: "🎲" },
  ],
  Capricorn: [
    { activity: "Making a career move", icon: "📈" },
    { activity: "Submitting a job application", icon: "💼" },
    { activity: "Mapping out a long-term goal", icon: "🗺️" },
    { activity: "Committing to something long-term", icon: "🪨" },
    { activity: "Updating your resume or portfolio", icon: "📁" },
    { activity: "Building a system that saves future time", icon: "⚙️" },
    { activity: "Asking for the raise or the bigger role", icon: "🧗" },
    { activity: "Knocking out paperwork and admin", icon: "🗂️" },
  ],
  Aquarius: [
    { activity: "Trying something totally new", icon: "⚡" },
    { activity: "Joining or starting a group project", icon: "🤲" },
    { activity: "Volunteering or humanitarian work", icon: "🌍" },
    { activity: "Innovating on a problem", icon: "💡" },
    { activity: "Connecting with your wider community", icon: "🌐" },
    { activity: "Learning a new tool or technology", icon: "🖥️" },
    { activity: "Brainstorming unconventional solutions", icon: "🧪" },
    { activity: "Reconnecting with friends who get you", icon: "🛸" },
  ],
  Pisces: [
    { activity: "Spiritual practice or meditation", icon: "🧘" },
    { activity: "Dream journaling", icon: "🌙" },
    { activity: "Making art", icon: "🎨" },
    { activity: "Gentle care — for yourself or someone else", icon: "💜" },
    { activity: "Listening to music with full attention", icon: "🎶" },
    { activity: "Taking a long bath or a swim", icon: "🛁" },
    { activity: "Writing poetry or free-form journaling", icon: "🖋️" },
    { activity: "Resting without guilt", icon: "😴" },
  ],
};

// Waxing-phase bonus activities (growth/beginning)
const WAXING_BONUS: GoodForItem[] = [
  { activity: "Setting new intentions", icon: "🌱" },
  { activity: "Starting something you've been putting off", icon: "✨" },
];

// Waning-phase bonus activities (releasing/completing)
const WANING_BONUS: GoodForItem[] = [
  { activity: "Finishing a lingering project", icon: "✅" },
  { activity: "Letting go of what's not working", icon: "🍂" },
];

// ─── TONIGHT'S SKY OBSERVATIONS (~30 curated entries) ─────────────────────────

interface SkyObservation {
  text: string;
  emoji: string;
  /** Which conditions trigger this: season (0-3 for spring/summer/fall/winter), moonPhase, or dayOfYear range */
  condition: {
    season?: number;
    phaseGroup?: "new" | "waxing" | "full" | "waning";
    dayRange?: [number, number];
  };
}

const SKY_OBSERVATIONS: SkyObservation[] = [
  // Moon-phase driven — new
  { text: "The sky is moonless tonight. Every star is sharper for it.", emoji: "✨", condition: { phaseGroup: "new" } },
  { text: "With no moon to wash them out, even the faint stars come through tonight. The longer you look, the more appear.", emoji: "✨", condition: { phaseGroup: "new" } },
  { text: "Tonight's darkness is the deepest of the lunar month — the best night to hunt for the Milky Way's faint glow.", emoji: "🌌", condition: { phaseGroup: "new" } },
  { text: "The moon is hiding near the sun tonight, lost in the daytime sky. The night belongs entirely to the stars.", emoji: "🌑", condition: { phaseGroup: "new" } },
  { text: "On moonless nights like this, your eyes can pick out stars a hundred times fainter than usual. Give them twenty minutes to adjust.", emoji: "👁️", condition: { phaseGroup: "new" } },

  // Moon-phase driven — waxing
  { text: "A thin crescent hangs in the west after sunset — the kind of moon that feels like a secret.", emoji: "🌙", condition: { phaseGroup: "waxing" } },
  { text: "The growing moon sets before the night is over, leaving the late hours dark and starry.", emoji: "🌒", condition: { phaseGroup: "waxing" } },
  { text: "Look along the moon's shadowed edge tonight — that line is where lunar mountains are catching their first sunrise.", emoji: "🔭", condition: { phaseGroup: "waxing" } },
  { text: "Tonight's moon shows a little more of itself than last night — the same face, with a little more sunlight on it.", emoji: "🌔", condition: { phaseGroup: "waxing" } },
  { text: "The waxing moon keeps you company in the evening, then sets and hands the rest of the night to the stars.", emoji: "🌌", condition: { phaseGroup: "waxing" } },

  // Moon-phase driven — full
  { text: "The moon rises early tonight — bright enough to read by, if you're outside.", emoji: "🌕", condition: { phaseGroup: "full" } },
  { text: "Look for the rabbit in the moon tonight — the dark lava plains that different cultures see as a rabbit, a face, or a pair of hands.", emoji: "🐇", condition: { phaseGroup: "full" } },
  { text: "A full moon is bright enough to cast shadows. Step outside and find yours.", emoji: "🌕", condition: { phaseGroup: "full" } },
  { text: "The full moon rises near sunset and sets near sunrise — it keeps the whole night lit from edge to edge.", emoji: "🌝", condition: { phaseGroup: "full" } },
  { text: "Moonlight is just sunlight on a detour — bouncing off lunar rock and reaching your eyes about 1.3 seconds later.", emoji: "💫", condition: { phaseGroup: "full" } },

  // Moon-phase driven — waning
  { text: "The waning moon won't rise until well after midnight. The early evening belongs to the stars.", emoji: "🌌", condition: { phaseGroup: "waning" } },
  { text: "The moon is sleeping in this week, rising later each night. Catch it after sunrise instead — a pale ghost in the morning blue.", emoji: "🌗", condition: { phaseGroup: "waning" } },
  { text: "Early evening is moonless and dark right now — prime stargazing hours before the waning moon climbs up.", emoji: "✨", condition: { phaseGroup: "waning" } },
  { text: "Each night the moon rises about 50 minutes later. Right now, that gift goes to the stargazers.", emoji: "⏳", condition: { phaseGroup: "waning" } },
  { text: "The shrinking moon is a morning companion now — look for it hanging high in the daytime sky tomorrow.", emoji: "🌄", condition: { phaseGroup: "waning" } },

  // Seasonal — Spring (season 0)
  { text: "Venus is the brightest point in the western sky after sunset tonight.", emoji: "💫", condition: { season: 0 } },
  { text: "Spring evenings are short but sweet — Orion is setting in the west, giving way to Leo overhead.", emoji: "🦁", condition: { season: 0 } },
  { text: "The Big Dipper is high in the northeast tonight. Follow the arc of its handle to find Arcturus, one of the brightest stars.", emoji: "⭐", condition: { season: 0 } },
  { text: "The spring sky turns over slowly tonight — winter constellations sinking, summer ones rising in the east.", emoji: "🌅", condition: { season: 0 } },
  { text: "If you can find Virgo tonight (look south), you're looking toward a cluster of thousands of galaxies.", emoji: "🌌", condition: { season: 0 } },
  { text: "Follow the Big Dipper's handle tonight: arc to golden Arcturus, then keep going to spike to Spica, Virgo's blue-white beacon.", emoji: "✨", condition: { season: 0 } },
  { text: "Spring is galaxy season — between Leo and Virgo lies a window out of the Milky Way's dust, into deep space.", emoji: "🔭", condition: { season: 0 } },
  { text: "Look high in the south for Regulus, the heart of Leo — it sits almost exactly on the moon's path, so they meet often.", emoji: "💙", condition: { season: 0 } },

  // Seasonal — Summer (season 1)
  { text: "The Summer Triangle — Vega, Deneb, Altair — is nearly overhead. Three stars, three eagles, one sky.", emoji: "🔺", condition: { season: 1 } },
  { text: "Scorpius is low in the south tonight. Its red heart, Antares, is a star 700 times wider than our sun.", emoji: "🦂", condition: { season: 1 } },
  { text: "Arcturus, the brightest star in the northern sky, blazes almost directly overhead tonight. Find it by following the arc of the Big Dipper's handle.", emoji: "🌟", condition: { season: 1 } },
  { text: "The Milky Way is at its best on moonless summer nights. If you can get away from city lights, it's worth it.", emoji: "🌌", condition: { season: 1 } },
  { text: "Warm nights and late sunsets make this the easiest time of year to stargaze. No coat required.", emoji: "🌃", condition: { season: 1 } },
  { text: "Cygnus the Swan flies down the Milky Way overhead tonight — its tail star, Deneb, shines from some 1,500 light-years away.", emoji: "🦢", condition: { season: 1 } },
  { text: "The stars of Sagittarius form a teapot low in the south tonight, with the Milky Way rising from its spout like steam.", emoji: "🫖", condition: { season: 1 } },
  { text: "Vega blazes nearly overhead on summer evenings — just 25 light-years away, one of our brightest, closest neighbors.", emoji: "💫", condition: { season: 1 } },

  // Seasonal — Fall (season 2)
  { text: "The Fomalhaut star hangs low in the south tonight — a lone bright point in an otherwise empty patch of sky. The ancients called it the Lonely One.", emoji: "⭐", condition: { season: 2 } },
  { text: "The Great Square of Pegasus is high in the south tonight — autumn's signature constellation.", emoji: "🐴", condition: { season: 2 } },
  { text: "Nights are growing noticeably longer. The sky gets dark early enough to stargaze before bedtime.", emoji: "🌙", condition: { season: 2 } },
  { text: "Andromeda — the nearest large galaxy, 2.5 million light-years away — is visible tonight as a faint smudge near Pegasus.", emoji: "🌀", condition: { season: 2 } },
  { text: "The autumn sky has a quiet grandeur. Fewer bright stars, but the ones that are there feel closer.", emoji: "✨", condition: { season: 2 } },
  { text: "The Pleiades are back in the evening sky — rising in the east, the little cluster signals that winter's stars are on their way.", emoji: "💠", condition: { season: 2 } },
  { text: "Cassiopeia's W rides high in the north on fall evenings, circling opposite the sinking Big Dipper.", emoji: "👑", condition: { season: 2 } },
  { text: "Look east after dark for Taurus rising — the V-shaped Hyades cluster and the bright orange eye of Aldebaran.", emoji: "🐂", condition: { season: 2 } },

  // Seasonal — Winter (season 3)
  { text: "Orion dominates the southern sky tonight. Its three belt stars point to Sirius, the brightest star.", emoji: "⭐", condition: { season: 3 } },
  { text: "Cold air makes for steady seeing. The stars barely twinkle tonight — they look like tiny holes poked in the dark.", emoji: "🌌", condition: { season: 3 } },
  { text: "The Pleiades — a tiny cluster of blue-white stars — are high overhead. The Japanese call them Subaru.", emoji: "💠", condition: { season: 3 } },
  { text: "Winter has the most bright stars of any season. Step outside after dinner and look south — it's a light show.", emoji: "🌟", condition: { season: 3 } },
  { text: "The longest nights of the year mean the most starlight. Bundle up — it's worth it.", emoji: "🧣", condition: { season: 3 } },
  { text: "Betelgeuse, Orion's red shoulder, is a dying giant — placed where our sun is, it would swallow the orbits of all the inner planets.", emoji: "🔴", condition: { season: 3 } },
  { text: "The Winter Hexagon — six bright stars from six constellations — fills the southern sky tonight, with Sirius anchoring its lowest corner.", emoji: "🔷", condition: { season: 3 } },
  { text: "Sirius twinkles wildly on winter nights, flashing through colors as its light bends through the cold, turbulent air.", emoji: "🌈", condition: { season: 3 } },

  // Meteor showers / special events (by day-of-year range)
  { text: "The Quadrantid meteor shower peaks around now — look northeast after midnight for fast, bright streaks.", emoji: "☄️", condition: { dayRange: [2, 5] } },
  { text: "The Lyrid meteor shower is active. Look for 10-20 meteors per hour in the predawn sky.", emoji: "☄️", condition: { dayRange: [110, 114] } },
  { text: "The Perseid meteor shower peaks tonight. Up to 100 meteors per hour if the moon cooperates.", emoji: "☄️", condition: { dayRange: [223, 226] } },
  { text: "The Geminid meteor shower — the year's best — peaks around now. Bundle up and look up.", emoji: "☄️", condition: { dayRange: [347, 350] } },
  { text: "Tonight is close to the summer solstice. The sun barely dips below the horizon, and twilight lingers late.", emoji: "🌅", condition: { dayRange: [170, 174] } },
  { text: "The winter solstice is near. The longest night of the year — and the turn back toward the light.", emoji: "🕯️", condition: { dayRange: [353, 357] } },
];

// ─── FULL MOON NAMES BY MONTH ─────────────────────────────────────────────────

const FULL_MOON_NAMES: { name: string; otherNames: string[] }[] = [
  { name: "Wolf Moon",       otherNames: ["Old Moon", "Moon After Yule", "Ice Moon"] },
  { name: "Snow Moon",       otherNames: ["Hunger Moon", "Storm Moon", "Bone Moon"] },
  { name: "Worm Moon",       otherNames: ["Sap Moon", "Crow Moon", "Crust Moon"] },
  { name: "Pink Moon",       otherNames: ["Sprouting Grass Moon", "Egg Moon", "Fish Moon"] },
  { name: "Flower Moon",     otherNames: ["Milk Moon", "Corn Planting Moon", "Hare Moon"] },
  { name: "Strawberry Moon", otherNames: ["Honey Moon", "Mead Moon", "Rose Moon"] },
  { name: "Buck Moon",       otherNames: ["Thunder Moon", "Hay Moon", "Wyrt Moon"] },
  { name: "Sturgeon Moon",   otherNames: ["Green Corn Moon", "Grain Moon", "Red Moon"] },
  { name: "Harvest Moon",    otherNames: ["Corn Moon", "Barley Moon"] },
  { name: "Hunter's Moon",   otherNames: ["Blood Moon", "Sanguine Moon", "Travel Moon"] },
  { name: "Beaver Moon",     otherNames: ["Frost Moon", "Mourning Moon", "Oak Moon"] },
  { name: "Cold Moon",       otherNames: ["Long Night Moon", "Moon Before Yule"] },
];

// ─── HELPER UTILITIES ─────────────────────────────────────────────────────────

/** Day of year (1-366) */
function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

/**
 * Season index: 0=spring, 1=summer, 2=fall, 3=winter.
 * Hemisphere-aware — pass the user's latitude; southern hemisphere
 * (lat < 0) seasons are offset by half a year. Defaults to northern
 * hemisphere when latitude is unknown.
 */
function getSeason(date: Date, lat?: number | null): number {
  const m = date.getMonth(); // 0-based
  let season: number;
  if (m >= 2 && m <= 4) season = 0; // Mar-May
  else if (m >= 5 && m <= 7) season = 1; // Jun-Aug
  else if (m >= 8 && m <= 10) season = 2; // Sep-Nov
  else season = 3; // Dec-Feb

  if (typeof lat === "number" && lat < 0) {
    season = (season + 2) % 4; // southern hemisphere: flip
  }
  return season;
}

/** Deterministic pseudo-random based on a seed number (0-1 range) */
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/** Format a decimal hour as "H:MM AM/PM" */
function formatTime(decimalHours: number): string {
  const totalMinutes = Math.round(decimalHours * 60);
  let hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const ampm = hours >= 12 ? "PM" : "AM";
  if (hours > 12) hours -= 12;
  if (hours === 0) hours = 12;
  return `${hours}:${minutes.toString().padStart(2, "0")} ${ampm}`;
}

/**
 * Sunrise/sunset in decimal local hours.
 * Uses the real solar calculation from celestialMechanics when coordinates
 * are provided (the normal case — pass the user's location). Falls back to
 * a sinusoidal model calibrated for ~30°N (Austin) only when no coordinates
 * are available, e.g. signed-out previews.
 */
function getSunTimes(
  date: Date,
  coords?: { lat: number; lng: number } | null
): { sunrise: number; sunset: number } {
  if (coords) {
    const real = getSunriseSunset(date, coords.lat, coords.lng);
    if (real) return real;
    // Polar day/night: fall through to the approximate model rather than crash.
  }

  const doy = dayOfYear(date);
  // Day offset from summer solstice (June 21 = day ~172)
  const angle = ((doy - 172) / 365.25) * 2 * Math.PI;
  // Calibrated for 30°N — sunrise ~6:29–7:25, sunset ~5:23–8:37 PM.
  const sunrise = 6.95 - 0.47 * Math.cos(angle);
  const sunset = 19.00 + 1.62 * Math.cos(angle);

  return { sunrise, sunset };
}

/**
 * Get the current moon sign based on date.
 * Uses astronomy-engine ephemeris for accuracy (sub-arcminute).
 */
function getMoonSign(date: Date): string {
  const { full } = getCurrentMoonSign(date);
  return full;
}

/** Day number within the current zodiac season (1-based) */
function getDayOfSeason(date: Date, season: ZodiacSeason): number {
  const seasonStart = new Date(date.getFullYear(), season.startMonth - 1, season.startDay);
  // Handle Capricorn wrapping around year boundary
  if (season.startMonth > season.endMonth && date.getMonth() < season.startMonth - 1) {
    seasonStart.setFullYear(date.getFullYear() - 1);
  }
  const diff = date.getTime() - seasonStart.getTime();
  return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)) + 1);
}

/**
 * The void-of-course Moon touching this local day, computed.
 *
 * This used to be invented: past 25.5° of a sign it declared the Moon void and
 * made up a start time and duration from a seeded random number, so the
 * almanac, the sky line and the desktop screen all showed windows that did not
 * exist (and missed the real ones, which often begin early in the sign's last
 * day or two). Now it is the real period: from the Moon's last exact Ptolemaic
 * aspect to Sun–Pluto (modern convention — see skyCalendar.ts) until it enters
 * the next sign.
 *
 * A day can occasionally touch two periods; the first is returned, since that
 * is the one in force when the day begins.
 */
export function getVoidOfCourseMoon(date: Date, timeZone?: string | null): VoidOfCourseMoonWindow | null {
  const { start: dayStart, end: dayEnd } = localDayWindow(date, timeZone);
  const voc = voidOfCourseBetween(dayStart, dayEnd)[0];
  if (!voc) return null;

  const startedEarlier = voc.start < dayStart;
  const endsLater = voc.end >= dayEnd;
  const start = `${startedEarlier ? "yesterday " : ""}${clockIn(voc.start, timeZone)}`;
  const end = `${clockIn(voc.end, timeZone)}${endsLater ? " tomorrow" : ""}`;
  const minutes = Math.round((voc.end.getTime() - voc.start.getTime()) / 60000);
  const summary = startedEarlier
    ? `Moon void of course until ${end}`
    : `Moon void of course from ${start} to ${end}`;

  return {
    start,
    end,
    duration: `${Math.floor(minutes / 60)}h ${minutes % 60}m`,
    summary,
    startAt: voc.start,
    endAt: voc.end,
    sign: voc.sign,
    nextSign: voc.nextSign,
    lastAspect: voc.lastAspect,
    note: `The Moon has made its last aspect in ${voc.sign}${voc.lastAspect ? ` (a ${voc.lastAspect.aspect} to ${voc.lastAspect.planet})` : ""} and drifts until it enters ${voc.nextSign}. Tradition treats this as a pause — a time associated with routine and reflection more than with fresh starts.`,
  };
}

/**
 * The quiet-Moon window, but only while it is still running or still ahead at
 * `now`. getVoidOfCourseMoon covers the whole local day, so without this the
 * Almanac kept saying "the Moon goes quiet until 8:34 AM" all afternoon.
 */
export function vocStillAhead(voc: VoidOfCourseMoonWindow | null, now: Date): VoidOfCourseMoonWindow | null {
  return voc && voc.endAt.getTime() > now.getTime() ? voc : null;
}

export interface MercuryStatus {
  state: "retrograde" | "pre-shadow" | "post-shadow" | "direct";
  label: string;
  description: string;
}

function shortDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/**
 * Where Mercury is in its retrograde cycle on this local day, from the station
 * search: retrograde between the stations; shadow from the day it first
 * reaches the degree it will station direct on, to the day it regains the
 * degree it stationed retrograde on. Reflection only — no scheduling advice.
 */
export function mercuryStatus(date: Date, timeZone?: string | null): MercuryStatus {
  const { start, end } = localDayWindow(date, timeZone);
  const noon = new Date((start.getTime() + end.getTime()) / 2);
  const rx = retrogradeAt("Mercury", noon);
  if (rx) {
    return {
      state: "retrograde",
      label: "Mercury retrograde",
      description: `Mercury is retrograde in ${rx.endSign === rx.startSign ? rx.startSign : `${rx.startSign} and ${rx.endSign}`} until ${shortDate(calendarDayIn(rx.end, timeZone))}. Astrology associates this stretch with review — rereading, revisiting, reconnecting.`,
    };
  }
  const near = retrogradePeriodsBetween("Mercury", new Date(noon.getTime() - 40 * 86400000), new Date(noon.getTime() + 40 * 86400000));
  const post = near.find((p) => p.end <= noon && noon < p.shadowEnd);
  if (post) {
    return {
      state: "post-shadow",
      label: "Mercury post-shadow",
      description: `Mercury is direct again and retracing the ground it covered while retrograde, until ${shortDate(calendarDayIn(post.shadowEnd, timeZone))}.`,
    };
  }
  const pre = near.find((p) => p.shadowStart <= noon && noon < p.start);
  if (pre) {
    return {
      state: "pre-shadow",
      label: "Mercury pre-shadow",
      description: `Mercury is crossing the degrees it will retrace when it stations retrograde on ${shortDate(calendarDayIn(pre.start, timeZone))}.`,
    };
  }
  return {
    state: "direct",
    label: "Mercury direct",
    description: "Mercury moves forward through its sign — in astrology, a straightforward stretch for thinking and talking things through.",
  };
}

// ─── EXPORTED FUNCTIONS ───────────────────────────────────────────────────────

/**
 * Today's sky snapshot: sunrise/sunset, day length, moon info, sun sign, and planetary ruler.
 */
export function getTodaySky(
  date: Date,
  coords?: { lat: number; lng: number } | null
): TodaySky {
  const { sunrise, sunset } = getSunTimes(date, coords);
  const dayLengthDecimal = sunset - sunrise;
  const dayLengthHours = Math.floor(dayLengthDecimal);
  const dayLengthMinutes = Math.round((dayLengthDecimal - dayLengthHours) * 60);

  // Compare to yesterday to determine if days are getting longer or shorter
  const yesterday = new Date(date.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayTimes = getSunTimes(yesterday, coords);
  const yesterdayLength = yesterdayTimes.sunset - yesterdayTimes.sunrise;
  const lengthDiff = dayLengthDecimal - yesterdayLength;
  let dayLengthDirection: TodaySky["dayLengthDirection"] = "equinox";
  if (Math.abs(lengthDiff) > 0.003) {
    dayLengthDirection = lengthDiff > 0 ? "longer" : "shorter";
  }

  const moonPhase = getMoonPhase(date);
  const moonSign = getMoonSign(date);
  const zodiacSeason = getCurrentZodiacSeason(date);
  const planetaryRuler = PLANETARY_DAYS[date.getDay()];

  return {
    sunrise: formatTime(sunrise),
    sunset: formatTime(sunset),
    dayLengthHours,
    dayLengthMinutes,
    dayLengthDirection,
    moonPhase,
    moonSign,
    moonSignElement: SIGN_ELEMENTS[moonSign],
    sunSign: zodiacSeason.sign,
    sunSignTheme: zodiacSeason.theme,
    dayOfSeason: getDayOfSeason(date, zodiacSeason),
    planetaryRuler,
    voidOfCourseMoon: getVoidOfCourseMoon(date),
  };
}

export interface GoodForResult {
  activities: GoodForItem[];
  why: string;
}

// Sign themes for "Why?" explanations
const SIGN_THEMES: Record<string, string> = {
  Aries: "bold action, initiative, and fresh starts",
  Taurus: "stability, beauty, sensory pleasure, and material comfort",
  Gemini: "communication, curiosity, and social connection",
  Cancer: "nurturing, home, emotional bonds, and self-care",
  Leo: "self-expression, creativity, confidence, and celebration",
  Virgo: "routine, organization, attention to detail, and service",
  Libra: "beauty, partnership, balance, and aesthetic decisions",
  Scorpio: "transformation, depth, letting go, and honest confrontation",
  Sagittarius: "expansion, adventure, learning, and big-picture thinking",
  Capricorn: "ambition, structure, long-term planning, and career moves",
  Aquarius: "innovation, community, unconventional approaches, and group work",
  Pisces: "spirituality, creativity, healing, and intuitive work",
};

/**
 * Activities that are especially well-supported by today's moon sign and phase.
 * Combines moon-sign-specific activities with waxing/waning bonus suggestions.
 */
export function getGoodForToday(date: Date): GoodForResult {
  const moonSign = getMoonSign(date);
  const moonPhase = getMoonPhase(date);

  // While Mercury is retrograde, don't recommend the launch-and-commit items:
  // the same screen (and Home) describes the period as one for review, and
  // "good for starting a new project" beside "expect plans to shift" is the
  // app contradicting itself.
  const mercuryRx = mercuryStatus(date).state === "retrograde";
  // Same for a quiet (void-of-course) Moon that covers most of the waking day:
  // "Hold off on" then lists fresh starts with their hours, and "Good for"
  // must not suggest starting a project in the same breath.
  const quietDay = quietMoonCoversDay(getVoidOfCourseMoon(date), date);
  const holdLaunches = mercuryRx || quietDay;
  const allActivities = MOON_SIGN_ACTIVITIES[moonSign] || MOON_SIGN_ACTIVITIES["Aries"];
  const signActivities = holdLaunches
    ? allActivities.filter((a) => !MERCURY_RX_HOLD.has(normalizeActivity(a.activity)))
    : allActivities;

  // Pick 3 sign activities based on date seed (deterministic).
  // Each item gets its own seeded key (seed × index) so the full 8-item pool
  // genuinely reshuffles every day — consecutive days in the same moon sign
  // surface different picks.
  const seed = dayOfYear(date) * 7 + date.getFullYear();
  const shuffled = signActivities
    .map((item, i) => ({ item, key: seededRandom(seed * 31 + i * 13) }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.item);
  const picked = shuffled.slice(0, 3);

  // Add one waxing or waning bonus
  const isWaxing = !isWaningMoon(moonPhase);
  const bonus = isWaxing && !holdLaunches ? WAXING_BONUS : WANING_BONUS;
  const bonusPick = bonus[Math.floor(seededRandom(seed + 99) * bonus.length)];

  // On the day itself the Full or New Moon is the news, not which side of the
  // exact moment the clock happens to be on.
  const phaseDescriptor = moonPhase.phase === "full"
    ? "The Full Moon is the peak of the cycle, which tradition reads as a time to finish things and see them clearly."
    : moonPhase.phase === "new"
    ? "The New Moon starts the cycle again, which tradition reads as a time to rest and set intentions."
    : isWaxing ? "The waxing phase supports growth and beginnings." : "The waning phase supports completion and release.";
  const signTheme = SIGN_THEMES[moonSign] || "balanced energy";
  const mercuryNote = mercuryRx ? " Mercury is retrograde, so the list leans toward review over launches." : "";

  return {
    activities: [...picked, bonusPick],
    why: `The moon in ${moonSign} favors ${signTheme}. ${phaseDescriptor}${mercuryNote}`,
  };
}

/**
 * True when a quiet Moon covers more than half of the waking day (8 AM to
 * 10 PM local), the point at which "start it before the quiet Moon" stops
 * being practical advice.
 */
function quietMoonCoversDay(voc: VoidOfCourseMoonWindow | null, date: Date): boolean {
  if (!voc) return false;
  const wakeStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 8).getTime();
  const wakeEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 22).getTime();
  const overlap = Math.min(wakeEnd, voc.endAt.getTime()) - Math.max(wakeStart, voc.startAt.getTime());
  return overlap > (wakeEnd - wakeStart) / 2;
}

/** Launch-and-commit items held back from "good for" while Mercury is retrograde. */
const MERCURY_RX_HOLD = new Set([
  "starting a new project",
  "making the bold decision you ve been circling",
  "booking or starting travel",
  "making a career move",
  "submitting a job application",
  "committing to something long term",
  "sharing your work publicly",
  "trying something totally new",
  "starting a home improvement",
].map(normalizeActivity));

// ─── MOON SIGN "SKIP TODAY" ACTIVITIES ──────────────────────────────────────

const MOON_SIGN_SKIP: Record<string, GoodForItem[]> = {
  Aries: [
    { activity: "Delicate negotiations", icon: "🤝" },
    { activity: "Patience-heavy tasks", icon: "⏳" },
    { activity: "Passive-aggressive texts", icon: "📱" },
  ],
  Taurus: [
    { activity: "Rushing a big decision", icon: "⚡" },
    { activity: "Drastic changes to routine", icon: "🔄" },
    { activity: "Overfilling your calendar", icon: "📅" },
  ],
  Gemini: [
    { activity: "Committing to long-term plans", icon: "📋" },
    { activity: "Deep emotional processing", icon: "🌊" },
    { activity: "Solo work that needs deep focus", icon: "🔇" },
  ],
  Cancer: [
    { activity: "Confrontational conversations", icon: "⚔️" },
    { activity: "Risk-taking", icon: "🎲" },
    { activity: "Ignoring your gut feeling", icon: "🤐" },
  ],
  Leo: [
    { activity: "Accepting criticism gracefully", icon: "📝" },
    { activity: "Behind-the-scenes tedious work", icon: "📊" },
    { activity: "People-pleasing at your expense", icon: "😬" },
  ],
  Virgo: [
    { activity: "Winging it", icon: "🎭" },
    { activity: "Starting something messy", icon: "🎨" },
    { activity: "Ignoring the details", icon: "🔍" },
  ],
  Libra: [
    { activity: "Solo decision-making", icon: "🤔" },
    { activity: "Picking fights", icon: "⚔️" },
    { activity: "Skipping self-care", icon: "🛁" },
  ],
  Scorpio: [
    { activity: "Haircuts, bangs", icon: "✂️" },
    { activity: "First dates", icon: "🌹" },
    { activity: "Surface-level networking", icon: "🤝" },
  ],
  Sagittarius: [
    { activity: "Micromanaging", icon: "🔬" },
    { activity: "Routine paperwork", icon: "📄" },
    { activity: "Playing it safe when you should leap", icon: "🦘" },
  ],
  Capricorn: [
    { activity: "Cutting corners on something that matters", icon: "✂️" },
    { activity: "Emotional vulnerability with strangers", icon: "😢" },
    { activity: "Quitting something impulsively", icon: "🚪" },
  ],
  Aquarius: [
    { activity: "Following the crowd", icon: "🐑" },
    { activity: "Emotionally loaded conversations", icon: "💬" },
    { activity: "Rigid scheduling", icon: "📅" },
  ],
  Pisces: [
    { activity: "Overloading a to-do list", icon: "📋" },
    { activity: "Confrontation", icon: "⚔️" },
    { activity: "Anything requiring sharp logic", icon: "🧮" },
  ],
};

/**
 * Things to skip or hold off on today, based on moon sign energy.
 * Always returns items. Adds VOC-specific cautions when applicable.
 */
export function getHoldOffToday(date: Date): HoldOffResult {
  const voc = vocStillAhead(getVoidOfCourseMoon(date), date);
  const moonSign = getMoonSign(date);
  const moonPhase = getMoonPhase(date);
  const seed = dayOfYear(date) * 13 + date.getFullYear();

  const signSkips = MOON_SIGN_SKIP[moonSign] || MOON_SIGN_SKIP["Aries"];

  // Pick 2 sign-based skips deterministically
  // Each item keyed by its index (keying by text length tied any two items of
  // the same length, so some pairs never reshuffled).
  const shuffled = signSkips
    .map((item, i) => ({ item, key: seededRandom(seed * 17 + i * 29) }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.item);
  const picked = shuffled.slice(0, 2);

  // The quiet-Moon line carries its hours. Without them it read as "don't
  // start anything today" beside a "Good for" list that suggested starting
  // a project, when the quiet stretch might not begin until late at night.
  if (voc) {
    const startedEarlier = voc.start.startsWith("yesterday");
    picked.push({
      activity: startedEarlier
        ? `Starting anything new until ${voc.end}`
        : `Starting anything new from ${voc.start} to ${voc.end}`,
      icon: "🚫",
    });
  }

  const isWaning = isWaningMoon(moonPhase);
  const phaseNote = moonPhase.phase === "full"
    ? " At the Full Moon, tradition favors finishing over starting."
    : moonPhase.phase === "new"
    ? " At the New Moon, tradition favors resting and planning over pushing ahead."
    : isWaning ? " The waning moon also favors releasing over beginning." : "";

  const reason = voc
    ? `The moon in ${moonSign} shifts the energy away from certain activities. The moon is also void-of-course (${voc.start} – ${voc.end}), so new starts may not stick.${phaseNote}`
    : `The moon in ${moonSign} shifts the energy away from certain activities today.${phaseNote}`;

  return {
    items: picked,
    reason,
    duration: voc?.duration,
  };
}

/**
 * A romantic, 1-2 sentence observation about tonight's sky.
 * Deterministically selects from curated observations based on moon phase, season, and day of year.
 */
// Hemisphere-neutral observations for southern-hemisphere users — the
// seasonal set below describes the northern sky (Orion overhead in winter,
// Big Dipper in the north, etc.) and would be wrong south of the equator.
const NEUTRAL_SKY_OBSERVATIONS: { text: string; emoji: string }[] = [
  { text: "The moon keeps the same face turned toward Earth all night, every night — you have never seen its far side.", emoji: "🌙" },
  { text: "Every star you can see tonight is inside the Milky Way. The galaxy isn't somewhere else — you're in it.", emoji: "🌌" },
  { text: "The light from tonight's stars left them years, sometimes centuries ago. Looking up is looking back in time.", emoji: "✨" },
  { text: "Planets don't twinkle — stars do. If it shines steadily, you're looking at a neighbor.", emoji: "🪐" },
  { text: "Step outside and let your eyes adjust for ten minutes. The sky doubles in depth when you give it time.", emoji: "🌃" },
];

export function getTonightSky(date: Date, lat?: number | null): TonightSkyResult {
  const doy = dayOfYear(date);
  const season = getSeason(date, lat);
  const moonPhase = getMoonPhase(date);
  const isSouthern = typeof lat === "number" && lat < 0;

  // Determine phase group
  let phaseGroup: "new" | "waxing" | "full" | "waning";
  if (moonPhase.phase === "new") phaseGroup = "new";
  else if (moonPhase.phase === "full") phaseGroup = "full";
  else if (moonPhase.phase.startsWith("waxing") || moonPhase.phase === "first-quarter") phaseGroup = "waxing";
  else phaseGroup = "waning";

  // First, check for day-range matches (meteor showers, solstices).
  // Skipped for southern-hemisphere users: solstice copy ("longest day")
  // is inverted and most listed showers are northern-sky events.
  const dayRangeMatch = isSouthern
    ? undefined
    : SKY_OBSERVATIONS.find(
        (obs) => obs.condition.dayRange && doy >= obs.condition.dayRange[0] && doy <= obs.condition.dayRange[1]
      );
  if (dayRangeMatch) {
    return { observation: dayRangeMatch.text, emoji: dayRangeMatch.emoji };
  }

  // Build tonight's eligible pool: phase-group observations PLUS seasonal
  // ones (northern sky) or hemisphere-neutral lines south of the equator.
  // Previously the phase branch returned early every night, so seasonal
  // observations never surfaced and the same phase line repeated for the
  // entire ~7-day phase group.
  const phaseMatches = SKY_OBSERVATIONS.filter((obs) => obs.condition.phaseGroup === phaseGroup);
  const extraMatches: { text: string; emoji: string }[] = isSouthern
    ? NEUTRAL_SKY_OBSERVATIONS
    : SKY_OBSERVATIONS.filter((obs) => obs.condition.season === season);
  const pool: { text: string; emoji: string }[] = [...phaseMatches, ...extraMatches];
  if (pool.length === 0) {
    return { observation: SKY_OBSERVATIONS[0].text, emoji: SKY_OBSERVATIONS[0].emoji };
  }

  // Modular day cycle with a seeded yearly offset: deterministic per date,
  // and consecutive nights are guaranteed to show different observations.
  const offset = Math.floor(seededRandom(date.getFullYear() * 3) * pool.length);
  const idx = (doy + offset) % pool.length;
  return { observation: pool[idx].text, emoji: pool[idx].emoji };
}

/**
 * Info about the current lunar month's full moon: traditional name, lore, and countdown.
 */
export function getThisMoon(date: Date): ThisMoonResult {
  const { nextFull } = getNextMoonEvents(date);

  // Determine which month's full moon we're in
  // If the next full moon is in this month or the next, use that month.
  // Otherwise fall back to current month.
  let targetMonth: number;
  let fullDate: Date;

  if (nextFull) {
    fullDate = nextFull.date;
    targetMonth = fullDate.getMonth(); // 0-based
  } else {
    // Fallback: approximate full moon ~14 days from now
    fullDate = new Date(date.getTime() + 14 * 24 * 60 * 60 * 1000);
    targetMonth = fullDate.getMonth();
  }

  const moonInfo = FULL_MOON_NAMES[targetMonth];
  const loreEntry = MOON_LORE[moonInfo.name];

  const daysUntilFull = nextFull
    ? Math.max(0, nextFull.daysUntil)
    : Math.max(0, Math.round((fullDate.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)));

  // Build a daily insight that changes with the moon sign and phase
  const moonSign = getMoonSign(date);
  const moonPhase = getMoonPhase(date);
  const phaseLabel = moonPhase.label;
  const element = SIGN_ELEMENTS[moonSign];
  const signTheme = SIGN_THEMES[moonSign] || "balanced energy";

  // Daily insight pool — varies by phase position relative to the full moon
  let dailyInsight: string;
  if (daysUntilFull === 0) {
    dailyInsight = `The ${moonInfo.name} is full tonight in ${moonSign}. This is the peak of the lunar cycle — a moment of illumination, harvest, and release.`;
  } else if (daysUntilFull <= 3) {
    dailyInsight = `The ${moonInfo.name} is ${daysUntilFull} day${daysUntilFull === 1 ? "" : "s"} away. The moon in ${moonSign} (${element}) is building toward fullness. Energy is rising — good for ${signTheme}.`;
  } else if (daysUntilFull <= 7) {
    dailyInsight = `We're in the waxing half of the ${moonInfo.name} cycle. With the moon moving through ${moonSign}, today favors ${signTheme}. The light is still growing.`;
  } else if (daysUntilFull <= 14) {
    dailyInsight = `The ${moonInfo.name} is still two weeks out. The moon is in ${moonSign} right now, which brings a ${element} quality to the day — ${signTheme}.`;
  } else {
    // After full moon (waning phase) — daysUntilFull wraps to next month
    dailyInsight = `The moon is waning through ${moonSign}. This ${element} sign invites ${signTheme}. A good time to integrate what the last full moon stirred up.`;
  }

  return {
    name: moonInfo.name,
    fullDate,
    origin: loreEntry?.origin ?? moonInfo.otherNames[0] ?? "Traditional",
    lore: loreEntry?.story ?? `The ${moonInfo.name} rises this month.`,
    otherNames: moonInfo.otherNames,
    daysUntilFull,
    dailyInsight,
    moonSign,
    phaseLabel,
  };
}

/**
 * 4-5 upcoming sky events: next full/new moons, planet ingresses, equinoxes/solstices, meteor showers.
 */
export function getComingUp(date: Date): ComingUpEvent[] {
  const events: ComingUpEvent[] = [];
  const year = date.getFullYear();

  // Next full and new moons
  const { nextFull, nextNew } = getNextMoonEvents(date);
  if (nextFull) {
    const moonName = nextFull.moonName || "Full Moon";
    events.push({ date: nextFull.date, label: moonName });
  }
  if (nextNew) {
    events.push({ date: nextNew.date, label: nextNew.label });
  }

  // Equinoxes and solstices — the real instants, this year's and next year's,
  // on the reader's calendar. (These were fixed at 20/21/22/21 of the month.)
  const astronomicalEvents: ComingUpEvent[] = [];
  for (const y of [year, year + 1]) {
    const s = getSeasonDates(y);
    astronomicalEvents.push(
      { date: calendarDayIn(s.springEquinox), label: solarName("spring-equinox") },
      { date: calendarDayIn(s.summerSolstice), label: solarName("summer-solstice") },
      { date: calendarDayIn(s.autumnEquinox), label: solarName("autumn-equinox") },
      { date: calendarDayIn(s.winterSolstice), label: solarName("winter-solstice") },
    );
  }

  // Next zodiac season: the instant the Sun reaches the next 30° boundary.
  // (The fixed start dates in ZODIAC_SEASONS are a day out in many years.)
  const nextBoundary = (Math.floor(getSunLongitude(date) / 30) + 1) * 30 % 360;
  const ingress = Astronomy.SearchSunLongitude(nextBoundary, date, 40);
  if (ingress) {
    const nextSeason = ZODIAC_SEASONS.find((s) => s.sign === ZODIAC_SIGNS[nextBoundary / 30]) ?? getCurrentZodiacSeason(date);
    events.push({ date: calendarDayIn(ingress.date), label: `${nextSeason.sign} Season begins` });
  }

  // The next eclipse and the next Mercury station within 90 days — computed.
  const horizon = new Date(date.getTime() + 90 * 86400000);
  const nextEclipse = eclipsesBetween(date, horizon)[0];
  if (nextEclipse) events.push({ date: calendarDayIn(nextEclipse.at), label: `${nextEclipse.label} in ${nextEclipse.sign}` });
  const nextMercury = stationsBetween(date, horizon).find((s) => s.planet === "Mercury");
  if (nextMercury) events.push({ date: calendarDayIn(nextMercury.at), label: `Mercury stations ${nextMercury.direction}` });

  // Meteor showers (approximate peak dates, using the current or next year)
  const meteorShowers = [
    { month: 0, day: 3, label: "Quadrantid meteor shower peaks" },
    { month: 3, day: 22, label: "Lyrid meteor shower peaks" },
    { month: 7, day: 12, label: "Perseid meteor shower peaks" },
    { month: 9, day: 21, label: "Orionid meteor shower peaks" },
    { month: 11, day: 14, label: "Geminid meteor shower peaks" },
  ];

  for (const shower of meteorShowers) {
    let showerDate = new Date(year, shower.month, shower.day);
    if (showerDate.getTime() < date.getTime()) {
      showerDate = new Date(year + 1, shower.month, shower.day);
    }
    // Only add if within ~90 days
    const daysUntil = (showerDate.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
    if (daysUntil <= 90) {
      events.push({ date: showerDate, label: shower.label });
    }
  }

  // Add upcoming equinoxes/solstices within 90 days
  const todayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  for (const ae of astronomicalEvents) {
    const daysUntil = (ae.date.getTime() - todayStart) / (1000 * 60 * 60 * 24);
    if (daysUntil >= 0 && daysUntil <= 90) events.push(ae);
  }

  // Sort by date, deduplicate, take top 5
  events.sort((a, b) => a.date.getTime() - b.date.getTime());

  // Deduplicate by label similarity
  const seen = new Set<string>();
  const unique = events.filter((e) => {
    const key = e.label.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return unique.slice(0, 5);
}

/**
 * Gardening guidance based on moon phase — a classic almanac feature.
 * Uses biodynamic gardening principles: waxing = above-ground growth, waning = roots and clearing.
 */
// ─── ACTIVITY DETAIL ─────────────────────────────────────────────────────────

export interface ActivityFactor {
  label: string;
  description: string;
  weight: number;
  icon: "moon" | "planet" | "retrograde" | "void";
  timing?: string;
}

export interface BestWindow {
  start: string;
  end: string;
  reason: string;
}

export interface ActivityDetail {
  activity: string;
  type: "good" | "skip";
  score: number;
  /** Favorable / Mixed / Quiet */
  word: string;
  scoreContext: string;
  factors: ActivityFactor[];
  bestWindow: BestWindow | null;
  /** Why there is no window, when there is none. */
  windowNote: string | null;
  personalTransit: string | null;
  historyNote: string | null;
  /** Which "Your day" profile the line was read through (almanacCategories id). */
  profileId?: string;
}

type ActivityCategory = "action" | "communication" | "creativity" | "patience" | "planning";

/** Normalize a label so lookups tolerate punctuation, em dashes, and apostrophes. */
function normalizeActivity(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Explicit category for every curated activity (keyed by normalized label).
 * Built by hand so scoring reflects what each activity actually is, instead of
 * collapsing edge cases ("Reviewing your budget", "Signing contracts") into the
 * "action" default the way loose substring matching did.
 */
const ACTIVITY_CATEGORY: Record<string, ActivityCategory> = {
  // Aries
  "starting a new project": "action",
  "beginning an exercise routine": "action",
  "getting a haircut for growth": "action",
  "having that hard conversation": "communication",
  "asking directly for what you want": "communication",
  "trying a new sport or workout": "action",
  "making the bold decision you ve been circling": "action",
  "tackling the hardest task first": "action",
  // Taurus
  "starting a skincare routine": "patience",
  "rearranging a room so it feels better": "creativity",
  "hosting a gathering": "communication",
  "planting something": "patience",
  "cooking a slow comforting meal": "patience",
  "tending a houseplant or herb pot": "patience",
  "spending unhurried time in nature": "patience",
  "savoring a small sensory luxury": "patience",
  // Gemini
  "going on a first date": "communication",
  "writing a letter you ve been meaning to send": "communication",
  "starting a creative writing project": "creativity",
  "reaching out to someone you ve lost touch with": "communication",
  "brainstorming or mind mapping ideas": "creativity",
  "clearing your inbox and messages": "communication",
  "learning something new in short bursts": "communication",
  "running errands and short trips": "action",
  // Cancer
  "deep cleaning your space": "patience",
  "starting a home improvement": "action",
  "cooking or preserving food": "patience",
  "nurturing an important relationship": "patience",
  "looking through old photos or keepsakes": "patience",
  "baking something from scratch": "patience",
  "calling family or chosen family": "communication",
  "planning a cozy night in": "patience",
  // Leo
  "getting a tattoo or piercing": "creativity",
  "throwing or attending a party": "communication",
  "working on a creative project": "creativity",
  "expressing yourself boldly": "creativity",
  "sharing your work publicly": "communication",
  "planning a date night": "communication",
  "refreshing your look or wardrobe": "creativity",
  "playing with kids pets or friends": "communication",
  // Virgo
  "starting a health routine": "patience",
  "organizing your space or schedule": "planning",
  "deep cleaning and decluttering": "planning",
  "sorting a drawer you ve been avoiding": "planning",
  "tidying up your digital files": "planning",
  "meal prepping for the week": "planning",
  "making a detailed to do list": "planning",
  "fixing the small thing that s been bugging you": "action",
  // Libra
  "getting a beauty treatment": "creativity",
  "redecorating a room": "creativity",
  "working on a partnership": "communication",
  "smoothing over a disagreement": "communication",
  "writing a thoughtful thank you note": "communication",
  "curating something beautiful a playlist a shelf": "creativity",
  "collaborating on a shared project": "communication",
  // Scorpio
  "asking the question under the question": "communication",
  "doing shadow work": "patience",
  "having a deep conversation": "communication",
  "journaling about what you re ready to release": "patience",
  "clearing out an old inbox or folder": "planning",
  "decluttering with ruthless honesty": "planning",
  "researching something all the way down": "planning",
  "setting a firm boundary": "communication",
  // Sagittarius
  "booking or starting travel": "action",
  "starting a class or course": "planning",
  "big picture planning": "planning",
  "doing something adventurous": "action",
  "trying food from a new cuisine": "action",
  "teaching someone what you know": "communication",
  "reading about far off places or big ideas": "communication",
  "saying yes to a spontaneous invitation": "action",
  // Capricorn
  "making a career move": "planning",
  "submitting a job application": "planning",
  "mapping out a long term goal": "planning",
  "committing to something long term": "planning",
  "updating your resume or portfolio": "planning",
  "building a system that saves future time": "planning",
  "asking for the raise or the bigger role": "communication",
  "knocking out paperwork and admin": "planning",
  // Aquarius
  "trying something totally new": "action",
  "joining or starting a group project": "communication",
  "volunteering or humanitarian work": "action",
  "innovating on a problem": "creativity",
  "connecting with your wider community": "communication",
  "learning a new tool or technology": "communication",
  "brainstorming unconventional solutions": "creativity",
  "reconnecting with friends who get you": "communication",
  // Pisces
  "spiritual practice or meditation": "patience",
  "dream journaling": "creativity",
  "making art": "creativity",
  "gentle care for yourself or someone else": "patience",
  "listening to music with full attention": "patience",
  "taking a long bath or a swim": "patience",
  "writing poetry or free form journaling": "creativity",
  "resting without guilt": "patience",
  // Moon-phase bonus activities
  "setting new intentions": "planning",
  "starting something you ve been putting off": "action",
  "finishing a lingering project": "action",
  "letting go of what s not working": "patience",
  // "Hold off / skip" activities (categorized by what the activity actually is)
  "delicate negotiations": "communication",
  "patience heavy tasks": "patience",
  "passive aggressive texts": "communication",
  "rushing a big decision": "action",
  "drastic changes to routine": "action",
  "overfilling your calendar": "planning",
  "committing to long term plans": "planning",
  "deep emotional processing": "patience",
  "solo work that needs deep focus": "planning",
  "confrontational conversations": "communication",
  "risk taking": "action",
  "ignoring your gut feeling": "patience",
  "accepting criticism gracefully": "communication",
  "behind the scenes tedious work": "planning",
  "people pleasing at your expense": "communication",
  "winging it": "action",
  "starting something messy": "action",
  "ignoring the details": "planning",
  "solo decision making": "planning",
  "picking fights": "communication",
  "skipping self care": "patience",
  "haircuts bangs": "action",
  "first dates": "communication",
  "surface level networking": "communication",
  "micromanaging": "planning",
  "routine paperwork": "planning",
  "playing it safe when you should leap": "action",
  "cutting corners on something that matters": "action",
  "emotional vulnerability with strangers": "communication",
  "quitting something impulsively": "action",
  "following the crowd": "communication",
  "emotionally loaded conversations": "communication",
  "rigid scheduling": "planning",
  "overloading a to do list": "planning",
  "confrontation": "communication",
  "anything requiring sharp logic": "planning",
  "starting anything you want to last": "action",
  // Moon-sign gardening tasks (patient, earth-oriented cultivation)
  "plant leafy greens and herbs": "patience",
  "sow seeds for above ground crops": "patience",
  "transplant seedlings": "patience",
  "fertilize and feed plants": "patience",
  "plant root vegetables": "patience",
  "harvest herbs for potency": "patience",
  "weed prune and clear beds": "patience",
  "turn compost and amend soil": "patience",
  "water deeply plants absorb more in water signs": "patience",
  "work the soil and transplant": "patience",
  "harvest fruits and seeds": "patience",
  "harvest flowers and herbs for drying": "patience",
};

/** Keyword fallback for any activity not in the curated map (e.g. dynamic text). */
function categorizeByKeyword(lower: string): ActivityCategory {
  if (/(budget|saving|financ|invest|\btax|debt|career|resume|portfolio|applicat|paperwork|admin|schedul|organiz|declutter|tidy|to-do|to do|\bplan(?:s|ning)?\b|system|long-term|commit|meal prep)/.test(lower)) return "planning";
  if (/(conversation|\bdates?\b|reach|social|network|negotiat|\bcall|party|gather|collaborat|partnership|thank-you|message|inbox|boundary|teach|connect|communit)/.test(lower)) return "communication";
  if (/(creative|\bart\b|writ|poetry|journal|tattoo|decorat|curat|design|innovat|brainstorm|music|dream)/.test(lower)) return "creativity";
  if (/(patien|wait|nurtur|slow|\brest|bath|meditat|heal|savor|unhurried|cozy|comfort|routine|preserv|bak)/.test(lower)) return "patience";
  if (/(start|begin|exercise|workout|sport|\bnew\b|adventur|bold|leap|travel|quit|\bfix|errand|volunteer)/.test(lower)) return "action";
  return "action";
}

/** Map activity text to a broad category for scoring. */
function getActivityCategory(activity: string): string {
  return ACTIVITY_CATEGORY[normalizeActivity(activity)] ?? categorizeByKeyword(activity.toLowerCase());
}

/**
 * The reading behind one "Good for today" / "Hold off on" line, from the real
 * sky (almanacCategories.readActivityForDay).
 *
 * This used to show a fixed invented aspect for each weekday (a Sun–Moon trine
 * every Sunday, "Mars sextile Jupiter" every Tuesday) with a random "Exact at"
 * time, a random best window, a random "next comparable day" and seeded
 * weights. Every factor now names a configuration that is actually in the sky
 * that day, with its computed time; the window is computed or absent.
 */
export function getActivityDetail(
  activity: string,
  type: "good" | "skip",
  date: Date,
  moonSign?: string,
  _sky?: TodaySky,
  timeZone?: string | null,
): ActivityDetail {
  const kind = getActivityCategory(activity) as keyof typeof ACTIVITY_PROFILE;
  const reading = readActivityForDay(activity, kind, type, date, timeZone, moonSign);
  const icon = (k: CategoryReason["kind"]): ActivityFactor["icon"] =>
    k === "moon" || k === "phase" ? "moon" : k === "motion" ? "retrograde" : k === "void" ? "void" : "planet";
  const word = reading.word.toLowerCase();
  return {
    activity,
    type,
    score: reading.score,
    word: reading.word,
    scoreContext: type === "good"
      ? `This is on today's list because of the Moon's sign. Counting everything else in today's sky, the day is ${word} for it. That describes conditions, not a promise.`
      : `This is on today's hold-off list because of the Moon's sign. Counting everything else in today's sky, the day is ${word} for it. That describes conditions, not a verdict.`,
    factors: reading.reasons.map((r) => ({ label: r.label, description: r.note, weight: r.weight, icon: icon(r.kind) })),
    bestWindow: type === "good" && reading.bestWindow
      ? { start: reading.bestWindow.start, end: reading.bestWindow.end, reason: reading.bestWindow.reason }
      : null,
    windowNote: type === "good" ? reading.windowNote : null,
    personalTransit: null,
    profileId: ACTIVITY_PROFILE[kind],
    // There is no rating history behind this. It used to print invented
    // numbers as if they were the person's own data. Null until real ratings
    // exist to summarise.
    historyNote: null,
  };
}

export function getGardenTips(date: Date, lat?: number | null): GardenTips {
  const moonPhase = getMoonPhase(date);
  const moonSign = getMoonSign(date);
  const element = SIGN_ELEMENTS[moonSign];
  const season = getSeason(date, lat);

  const bestDays: { activity: string; dates: string }[] = [];

  // Phase-based guidance
  const isWaxing = !isWaningMoon(moonPhase);

  if (isWaxing) {
    if (moonPhase.phase === "new" || moonPhase.phase === "waxing-crescent") {
      bestDays.push({ activity: "Plant leafy greens and herbs", dates: "Now through first quarter" });
      bestDays.push({ activity: "Sow seeds for above-ground crops", dates: "Best in the next 3-4 days" });
    } else {
      bestDays.push({ activity: "Transplant seedlings", dates: "Now while growth energy builds" });
      bestDays.push({ activity: "Fertilize and feed plants", dates: "Through the full moon" });
    }
  } else {
    if (moonPhase.phase === "full" || moonPhase.phase === "waning-gibbous") {
      bestDays.push({ activity: "Plant root vegetables", dates: "Now through last quarter" });
      bestDays.push({ activity: "Harvest herbs for potency", dates: "Best in the next few days" });
    } else {
      bestDays.push({ activity: "Weed, prune, and clear beds", dates: "Through the new moon" });
      bestDays.push({ activity: "Turn compost and amend soil", dates: "Best before the new moon" });
    }
  }

  // Element-based bonus
  if (element === "water") {
    bestDays.push({ activity: "Water deeply — plants absorb more in water signs", dates: "Today" });
  } else if (element === "earth") {
    bestDays.push({ activity: "Work the soil and transplant", dates: "Today (earth sign = strong roots)" });
  } else if (element === "fire") {
    bestDays.push({ activity: "Harvest fruits and seeds", dates: "Today (fire sign = preservation)" });
  } else {
    bestDays.push({ activity: "Harvest flowers and herbs for drying", dates: "Today (air sign = good for drying)" });
  }

  // Season-specific note (climate-generic — frost timing comes from the
  // user's zone via gardeningAlmanac, not from this copy)
  const localNotes = [
    "Spring: wildflower season is arriving. Plant warm-season crops once you're past your zone's last frost date — check the planting calendar below for your timing.",
    "Summer: water early morning or late evening to reduce evaporation, and mulch heavily. Heat-tolerant herbs like rosemary and basil thrive now.",
    "Fall: the second planting season. Cool-weather crops like kale, broccoli, lettuce, and radishes go in now. It's also the best time to plant native trees.",
    "Winter: protect tender plants ahead of hard freezes. Plan your spring garden. Prune dormant trees and roses in late winter while they sleep.",
  ];

  return {
    bestDays,
    localNote: localNotes[season],
  };
}

// ─── CATEGORY SCORING ENGINE ─────────────────────────────────────────────────
// Lives in almanacCategories.ts (method documented there). Re-exported here so
// existing imports keep working.

export type { CategoryDefinition, CategoryReading, CategoryReason, CategoryWindow, CategoryTier } from "@/lib/almanacCategories";

export interface CategoryScore {
  score: number;
  topFactor: string;
}


// ─── WEEK VIEW TYPES ──────────────────────────────────────────────────────────

export interface ScoreFactor {
  label: string;            // e.g. "Moon in Taurus"
  effect: "boost" | "neutral" | "drag"; // color hint
  detail: string;           // 1-sentence explanation
}

export interface WeekDaySummary {
  date: Date;
  dayLabel: string;        // "SUN", "MON", etc.
  dayNum: number;           // 24, 25, etc.
  verdict: string;          // Single best-use sentence
  score: number;            // 1-10 overall day score
  scoreFactors: ScoreFactor[]; // what goes into the number
  isToday: boolean;
  isEventDay: boolean;      // Highlight (e.g. station day)
  eventTag?: string;        // "TODAY", "EVENT", etc.
  eventNote?: string;       // Extra note on event days
  moonIcon: string;         // Moon phase emoji
  signGlyph: string;        // Moon-sign Unicode glyph (♈…♓)
  illumination: number;     // 0-100 lit fraction
  waning: boolean;          // losing light?
  phaseName: string;        // "Waxing Gibbous"
}

/** A single celestial event row in the "Mark your week" / "month's moments" lists. */
export interface AlmanacMoment {
  day: string;              // "Tue"
  date: string;             // "Jun 30"
  title: string;            // "Moon enters Scorpio"
  desc: string;             // one-sentence translation
  tone: "brass" | "go" | "muted"; // accent color
  icon: "enter" | "pause" | "heart" | "moon" | "full" | "new" | "fq" | "lq"; // glyph selector
}

/** The plum "reading" card + brightest/gentle summary for the week view. */
export interface WeekReading {
  eyebrow: string;          // "Waxing to full"
  title: string;            // deco headline, e.g. "A SLOW BUILD TOWARD ONE BRIGHT NIGHT"
  body: string;
}
export interface WeekHighlight {
  label: string;            // "Saturday" / "Wed – Thu"
  note: string;             // "Full Moon · harvest & release"
  date: Date;               // the day it names (the first, for a stretch)
}

export interface WeekHeadline {
  title: string;
  body: string;
}

export interface WeekData {
  rangeLabel: string;       // "May 24 – 30"
  headline: WeekHeadline;
  days: WeekDaySummary[];
  reading: WeekReading;     // plum "week ahead" card
  brightest: WeekHighlight; // "Brightest day"
  gentle: WeekHighlight;    // "Go gently"
  moments: AlmanacMoment[]; // "Mark your week"
}

// ─── MONTH VIEW TYPES ─────────────────────────────────────────────────────────

export interface MonthDayCell {
  date: Date;
  dayNum: number;
  score: number;              // 1-10
  colorLevel: 0 | 1 | 2 | 3 | 4; // 5-step ramp: 0=low coral, 4=high teal
  isToday: boolean;
  isCurrentMonth: boolean;
  hasEvent: boolean;
  eventDotColor?: "amber" | "red" | "neutral";
  illumination: number;     // 0-100 lit fraction
  waning: boolean;          // losing light?
  isKeyPhase: boolean;      // principal phase (new / first-qtr / full / last-qtr)
}

/** The plum "at a glance" overview card for the month view. */
export interface MonthOverview {
  eyebrow: string;          // "July at a glance"
  title: string;            // deco headline
  body: string;
  fullMoon: string;         // "Jul 4"
  newMoon: string;          // "Jul 18"
  bestWindow: string;       // "Jul 2–4"
}

export interface MonthEvent {
  date: Date;
  dateLabel: string;         // "MAY 4"
  name: string;
  detail: string;            // one-sentence translation
  isMajor: boolean;
}

export interface MonthPeakLow {
  label: string;             // "PEAK DAY" or "LOW DAY"
  dateStr: string;           // "May 7"
  score: number;
  reason: string;            // "Sun trine Jupiter"
}

export interface MonthPersonal {
  title: string;
  body: string;
}

export interface MonthData {
  monthLabel: string;        // "May 2026"
  year: number;
  month: number;             // 0-indexed
  weeks: MonthDayCell[][];   // rows of 7 (S-M-T-W-T-F-S)
  peakDay: MonthPeakLow;
  lowDay: MonthPeakLow;
  events: MonthEvent[];
  personal: MonthPersonal;
  overview: MonthOverview;   // plum "at a glance" card
  moments: AlmanacMoment[];  // "month's moments" list
}

export { getCategoryDefinitions, isUnscoredTopic, readCategoryForDay, overallDayScore, SCORE_EXPLAINER, REMOVED_CATEGORIES } from "@/lib/almanacCategories";

/**
 * Score and lead reason for one category on one local day — a thin wrapper over
 * readCategoryForDay for callers that only need the number. `_sky` is ignored:
 * the reading computes the whole local day itself rather than trusting a
 * snapshot taken at one instant.
 */
export function scoreCategoryForDate(categoryId: string, date: Date, _sky?: TodaySky, timeZone?: string | null): CategoryScore {
  const r = readCategoryForDay(categoryId, date, { timeZone });
  if (!r.scored) return { score: 5, topFactor: "Not scored by the sky" };
  return { score: r.score, topFactor: r.headline?.label ?? "" };
}


// ─── WEEK VIEW DATA ───────────────────────────────────────────────────────────

/** Planetary events that matter enough to surface as week headlines. */
interface PlanetaryEvent {
  date: Date;
  planet: string;
  type: "station" | "ingress" | "eclipse" | "lunation";
  headline: string;
  body: string;
  eventTag: string;
  advice: string;
}

/**
 * The year's major sky events, computed: stations of Mercury–Saturn, sign
 * changes of Mars–Pluto, and eclipses, each on the reader's calendar day.
 *
 * This replaced a hand-typed MAJOR_EVENTS_2026 table — which went silent on
 * 1 January 2027, dated Mars into Leo by a US evening, and told people to
 * "avoid signing contracts", "sign and send anything important before Sunday"
 * and not to "start new financial agreements". The copy below is reflection
 * only: a real decision does not get made by a transit.
 */
const STATION_COPY: Record<string, Record<"retrograde" | "direct", { body: string; advice: string }>> = {
  Mercury: {
    retrograde: { body: "Communication, plans and travel are traditionally read as asking for a second draft.", advice: "A season associated with review — reread, revisit, reconnect" },
    direct: { body: "The tradition reads this as clarity returning to what was revisited.", advice: "What did the review turn up?" },
  },
  Venus: {
    retrograde: { body: "Love and values turn inward. Past relationships and old feelings may resurface.", advice: "Reflect on what you truly value" },
    direct: { body: "Love and creativity are traditionally read as flowing outward again.", advice: "Re-engage with creative pursuits" },
  },
  Mars: {
    retrograde: { body: "Drive turns inward. Tradition reads this as a time for rethinking strategy rather than forcing momentum.", advice: "Notice where you've been pushing" },
    direct: { body: "Momentum is traditionally read as returning after a long pause.", advice: "Notice what you're ready to move on" },
  },
  Jupiter: {
    retrograde: { body: "Growth and belief turn reflective. A time to revisit the bigger vision.", advice: "Revisit what you're growing toward" },
    direct: { body: "Expansion is traditionally read as moving outward again.", advice: "Notice what wants to grow" },
  },
  Saturn: {
    retrograde: { body: "Structure and responsibility turn inward for review.", advice: "Reflect on your long-term commitments" },
    direct: { body: "Structures are traditionally read as firming up after review.", advice: "Notice what the review clarified" },
  },
};

const INGRESS_COPY: Record<string, string> = {
  Mars: "Drive and courage take on a new sign's colour for about six weeks.",
  Jupiter: "A roughly year-long chapter of growth changes sign.",
  Saturn: "A roughly three-year chapter of structure and responsibility changes sign.",
  Uranus: "A roughly seven-year chapter of change and disruption changes sign.",
  Neptune: "A generational chapter of dreams and dissolving changes sign.",
  Pluto: "A generational chapter of power and transformation changes sign.",
};

const majorEventCache = new Map<number, PlanetaryEvent[]>();

function majorEventsForYear(year: number): PlanetaryEvent[] {
  const hit = majorEventCache.get(year);
  if (hit) return hit;
  const start = new Date(year, 0, 1);
  const end = new Date(year + 1, 0, 1);
  const out: PlanetaryEvent[] = [];

  for (const s of stationsBetween(start, end)) {
    const copy = STATION_COPY[s.planet]?.[s.direction];
    if (!copy) continue;   // Uranus–Pluto stations are too frequent and too slow to headline
    const verb = s.direction === "retrograde" ? "stations retrograde" : "stations direct";
    out.push({
      date: calendarDayIn(s.at), planet: s.planet, type: "station",
      headline: `${s.planet} ${verb}`,
      body: `${s.planet} ${verb} in ${s.sign}. ${copy.body}`,
      eventTag: "EVENT", advice: copy.advice,
    });
  }
  for (const g of ingressesBetween(start, end)) {
    out.push({
      date: calendarDayIn(g.at), planet: g.planet, type: "ingress",
      headline: `${g.planet} ${g.retrograde ? "re-enters" : "enters"} ${g.sign}`,
      body: `${g.planet} ${g.retrograde ? "slips back into" : "enters"} ${g.sign}. ${INGRESS_COPY[g.planet] ?? ""}`.trim(),
      eventTag: "SHIFT", advice: `${g.planet} in ${g.sign}`,
    });
  }
  for (const e of eclipsesBetween(start, end)) {
    out.push({
      date: calendarDayIn(e.at), planet: e.kind === "solar" ? "Sun" : "Moon", type: "eclipse",
      headline: `${e.label} in ${e.sign}`,
      body: `${e.label} in ${e.sign}. ${e.kind === "solar" ? "Traditionally read as a reset: a new moon turned up." : "Traditionally read as illumination: a full moon turned up."}`,
      eventTag: "ECLIPSE", advice: e.kind === "solar" ? "What do you want to begin?" : "What is asking to be seen?",
    });
  }
  out.sort((a, b) => a.date.getTime() - b.date.getTime());
  majorEventCache.set(year, out);
  return out;
}

/** What an event means, in a sentence. Its text opens by repeating the headline, so that part is left out. */
const eventMeaning = (evt: PlanetaryEvent): string => {
  const [first, second] = evt.body.split(/(?<=\.)\s+/);
  return second ?? first;
};
/** The headline with the sign it happens in: "Saturn stations direct in Aries". */
const eventTitle = (evt: PlanetaryEvent): string => (evt.type === "station" ? evt.body.split(".")[0] : evt.headline);

/** Major events from the year before to the year after `d` — enough for any week or month grid. */
function majorEventsNear(d: Date): PlanetaryEvent[] {
  const y = d.getFullYear();
  return [...majorEventsForYear(y - 1), ...majorEventsForYear(y), ...majorEventsForYear(y + 1)];
}

/** Moon phase emoji based on phase string */
function moonPhaseEmoji(phase: string): string {
  if (phase.includes("new")) return "🌑";
  if (phase.includes("waxing") && phase.includes("crescent")) return "🌒";
  if (phase.includes("first")) return "🌓";
  if (phase.includes("waxing") && phase.includes("gibbous")) return "🌔";
  if (phase.includes("full")) return "🌕";
  if (phase.includes("waning") && phase.includes("gibbous")) return "🌖";
  if (phase.includes("third") || phase.includes("last")) return "🌗";
  if (phase.includes("waning") && phase.includes("crescent")) return "🌘";
  return "🌙";
}

/** Zodiac sign glyphs (Unicode) for the moon-strip and calendar */
const SIGN_GLYPHS: Record<string, string> = {
  Aries: "♈", Taurus: "♉", Gemini: "♊", Cancer: "♋",
  Leo: "♌", Virgo: "♍", Libra: "♎", Scorpio: "♏",
  Sagittarius: "♐", Capricorn: "♑", Aquarius: "♒", Pisces: "♓",
};

/** True when the Moon is losing light (waning gibbous → last quarter → waning crescent). */
function isWaningPhase(phase: string): boolean {
  return phase.includes("waning") || phase.includes("last") || phase.includes("third");
}

/**
 * Whether the lit part is shrinking at this moment: from the exact Full Moon
 * to the exact New Moon. Read from the phase fraction, not the phase name,
 * because a Full or New Moon day is half one and half the other (the morning
 * of a Full Moon is still filling; the day before a New Moon is still thinning).
 */
export function isWaningMoon(moonPhase: { phase: string; fraction?: number }): boolean {
  if (typeof moonPhase.fraction === "number") return moonPhase.fraction >= 0.5;
  return isWaningPhase(moonPhase.phase) || moonPhase.phase === "full";
}

/** Full display label for a moon phase enum value. */
function phaseDisplayLabel(phase: string): string {
  const map: Record<string, string> = {
    "new": "New Moon",
    "waxing-crescent": "Waxing Crescent",
    "first-quarter": "First Quarter",
    "waxing-gibbous": "Waxing Gibbous",
    "full": "Full Moon",
    "waning-gibbous": "Waning Gibbous",
    "last-quarter": "Last Quarter",
    "waning-crescent": "Waning Crescent",
  };
  return map[phase] || phase.replace(/-/g, " ");
}

/** Day-of-week short label */
const DOW_SHORT = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

/** Activity verdicts per moon sign — the single most useful thing that day is for */
const SIGN_VERDICTS: Record<string, string> = {
  Aries: "Starting new projects, bold moves",
  Taurus: "Financial decisions, sensual pleasures",
  Gemini: "Networking, writing, conversations",
  Cancer: "Home projects, emotional healing",
  Leo: "Creative work, performing, dating",
  Virgo: "Organizing, health routines, editing",
  Libra: "First dates, beauty, art",
  Scorpio: "Deep research, transformation work",
  Sagittarius: "Travel planning, big-picture thinking",
  Capricorn: "Career moves, long-term planning",
  Aquarius: "Innovation, group projects, tech",
  Pisces: "Rest, retreat, spiritual practice",
};

/** Planetary day verdicts — what each day's ruler favors */
const PLANET_VERDICTS: Record<string, string> = {
  Sun: "Self-expression, leadership, vitality",
  Moon: "Rest, retreat, planning",
  Mars: "Hard talks, deep cleaning",
  Mercury: "Signing, sending, launching",
  Jupiter: "Hosting, gathering, fun",
  Venus: "First dates, beauty, art",
  Saturn: "Structure, boundaries, discipline",
};

/**
 * Get week data for almanac week view.
 * Generates 7 days starting from the Sunday of the week containing `anchorDate`.
 */
export function getWeekData(anchorDate: Date): WeekData {
  // Find Sunday of this week
  const anchor = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate());
  const sundayOffset = anchor.getDay();
  // Step by calendar days, not 24-hour blocks: in the week the clocks change
  // a day is 23 or 25 hours long, and 24-hour steps skipped or repeated a day.
  const sunday = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - sundayOffset);

  const todayStr = new Date().toDateString();
  const days: WeekDaySummary[] = [];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // Find any major event in this week
  let weekEvent: PlanetaryEvent | null = null;
  for (const evt of majorEventsNear(sunday)) {
    const evtDate = new Date(evt.date.getFullYear(), evt.date.getMonth(), evt.date.getDate());
    const diff = Math.round((evtDate.getTime() - sunday.getTime()) / 86400000);
    if (diff >= 0 && diff < 7) {
      weekEvent = evt;
      break;
    }
  }

  // Generate each day
  for (let i = 0; i < 7; i++) {
    const d = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + i);
    const sky = getTodaySky(d);
    const isToday = d.toDateString() === todayStr;

    // Check if this day has a major event
    let isEventDay = false;
    let eventTag: string | undefined;
    let eventNote: string | undefined;

    if (weekEvent) {
      const evtDate = new Date(weekEvent.date.getFullYear(), weekEvent.date.getMonth(), weekEvent.date.getDate());
      if (d.toDateString() === evtDate.toDateString()) {
        isEventDay = true;
        eventTag = weekEvent.eventTag;
        eventNote = weekEvent.advice;
      }
    }

    if (isToday && !eventTag) eventTag = "TODAY";

    // Build verdict — blend planetary ruler and moon sign
    const planetRuler = PLANETARY_DAYS[d.getDay()].planet;
    // The sign it spends the day in, at noon. At midnight it can be the one it is about to leave.
    const moonSign = moonSignOnDay(d).sign;
    // Pick the verdict: if event day use event headline, otherwise blend planet + moon
    let verdict: string;
    if (isEventDay && weekEvent) {
      verdict = weekEvent.headline;
    } else {
      // Combine planet day energy with moon sign for a unique daily verdict
      const planetVerdict = PLANET_VERDICTS[planetRuler] || "General productivity";
      const moonVerdict = SIGN_VERDICTS[moonSign] || "Mixed energy";
      // Pick the most distinctive — prefer moon sign if it differs from planet
      const moonElement = SIGN_ELEMENTS[moonSign];
      const planetElements: Record<string, string> = {
        Sun: "fire", Moon: "water", Mars: "fire", Mercury: "air",
        Jupiter: "fire", Venus: "earth", Saturn: "earth",
      };
      if (moonElement === planetElements[planetRuler]) {
        // Aligned: merge them
        verdict = planetVerdict;
      } else {
        // Different energies: pick the more specific moon-sign verdict
        verdict = moonVerdict;
      }
    }

    // Overall day score: the mean of the five base categories read from the
    // real sky (almanacCategories.overallDayScore). It was a seeded random
    // number plus a weekday-ruler bonus, so "Brightest day" and "Go gently"
    // were chosen by the random part.
    const dayScore = overallDayScore(d);
    const favorablePairs: Record<string, string[]> = {
      Sun: ["Leo", "Aries", "Sagittarius"],
      Moon: ["Cancer", "Taurus", "Pisces"],
      Mars: ["Aries", "Scorpio", "Capricorn"],
      Mercury: ["Gemini", "Virgo", "Aquarius"],
      Jupiter: ["Sagittarius", "Pisces", "Cancer"],
      Venus: ["Taurus", "Libra", "Pisces"],
      Saturn: ["Capricorn", "Aquarius", "Libra"],
    };

    // Build score factors for the expandable explanation
    const scoreFactors: ScoreFactor[] = [];
    scoreFactors.push({
      label: `${planetRuler} rules ${DOW_SHORT[d.getDay()]}`,
      effect: "neutral",
      detail: `${PLANET_VERDICTS[planetRuler] || "General energy"} — the day is colored by ${planetRuler}'s themes.`,
    });
    const moonAligned = favorablePairs[planetRuler]?.includes(moonSign);
    scoreFactors.push({
      label: `Moon in ${moonSign}`,
      effect: "neutral",
      detail: moonAligned
        ? `${moonSign} sits well with ${planetRuler}'s day — ${SIGN_VERDICTS[moonSign] || "mixed energy"}.`
        : `${moonSign} brings its own flavor — ${SIGN_VERDICTS[moonSign] || "mixed energy"}.`,
    });
    if (sky.voidOfCourseMoon) {
      scoreFactors.push({
        label: "Void-of-course Moon",
        effect: "drag",
        detail: "The Moon makes no major aspects before changing signs — not ideal for starting new things.",
      });
    }
    if (isEventDay && weekEvent?.type === "station" && weekEvent.planet === "Mercury") {
      scoreFactors.push({
        label: weekEvent.headline,
        effect: "drag",
        detail: `${weekEvent.advice || "Communication and logistics may need extra care."}`,
      });
    } else if (isEventDay && weekEvent) {
      scoreFactors.push({
        label: weekEvent.headline,
        effect: weekEvent.type === "station" ? "drag" : "neutral",
        detail: weekEvent.advice || weekEvent.body,
      });
    }

    days.push({
      date: d,
      dayLabel: DOW_SHORT[d.getDay()],
      dayNum: d.getDate(),
      verdict,
      score: dayScore,
      scoreFactors,
      isToday,
      isEventDay,
      eventTag,
      eventNote,
      moonIcon: moonPhaseEmoji(sky.moonPhase.phase),
      // U+FE0E (variation selector) forces monochrome text, not color-emoji, rendering
      signGlyph: SIGN_GLYPHS[moonSign] ? SIGN_GLYPHS[moonSign] + "\uFE0E" : "",
      illumination: sky.moonPhase.illumination,
      waning: isWaningMoon(sky.moonPhase),
      phaseName: phaseDisplayLabel(sky.moonPhase.phase),
    });
  }

  // Range label
  const first = days[0].date;
  const last = days[6].date;
  const rangeLabel = first.getMonth() === last.getMonth()
    ? `${monthNames[first.getMonth()]} ${first.getDate()} – ${last.getDate()}`
    : `${monthNames[first.getMonth()]} ${first.getDate()} – ${monthNames[last.getMonth()]} ${last.getDate()}`;

  const wednesday = moonSignOnDay(days[3].date);
  const midweek = midweekSentence(wednesday.sign, wednesday.change?.sign);

  // Headline
  let headline: WeekHeadline;
  if (weekEvent) {
    headline = {
      title: "WEEK'S BIG SHIFT",
      body: weekEvent.body,
    };
  } else {
    // No major event — use the moon phase as headline
    const midWeekSky = getTodaySky(days[3].date);
    const phaseName = midWeekSky.moonPhase.phase.replace(/-/g, " ");
    headline = {
      title: "THIS WEEK'S ENERGY",
      body: `A ${phaseName} Moon this week. ${midweek}`.trim(),
    };
  }

  // The week's best and quietest days, by score.
  const bestDay = [...days].sort((x, y) => y.score - x.score)[0];
  const worstDay = [...days].sort((x, y) => x.score - y.score)[0];

  // ── The plum "week ahead" reading card ──
  const startIllum = days[0].illumination;
  const endIllum = days[6].illumination;
  const crossesFull = days.some(d => d.phaseName === "Full Moon");
  const crossesNew = days.some(d => d.phaseName === "New Moon");
  const netWaxing = endIllum >= startIllum;
  let readingEyebrow: string;
  let readingTitle: string;
  if (crossesFull) { readingEyebrow = "Around the Full Moon"; readingTitle = "A SLOW BUILD TOWARD ONE BRIGHT NIGHT"; }
  else if (crossesNew) { readingEyebrow = "Around the New Moon"; readingTitle = "A QUIET RESET, THEN A FRESH START"; }
  else if (netWaxing && endIllum > 55) { readingEyebrow = "Waxing to full"; readingTitle = "LIGHT GATHERING TOWARD SOMETHING"; }
  else if (netWaxing) { readingEyebrow = "Waxing from dark"; readingTitle = "SMALL BEGINNINGS, GAINING GROUND"; }
  else if (endIllum < 45) { readingEyebrow = "Waning to dark"; readingTitle = "A LONG EXHALE TOWARD THE DARK"; }
  else { readingEyebrow = "Waning from full"; readingTitle = "RELEASING WHAT THE FULL MOON REVEALED"; }
  // What the week means, not only where the Moon goes. The strip above
  // already shows the phases; this says what they are good for.
  const reading: WeekReading = {
    eyebrow: readingEyebrow,
    title: readingTitle,
    // In a week with a Full or New Moon the light turns round, so "each night" would be wrong for half of it.
    body: `${crossesFull
      ? "The Moon grows to full this week, then starts to thin. The night it's full is a good one to finish something and see how it turned out."
      : crossesNew
      ? "The Moon thins to dark this week, then starts to grow. The night it's new is a good one to decide what you want to start."
      : moonDirectionSentence(netWaxing)}${midweek ? ` ${midweek}` : ""}`,
  };

  // ── Brightest day + gentle stretch ──
  const bright = bestDay || days[0];
  const brightest: WeekHighlight = {
    label: capitalize(fullDow(bright.date.getDay())),
    note: brightDaySentence(SIGN_ELEMENTS[moonSignOnDay(bright.date).sign], bright.phaseName === "Full Moon"),
    date: bright.date,
  };
  // Gentle stretch: the lowest-scoring day and the one after it
  const gentleStart = worstDay || days[0];
  const gi = days.indexOf(gentleStart);
  const gentleEnd = days[Math.min(gi + 1, 6)];
  const gentle: WeekHighlight = {
    label: gi < 6 && gentleEnd !== gentleStart
      ? `${abbrevDow(gentleStart.date.getDay())} – ${abbrevDow(gentleEnd.date.getDay())}`
      : capitalize(fullDow(gentleStart.date.getDay())),
    note: gentleStretchSentence(moonSignOnDay(gentleStart.date).sign, moonSignOnDay(gentleEnd.date).sign),
    date: gentleStart.date,
  };

  // ── "Mark your week" moments ──
  const moments: AlmanacMoment[] = buildWeekMoments(days, sunday);

  return { rangeLabel, headline, days, reading, brightest, gentle, moments };
}

/** The Moon's sign on one day, and the change if it moves sign while the day lasts.
 *  `at` is the moment being asked about: noon for a day ahead, now for today. */
export function moonSignOnDay(date: Date, now?: Date): { sign: string; change: { sign: string; at: Date } | null } {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
  const at = now ? now.getTime() : new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTime();
  const sign = signAtTime(at);
  // The Moon spends about 2.3 days in a sign, so a day holds one change at most.
  const change = moonSignChanges(start, end)[0] ?? null;
  return { sign, change };
}

const signAtTime = (t: number) => getCurrentMoonSign(new Date(t)).full;
/** Every time the Moon changes sign between two moments, to the half minute. */
function moonSignChanges(from: number, to: number): { sign: string; at: Date }[] {
  const out: { sign: string; at: Date }[] = [];
  const step = 6 * 3600000;
  for (let t = from; t < to; t += step) {
    let lo = t, hi = Math.min(t + step, to);
    const before = signAtTime(lo);
    if (before === signAtTime(hi)) continue;
    while (hi - lo > 30000) { const mid = (lo + hi) / 2; if (signAtTime(mid) === before) lo = mid; else hi = mid; }
    out.push({ sign: signAtTime(hi), at: new Date(hi) });
  }
  return out;
}

/** Full weekday name from getDay() index. */
function fullDow(i: number): string {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][i];
}
/** Three-letter weekday. */
function abbrevDow(i: number): string {
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i];
}
function capitalize(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
/** The notable moments across a 7-day window (sign ingresses, phases, VOC, major events). */
function buildWeekMoments(days: WeekDaySummary[], sunday: Date): AlmanacMoment[] {
  const out: (AlmanacMoment & { at: number })[] = [];
  const monthShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const fmt = (d: Date) => `${monthShort[d.getMonth()]} ${d.getDate()}`;
  const on = (d: Date) => ({ at: d.getTime(), day: abbrevDow(d.getDay()), date: fmt(d) });
  const end = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + 7);

  // Major events in the week
  for (const evt of majorEventsNear(sunday)) {
    const evtDate = new Date(evt.date.getFullYear(), evt.date.getMonth(), evt.date.getDate());
    const diff = Math.round((evtDate.getTime() - sunday.getTime()) / 86400000);
    if (diff >= 0 && diff < 7) {
      out.push({
        ...on(evtDate),
        title: eventTitle(evt), desc: eventMeaning(evt),
        tone: evt.type === "station" ? "muted" : "go",
        icon: evt.headline.toLowerCase().includes("venus") ? "heart" : "enter",
      });
    }
  }

  // The Moon changing sign, on the day it really does. (Comparing one day's sign
  // with the next put most of these a day late.)
  for (const c of moonSignChanges(sunday.getTime(), end.getTime())) {
    out.push({
      ...on(c.at),
      title: `Moon enters ${c.sign}`,
      desc: `The mood shifts toward ${(SIGN_VERDICTS[c.sign] || "a new register").toLowerCase()}.`,
      tone: "brass", icon: "enter",
    });
  }

  // New and Full Moons, with the sign the Moon is in at that minute, as in the month.
  const quarters = [sunday, end].flatMap((d) => moonQuartersInMonth(d.getFullYear(), d.getMonth()));
  for (const q of quarters) {
    if (q.quarter % 2 || q.at < sunday || q.at >= end || out.some((m) => m.at === q.at.getTime())) continue;
    const isFull = q.quarter === 2;
    out.push({
      ...on(q.at),
      title: `${isFull ? "Full" : "New"} Moon in ${q.sign}`,
      desc: isFull ? "A culmination: something you've built comes to light." : "A fresh reset. Plant a quiet intention.",
      tone: "brass", icon: isFull ? "full" : "new",
    });
  }

  // Void of course
  for (const day of days) {
    const voc = getTodaySky(day.date).voidOfCourseMoon;
    // One that began the evening before is already on that day.
    if (!voc || (day !== days[0] && /^yesterday/.test(voc.start))) continue;
    out.push({
      ...on(day.date),
      // Read days later or earlier, so "yesterday" and "tomorrow" would point at the wrong day.
      title: /^yesterday/.test(voc.start) ? `Void of course until ${voc.end}` : `Void of course, ${voc.start} to ${voc.end.replace("tomorrow", "the next day")}`,
      desc: "The Moon is between signs. Let the hours coast and start nothing new.",
      tone: "muted", icon: "pause",
    });
  }

  // De-dup by title+date, in the order they happen
  const seen = new Set<string>();
  return out
    .filter(m => { const k = m.title + m.date; if (seen.has(k)) return false; seen.add(k); return true; })
    // Two on one day: the pause comes first, because it ends when the Moon changes sign.
    .sort((a, b) => new Date(a.at).setHours(0, 0, 0, 0) - new Date(b.at).setHours(0, 0, 0, 0) || Number(b.icon === "pause") - Number(a.icon === "pause") || a.at - b.at)
    .map(({ at: _at, ...m }) => (void _at, m));
}

// ─── MONTH VIEW DATA ──────────────────────────────────────────────────────────

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_NAMES_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Get month data for the almanac month view.
 * @param year - full year
 * @param month - 0-indexed month
 * @param categoryFilter - optional category ID to score by (else overall day score)
 */
/**
 * The exact New Moon, First Quarter, Full Moon and Last Quarter moments in
 * this local calendar month, with the local day each falls on and the Moon's
 * sign at that moment. The month view used to guess these from which day's
 * illumination peaked (a day late in 8 of 13 months) and named the sign at
 * local midnight (a sign behind for about a third of them).
 */
export function moonQuartersInMonth(year: number, month: number): { quarter: 0 | 1 | 2 | 3; at: Date; day: Date; sign: string }[] {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);
  const out: { quarter: 0 | 1 | 2 | 3; at: Date; day: Date; sign: string }[] = [];
  let q = Astronomy.SearchMoonQuarter(start);
  while (q.time.date.getTime() < end.getTime()) {
    const at = q.time.date;
    out.push({ quarter: q.quarter as 0 | 1 | 2 | 3, at, day: new Date(at.getFullYear(), at.getMonth(), at.getDate()), sign: getCurrentMoonSign(at).full });
    q = Astronomy.NextMoonQuarter(q);
  }
  return out;
}

export function getMonthData(year: number, month: number, categoryFilter?: string, now: Date = new Date()): MonthData {
  const todayStr = now.toDateString();
  // In the month being lived through, the "best" days only count from today
  // on: a window that has already passed is no use to anyone planning.
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysStillAhead = (d: Date) =>
    !(year === now.getFullYear() && month === now.getMonth()) || d >= startOfToday;

  // Build weeks grid: start on Sunday, include leading/trailing days from adjacent months
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);
  const startDow = firstOfMonth.getDay(); // 0=Sun
  const gridStart = new Date(year, month, 1 - startDow);

  // We need enough rows to cover the month (usually 5-6 weeks)
  const totalDays = startDow + lastOfMonth.getDate();
  const numWeeks = Math.ceil(totalDays / 7);

  const weeks: MonthDayCell[][] = [];
  let peakDay: MonthPeakLow = { label: "PEAK DAY", dateStr: "", score: 0, reason: "" };
  let lowDay: MonthPeakLow = { label: "LOW DAY", dateStr: "", score: 10, reason: "" };

  for (let w = 0; w < numWeeks; w++) {
    const week: MonthDayCell[] = [];
    for (let d = 0; d < 7; d++) {
      const dayIndex = w * 7 + d;
      const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + dayIndex);
      const isCurrentMonth = cellDate.getMonth() === month && cellDate.getFullYear() === year;
      const isToday = cellDate.toDateString() === todayStr;

      // Score the day
      let score: number;
      let topReason = "";
      const sky = getTodaySky(cellDate);

      if (categoryFilter) {
        const catScore = scoreCategoryForDate(categoryFilter, cellDate, sky);
        score = catScore.score;
        topReason = catScore.topFactor;
      } else {
        // Overall day score: the mean of the five base categories (same as the week view).
        score = overallDayScore(cellDate);
        topReason = `Moon in ${sky.moonSign}`;
      }

      // Color level: 5-step ramp
      let colorLevel: 0 | 1 | 2 | 3 | 4;
      if (score < 3.5) colorLevel = 0;
      else if (score < 5.0) colorLevel = 1;
      else if (score < 6.5) colorLevel = 2;
      else if (score < 8.0) colorLevel = 3;
      else colorLevel = 4;

      // Check for events on this day
      let hasEvent = false;
      let eventDotColor: "amber" | "red" | "neutral" | undefined;
      for (const evt of majorEventsNear(cellDate)) {
        const evtD = new Date(evt.date.getFullYear(), evt.date.getMonth(), evt.date.getDate());
        if (evtD.toDateString() === cellDate.toDateString()) {
          hasEvent = true;
          eventDotColor = evt.type === "station" ? "red" : "amber";
          break;
        }
      }

      week.push({
        date: cellDate,
        dayNum: cellDate.getDate(),
        score,
        colorLevel,
        isToday,
        isCurrentMonth,
        hasEvent,
        eventDotColor,
        illumination: sky.moonPhase.illumination,
        waning: isWaningMoon(sky.moonPhase),
        isKeyPhase: false, // set in post-pass below
      });

      // Track peak/low within current month
      if (isCurrentMonth && daysStillAhead(cellDate)) {
        if (score > peakDay.score) {
          peakDay = { label: "PEAK DAY", dateStr: `${MONTH_NAMES_SHORT[month]} ${cellDate.getDate()}`, score, reason: topReason };
        }
        if (score < lowDay.score) {
          lowDay = { label: "LOW DAY", dateStr: `${MONTH_NAMES_SHORT[month]} ${cellDate.getDate()}`, score, reason: topReason };
        }
      }
    }
    weeks.push(week);
  }

  // ── Mark principal-phase days (New / First Qtr / Full / Last Qtr) ──
  // From the exact moments, read on the local calendar.
  const flat = weeks.flat().filter(c => c.isCurrentMonth);
  const quarters = moonQuartersInMonth(year, month);
  for (const c of flat) {
    if (quarters.some(q => q.day.toDateString() === c.date.toDateString())) c.isKeyPhase = true;
  }

  // Gather events for this month
  const events: MonthEvent[] = [];
  for (const evt of majorEventsForYear(year)) {
    if (evt.date.getMonth() === month && evt.date.getFullYear() === year) {
      events.push({
        date: evt.date,
        dateLabel: `${MONTH_NAMES_SHORT[month].toUpperCase()} ${evt.date.getDate()}`,
        name: eventTitle(evt),
        detail: eventMeaning(evt),
        isMajor: evt.type === "station",
      });
    }
  }

  // Also add full/new moon events (every one in the month, so a second Full
  // Moon is listed too), named by the sign at the exact moment.
  for (const q of quarters) {
    if (q.quarter !== 0 && q.quarter !== 2) continue;
    const isFull = q.quarter === 2;
    events.push({
      date: q.day,
      dateLabel: `${MONTH_NAMES_SHORT[month].toUpperCase()} ${q.day.getDate()}`,
      name: isFull ? "Full Moon" : "New Moon",
      detail: isFull ? `Full Moon in ${q.sign}. A good night to finish something and see how it turned out.` : `New Moon in ${q.sign}. A good night to decide what you want to start.`,
      isMajor: true,
    });
  }

  // Sort events by date
  events.sort((a, b) => a.date.getTime() - b.date.getTime());

  // Personal month outlook
  const personal: MonthPersonal = {
    title: "YOUR MONTH AHEAD",
    body: events.length > 0
      ? `${MONTH_NAMES[month]} brings ${events.length} notable celestial shift${events.length > 1 ? "s" : ""}. ${peakDay.dateStr} looks strongest for action; use ${lowDay.dateStr} for rest and reflection.`
      : `A relatively quiet month celestially. Focus on the rhythm of the Moon through the signs for daily guidance.`,
  };

  // ── Plum "at a glance" overview card ──
  const monthShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const fmtMd = (d: Date) => `${monthShort[d.getMonth()]} ${d.getDate()}`;
  const fullMoonQ = quarters.find(q => q.quarter === 2);
  const newMoonQ = quarters.find(q => q.quarter === 0);
  const fullMoonCell = fullMoonQ ? { date: fullMoonQ.day } : undefined;
  const newMoonCell = newMoonQ ? { date: newMoonQ.day } : undefined;
  const fullMoonStr = fullMoonCell ? fmtMd(fullMoonCell.date) : "—";
  const newMoonStr = newMoonCell ? fmtMd(newMoonCell.date) : "—";
  // Best window: peak day ± 1 (clamped to the month)
  const peakCell = flat
    .filter((c) => daysStillAhead(c.date))
    .reduce<MonthDayCell | null>((best, c) => (!best || c.score > best.score ? c : best), null);
  let bestWindowStr = peakDay.dateStr;
  if (peakCell) {
    const lo = new Date(peakCell.date); lo.setDate(lo.getDate() - 1);
    // Don't open the window on a day that has already gone.
    if (!daysStillAhead(lo)) lo.setDate(lo.getDate() + 1);
    const hi = new Date(peakCell.date); hi.setDate(hi.getDate() + 1);
    bestWindowStr = lo.getMonth() === hi.getMonth()
      ? `${monthShort[lo.getMonth()]} ${lo.getDate()}–${hi.getDate()}`
      : `${fmtMd(lo)} – ${fmtMd(hi)}`;
  }
  const firstIllum = (flat[0]?.illumination) ?? 50;
  const firstWaning = flat[0]?.waning ?? false;
  let overviewTitle: string;
  if (firstIllum > 80 && !firstWaning) overviewTitle = "OPENS FULL, THEN ASKS YOU TO RELEASE";
  else if (firstIllum < 20 && !firstWaning) overviewTitle = "BEGINS IN THE DARK, THEN GATHERS LIGHT";
  else if (firstWaning) overviewTitle = "A MONTH OF LETTING GO AND CLEARING ROOM";
  else overviewTitle = "A STEADY CLIMB TOWARD FULLNESS";
  const overview: MonthOverview = {
    eyebrow: `${MONTH_NAMES[month]} at a glance`,
    title: overviewTitle,
    body: newMoonCell
      ? `${MONTH_NAMES[month]} carries the Moon toward ${firstWaning || firstIllum > 80 ? "the dark" : "fullness"}: a season for ${firstWaning || firstIllum > 80 ? "finishing, clearing, and making room" : "building and reaching"} before ${daysStillAhead(newMoonCell.date) ? `the new cycle begins on the ${newMoonCell.date.getDate()}${ordinal(newMoonCell.date.getDate())}` : "the next New Moon"}.`
      : `${MONTH_NAMES[month]} unfolds through the Moon's signs. Follow the daily rhythm for its quieter turns.`,
    fullMoon: fullMoonStr,
    newMoon: newMoonStr,
    bestWindow: bestWindowStr,
  };

  // ── "Month's moments" list (from the gathered events) ──
  const moments: AlmanacMoment[] = events.map(e => {
    const lower = e.name.toLowerCase();
    let icon: AlmanacMoment["icon"] = "enter";
    let tone: AlmanacMoment["tone"] = "muted";
    if (lower.includes("full moon")) { icon = "full"; tone = "brass"; }
    else if (lower.includes("new moon")) { icon = "new"; tone = "brass"; }
    else if (lower.includes("last quarter")) { icon = "lq"; tone = "muted"; }
    else if (lower.includes("first quarter")) { icon = "fq"; tone = "muted"; }
    else if (lower.includes("enters") || lower.includes("season")) { icon = "enter"; tone = "go"; }
    // A Moon's sign is in its first sentence; it reads better in the title.
    const [named, ...rest] = icon === "full" || icon === "new" ? e.detail.split(/(?<=\.)\s+/) : [];
    return {
      day: abbrevDow(e.date.getDay()),
      date: fmtMd(e.date),
      title: rest.length ? named.replace(/\.$/, "") : e.name,
      desc: rest.length ? rest.join(" ") : e.detail,
      tone, icon,
    };
  });

  return {
    monthLabel: `${MONTH_NAMES[month]} ${year}`,
    year,
    month,
    weeks,
    peakDay,
    lowDay,
    events,
    personal,
    overview,
    moments,
  };
}

/** Ordinal suffix for a day number (1→st, 2→nd, 3→rd, else th). */
function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}

