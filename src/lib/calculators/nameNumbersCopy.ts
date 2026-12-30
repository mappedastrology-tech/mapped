/** Words for /numerology-chart. Pythagorean numerology, the system Mapped uses. */
export const NUMEROLOGY_CHART_ANSWER = "A numerology chart turns your full birth name and your birthday into a small set of numbers and reads each one as a part of you. The five main ones are your life path, expression, soul urge, personality and birthday numbers. Two come from your birthday, and three come from the letters in your name.";

/** What the letters of a whole name add up to, said about the person. */
export const EXPRESSION_LINE: Record<number, string> = {
  1: "You’re good at going first. People are glad when you make the first move, because it gives them something to follow.",
  2: "You’re good at bringing people together. You notice who’s been left out and find the words that settle an argument.",
  3: "You’re good at telling, making and performing. You can make a room laugh, and you make dull things interesting.",
  4: "You’re good at making things work. You can take a messy plan and turn it into something that holds up.",
  5: "You’re good at change. You learn quickly, talk to anyone and find your feet in a new place faster than most.",
  6: "You’re good at taking care of things. People come to you when they need help, a meal or an honest opinion.",
  7: "You’re good at finding things out. You keep asking after other people have stopped, and you usually turn out to be right.",
  8: "You’re good at getting results. You understand money and people, and you can run something bigger than yourself.",
  9: "You’re good at caring about people you’ve never met. You see the whole picture, and you give freely.",
  11: "You’re good at sensing what other people feel before they say it, and at putting it into words that move them.",
  22: "You’re good at building big things that last. You can hold a huge idea and still answer the emails it takes.",
  33: "You’re good at helping people grow. They tend to tell you things that they haven’t told anyone else.",
};

/** The openings for the two numbers that wait in an account. */
export const SOUL_OPENING: Record<number, [string, string]> = {
  1: ["Deep down, you want to do things your own way.", "You get restless when you’re only following"], 2: ["Deep down, you want to be close to someone who really knows you.", "Small signs of care mean more to you than big ones"],
  3: ["Deep down, you want to be heard and enjoyed.", "A day with no laughing in it feels wasted"], 4: ["Deep down, you want to feel sure of what’s under your feet.", "You relax when the bills are paid and the plan is clear"],
  5: ["Deep down, you want to be free to leave, even when you stay.", "New places and new people wake you up"], 6: ["Deep down, you want to be needed at home.", "You’re happiest when everyone you love is fed and safe"],
  7: ["Deep down, you want time alone to think.", "You’d rather understand one thing fully than ten things a little"], 8: ["Deep down, you want to matter and to be in charge of your own life.", "Being underestimated bothers you more than losing"],
  9: ["Deep down, you want the world to be kinder than it is.", "You find it hard to walk past someone who’s struggling"], 11: ["Deep down, you want your life to mean something.", "You trust a feeling long before you can prove it"],
  22: ["Deep down, you want to leave something behind that people use.", "Small goals don’t hold your attention for long"], 33: ["Deep down, you want to make people feel better than they did before.", "You may forget to do it for yourself"],
};
export const PERSONALITY_OPENING: Record<number, [string, string]> = {
  1: ["People meet someone who looks sure of the way.", "They may not guess that you have doubts"], 2: ["People meet someone gentle and easy to talk to.", "They may not notice how much you’ve noticed"],
  3: ["People meet someone bright and funny.", "They may be surprised when you’re serious"], 4: ["People meet someone steady and practical.", "They trust you with the keys sooner than most"],
  5: ["People meet someone lively and hard to pin down.", "They may wonder if you’ll still be here next year"], 6: ["People meet someone warm who seems to have it together.", "They bring you their problems early"],
  7: ["People meet someone quiet who’s clearly thinking.", "They may take it for distance until they know you"], 8: ["People meet someone who seems used to being in charge.", "They tend to sit up a little straighter"],
  9: ["People meet someone kind who’s seen a lot.", "They ask for your advice sooner than you expect"], 11: ["People meet someone with a spark they can’t quite place.", "Some feel inspired, and some feel seen through"],
  22: ["People meet someone capable who thinks on a big scale.", "They expect a lot from you right away"], 33: ["People meet someone who makes them feel safe.", "They may lean on you before you’ve agreed to it"],
};

/** Counted by tests/skyPages.test.ts: birthdays from 1960 through 2009. */
export const MASTER_CHECK = { percent: 10 };

/** The worked example. The name was made up for this page. */
export const EXAMPLE_NAME = "Avery Jane Morgan";
export const EXAMPLE_DATE = "1994-03-14";

export const LETTERS: [number, string][] = [[1, "A J S"], [2, "B K T"], [3, "C L U"], [4, "D M V"], [5, "E N W"], [6, "F O X"], [7, "G P Y"], [8, "H Q Z"], [9, "I R"]];

export const NUMEROLOGY_CHART_QUESTIONS: { q: string; a: string }[] = [
  { q: "Which name should I use for numerology?", a: "Use your full name as it was written on your birth certificate, with every middle name. Numerologists read that one as the name you started with. If you were adopted or your name was corrected as a baby, use the first full name you were given that you know of." },
  { q: "Should I use my married name or my nickname?", a: "Your birth name gives your main numbers, and those don’t change. Some numerologists also add up the name you use now and read it as a lighter layer on top. You can type any name into this page to see what it adds up to." },
  { q: "Is Y a vowel in numerology?", a: "It depends on how it sounds. In Lynn, the Y is the only vowel sound, so it counts as a vowel. In Yolanda it works as a consonant. Mapped looks at the letters around each Y to decide, and this changes the soul urge and personality numbers." },
  { q: "What are master numbers?", a: "They’re 11, 22 and 33. When a sum lands on one of them, numerologists stop there and don’t add the two digits together. They’re read as a stronger version of 2, 4 and 6. About one birthday in ten has a master number for its life path." },
  { q: "What’s the difference between a life path number and an expression number?", a: "Your life path comes from your birthday and is about the direction of your life. Your expression number comes from every letter in your name and is about what you’re naturally good at." },
  { q: "Why do two numerology sites give me different numbers?", a: "There are a few ways to add. Some sites add all the digits in one line, and others bring each name down to one digit first. Sites can also use the Chaldean letter chart, which gives letters different numbers. Mapped shows its adding so you can check it." },
  { q: "Can numerology predict my future?", a: "No. Adding up letters can’t tell you what will happen. People use it as a set of prompts for thinking about themselves, and it works best when you keep what rings true and drop the rest." },
];
