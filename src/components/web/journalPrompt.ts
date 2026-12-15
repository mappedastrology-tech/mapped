import type { LiveSky } from "./useLiveSky";

const prompts: Record<string, string[]> = {
  Aries: ["What would you start if you could be a beginner again?", "When did you last surprise yourself with your courage?", "What deserves a straightforward yes or no today?", "Where would one small risk feel worth taking?"],
  Taurus: ["What ordinary comfort made today easier?", "What do you want to make room for in your budget?", "Which part of your routine would you happily slow down?", "What did you notice the last time you felt at home in your body?"],
  Gemini: ["Which conversation are you still thinking about?", "What have you changed your mind about lately?", "What question do you wish someone would ask you?", "What would you love to learn for the fun of it?"],
  Cancer: ["What would make coming home feel a little sweeter?", "Who lets you be quiet without asking what’s wrong?", "Which family tradition would you keep, change or retire?", "What kind of care would you welcome today?"],
  Leo: ["What would you make even if nobody saw it?", "What’s something you’re proud of that you rarely mention?", "Who made you feel seen this week?", "Where could you let yourself play a little more?"],
  Virgo: ["What could you happily leave at good enough today?", "Which small change would make tomorrow morning easier?", "What detail did you notice that everyone else missed?", "Which task has been taking up more room in your head than it needs?"],
  Libra: ["Where have you been saying yes to keep the peace?", "What would a fair division of work look like at home?", "Whose opinion do you hear before your own?", "What beautiful thing caught your attention today?"],
  Scorpio: ["What feels safe enough to say out loud now?", "When did you last trust your own judgment?", "What are you ready to stop keeping tabs on?", "Which boundary has made it easier to trust someone?"],
  Sagittarius: ["What would you explore with a whole day to yourself?", "When did a different point of view last surprise you?", "What story about yourself have you outgrown?", "Where would you go if curiosity picked the route?"],
  Capricorn: ["Which goal still matters when nobody’s keeping score?", "What responsibility could you share this week?", "What’s getting easier with practice?", "What would you like to have built a year from now?"],
  Aquarius: ["Where do you feel most free to be yourself?", "Which unwritten rule would you change?", "Who makes you feel part of something bigger?", "What’s an idea you once dismissed as too unusual?"],
  Pisces: ["What feeling would be easier to draw than describe?", "When did you last lose track of time in a good way?", "What would a softer ending to today look like?", "What song captures how you feel right now?"],
};

export function journalPrompt(sky: Pick<LiveSky, "date" | "moonSign"> | null): string {
  if (!sky) return "What stayed with you today?";
  const { date, moonSign } = sky;
  const choices = prompts[moonSign] ?? ["What surprised you today?", "What would you like to remember about today?"];
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  return choices[day % choices.length];
}
