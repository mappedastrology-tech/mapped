/** The short readings under the chart wheel, for someone who has never opened a birth chart. */
import { HOUSE_AREA, HOUSE_SHORT } from "@/lib/emptyHouses";

/** One word for each slice of the wheel. */
export const HOUSE_WORD: Record<number, string> = {
  1: "You", 2: "Money", 3: "Talking", 4: "Home", 5: "Fun", 6: "Routine",
  7: "Love", 8: "Change", 9: "Travel", 10: "Career", 11: "Friends", 12: "Rest",
};
export const HOUSE_TITLE: Record<number, string> = {
  1: "You and how you come across", 2: "Money and belongings", 3: "Talking and learning", 4: "Home and family",
  5: "Fun and romance", 6: "Routines and work", 7: "Love and partners", 8: "Shared money and change",
  9: "Travel and beliefs", 10: "Career and reputation", 11: "Friends and groups", 12: "Rest and time alone",
};
export const ORDINAL = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];

export const PLANET_IS: Record<string, string> = {
  Sun: "The Sun is who you are at heart.",
  Moon: "The Moon is how you feel and what comforts you.",
  Mercury: "Mercury is how you think and talk.",
  Venus: "Venus is how you love and what you enjoy.",
  Mars: "Mars is how you act and go after what you want.",
  Jupiter: "Jupiter is where life opens up for you.",
  Saturn: "Saturn is what you take seriously and work at.",
  Uranus: "Uranus is where you do things your own way.",
  Neptune: "Neptune is what you dream about.",
  Pluto: "Pluto is where you change the most.",
};
/** What each one stands for, on its tile. */
export const PLANET_JOB: Record<string, string> = {
  Sun: "Who you are", Moon: "How you feel things", Mercury: "How you think and talk", Venus: "How you love", Mars: "How you go after things",
  Jupiter: "Where life opens up", Saturn: "What you take seriously", Uranus: "Where you break the rules", Neptune: "What you dream about", Pluto: "Where you change the most",
  Rising: "How people first see you", Midheaven: "What you're known for",
};
export const SIGN_WAY: Record<string, string> = {
  Ari: "bold, quick and direct", Tau: "steady, patient and fond of comfort", Gem: "curious, quick and talkative",
  Can: "caring, private and protective", Leo: "warm, proud and easy to notice", Vir: "careful, practical and exact",
  Lib: "fair, charming and drawn to company", Sco: "intense, private and loyal", Sag: "open, honest and restless",
  Cap: "patient, serious and hardworking", Aqu: "independent, original and a little detached", Pis: "gentle, imaginative and quick to feel",
};
/** Years a slow planet takes to cross one sign, so everyone near your age shares it. */
const SHARED = new Set(["Uranus", "Neptune", "Pluto"]);

/** How a planet comes out in its sign, as a line of its own: "Patient, serious and hardworking." Slow planets have none, because everyone your age shares it. */
export function planetTrait(name: string, sign: string): string | null {
  const way = PLANET_IS[name] && !SHARED.has(name) ? SIGN_WAY[sign] : undefined;
  return way ? `${way[0].toUpperCase()}${way.slice(1)}.` : null;
}

export function planetReading(name: string, sign: string, signName: string, house: number | null, retrograde: boolean, withTrait = true): string {
  const parts = [PLANET_IS[name] ?? `${name} is one of the smaller points in your chart.`];
  if (SHARED.has(name)) parts.push(`Most people close to your age have it in ${signName} too${house ? ", so the house is what makes it yours" : ""}.`);
  else if (PLANET_IS[name] && withTrait) parts.push(`In ${signName} it comes out ${SIGN_WAY[sign] ?? ""}.`);
  if (house) parts.push(`It shows up most in ${HOUSE_SHORT[house]}.`);
  if (retrograde && PLANET_IS[name]) parts.push("It was retrograde, which means it looked like it was moving backward when you were born, so you tend to work it out on the inside first.");
  return parts.join(" ");
}

const COUNT = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "All ten"];
export function houseReading(house: number, planets: number): string {
  const about = `This part of your chart is about ${HOUSE_AREA[house]}.`;
  if (!planets) return `${about} None of your planets are here. It still matters, and it usually takes less effort.`;
  if (planets === 10) return `${about} All ten of your planets are here.`;
  return `${about} ${COUNT[planets]} of your ten planets ${planets === 1 ? "is" : "are"} here${planets > 2 ? ", so it takes up a lot of your life" : ""}.`;
}

export function signReading(signName: string, sign: string, planets: number): string {
  const how = `Planets in ${signName} come out ${SIGN_WAY[sign]}.`;
  return planets ? `${how} You have ${COUNT[planets].toLowerCase()} here.` : `${how} You don't have any here.`;
}

/** How two planets get along, from the aspect between them. */
export function getsAlong(aspect: string): { word: string; easy: boolean | null } | null {
  switch (aspect.toLowerCase()) {
    case "conjunction": return { word: "Side by side with", easy: null };
    case "trine": case "sextile": return { word: "Easy with", easy: true };
    case "square": case "opposition": return { word: "Pulls against", easy: false };
    default: return null;
  }
}

/** How well a planet does in its sign, by its astrology name. */
export const DIGNITY_NAME: Record<string, string> = { domicile: "At home", exaltation: "Exalted", exalted: "Exalted", detriment: "In detriment", fall: "In fall" };
export const DIGNITY_MEANS: Record<string, string> = { domicile: "it does well here", exaltation: "it's at its best here", exalted: "it's at its best here", detriment: "it works harder here", fall: "it finds things hard here" };

/** Turns wording about "you" into wording about someone else, for a chart in Connections. */
export function aboutThem(text: string): string {
  return text
    .replace(/\bYou and\b/g, "Them and").replace(/\babout you,/g, "about them,")
    .replace(/\b(for|comforts) you\b/g, "$1 them")
    .replace(/\byours\b/g, "theirs").replace(/\byour\b/g, "their").replace(/\bYour\b/g, "Their")
    .replace(/\byou\b/g, "they").replace(/\bYou\b/g, "They");
}
