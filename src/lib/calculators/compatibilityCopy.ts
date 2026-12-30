/** Words for /compatibility-chart. */
export const COMPATIBILITY_ANSWER = "A compatibility chart compares two birth charts to show where two people get along easily and where they need more patience. Astrologers call it a synastry chart. It looks at how far apart each of your planets is from each of theirs, because planets at certain distances are said to affect each other.";

/** Counted by tests/pairPages.test.ts, with made-up birthdays from 1960 through 2009. */
export const PAIR_CHECK = { pairs: 3980, links: 18, same: 61, other: 58, average: 59 };

/** The pairs astrologers look at first. */
export const FIRST_LOOKS: [pair: string, about: string, tag: string][] = [
  ["Your Sun and their Moon", "Whether you feel understood by each other", "The link astrologers have looked for longest"],
  ["Your Moon and their Moon", "Whether you calm down in the same way", "Matters most when you live together"],
  ["Your Venus and their Mars", "Attraction, and who makes the first move", "Mostly read for couples"],
  ["Your Mercury and their Mercury", "How easily you talk things through", "Matters for every kind of relationship"],
  ["Your Saturn and their Sun or Moon", "Commitment, and who feels responsible", "Said to help a relationship last, and it can feel heavy"],
  ["Your Mars and their Mars", "How you argue and how you get things done", "Matters most when you work or travel together"],
];

export const COMPATIBILITY_QUESTIONS: { q: string; a: string }[] = [
  { q: "What is a synastry chart?", a: "Synastry is the astrology word for comparing two birth charts. A synastry chart puts one person’s planets around the other person’s chart and looks at the angles between them. It’s the same thing as a compatibility chart." },
  { q: "Can two people be a bad match in astrology?", a: "No chart can tell you that. When Mapped compared about four thousand made-up pairs, nearly every one had both easy links and harder ones. A chart with plenty of hard links describes a relationship that takes more patience, and many lasting couples have one." },
  { q: "Do we both need our birth times?", a: "It helps, and you can still compare charts without them. When a birth time is missing, Mapped leaves that person’s Moon out of the comparison, because the Moon moves too far in a day to be sure of. Every other planet stays in." },
  { q: "Which zodiac signs are most compatible?", a: "Signs that share an element are said to get along most easily: Aries, Leo and Sagittarius; Taurus, Virgo and Capricorn; Gemini, Libra and Aquarius; and Cancer, Scorpio and Pisces. That only looks at one planet each. A compatibility chart compares all ten." },
  { q: "Is a compatibility chart only for couples?", a: "No. You can compare charts with a friend, a parent, a sister or a coworker. Choose what they are to you in the form, and the reading leaves out the parts that are only about romance." },
  { q: "What’s the difference between a synastry chart and a composite chart?", a: "A synastry chart keeps two charts apart and compares them, so it shows how each of you affects the other. A composite chart blends both birthdays into one new chart that describes the relationship itself." },
  { q: "Will they know that I looked them up?", a: "No. Their birthday stays in your browser, nothing is saved and nobody is told. Mapped only looks up the city they were born in, to find its time zone." },
];
