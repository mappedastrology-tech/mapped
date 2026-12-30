/** Words for /chinese-zodiac. Symbolism comes from lib/chineseZodiacGuide, which was checked against its sources. */
export const CHINESE_ZODIAC_ANSWER = "The Chinese zodiac gives every year one of twelve animals, in the same order each time: Rat, Ox, Tiger, Rabbit, Dragon, Snake, Horse, Goat, Monkey, Rooster, Dog and Pig. Your animal comes from the year you were born, and that year starts at Chinese New Year, which falls between January 21 and February 20.";

/** Counted by tests/chineseZodiacPage.test.ts: birthdays from 1960 through 2009 that fall before Chinese New Year. */
export const EARLY = { from: 1960, to: 2009, days: 18263, before: 1751, percent: 10 };

/** The last digit of a Chinese year gives its element. */
export const ELEMENT_DIGITS: Record<string, string> = { Metal: "0 or 1", Water: "2 or 3", Wood: "4 or 5", Fire: "6 or 7", Earth: "8 or 9" };

export const CHINESE_ZODIAC_QUESTIONS: { q: string; a: string }[] = [
  { q: "What is my Chinese zodiac animal if I was born in January or February?", a: "It depends on the exact day. If you were born before Chinese New Year, you belong to the animal of the year before. Someone born on January 20, 1990 is a Snake, because the Year of the Horse began on January 27, 1990. Type your birthday in at the top of this page and it checks the date for you." },
  { q: "What animal is 2027 in the Chinese zodiac?", a: "2027 is the Year of the Goat, also translated as the Sheep or the Ram. It’s a Fire Goat year. It begins on February 6, 2027 and ends on January 25, 2028. The Year of the Horse runs until February 5, 2027." },
  { q: "What is my Chinese zodiac element?", a: "Your element comes from the last digit of your Chinese birth year. Years ending in 0 or 1 are Metal, 2 or 3 are Water, 4 or 5 are Wood, 6 or 7 are Fire, and 8 or 9 are Earth. If you were born before Chinese New Year, use the year before." },
  { q: "Is it bad luck when it’s your own animal’s year?", a: "Folk tradition says to take extra care in it. The year is called ben ming nian and comes around every twelve years. The usual custom is to wear something red, ideally a gift from family or a friend. It’s a tradition about being careful, and nothing about it says your year will go badly." },
  { q: "Which Chinese zodiac animals get along?", a: "Tradition groups the animals in threes that support each other: Rat, Dragon and Monkey; Ox, Snake and Rooster; Tiger, Horse and Dog; and Rabbit, Goat and Pig. The animal six places from yours is the one it says you’ll clash with, like the Rat and the Horse." },
  { q: "What’s the difference between the Chinese zodiac and my zodiac sign?", a: "Your Western zodiac sign comes from the day of the year you were born and changes about once a month. Your Chinese animal comes from the year and changes once a year. They come from different traditions, so you have one of each and neither one changes the other." },
  { q: "Is the Chinese zodiac the same in Vietnam, Korea and Japan?", a: "Nearly. The Vietnamese zodiac has the Cat where the Chinese one has the Rabbit, and the Water Buffalo where it has the Ox. In Japan the last animal is the Wild Boar. Japan has also started its zodiac years on January 1 since it moved to the Western calendar in 1873." },
];
