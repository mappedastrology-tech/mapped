/**
 * What a planet, sign, house or element stands for, in things you can point to
 * in a normal week. Insights shows these wherever it names one, so nobody meets
 * the word "themes" without being told which (Dec 29 2026).
 */
export interface Themes {
  /** Follows "Saturn stands for" and "Saturn's themes are". */
  is: string;
  /** Where you meet it: follows "They show up". */
  day: string;
}
interface PlanetThemes extends Themes {
  /** Two or three of them, for a line that names several planets. */
  short: string;
  /** What it's like when this planet counts for more than the others. */
  extra?: string;
  /** What it's like when it has no close link to another planet. */
  alone?: string;
}

export const PLANET_THEMES: Record<string, PlanetThemes> = {
  Sun: {
    is: "who you are, your confidence, and being seen for what you do", short: "who you are and your confidence",
    day: "when you make a choice that's truly yours, get credit for your work, or feel proud of something",
    extra: "Being yourself may matter more to you than fitting in, and a day can fall flat when nobody notices your effort.",
    alone: "You may feel very sure of yourself on some days and unsure on others. Regular time on something that's yours keeps it steady.",
  },
  Moon: {
    is: "your feelings, comfort, home, and what you need to feel safe", short: "your feelings and what comforts you",
    day: "in your moods, in what you eat when you're tired, and in who you call after a hard day",
    extra: "Your feelings can set the tone for your whole day, and a quiet, familiar place does more for you than it does for most people.",
    alone: "Your feelings can arrive all at once and then go quiet. A few minutes alone each day helps you notice them sooner.",
  },
  Mercury: {
    is: "thinking, talking, learning and getting around", short: "how you think and talk",
    day: "in your texts, your errands, what you read, and how you explain things",
    extra: "You may need to talk or write something out before it feels real to you.",
    alone: "Your mind can race for days and then want silence. Notes catch the good ideas while they're there.",
  },
  Venus: {
    is: "love, friendship, beauty, and the things you enjoy", short: "love and what you enjoy",
    day: "in who you're drawn to, how you treat your friends, what you wear, and what you buy for fun",
    extra: "Being liked, and having nice things around you, may affect you more than you let on.",
    alone: "You may want plenty of company one week and very little the next. Telling people so keeps them from taking it personally.",
  },
  Mars: {
    is: "energy, courage, anger, and going after what you want", short: "energy, anger and going after things",
    day: "in how you start a job, how you argue, how you exercise, and what you do when something is in your way",
    extra: "You may be the one who gets things moving, and you can get restless or cross when you have to sit still.",
    alone: "Your energy can come in bursts, with a lot done one day and little the next. Moving your body regularly evens it out.",
  },
  Jupiter: {
    is: "luck, growth, generosity, and what you believe in", short: "luck, growth and what you believe in",
    day: "when you travel, learn something, take a chance, give something away, or trust that it will work out",
    extra: "Hope may be what gets you through a hard week, and you can also say yes to too much.",
    alone: "Big plans may come out of nowhere and fade just as fast. Writing down the first step helps one of them last.",
  },
  Saturn: {
    is: "responsibility, patience, hard work, rules and limits", short: "responsibility, hard work and limits",
    day: "in deadlines, bills, promises, saying no, and jobs that take years to finish",
    extra: "You may feel responsible even when nobody asked you to be, and it can take you a while to believe you've done enough. People tend to trust you with things that matter.",
    alone: "You may be strict with yourself for a while and then drop the rules completely. A small routine you can keep on a bad day works better for you than a big one.",
  },
  Uranus: {
    is: "change, freedom, surprises, and doing things your own way", short: "change and freedom",
    day: "when plans change suddenly, when you try something new, or when a rule makes no sense to you",
    extra: "You may feel a little different from the people around you, and you need room to do things your way.",
    alone: "The wish to change everything can come out of nowhere. Waiting a day before you act on it shows you which ideas are good.",
  },
  Neptune: {
    is: "imagination, dreams, faith and kindness", short: "imagination, faith and kindness",
    day: "when you daydream, get lost in music or a film, pray or meditate, or feel for someone who is struggling",
    extra: "You may pick up on other people's moods quickly, and you need time alone to clear your head.",
    alone: "Your imagination can take over for a while and then go quiet. Making something with it, even something small, keeps it close.",
  },
  Pluto: {
    is: "power, control, big changes, and letting go", short: "power, big changes and letting go",
    day: "when you end something that isn't working, keep a secret, want to be in charge, or start over",
    extra: "You may care about things all the way or not at all, and small talk can bore you.",
    alone: "You can go a long time without changing anything and then change it all at once. Letting go of one small thing at a time is easier on you.",
  },
  Chiron: { is: "an old hurt, and the help you can give others because of it", short: "an old hurt that makes you kinder", day: "in a subject you're touchy about, and in how good you are with people who have been through the same thing" },
  "North Node": { is: "growth, and things that feel new to you", short: "what helps you grow", day: "when you try something unfamiliar and feel better for it" },
  "South Node": { is: "habits you already know well", short: "habits you know well", day: "when you go back to what's easy because it's easy" },
  Lilith: { is: "independence, and the parts of you that were told to be quiet", short: "independence and speaking up", day: "when you say no without explaining yourself" },
};

