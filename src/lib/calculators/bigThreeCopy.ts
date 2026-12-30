/**
 * The words on the free zodiac calculator. Written for someone who knows their
 * star sign and nothing else about their chart.
 */
export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"] as const;
export type Sign = (typeof SIGNS)[number];

export interface SignCopy {
  /** Usual birthdays for the Sun in this sign. The first and last day shift a little each year. */
  dates: string;
  sun: string;
  moon: string;
  rising: string;
  /** Three short pieces that join into one reading of all three signs. */
  drive: string;
  need: string;
  meet: string;
}

export const SIGN_COPY: Record<Sign, SignCopy> = {
  Aries: {
    dates: "March 21 to April 19",
    sun: "You like to go first, and you’d rather try something and fix it later than wait. You feel most like yourself when you have something to win.",
    moon: "Your feelings come fast and pass fast. When you’re upset, moving your body or saying it out loud helps more than thinking it over.",
    rising: "People meet someone direct and quick. You tend to speak up early, and strangers often assume you’re in charge.",
    drive: "you want to start things and win at them",
    need: "you need to move or speak up when you’re upset",
    meet: "someone direct and quick",
  },
  Taurus: {
    dates: "April 20 to May 20",
    sun: "You build slowly and keep what you build. Good food, a comfortable home and money in the bank matter to you, and nobody can rush you.",
    moon: "You feel safe when life is predictable. A familiar meal, a soft blanket and a set routine calm you down faster than advice does.",
    rising: "People meet someone calm and easy to be around. You take your time, and that makes other people relax too.",
    drive: "you want a life that’s comfortable and lasts",
    need: "you need comfort and a steady routine",
    meet: "someone calm and unhurried",
  },
  Gemini: {
    dates: "May 21 to June 20",
    sun: "You’re curious about everything and you learn by talking. You need variety, and you’re probably in the middle of three things right now.",
    moon: "You work out how you feel by talking or texting about it. A quiet room with your own thoughts can make a bad day worse.",
    rising: "People meet someone chatty and quick. You ask a lot of questions, and you can find something to talk about with anyone.",
    drive: "you want to keep learning and never get bored",
    need: "you need to talk things through",
    meet: "someone curious and talkative",
  },
  Cancer: {
    dates: "June 21 to July 22",
    sun: "You look after the people you love, and you remember everything about them. Home is where you get your strength back.",
    moon: "You feel things deeply and you hold on to them. You need people who check on you, because you won’t always say when something is wrong.",
    rising: "People meet someone gentle and a little guarded. They often tell you personal things before you’ve said much about yourself.",
    drive: "you want to take care of your people and your home",
    need: "you need to feel looked after too",
    meet: "someone gentle and a little guarded",
  },
  Leo: {
    dates: "July 23 to August 22",
    sun: "You’re warm, proud and generous, and you like to be good at what people see you do. Being appreciated makes you give even more.",
    moon: "You need to feel special to the people you love. A real compliment fixes a lot, and being ignored hurts more than an argument.",
    rising: "People meet someone warm and hard to miss. You bring energy into a room, and people remember what you wore and what you said.",
    drive: "you want to make something you’re proud of",
    need: "you need to feel appreciated",
    meet: "someone warm and hard to miss",
  },
  Virgo: {
    dates: "August 23 to September 22",
    sun: "You notice what could work better and you quietly fix it. You’re proud of being useful, and you’re harder on yourself than on anyone else.",
    moon: "You calm down by getting organized. A clean kitchen or a finished list settles your mind when you can’t fix the bigger thing.",
    rising: "People meet someone thoughtful and put together. You watch before you speak, and you catch details that others miss.",
    drive: "you want to be useful and do things well",
    need: "you need order when life feels messy",
    meet: "someone thoughtful and put together",
  },
  Libra: {
    dates: "September 23 to October 22",
    sun: "You care about fairness and you’re good with people. You see every side of a question, which makes you kind and also slow to decide.",
    moon: "Conflict upsets you more than you let on. You feel settled when your relationships are good and the space around you looks nice.",
    rising: "People meet someone friendly and polished. You make others feel included, and they like you before they know much about you.",
    drive: "you want things to be fair and beautiful",
    need: "you need peace with the people around you",
    meet: "someone friendly and easy to like",
  },
  Scorpio: {
    dates: "October 23 to November 21",
    sun: "You go all in or you don’t bother. You can tell when someone isn’t being honest, and you keep a secret better than anyone.",
    moon: "Your feelings run deep and you show them to very few people. You need complete trust, and it takes you a long time to give it again once it breaks.",
    rising: "People meet someone private and intense. You say less than you notice, and that makes others curious about you.",
    drive: "you want the truth and a few people you trust completely",
    need: "you need loyalty and some privacy",
    meet: "someone private and hard to read",
  },
  Sagittarius: {
    dates: "November 22 to December 21",
    sun: "You want to see more, learn more and say what you think. A plan with no room for a surprise feels like a trap to you.",
    moon: "You feel better when there’s something to look forward to. A trip, a big idea or a good laugh lifts you quickly.",
    rising: "People meet someone open and upbeat. You’re honest, sometimes a little too honest, and people enjoy your stories.",
    drive: "you want freedom and a bigger life",
    need: "you need something to look forward to",
    meet: "someone open and upbeat",
  },
  Capricorn: {
    dates: "December 22 to January 19",
    sun: "You set a goal and keep walking toward it for years. People count on you, and you’re proud of what you’ve earned.",
    moon: "You handle hard feelings by getting to work. Asking for help is difficult for you, and you feel better once you do it.",
    rising: "People meet someone capable and serious. They tend to trust you with responsibility early, and your dry humor surprises them later.",
    drive: "you want to earn something that lasts",
    need: "you need to feel in control of your own life",
    meet: "someone capable and serious",
  },
  Aquarius: {
    dates: "January 20 to February 18",
    sun: "You think for yourself and you care about people as a group. You’d rather be odd and honest than fit in.",
    moon: "You need space to understand what you feel. You can seem distant when you’re upset, because you think it through before you share it.",
    rising: "People meet someone friendly and a little different. You treat everyone the same, and nobody can quite guess what you’ll say next.",
    drive: "you want to live by your own ideas",
    need: "you need space to think before you talk",
    meet: "someone friendly and a little different",
  },
  Pisces: {
    dates: "February 19 to March 20",
    sun: "You’re sensitive, imaginative and kind to people others overlook. Music, art or time near water brings you back to yourself.",
    moon: "You soak up the mood of whoever you’re with. You need quiet time alone to find out which feelings are yours.",
    rising: "People meet someone soft and dreamy. Strangers feel safe with you, and you can seem far away when you’re only thinking.",
    drive: "you want to make life gentler and more beautiful",
    need: "you need quiet time to recover from other people",
    meet: "someone soft and easy to talk to",
  },
};

