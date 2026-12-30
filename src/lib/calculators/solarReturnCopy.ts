/** Words for /solar-return. */
export const SOLAR_RETURN_ANSWER = "A solar return is the moment each year when the Sun comes back to the exact spot it was in when you were born. It happens on your birthday or within a day of it. Astrologers draw a chart for that moment and read it as a picture of your year, from this birthday to the next.";

/** Counted by tests/skyPages.test.ts: made-up birthdays in Chicago, for the years 2020 through 2029. */
export const RETURN_DAY = { checked: 1500, onDay: 57, before: 37, after: 6 };

export const SOLAR_RETURN_QUESTIONS: { q: string; a: string }[] = [
  { q: "Is my solar return always on my birthday?", a: "Not always. The Sun takes about 365 days and 6 hours to come back, and the calendar doesn’t count those extra hours until a leap year. When we checked 1,500 made-up birthdays, a little over half had their return on the birthday itself and most of the others had it the day before." },
  { q: "Does it matter where I am on my birthday?", a: "Astrologers disagree. The planets are the same everywhere, but the rising sign and the houses change with the place. Some cast the chart for where you are that day, and some even travel for it. Mapped uses your birthplace, so your chart doesn’t change when you take a trip." },
  { q: "What should I look at first in a solar return chart?", a: "Look at the rising sign, which sets the mood of the year, and then at the house the Sun is in, which shows the part of life that gets most of your attention. The Moon comes next, for how the year may feel." },
  { q: "Can a solar return predict what will happen this year?", a: "No. It describes subjects that may matter more to you between one birthday and the next. It can’t tell you that you’ll move, marry or change jobs, and you shouldn’t make a big decision because of it." },
  { q: "Do I need my exact birth time?", a: "Yes, for this chart. A few hours’ difference in your birth time moves the return by about the same amount, and that changes the rising sign and every house. If you don’t know yours, look for it on your long birth certificate first." },
  { q: "What’s the difference between a solar return and a Saturn return?", a: "A solar return is the Sun coming back, and it happens every year. A Saturn return is Saturn coming back, and it takes about 29 years, so most people have two or three in their life." },
  { q: "When does my solar return year end?", a: "It runs until your next solar return, close to your next birthday. Many people notice the subjects of the new year in the weeks around their birthday, while the old ones fade." },
];

/** The twelve houses, as the part of a year they stand for. */
export const YEAR_HOUSES: [title: string, text: string][] = [
  ["Starting fresh", "You come first this year, and you may change how you look or live."],
  ["Money", "You may think more about what you earn, own and need to feel safe."],
  ["Talking and learning", "Classes, messages, short trips and siblings take up your time."],
  ["Home", "A move, a repair or something in the family may need you."],
  ["Fun and love", "You have more room for dating, children, art and play."],
  ["Routines", "Work, health habits and pets shape your days."],
  ["Partners", "The people closest to you get more of your attention."],
  ["Trust", "You share more with someone, like money, plans or secrets."],
  ["Exploring", "Travel, study and big questions pull at you."],
  ["Career", "People notice your work, and you’re busier than usual."],
  ["Friends", "Groups, new friends and hopes for later matter most."],
  ["Rest", "It’s a slower year, with more time to yourself."],
];
