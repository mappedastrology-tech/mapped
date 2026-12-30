/** Words for /birth-moon-phase. The eight phases follow Dane Rudhyar's cycle, as on a member's own chart. */
export const MOON_PHASE_ANSWER = "Your birth Moon phase is the shape the Moon had in the sky at the moment you were born, from a dark new Moon to a bright full one. Astrologers read it as a clue to how you go through life: whether you like to start things, build them, share them or bring them to a close.";

/** Counted by tests/skyPages.test.ts: birthdays from 1960 through 2009, on the clock in Chicago. */
export const PHASE_CHECK = { days: 18263, changes: 27 };

export interface PhaseCopy { art: string; looks: string; line: string; says: string; watch: string }
/** Keyed by the names lib/astro/birthMoonPhase gives. */
export const PHASE_COPY: Record<string, PhaseCopy> = {
  "New Moon": { art: "new-moon", looks: "Dark, or the thinnest sliver after sunset", line: "You’re a starter.", says: "People born at a new Moon are said to act on instinct and begin things before they can explain them. You may feel most alive on the first day of something.", watch: "It may help to have a friend who likes finishing." },
  "Waxing Crescent": { art: "waxing-crescent", looks: "A thin curve, lit on one side", line: "You keep going when something pushes back.", says: "People born under a crescent are said to grow by getting away from the way things have always been done. You may have had to work to be taken seriously.", watch: "It may help to notice how far you’ve already come." },
  "First Quarter": { art: "first-quarter", looks: "Half lit, and high in the sky at sunset", line: "You’re good in a crisis.", says: "People born at a first quarter are said to decide quickly and build things with their own hands. You may do your best work when there’s a problem to solve.", watch: "It may help to rest when nothing is wrong, too." },
  "Waxing Gibbous": { art: "waxing-gibbous", looks: "Nearly full, and up for most of the night", line: "You make things better.", says: "People born under this Moon are said to improve whatever they touch. You may ask more questions than anyone else in the room, and you like to know why something works.", watch: "It may help to call something finished before it’s perfect." },
  "Full Moon": { art: "full-moon", looks: "Fully lit, or just past it", line: "You see both sides.", says: "People born at a full Moon are said to understand themselves through other people. You may feel things strongly, and you can usually tell what someone else needs.", watch: "It may help to spend some time deciding what you think on your own." },
  "Waning Gibbous": { art: "waning-gibbous", looks: "Mostly lit, and rising later each night", line: "You pass on what you learn.", says: "People born under this Moon are said to be natural teachers. You may find that a thing isn’t real to you until you’ve told someone about it.", watch: "It may help to ask whether they want advice first." },
  "Last Quarter": { art: "third-quarter", looks: "Half lit, and highest around sunrise", line: "You question what everyone else accepts.", says: "People born at a last quarter are said to change their minds in a serious way, more than once. You may take an old idea apart to see whether you still believe it.", watch: "It may help to say out loud that you’re rethinking something." },
  Balsamic: { art: "waning-crescent", looks: "A thin curve just before sunrise", line: "You know how to let go.", says: "People born in the last days before a new Moon are said to be old for their age. You may care less about winning than other people do, and you often sense when something is over.", watch: "It may help to plan quiet time before you’re worn out." },
};

export const MOON_PHASE_QUESTIONS: { q: string; a: string }[] = [
  { q: "What Moon phase was I born under?", a: "Enter your birthday, time and city at the top of this page and it works out the exact phase. A printed Moon calendar gives you the phase for the whole day in one time zone, so it can be off for people born near a change." },
  { q: "Is it rare to be born on a full Moon?", a: "No. The way astrologers count it, the full Moon phase lasts about three and a half days a month, so about one person in eight is born in it. The same is true of the other seven phases." },
  { q: "Are more babies born on a full Moon?", a: "Studies of millions of births haven’t found a difference that holds up. It’s a popular belief in maternity wards all the same." },
  { q: "What is a balsamic Moon?", a: "It’s the last thin crescent before the new Moon. You can see it low in the east shortly before sunrise. Outside astrology it’s usually called a waning crescent." },
  { q: "Is my Moon phase the same as my Moon sign?", a: "They’re two different things. The phase is how much of the Moon was lit, which depends on where it was compared with the Sun. The sign is which part of the zodiac it was in. Everyone has one of each." },
  { q: "Do couples with matching Moon phases get along better?", a: "There’s a trend online for laying two birth Moons on top of each other to see if they make a full one. It’s a sweet thing to look at. Astrologers don’t use it to judge a couple, and they compare the two whole birth charts." },
  { q: "Does the Moon look the same everywhere on Earth?", a: "The amount that’s lit is the same everywhere at the same moment. South of the equator the picture is turned around, so a growing Moon is lit on the left side there and on the right side in the north." },
];
