/**
 * The words on /birth-chart, for someone who has never opened a chart. Facts
 * about Mapped here have to stay true to lib/tier.ts (what is free) and
 * lib/astro/calculateChart.ts (how a chart is worked out).
 */

/** Two or three sentences that answer the page's question by themselves. */
export const BIRTH_CHART_ANSWER = "A birth chart is a map of the sky at the moment you were born. It shows which zodiac sign the Sun, the Moon and each planet were in, and which part of your life each one is about. Astrologers read it to describe your personality, your relationships and the way you work.";

/** The ten planets, what each one stands for, and how long it spends in a sign. */
export const PLANETS: { name: string; about: string; stay: string }[] = [
  { name: "Sun", about: "Who you are at heart", stay: "About a month" },
  { name: "Moon", about: "How you feel and what comforts you", stay: "About two and a half days" },
  { name: "Mercury", about: "How you think and talk", stay: "About three weeks" },
  { name: "Venus", about: "How you love and what you enjoy", stay: "About four weeks" },
  { name: "Mars", about: "How you go after what you want", stay: "About six weeks" },
  { name: "Jupiter", about: "Where life opens up for you", stay: "About a year" },
  { name: "Saturn", about: "What you take seriously and work at", stay: "About two and a half years" },
  { name: "Uranus", about: "Where you do things your own way", stay: "About seven years" },
  { name: "Neptune", about: "What you dream about", stay: "About fourteen years" },
  { name: "Pluto", about: "Where you change the most", stay: "Twelve to thirty years" },
];

/** What planets in each house talk about. */
export const HOUSES: { n: number; title: string; text: string }[] = [
  { n: 1, title: "You", text: "People meet this part of you first. It’s your looks, your manner and your style." },
  { n: 2, title: "Money", text: "Look here for what you earn, what you own and what you think is worth paying for." },
  { n: 3, title: "Talking", text: "This is everyday conversation, writing, brothers and sisters, and your neighborhood." },
  { n: 4, title: "Home", text: "Your family, your childhood home and the place you live now all belong here." },
  { n: 5, title: "Fun", text: "Dating, hobbies, children and anything you make for the joy of it are in this house." },
  { n: 6, title: "Routine", text: "This is your workday, your chores and the habits that keep you going." },
  { n: 7, title: "Love", text: "Marriage, long relationships and business partners belong here." },
  { n: 8, title: "Change", text: "Look here for money you share, intimacy, and the endings that change you." },
  { n: 9, title: "Travel", text: "Long trips, study and what you believe are in this house." },
  { n: 10, title: "Career", text: "This is your work in the world and what people know you for." },
  { n: 11, title: "Friends", text: "Your friends, your groups and your hopes for the future belong here." },
  { n: 12, title: "Rest", text: "Look here for sleep, time alone and the things you keep to yourself." },
];

/** What each planet says about the page's example, whose chart is in birthChart.ts. */
export const EXAMPLE_SAYS: Record<string, string> = {
  Sun: "They’re kind and imaginative, and happiest with a partner.",
  Moon: "Their feelings come fast, and strongest when trust is involved.",
  Mercury: "They think for themselves and like finding a better way to work.",
  Venus: "They fall for people quickly and say so first.",
  Mars: "They get more done when they follow their mood than a strict plan.",
  Jupiter: "They do well with money when they look into things before they spend.",
  Saturn: "Steady routines don’t come easily, so they have to build them on purpose.",
  Uranus: "Their idea of fun is a little unusual.",
  Neptune: "They dream about making something beautiful that lasts.",
  Pluto: "They ask the questions other people avoid.",
};

/** How often the day alone can't settle a sign. Counted by tests/birthChartPage.test.ts. */
export const DAY_CHECK = { days: 18263, from: 1960, to: 2009, moon: 44, sun: 3 };

export const BIRTH_CHART_QUESTIONS: { q: string; a: string }[] = [
  { q: "Is a birth chart the same as a natal chart?", a: "Yes. Birth chart and natal chart are two names for the same map of the sky at your birth. Some people also call it an astrology chart." },
  { q: "Do I need my exact birth time?", a: "You need it for your rising sign and your houses, because those change about every two hours. Without it, this page still shows the sign of every planet. If the Moon or another planet changed signs that day, you’ll see both signs." },
  { q: "Where can I find my birth time?", a: "Start with your birth certificate. In the United States the short version often leaves the time out, so ask your state’s vital records office for the long one. A baby book or a relative who was there can help too." },
  { q: "Is this birth chart free?", a: "Yes. You can make your chart on this page without an account or a credit card. A free Mapped account saves your chart and opens the longer reading for each planet." },
  { q: "Why does another website show me a different chart?", a: "The most common reason is a different birth time, city or time zone, so compare those first. Websites also draw the houses in different ways, which can move a planet into the house next door. Vedic charts measure the zodiac from another starting point, so most of the signs in them come out one earlier." },
  { q: "What does it mean if a house is empty?", a: "It means none of the ten planets were in that part of the sky when you were born. Everyone has empty houses, because there are twelve houses and only ten planets. That part of your life still matters, and it usually takes less of your attention." },
  { q: "Can I make a birth chart for someone else?", a: "Yes. Enter their birth date, time and city in the form at the top of this page. In a free Mapped account you can also add one person and see how the two of you get along." },
  { q: "Is astrology scientific?", a: "No. Astrology is a very old tradition, and studies haven’t shown that it predicts personality or events. The planet positions in your chart are real astronomy, and the meanings come from the tradition. Many people use them to think about themselves and their relationships." },
];