export const SIGN_THEMES: Record<string, Themes> = {
  Ari: { is: "courage, speed and going first", day: "when you start before anyone else is ready, say a thing straight, or get tired of waiting" },
  Tau: { is: "comfort, money, patience, and things that last", day: "in good food, favorite places, careful spending, and taking your time" },
  Gem: { is: "talking, learning and variety", day: "in long conversations, a lot of questions, and several things going at once" },
  Can: { is: "home, family, and taking care of people", day: "in cooking for someone, remembering what they told you, and needing a place that's yours" },
  Leo: { is: "pride, fun, warmth, and being noticed", day: "when you make people laugh, put real effort into a gift, or feel hurt that nobody said thank you" },
  Vir: { is: "details, routines, and being useful", day: "in lists, tidy drawers, fixing what's broken, and noticing the one mistake" },
  Lib: { is: "fairness, partnership, beauty and peace", day: "when you ask for a second opinion, smooth over an argument, or rearrange a room until it feels right" },
  Sco: { is: "trust, privacy, loyalty and strong feelings", day: "when you keep a secret, watch before you speak, or stay loyal long after others have left" },
  Sag: { is: "freedom, travel, honesty and learning", day: "in booking a trip, saying exactly what you think, and getting restless in a routine" },
  Cap: { is: "goals, work, respect and patience", day: "in long projects, early alarms, saving up, and wanting to do it properly" },
  Aqu: { is: "independence, friendship, and new ideas", day: "when you go your own way, question a rule, or stand up for a group" },
  Pis: { is: "imagination, kindness, and picking up on feelings", day: "in music, daydreams, helping someone who is struggling, and needing quiet afterward" },
};

export const HOUSE_THEMES: Record<number, Themes> = {
  1: { is: "you, your looks, and the first impression you make", day: "when you walk into a room, choose what to wear, or decide something for yourself" },
  2: { is: "money, belongings, and what you think you're worth", day: "when you get paid, spend, save, or decide what to charge" },
  3: { is: "everyday talk, learning, brothers and sisters, and neighbors", day: "in texts, errands, short trips, and what you read" },
  4: { is: "home, family, and where you come from", day: "in where you live, who you call family, and how you rest" },
  5: { is: "fun, romance, creativity and children", day: "in dates, hobbies, play, and anything you make for the joy of it" },
  6: { is: "work, routines, and looking after your body", day: "in your morning, your to-do list, your meals, and how you help people" },
  7: { is: "love, marriage and close partners", day: "in who you share your life with, who you ask for advice, and how you handle a disagreement" },
  8: { is: "shared money, trust, and big changes", day: "in joint bills, debts, private talks, and the times when life changes direction" },
  9: { is: "travel, study, and what you believe", day: "in trips, classes, books, and long talks about what it all means" },
  10: { is: "your career, your goals, and what you're known for", day: "in your job, the credit you get, and how people describe you" },
  11: { is: "friends, groups, and hopes for the future", day: "in group chats, clubs, causes, and plans you make with other people" },
  12: { is: "rest, time alone, and what you keep to yourself", day: "in sleep, dreams, quiet days, and the things you haven't told anyone" },
};

