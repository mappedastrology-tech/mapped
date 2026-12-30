/** Words for /transit-chart. */
export const TRANSIT_ANSWER = "A transit chart shows where the planets are today compared with where they were when you were born. When a planet in the sky now lines up with a planet in your birth chart, astrologers say it’s touching your chart. They read each of these touches, called transits, as something you may notice for a while.";

/** How long each planet's touch usually lasts, with the reach this page uses. */
export const HOW_LONG: [planet: string, lasts: string, about: string][] = [
  ["Sun", "A few days", "Attention and energy"],
  ["Mercury", "A few days, or weeks when it goes backward", "Talking, messages and plans"],
  ["Venus", "A few days, or weeks when it goes backward", "Love, money and nice things"],
  ["Mars", "One to several weeks", "Drive, courage and temper"],
  ["Jupiter", "Weeks to several months", "Growth, luck and saying yes"],
  ["Saturn", "Several months to over a year", "Work, limits and patience"],
  ["Uranus", "One to several years", "Sudden change and freedom"],
  ["Neptune", "Several years", "Dreams, doubt and imagination"],
  ["Pluto", "Several years", "Slow, deep change"],
];

/** Counted by tests/skyPages.test.ts, for made-up birthdays on days in 2026. */
export const TOUCH_CHECK = { average: 17, slow: 13 };

export const TRANSIT_QUESTIONS: { q: string; a: string }[] = [
  { q: "What’s the difference between a transit chart and a horoscope?", a: "A horoscope is written for everyone who shares your Sun sign, which is about one person in twelve. A transit chart uses your whole birth chart, so the list you get belongs to your birthday, time and city." },
  { q: "Which transits matter most?", a: "Look at the slow planets first: Jupiter, Saturn, Uranus, Neptune and Pluto. They stay near one spot for months or years, so people tend to remember them. A Sun or Mercury transit is over in a few days." },
  { q: "Can a transit make something happen?", a: "No. A transit describes a mood or a subject that may come up. The same transit happens to many people at once, and their weeks go very differently. Use it as something to think about, and make your decisions the way you normally would." },
  { q: "What does it mean when a transit is exact?", a: "It’s the day when the planet in the sky reaches the precise angle to the one in your chart. Astrologers say you feel a transit most around then. A slow planet can go back and forth and be exact up to three times or more." },
  { q: "What is a Saturn return?", a: "It’s the transit when Saturn comes back to where it was when you were born, at about 29, again near 58 and once more near 87. Astrologers link it with growing up and taking responsibility." },
  { q: "Do I need my birth time to see my transits?", a: "Not for most of them. Without a birth time Mapped leaves out the transits to your Moon, because the Moon moves too far in a day to place. Everything else stays the same." },
  { q: "How often should I check my transits?", a: "Once a week is plenty. The fast planets change every few days, and the slow ones hardly move in a month. Your account shows today’s list each time you open it." },
];
