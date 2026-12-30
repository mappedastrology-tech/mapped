/**
 * Words for /vedic-birth-chart. Symbols, gods and ruling planets of the 27
 * birth stars follow the classical lists; gods match NAKSHATRAS in
 * lib/celestialCalendar and rulers match lib/astro/vedic/nakshatra (tested).
 */
export const VEDIC_ANSWER = "A Vedic birth chart is a map of the sky when you were born, read with the zodiac used in Indian astrology. That zodiac is lined up with the stars you can see, so most of your planets land about one sign earlier than they do in a Western chart. It pays the most attention to your Moon and to the birth star the Moon was in.";

/** Counted by tests/vedicPage.test.ts: birthdays from 1960 through 2009, at noon in Chicago. */
export const SHIFT = { days: 18263, percent: 79, degrees: 24 };

/** name: [symbol, god, ruling planet, what people born under it are said to be like] */
export const STARS: Record<string, [symbol: string, god: string, ruler: string, says: string]> = {
  Ashwini: ["a horse’s head", "the Ashwins, twin healers", "Ketu", "You’re said to start quickly and help first. People may call you when something has to happen today."],
  Bharani: ["a womb", "Yama", "Venus", "You’re said to carry a lot without complaining. You may be the one who sees a hard thing through to the end."],
  Krittika: ["a blade or a flame", "Agni", "the Sun", "You’re said to be sharp and honest. You may say the true thing before anyone else is ready to."],
  Rohini: ["an ox cart", "Brahma", "the Moon", "You’re said to make things grow. You may love beauty, good food and a home that feels full."],
  Mrigashira: ["a deer’s head", "Soma", "Mars", "You’re said to be always looking for something. You may enjoy the search as much as what you find."],
  Ardra: ["a teardrop", "Rudra", "Rahu", "You’re said to feel storms deeply and come out clearer. You may do your best thinking after a hard time."],
  Punarvasu: ["a quiver of arrows", "Aditi", "Jupiter", "You’re said to bounce back. You may lose something, laugh about it later and start again."],
  Pushya: ["a cow’s udder", "Brihaspati", "Saturn", "You’re said to take care of people. You may be the one who feeds everyone and remembers what they like."],
  Ashlesha: ["a coiled snake", "the Nagas, snake spirits", "Mercury", "You’re said to read people well. You may know what someone wants before they admit it."],
  Magha: ["a throne", "the ancestors", "Ketu", "You’re said to care about family and respect. You may feel responsible for the name you carry."],
  "Purva Phalguni": ["the front legs of a bed", "Bhaga", "Venus", "You’re said to enjoy life. You may be good at resting, celebrating and making other people relax."],
  "Uttara Phalguni": ["the back legs of a bed", "Aryaman", "the Sun", "You’re said to be a loyal friend. You may keep a promise long after others would have let it go."],
  Hasta: ["an open hand", "Savitar", "the Moon", "You’re said to be clever with your hands. You may fix, cook, draw or build things other people buy."],
  Chitra: ["a bright jewel", "Tvashtar", "Mars", "You’re said to have an eye for design. You may notice a crooked picture before you notice the people in the room."],
  Swati: ["a young plant in the wind", "Vayu", "Rahu", "You’re said to need your freedom. You may bend with whatever comes and stay yourself."],
  Vishakha: ["a decorated archway", "Indra and Agni", "Jupiter", "You’re said to be set on your goals. You may keep going long after the first excitement is gone."],
  Anuradha: ["a lotus", "Mitra", "Saturn", "You’re said to make friends anywhere. You may stay close to people across years and long distances."],
  Jyeshtha: ["a round amulet", "Indra", "Mercury", "You’re said to be protective. You may act like the oldest child, even if you aren’t."],
  Mula: ["a bundle of roots", "Nirriti", "Ketu", "You’re said to dig until you find the cause. You may take something apart before you trust it."],
  "Purva Ashadha": ["a fan", "Apas, the waters", "Venus", "You’re said to be hard to discourage. You may talk other people into believing that it can be done."],
  "Uttara Ashadha": ["an elephant’s tusk", "the Vishvadevas", "the Sun", "You’re said to win slowly. You may be patient, fair and still standing at the end."],
  Shravana: ["an ear", "Vishnu", "the Moon", "You’re said to be a good listener. You may learn more by hearing a story than by reading a book."],
  Dhanishtha: ["a drum", "the Vasus", "Mars", "You’re said to have good timing. You may love music, or bring a group into step without trying."],
  Shatabhisha: ["an empty circle", "Varuna", "Rahu", "You’re said to keep your own counsel. You may heal or solve things quietly and explain them later."],
  "Purva Bhadrapada": ["the front of a funeral bed", "Aja Ekapada", "Jupiter", "You’re said to feel things strongly. You may have a calm side everyone meets and an intense one that few do."],
  "Uttara Bhadrapada": ["the back of a funeral bed", "Ahir Budhnya", "Saturn", "You’re said to be deep and steady. You may think for a long time and then say one useful thing."],
  Revati: ["a fish", "Pushan", "Mercury", "You’re said to look after travelers. You may be gentle with strangers, animals and anyone who’s lost."],
};

