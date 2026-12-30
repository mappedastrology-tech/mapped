/**
 * Example content for the website homepage (components/home/MarketingHome).
 *
 * Every reading, score and line here was produced by the app's own code on
 * Dec 16, 2026, run on made-up people and fixed dates, so the homepage can
 * show real output without signing anyone in:
 *
 *   READINGS      calculateSynastry + buildConnectionReading (lib/astro), the
 *                 same as the Connections page. Worked out again on Dec 27.
 *   EXAMPLE_DAYS  getTodaySky, getGoodForToday, getHoldOffToday (lib/almanacData),
 *                 moonSignTheme and buildFallbackHoroscope (the free horoscope),
 *                 for an Aries Sun. HomeDemos swaps these for the real next
 *                 three days (liveExampleDays.ts) once the page opens.
 *
 * DOLLY_CHAT is written sample text, labelled on the page as an example. It
 * only quotes facts from the two lists above.
 */

export interface ExampleReading { who: string; rel: string; score: number; label: string; easy: number; hard: number; strengths: string[]; growth: string }

export const READINGS: ExampleReading[] = [
  { who: "Jordan", rel: "Partner", score: 77, label: "Deep bond", easy: 13, hard: 3,
    strengths: ["You bring the hope and Jordan brings the plan, so your goals tend to be both big and realistic.", "You help Jordan turn a loose thought into a plan that works. You can talk about money, family or work without it becoming a fight."],
    growth: "You want to be admired while Jordan wants things to stay pleasant, so a real complaint can go unsaid for a long time. Raising small ones early keeps them small." },
  { who: "Sam", rel: "Friend", score: 74, label: "Strong connection", easy: 12, hard: 4,
    strengths: ["You enjoy Sam's company, and Sam can feel it, which makes this one of the warmest links two charts can have. It's tempting to skip a hard talk because things feel so nice.", "Sam believes in you, and you take bigger chances because of it. Good news feels better when you share it with each other."],
    growth: "Sam puts limits on your energy, which can sharpen it or frustrate it. It works best when you set the rules together." },
  { who: "Mom", rel: "Mother", score: 59, label: "Natural fit", easy: 13, hard: 7,
    strengths: ["You and Mom work at a similar pace, so sharing a job, a workout or a move feels natural.", "Mom sees what you could become and says so often. The encouragement is real, and so is the chance of promising more than either of you can do."],
    growth: "You move fast and speak bluntly, and Mom can feel hurt before you realize it. A short pause before answering protects both of you." },
];

/** The made-up people behind READINGS, all born in Austin. tests/homeExamples.test.ts works the readings out again from these. */
export const READING_BIRTHS = {
  you: ["1994-04-05", "09:20"],
  Jordan: ["1994-06-04", "19:17"],
  Sam: ["1995-04-28", "15:11"],
  Mom: ["1963-10-14", "19:40"],
} as const;

export interface ExampleChat { q: string; tags: string[]; lead: string; a: string }

export const DOLLY_CHAT: ExampleChat[] = [
  { q: "Why do my partner and I keep arguing about plans?", tags: ["Your Aries Sun", "Jordan's Gemini Sun"], lead: "You decide fast, and Jordan likes to talk it through.", a: "Agree on the one thing that has to be settled, like the day, and leave the rest open for Jordan to work out." },
  { q: "My mom and I keep butting heads. What's going on?", tags: ["Your chart", "Mom's chart"], lead: "You move fast and speak bluntly, and your mom can feel hurt before you notice.", a: "Your charts also say you work at a similar pace. Pause before you answer her, then plan something you can do together." },
  { q: "Is Saturday a good day to start my project?", tags: ["Almanac", "Moon in Aries"], lead: "Saturday morning is your best window.", a: "The Almanac scores starting projects at 7.7 out of 10, and the best hours are 7:12 to 10:12 AM, before the Moon goes quiet at 10:39." },
];

export interface ExampleDay { label: string; moonImage: string; phase: string; lit: number; moonSign: string; moonTheme: string; headline: string; horoscope: string; goodFor: string[]; holdOff: string[] }

export const EXAMPLE_DAYS: ExampleDay[] = [
  {
    "label": "Sat, Dec 19",
    "moonImage": "/moons/waxing-gibbous.webp",
    "phase": "Waxing Gibbous",
    "lit": 74,
    "moonSign": "Aries",
    "moonTheme": "The Moon in Aries brings a quick, restless spark — good for starting, less good for waiting.",
    "headline": "Almost there — refine it",
    "horoscope": "The moon is nearly full, so things are close to ripe. This is the editing stage: small adjustments before the big reveal. The Sun is in fellow fire sign Sagittarius, moving in step with your Aries Sun — momentum is on your side right now.",
    "goodFor": [
      "Asking directly for what you want",
      "Having that hard conversation",
      "Trying a new sport or workout"
    ],
    "holdOff": [
      "Passive-aggressive texts",
      "Delicate negotiations"
    ]
  },
  {
    "label": "Thu, Dec 24",
    "moonImage": "/moons/full-moon.webp",
    "phase": "Full Moon",
    "lit": 99,
    "moonSign": "Cancer",
    "moonTheme": "The Moon in Cancer turns attention toward home and the people who feel like it.",
    "headline": "Everything comes to light",
    "horoscope": "The moon is full and bright — feelings, results, and truths are all at their peak. Whatever's been building wants to be seen now. The Sun is squaring your Aries Sun — a little friction that's really an invitation to grow.",
    "goodFor": [
      "Nurturing an important relationship",
      "Starting a home improvement",
      "Cooking or preserving food"
    ],
    "holdOff": [
      "Confrontational conversations",
      "Risk-taking"
    ]
  },
  {
    "label": "Fri, Jan 1",
    "moonImage": "/moons/third-quarter.webp",
    "phase": "Last Quarter",
    "lit": 32,
    "moonSign": "Scorpio",
    "moonTheme": "The Moon in Scorpio turns attention inward — honest, private, and deep.",
    "headline": "Let something go",
    "horoscope": "The moon is half-lit and shrinking — a turning point that asks what's worth keeping and what's ready to be released. The Sun is squaring your Aries Sun — a little friction that's really an invitation to grow. Meet it head-on.",
    "goodFor": [
      "Having a deep conversation",
      "Clearing out an old inbox or folder",
      "Setting a firm boundary"
    ],
    "holdOff": [
      "First dates",
      "Surface-level networking"
    ]
  }
];