export const BIG_THREE_QUESTIONS: { q: string; a: string }[] = [
  { q: "What are my Sun, Moon and rising signs?", a: "They’re the three parts of your birth chart that people look at first, often called your big three. Your Sun sign is who you are, your Moon sign is how you feel, and your rising sign is how you come across to people who’ve just met you." },
  { q: "What is a rising sign?", a: "Your rising sign is the zodiac sign that was coming up over the horizon at the minute and place you were born. It changes about every two hours, so you need a birth time to know it. Astrologers also call it the Ascendant." },
  { q: "Can I find my Moon sign without a birth time?", a: "For a little over half of birthdays, yes. The Moon stays in one sign for about two and a half days, so many days have only one answer. If the Moon changed signs on the day you were born, this calculator shows both signs and the time it changed." },
  { q: "I was born on the cusp. Which sign am I?", a: "You have one Sun sign. The Sun changes signs at an exact minute, and the date of that change shifts a little from year to year. This calculator checks the year, the time and the city you were born in to tell you which side you’re on." },
  { q: "Why doesn’t my sign sound like me?", a: "Most horoscopes only describe your Sun sign. If your Moon and rising signs are very different from it, they can explain the parts that never fit." },
  { q: "Is astrology scientific?", a: "Astrology is a very old tradition, and it hasn’t been proven by science. Many people use it to think about themselves and their relationships, and that is a good way to use it here too." },
];