/** The nine planets of a Vedic chart. */
export const GRAHAS: Record<string, [indian: string, about: string]> = {
  Sun: ["Surya", "Your confidence and your father"],
  Moon: ["Chandra", "Your mind, your feelings and your mother"],
  Mars: ["Mangala", "Your courage and energy"],
  Mercury: ["Budha", "How you think, talk and trade"],
  Jupiter: ["Guru", "Wisdom, teachers and luck"],
  Venus: ["Shukra", "Love, art and comfort"],
  Saturn: ["Shani", "Work, patience and hard lessons"],
  Rahu: ["Rahu", "What you can’t get enough of"],
  Ketu: ["Ketu", "What you already know and can let go of"],
};

export const VEDIC_QUESTIONS: { q: string; a: string }[] = [
  { q: "Why is my Vedic sign different from my Western sign?", a: "The two zodiacs start in different places. The Western one starts where the Sun is on the first day of spring. The Vedic one is fixed to the stars. They matched about 1,700 years ago and have drifted apart since, and now they’re about 24 degrees apart, which is most of one sign." },
  { q: "Which is more accurate, Vedic or Western astrology?", a: "Both use the same planets in the same sky, and both are measured exactly. They divide the zodiac from different starting points and pay attention to different things. Neither has been shown to predict the future, so read the one that helps you think clearly about your life." },
  { q: "What is a nakshatra?", a: "A nakshatra is one of 27 equal parts of the sky that the Moon passes through each month. The one the Moon was in when you were born is called your birth star, or janma nakshatra. In India it’s often used to choose a baby’s first syllable and to compare couples." },
  { q: "Is my Vedic sign my Sun sign or my Moon sign?", a: "When someone in India asks for your sign, they usually mean your Moon sign, called your rashi. In the West, people usually mean the Sun sign. That’s why the same person can truthfully give two different answers." },
  { q: "Do I need my exact birth time for a Vedic chart?", a: "You need it for your rising sign, your houses and the planet periods. Without it you can still see the sign of each planet. The Moon spends about a day in each birth star, so without a time you may see two possible stars." },
  { q: "What is a dasha?", a: "A dasha is a stretch of years ruled by one planet. Vedic astrology divides a full life of 120 years into nine of them, from six years for the Sun to twenty for Venus. The one you’re born into depends on your birth star." },
  { q: "Why are Uranus, Neptune and Pluto missing?", a: "Vedic astrology is older than their discovery. It uses the seven bodies you can see without a telescope, plus Rahu and Ketu, the two points where the Moon’s path crosses the Sun’s path. Eclipses happen near those points." },
];
