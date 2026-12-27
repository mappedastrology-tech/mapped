/**
 * What the Moon's sign and phase mean for the person reading, in sentences
 * they can use without knowing any astrology.
 *
 * The Almanac used to say what the sky was doing ("today is Saturn's day",
 * "deepening as it travels through Aries into Gemini", "Capricorn depths")
 * and stop there. A reader who has never opened a birth chart needs the next
 * sentence: what that means for their day. These lines are that sentence.
 * Shared by the Almanac and the homepage example days so both say the same.
 */

/** One full sentence per sign: what the day feels like with the Moon there. */
export const MOON_SIGN_DAY: Record<string, string> = {
  Aries: "People act first and think second today, so it's a good day to start the thing you keep putting off, and a poor day for anything that needs patience.",
  Taurus: "People want comfort and steadiness today, so slow, hands-on jobs like cooking, gardening or tidying go well, and sudden changes of plan go badly.",
  Gemini: "Conversation comes easily today, so it's a good day for messages, calls and quick errands, and a hard day to stay on one long task.",
  Cancer: "Feelings sit closer to the surface today, so your attention will drift toward home, family and the people you trust.",
  Leo: "People want to be seen and appreciated today, so it's a good day to share your work or make a fuss of someone, and a touchy day for criticism.",
  Virgo: "Small practical jobs feel satisfying today, so lists, cleaning, health routines and fixing details all go well.",
  Libra: "People look for fairness and agreement today, so it's a good day to smooth something over or make plans with someone else.",
  Scorpio: "People keep their thoughts private today and conversations go deeper than usual, so it's a good day for honest talks and work you do alone.",
  Sagittarius: "People feel restless and hopeful today, so learning, travel plans and big ideas go well, and the fine print is easy to skip.",
  Capricorn: "People take things seriously today, so work, planning and keeping promises go well, and there's less patience for play.",
  Aquarius: "People want room to think for themselves today, so new ideas, friends and group plans go well, and heavy emotional talks land awkwardly.",
  Pisces: "People are softer and tire more easily today, so rest, creative work and small kindnesses go well, and tight deadlines feel harder.",
};

/** A clause that finishes "…the Moon is in Gemini, when …". */
export const MOON_SIGN_CLAUSE: Record<string, string> = {
  Aries: "people act fast and lose patience quickly",
  Taurus: "people want comfort and a steady pace",
  Gemini: "conversation and errands come easily",
  Cancer: "feelings run close to the surface",
  Leo: "people want to be seen and appreciated",
  Virgo: "small practical jobs feel satisfying",
  Libra: "people look for fairness and agreement",
  Scorpio: "conversations go deeper than usual",
  Sagittarius: "people feel restless and hopeful",
  Capricorn: "people take work and promises seriously",
  Aquarius: "people want room to think for themselves",
  Pisces: "people are softer and tire more easily",
};

/** What the Moon growing or shrinking means, as a full sentence. */
/**
 * The hero's Moon sentence for a given day. On the Full and New Moon days the
 * phase itself is named, so the text never says "thinner each night" under a
 * 100% Moon or "fuller" under a dark one.
 */
export function moonDaySentence(phase: string, waxing: boolean): string {
  if (phase === "full") return "The Moon is full tonight, which tradition reads as the peak of the cycle, a good time to finish something and see how it turned out. From tomorrow it starts to thin.";
  if (phase === "new") return "The Moon is new and dark tonight, which tradition reads as a fresh start, a good time to rest and set an intention. From tomorrow it starts to grow.";
  return moonDirectionSentence(waxing);
}

export function moonDirectionSentence(waxing: boolean): string {
  return waxing
    ? "The Moon is getting fuller each night, which tradition reads as a good stretch for starting and building."
    : "The Moon is getting thinner each night, which tradition reads as a good stretch for finishing and clearing out.";
}

/** A sentence for the brightest day of the week, by the Moon's element that day. */
export function brightDaySentence(element: string, isFull: boolean): string {
  if (isFull) return "The Full Moon falls here, a good day to finish something and see how it turned out.";
  if (element === "fire") return "The best day this week for getting something moving.";
  if (element === "earth") return "The best day this week for building on what you have.";
  if (element === "air") return "The best day this week for talking things through.";
  return "The best day this week for creative work and time with people you love.";
}

/** Where the Moon is on Wednesday. If it changes sign that day, the change is what gets said. */
export function midweekSentence(sign: string, movesInto?: string): string {
  const clause = MOON_SIGN_CLAUSE[movesInto ?? sign];
  if (!clause) return "";
  return movesInto ? `On Wednesday the Moon moves into ${movesInto}, when ${clause}.` : `By midweek the Moon is in ${sign}, when ${clause}.`;
}

/** A sentence for the quietest stretch of the week, from its first day's Moon sign to its last day's. */
export function gentleStretchSentence(moonSign: string, lastSign: string = moonSign): string {
  if (lastSign !== moonSign) return `The quietest stretch this week. The Moon moves from ${moonSign} into ${lastSign}, so plan less and rest more.`;
  const clause = MOON_SIGN_CLAUSE[moonSign];
  return clause
    ? `The quietest stretch this week. The Moon is in ${moonSign}, when ${clause}, so plan less and rest more.`
    : "The quietest stretch this week, so plan less and rest more.";
}
