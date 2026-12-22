/**
 * Example content for the website homepage (components/home/MarketingHome).
 *
 * Every reading, score and line here was produced by the app's own code on
 * Dec 16, 2026, run on made-up people and fixed dates, so the homepage can
 * show real output without signing anyone in:
 *
 *   READINGS      computeCompatibility + calculateSynastry (app/(tabs)/maps),
 *                 contexts partner / friend / family
 *   EXAMPLE_DAYS  getTodaySky, getGoodForToday, getHoldOffToday (lib/almanacData),
 *                 moonSignTheme and buildFallbackHoroscope (the free horoscope),
 *                 for an Aries Sun with a Pisces Moon
 *
 * DOLLY_CHAT is written sample text, labelled on the page as an example. It
 * only quotes facts from the two lists above.
 */

export interface ExampleReading { who: string; rel: string; score: number; label: string; harmonious: number; challenging: number; meaningful: number; strengths: string[]; growth: string }

export const READINGS: ExampleReading[] = [
  { who: "Jordan", rel: "Partner", score: 79, label: "Deep bond", harmonious: 32, challenging: 17, meaningful: 39,
    strengths: ["Sweet, easy communication — you say kind things well and the everyday exchange feels warm and considerate.", "Easy generosity and pleasure — affection flows, tastes align, and you enjoy the good things together without keeping score."],
    growth: "One wants steadiness in who they are, the other keeps shaking it up. Exciting, but identity feels unstable and plans unreliable." },
  { who: "Sam", rel: "Friend", score: 81, label: "Deep bond", harmonious: 38, challenging: 21, meaningful: 39,
    strengths: ["Profound emotional bonding — you reach each other's depths and form a deep, loyal tie. Feelings run true.", "Head and heart in sync — you can talk about feelings without it getting tangled. Understanding comes naturally."],
    growth: "Identity and opinion tangle, so disagreements feel personal — one can feel talked over, the other unheard." },
  { who: "Mom", rel: "Mother", score: 76, label: "Deep bond", harmonious: 25, challenging: 18, meaningful: 30,
    strengths: ["Aligned willpower — you energize each other and push toward goals as a team. Confidence and action reinforce each other.", "Energizing individuality — you celebrate what's unique in each other and keep things fresh. Inspiring autonomy."],
    growth: "One wants room to roam, the other wants reassurance. Generosity tips into too much, and needs can feel either smothered or brushed aside." },
];

export interface ExampleChat { q: string; tags: string[]; lead: string; a: string }

export const DOLLY_CHAT: ExampleChat[] = [
  { q: "Why do my partner and I keep arguing about plans?", tags: ["Your Aries Sun", "Jordan's Gemini Sun"], lead: "You decide fast, and Jordan likes to talk it through.", a: "Agree on the one thing that has to be settled, like the day, and leave the rest open for Jordan to work out." },
  { q: "My mom and I keep butting heads. What's going on?", tags: ["Your chart", "Mom's chart"], lead: "One of you wants room, and the other wants reassurance.", a: "Your charts say you push toward goals well as a team. Tell her your plan before you go do it, and she'll worry less." },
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
      "Delicate negotiations",
      "Starting anything you want to last"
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
      "Risk-taking",
      "Starting anything you want to last"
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
      "Surface-level networking",
      "Starting anything you want to last"
    ]
  }
];
