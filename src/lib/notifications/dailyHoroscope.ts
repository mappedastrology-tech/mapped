/**
 * The daily horoscope push.
 *
 * It used to send the same line every day it went out ("Nothing much today.
 * Quiet chart."), and only on days nothing else happened. Now it is written
 * from the person's own chart: the house the Moon is moving through today,
 * which changes every two or three days, and the day of the week, so it reads
 * differently every day and is about them.
 *
 * Every line says what the day means and what to do with it first, and only
 * then where in the chart that comes from, because people open a horoscope for
 * the meaning, not the mechanics. Built locally with no AI call, so it costs
 * nothing per send. The full reading is on Home, which is where a tap goes.
 */

import { apparentLongitude } from "@/lib/astro/skyCalendar";
import { normalizeAyanamsa, toSidereal } from "@/lib/astro/vedic/ayanamsa";
import type { ChartRow } from "@/lib/notifications/transitPush";

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface HouseDay {
  /** What the day is for, in two or three words. */
  focus: string;
  /** The part of life this house covers, in plain words. */
  area: string;
  /** Two different things to do with it, so the two or three days in a house differ. */
  advice: [string, string];
}

/** Index 0 is the 1st house. */
const HOUSE_DAYS: HouseDay[] = [
  { focus: "you", area: "you and how you come across",
    advice: [
      "People pick up on your mood quickly today, so start the day with something that puts you in a good one.",
      "It's a good day to change something small about how you look or how you start your mornings.",
    ] },
  { focus: "your money", area: "money and what you value",
    advice: [
      "Look at one money decision you've been putting off and make it today.",
      "You'll feel steadier if you spend time on something you own and care about, like your kitchen or your car.",
    ] },
  { focus: "conversations", area: "conversations, errands and the people nearby",
    advice: [
      "Send the text you've been meaning to send, and keep your errands close to home.",
      "Your mind moves fast today, so write ideas down before they slip away.",
    ] },
  { focus: "home", area: "home and family",
    advice: [
      "Make the place you live a little easier to be in, even if that's one cleared counter.",
      "Call someone in your family, or spend the evening at home on purpose.",
    ] },
  { focus: "fun", area: "fun, romance and making things",
    advice: [
      "Do one thing today only because you enjoy it.",
      "It's a good day to make something, flirt a little or plan a date.",
    ] },
  { focus: "getting things done", area: "your routines and your health",
    advice: [
      "Pick the one task that keeps nagging at you and finish it.",
      "Your body will thank you for water, a walk and an earlier night.",
    ] },
  { focus: "your relationships", area: "your partner and your closest one-on-one relationships",
    advice: [
      "Someone close to you wants your full attention today, so give them an hour of it.",
      "It's a good day to talk something through with your partner or a close friend.",
    ] },
  { focus: "going deeper", area: "trust, shared money and what you keep private",
    advice: [
      "Feelings run deeper than usual today, so give yourself time alone before any big talk.",
      "It's a good day to sort out shared money, bills or anything you've been avoiding.",
    ] },
  { focus: "learning", area: "travel, learning and big ideas",
    advice: [
      "Read, listen to or watch something that changes how you see a problem.",
      "Plan a trip, even a day trip, or sign up for the class you keep thinking about.",
    ] },
  { focus: "your work", area: "your career and reputation",
    advice: [
      "Work you do today is more likely to be noticed, so put your name on it.",
      "It's a good day to ask for what you want at work.",
    ] },
  { focus: "friends", area: "friends and the groups you belong to",
    advice: [
      "Reach out to a friend you haven't talked to in a while.",
      "You'll get more done with other people today than on your own.",
    ] },
  { focus: "rest", area: "rest and the things you keep to yourself",
    advice: [
      "Your energy is lower today, so cancel what you can and rest without guilt.",
      "Spend some time alone today, and pay attention to your dreams tonight.",
    ] },
];

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** The Moon's longitude in the same zodiac the person's chart uses. */
function moonLongitude(chart: ChartRow | undefined, at: Date): number {
  const tropical = apparentLongitude("Moon", at);
  if (chart?.zodiac_system !== "sidereal") return tropical;
  const jd = at.getTime() / 86400000 + 2440587.5;
  return toSidereal(tropical, jd, normalizeAyanamsa(chart.ayanamsa));
}

/**
 * Which of the person's houses a longitude falls in, 1–12.
 *
 * With a birth time the real house cusps are used. Without one, houses are
 * counted from the Sun's sign (the "solar houses" astrologers use when the
 * birth time is unknown), so everyone with a chart still gets a reading.
 */
export function houseNumber(chart: ChartRow | undefined, longitude: number): number | null {
  const cusps = chart?.houses;
  if (Array.isArray(cusps) && cusps.length >= 12) {
    const sorted = [...cusps].sort((a, b) => a.number - b.number);
    for (let i = 0; i < 12; i++) {
      const from = sorted[i].absPosition;
      const to = sorted[(i + 1) % 12].absPosition;
      const inside = from < to
        ? longitude >= from && longitude < to
        : longitude >= from || longitude < to;
      if (inside) return sorted[i].number;
    }
  }
  const sun = chart?.planets?.find((p) => p.name === "Sun");
  if (!sun) return null;
  const sunSign = Math.floor(sun.absPosition / 30);
  const sign = Math.floor(longitude / 30);
  return ((sign - sunSign + 12) % 12) + 1;
}

export interface DailyHoroscopePush {
  title: string;
  body: string;
}

/**
 * Today's horoscope push for one person.
 *
 * `at` is the moment it is sent; `weekday` (0 = Sunday) and `dayIndex` (any
 * number that goes up by one each local day) come from the person's own clock,
 * so a reading never names the wrong day.
 */
export function dailyHoroscopePush(
  chart: ChartRow | undefined,
  at: Date,
  weekday: number,
  dayIndex: number,
): DailyHoroscopePush {
  const day = WEEKDAYS[((weekday % 7) + 7) % 7];
  const lon = moonLongitude(chart, at);
  const sign = SIGNS[Math.floor(lon / 30) % 12];
  const house = houseNumber(chart, lon);

  if (!house) {
    return {
      title: `Your ${day} horoscope`,
      body: `The Moon is in ${sign} today. Your full horoscope is ready in Mapped.`,
    };
  }

  const h = HOUSE_DAYS[house - 1];
  const advice = h.advice[((dayIndex % 2) + 2) % 2];
  return {
    title: `Your ${day} horoscope: a day for ${h.focus}`,
    body: `${advice} The Moon is in ${sign} and in your ${ordinal(house)} house, the part of your chart about ${h.area}.`,
  };
}
