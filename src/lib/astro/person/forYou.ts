/**
 * The reader's own page. The lines about someone's sky are written about a
 * person called {n}; this turns them toward the reader, and holds the ones that
 * only make sense when the reader is the person: what to try, and the few lines
 * that spoke to the person's company.
 */
import { withName } from "./chartLinks";
import { HOUSE_SHOWS } from "./fuller";
import { isEasyTransit, transitAstrology, transitMeans, transitReading, type TransitLink, type TransitReading } from "./transits";
import { waysItShows, type Shown } from "./transitSigns";

const IRREGULAR: Record<string, string> = { is: "are", was: "were", has: "have", does: "do", goes: "go", wishes: "wish" };
/** Words after {n} that end in s and aren't verbs. */
const NOT_VERBS = new Set(["always", "sometimes", "perhaps", "this", "across", "as"]);
/** Advice that was meant for the person's company. */
const TURNED: [RegExp, string][] = [
  [/so check in often/, "so call someone who helps"], [/so suggest a call/, "and a call may go better"],
  [/so be clear and patient/, "and saying so calmly helps"], [/so encourage a second look/, "and a second look helps"],
  [/so offer real help/, "so ask for some help"],
  [/\bthemselves\b/, "yourself"],
];

/** "{n} may say more than {n} means" becomes "You may say more than you mean". */
export function forYou(text: string): string {
  let s = text;
  for (const [from, to] of TURNED) s = s.replace(from, to);
  return s
    .replace(/\{n:self\}/g, "yourself")
    .replace(/\{n\}'s/g, "your")
    .replace(/\{n\} ([a-z]+s)\b( and ([a-z]+s)\b)?/g, (all, v: string, _and: string | undefined, w: string | undefined) => {
      const one = (x: string) => IRREGULAR[x] ?? (NOT_VERBS.has(x) ? x : x.slice(0, -1));
      return `you ${one(v)}${w ? ` and ${one(w)}` : ""}`;
    })
    .replace(/\{n\}/g, "you")
    .replace(/(^|[.!?] )(you)/g, (_, a: string, b: string) => a + b[0].toUpperCase() + b.slice(1));
}

/** Lines written only for the reader: [title, what may happen, what to try]. */
const YOURS: Record<string, [title: string, text: string, idea?: string]> = {
  "Sun|Venus|easy": ["A sweet day", "You may be in an affectionate mood."],
  "Mercury|Venus|easy": ["Kind words", "You may enjoy a compliment or a long chat, and say something kind yourself."],
  "Venus|Mercury|easy": ["Sweet messages", "Your note or your call is likely to be welcome."],
  "Venus|Pluto|hard": ["Wanting to feel chosen", "You may want to hear where you stand with someone."],
  "Mars|Pluto|hard": ["A power struggle", "You may dig in, so it helps to choose what matters most."],
  "Saturn|Venus|hard": ["Needing a little reassurance", "You may need to hear that you matter to someone."],
  "Uranus|Venus|hard": ["A new idea of what you love", "You may want more freedom in who you see, what you buy and how you spend your time.", "Small experiments help more than big, sudden choices."],
  "Pluto|Saturn|hard": ["Rebuilding your own rules", "Rules you never questioned may stop making sense, and you may replace them slowly.", "Change one habit at a time."],
  "Neptune|Moon|hard": ["A feeling that's hard to name", "You may feel something strongly and not know why yet.", "Give it a few days before you decide anything."],
  "Jupiter|Moon|easy": ["A bigger, warmer mood", "Your kindness and your confidence may both grow, and people may enjoy being around you.", "Say yes to the invitation you're most curious about."],
};
/** Something to try, by the part of you it touches. */
const TRY: Record<string, [easy: string, hard: string]> = {
  Sun: ["Ask for something you want.", "Pick one thing to be proud of, and let the rest wait."],
  Moon: ["Plan a meal or a quiet evening with someone you like.", "Rest first, and decide later."],
  Mercury: ["Make the call, or write the idea down while it's clear.", "Read it twice before you send it."],
  Venus: ["Do something only because it's nice.", "Wait a day before you buy it or say it."],
  Mars: ["Use the energy on one job you've put off.", "Take a walk first, then answer."],
  Jupiter: ["Try the bigger version of your plan.", "Choose one thing and do it well."],
  Saturn: ["Put in some steady hours.", "Ask for help with one task."],
  Uranus: ["Try one thing you've never done.", "Change one small thing before a big one."],
  Neptune: ["Make room for music, art or a long walk.", "Check the facts before you agree."],
  Pluto: ["Have the honest talk you've been thinking about.", "Let one thing go this week."],
};
/** Everyday examples that spoke to the reader about someone else. */
const YOUR_SIGNS: Record<string, string> = {
  "{n} may tell you how {n} feels without being asked.": "You may say how you feel without being asked.",
  "{n} may test whether someone can be trusted.": "You may wonder whether you can trust someone.",
  "{n} may keep something private and hint that it's there.": "You may keep something private, even when you'd like to be asked about it.",
  "{n} may slam a door or a drawer and be fine an hour later.": "You may be cross for an hour and then feel fine.",
  "{n} may exaggerate a little.": "You may make a story bigger as you tell it.",
  "{n} may be funnier than usual.": "You may make people laugh more than usual.",
  "{n} may look for a little praise.": "You may want to hear that you did well.",
  "{n} may disappear for a while to rest.": "You may want to turn your phone off for a while and rest.",
  "{n} may surprise people with a new direction.": "You may surprise people with a new direction.",
};

export function yourTransit(t: TransitLink): TransitReading | null {
  const r = transitReading(t, "{n}");
  if (!r) return null;
  const side = isEasyTransit(t) ? "easy" : "hard", own = YOURS[`${t.transitPlanet}|${t.natalPlanet}|${side}`];
  return { easy: r.easy, title: own?.[0] ?? forYou(r.title), text: own?.[1] ?? forYou(r.text), idea: own?.[2] ?? TRY[t.natalPlanet]?.[r.easy ? 0 : 1] ?? "" };
}
/** Up to three examples, none of them already in `said`. */
export const yourWays = (t: Shown, easy: boolean, said: Set<string>): string[] => waysItShows(t, easy, "{n}", said).map((s) => YOUR_SIGNS[s] ?? forYou(s));
/** The angle in words, and what the two planets stand for. */
export const yourAstrology = (t: TransitLink & { transitSign?: string; natalSign?: string }): string =>
  [transitAstrology(t, "{n}"), transitMeans(t, "{n}")].filter(Boolean).map(forYou).join(" ");
/** The part of your life a house is about. */
export const yourHouse = (h: number): string => (h === 1 ? "how you look, act and start things" : HOUSE_SHOWS[h] ? forYou(withName(HOUSE_SHOWS[h], "{n}")) : "");

/** What each planet does while it visits, for the top of its panel. */
export const VISITS: Record<string, string> = {
  Sun: "The Sun draws attention", Mercury: "Mercury gets you talking", Venus: "Venus warms things up", Mars: "Mars gets you moving",
  Jupiter: "Jupiter makes things bigger", Saturn: "Saturn asks for patience", Uranus: "Uranus brings change", Neptune: "Neptune stirs up dreams", Pluto: "Pluto rebuilds slowly",
};
/** Lines of the birthday year that spoke to someone near the reader. */
const YOUR_YEAR: Record<string, string> = {
  "Everyday talks may be warmer, and a message from you may make {n}'s day.": "Everyday talks may be warmer, and a kind message may make your day.",
};
export const yourYear = (s: string): string => YOUR_YEAR[s] ?? forYou(s);

/** What to try in a birthday year, for the reader. Signs run from Aries, houses from the 1st. */
const ADVICE = {
  Rising: [
    "Take the first step while you feel sure of it.", "Leave some weekends empty on purpose.", "Pick a class or a short trip you'd enjoy.", "Plan more evenings in with people you trust.",
    "Show people something you made.", "Start with one drawer, one bill or one habit.", "Talk through the big choices with someone fair.", "Give yourself time before you explain a change.",
    "Say yes to one adventure, even a small one.", "Put rest on the calendar as well as work.", "Try the unusual idea before you drop it.", "Keep your plans loose, and protect your sleep.",
  ],
  Moon: [
    "A walk or some exercise helps when a mood comes on fast.", "Keep the small routines that make you feel at home.", "Talk it over with someone, or write it down.", "Let people look after you sometimes.",
    "Ask for the attention you'd like.", "Make a list of what's already going well.", "Plan regular time with people you like.", "Tell one person what you're really feeling.",
    "Keep something on the calendar to look forward to.", "Notice how you are, as well as how the work is going.", "Take some space, and say when you'll be back.", "Choose your company with care, and leave early when you need to.",
  ],
  Sun: [
    "Choose something because you want it, and let that be reason enough.", "Look at your money early, before you make big plans.", "Send the message or make the call, because it's likely to be welcome.", "Give your home some time, even if it's one room.",
    "Make time to play without a goal.", "Pick one habit, like a weekly walk, and keep it.", "Give more time to the people closest to you.", "Have the honest talk about money, plans or feelings.",
    "Decide what you'd like to learn next.", "Expect a busier schedule, and celebrate the results.", "Meet some new people, and see who stays.", "Let this year be slower without needing a reason.",
  ],
  Jupiter: [
    "Ask for a little more than you usually do.", "A loose budget keeps the good feeling going.", "Read, write or take a class while it comes easily.", "Start the project at home, or have people over.",
    "Do the fun thing, and take pictures.", "Keep the small habits that are working.", "It's a good time to be generous with each other.", "Honest talks have a good chance of going well.",
    "Go somewhere you've never been.", "Aim a little higher, and enjoy the small steps.", "Say yes to the group or the invitation.", "Make time for the quiet things that help.",
  ],
  Saturn: [
    "Write down what you do well, and read it on hard days.", "Choose plans that cost little.", "Take your time to find the words.", "Ask for practical help at home.",
    "Put something light on the calendar, so it happens.", "One small change that sticks is worth more than a full reset.", "Say what you need, and ask what they need.", "Start with small promises, and let trust build.",
    "Read or talk to someone who sees it differently.", "Keep some time when you don't think about work.", "Put your time into the few who matter most.", "Plan time alone, and tell people you'll be back.",
  ],
};
const ZODIAC = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"];
/** `at` is a sign code or a house number. */
export const yourAdvice = (body: keyof typeof ADVICE, at: string | number): string => ADVICE[body][typeof at === "number" ? at - 1 : ZODIAC.indexOf(at)] ?? "";

/** For the tests, which read every line. */
export const ALL_YOUR_COPY = { YOURS, TRY, YOUR_SIGNS, VISITS, YOUR_YEAR, ADVICE };