export const ELEMENT_THEMES: Record<string, string> = {
  fire: "energy, confidence, and acting on a feeling", earth: "work, money, your body, and practical things",
  air: "ideas, talking, and seeing other people's side", water: "feelings, closeness and instinct",
};
/** Every group of signs, and half of the chart, that Insights names: which signs are in it, and what it stands for. */
export const GROUP_MEANS: Record<string, string> = {
  fire: `The fire signs are Aries, Leo and Sagittarius. They're about ${ELEMENT_THEMES.fire}.`,
  earth: `The earth signs are Taurus, Virgo and Capricorn. They're about ${ELEMENT_THEMES.earth}.`,
  air: `The air signs are Gemini, Libra and Aquarius. They're about ${ELEMENT_THEMES.air}.`,
  water: `The water signs are Cancer, Scorpio and Pisces. They're about ${ELEMENT_THEMES.water}.`,
  starter: "The starter signs are Aries, Cancer, Libra and Capricorn. They like to begin things.",
  sustainer: "The sustainer signs are Taurus, Leo, Scorpio and Aquarius. They keep going until it's done.",
  adapter: "The adapter signs are Gemini, Virgo, Sagittarius and Pisces. They change the plan when life changes.",
  above: "The top half of a chart is about the part of life other people see, like work, love and friends.",
  below: "The bottom half of a chart is about your own life, like home, money and daily routines.",
  east: "The left half of a chart is about doing things your own way and in your own time.",
  west: "The right half of a chart is about other people, and what you do together.",
};
/** What it's like to have no planets in an element. */
export const ELEMENT_MISSING: Record<string, string> = {
  fire: "You have no fire planets, so speaking up for yourself or starting something may take a push.",
  earth: "You have no earth planets, so bills, schedules and follow-through may take more planning.",
  air: "You have no air planets, so putting a feeling into words may take you a little longer.",
  water: "You have no water planets, so you may think about a feeling before you let yourself have it.",
};

/** "The Moon", "Saturn", "Your North Node". */
export const calledAs = (name: string) => (name === "Sun" || name === "Moon" ? `The ${name}` : name === "Lilith" ? "Black Moon Lilith" : name.endsWith("Node") ? `Your ${name}` : name);

/** The same inside a sentence: "the Moon", "Saturn", "your North Node". */
export const calledMid = (name: string) => calledAs(name).replace(/^(The|Your) /, (w) => w.toLowerCase());

/** "Saturn's themes are responsibility and patience. They show up in deadlines and bills." */
export function planetThemes(name: string): string {
  const t = PLANET_THEMES[name];
  return t ? `${calledAs(name)}'s themes are ${t.is}. They show up ${t.day}.` : "";
}
/** "Saturn stands for responsibility, hard work and limits." for each one named. */
export const planetsInShort = (names: string[]) => names.filter((n) => PLANET_THEMES[n]).map((n) => `${calledAs(n)} stands for ${PLANET_THEMES[n].short}.`).join(" ");
/** "Saturn's themes (responsibility, patience, hard work, rules and limits)", for the middle of a sentence. */
export const themesOf = (name: string) => (PLANET_THEMES[name] ? `${calledMid(name)}'s themes (${PLANET_THEMES[name].is})` : `what ${calledMid(name)} stands for`);
