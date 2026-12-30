/**
 * The first tab of someone's page in Connections: one line on who they are,
 * then their Life Path and Human Design, written about them for a reader who
 * has met neither system. {n} is their first name.
 */
import { withName } from "./chartLinks";
import type { SignKey } from "./signs";

const SUN: Record<SignKey, string> = {
  Ari: "direct and quick to act", Tau: "steady and patient", Gem: "curious and talkative", Can: "caring and protective",
  Leo: "warm and proud", Vir: "careful and helpful", Lib: "friendly and fair", Sco: "private and intense",
  Sag: "open and adventurous", Cap: "serious and hardworking", Aqu: "independent and original", Pis: "gentle and imaginative",
};
const MOON: Record<SignKey, string> = {
  Ari: "feelings that come and go quickly", Tau: "a calm heart", Gem: "a need to talk things through", Can: "soft feelings underneath",
  Leo: "a wish to be appreciated", Vir: "a habit of worrying over details", Lib: "a wish for peace", Sco: "deep feelings kept private",
  Sag: "a hopeful streak", Cap: "feelings kept under control", Aqu: "a need for space to think", Pis: "a tender heart",
};

/** "June is steady and patient, with soft feelings underneath." */
export function inOneLine(name: string, sun?: string | null, moon?: string | null): string {
  const s = SUN[sun as SignKey], m = MOON[moon as SignKey];
  if (!s) return `Add a birth date to see who ${name} is.`;
  return m ? `${name} is ${s}, with ${m}.` : `${name} is ${s}.`;
}

/** Life Path: what they're here to learn, what they're good at, what can be hard. */
const NUMBER: Record<number, [learn: string, good: string, hard: string]> = {
  1: ["{n} is here to learn how to lead without doing it all alone.", "{n} starts things, decides quickly and isn't afraid to go first.", "Asking for help can be hard, so offer it before {n} has to ask."],
  2: ["{n} is here to learn how to care for others and still speak up.", "{n} senses what people need and helps them get along.", "{n} may give in to keep the peace, so ask what {n} really wants."],
  3: ["{n} is here to learn how to share what's inside.", "{n} is good with words, ideas and making people laugh.", "{n} can start more than one person can finish, so cheer on the finishing too."],
  4: ["{n} is here to learn how to build something that lasts.", "{n} is reliable, practical and good at making a plan work.", "Sudden changes are hard on {n}, so give notice when you can."],
  5: ["{n} is here to learn how to be free and still keep a promise.", "{n} adapts quickly and makes ordinary days more interesting.", "Too much routine makes {n} restless, so leave some room to roam."],
  6: ["{n} is here to learn how to take care of people without doing it all alone.", "{n} is warm, loyal and the one people call when they need help.", "{n} may take on other people's problems, so take something off the list."],
  7: ["{n} is here to learn how to trust people as much as facts.", "{n} thinks deeply and notices what others miss.", "{n} needs time alone, and it's rarely about you."],
  8: ["{n} is here to learn how to be powerful and kind at once.", "{n} sets big goals and knows how to reach them.", "Work can take over, so remind {n} to stop for dinner."],
  9: ["{n} is here to learn how to give and also let go.", "{n} is generous and cares about people far beyond the family.", "{n} can hold on to old hurts, so be patient when one comes up."],
  11: ["{n} is here to learn how to trust a strong intuition.", "{n} picks up on things before they're said, and often inspires people.", "Being this sensitive is tiring, so quiet evenings help."],
  22: ["{n} is here to learn how to turn a big dream into something real.", "{n} can see the whole plan and also the first step.", "The size of the goal can feel heavy, so help {n} break it into pieces."],
  33: ["{n} is here to learn how to care for many people and rest too.", "{n} teaches and comforts people without making a fuss about it.", "{n} may forget to be looked after, so do it without being asked."],
};
/** The Birthday number: one talent, on top of the Life Path. */
const BIRTHDAY: Record<number, string> = {
  1: "a talent for getting things started", 2: "a talent for bringing people together", 3: "a talent for telling stories and making things",
  4: "a talent for getting details right", 5: "a talent for handling change", 6: "a talent for making people feel at home",
  7: "a talent for working things out alone", 8: "a talent for running things", 9: "a talent for understanding all kinds of people",
  11: "a talent for sensing what others feel", 22: "a talent for making large plans work", 33: "a talent for teaching",
};
export function numberText(n: number, name: string) {
  const l = NUMBER[n];
  return l ? { learn: withName(l[0], name), good: withName(l[1], name), hard: withName(l[2], name) } : null;
}
export const birthdayText = (n: number, name: string) => (BIRTHDAY[n] ? `The day of the month ${name} was born adds ${BIRTHDAY[n]}.` : null);

const TYPE: Record<string, { works: string; good: string; goodText: string; hard: string; hardText: string }> = {
  Manifestor: { works: "works best by starting things and telling people first", good: "Peaceful", goodText: "When {n} is free to start things, life feels calm.", hard: "Angry", hardText: "Being controlled or interrupted can make {n} angry. Give {n} some room before you talk about it." },
  Generator: { works: "works best by responding to what comes along", good: "Satisfied", goodText: "When the day was spent on something {n} enjoys, {n} ends it tired in a good way.", hard: "Frustrated", hardText: "Frustration usually means {n} said yes to something that was never exciting. Ask which part {n} would drop." },
  "Manifesting Generator": { works: "works best by responding to something and then moving fast", good: "Satisfied", goodText: "{n} feels good after a busy day of several different things.", hard: "Frustrated", hardText: "Going slowly or doing only one thing can frustrate {n}. A change of task often helps." },
  Projector: { works: "works best by guiding people who ask for it", good: "Appreciated", goodText: "{n} does well when people see what {n} is good at and ask for it.", hard: "Bitter", hardText: "Giving help that nobody notices wears {n} out. Say thank you, and ask for {n}'s opinion." },
  Reflector: { works: "works best with time, and with good people around", good: "Surprised", goodText: "In the right place, {n} is delighted by small things.", hard: "Disappointed", hardText: "{n} picks up the mood of a place. If {n} seems low, a change of company or scenery can help." },
};
const DECIDE: Record<string, [string, string]> = {
  emotional: ["Sleep on it", "{n} needs time for feelings to settle before a big decision. Ask again tomorrow instead of pressing today."],
  sacral: ["Wait to feel a yes", "{n} knows quickly from a feeling in the gut. Yes-or-no questions work better than open ones."],
  splenic: ["Trust the first feeling", "{n} gets a quiet, quick sense of what's right. If {n} hesitates, let the first answer count."],
  ego: ["Ask if it's wanted", "{n} decides well by asking whether the wish is real. A promise made to please someone rarely lasts."],
  selfProjected: ["Talk it out", "{n} hears the answer while talking. Listen, and hold your advice until {n} asks."],
  mental: ["Talk to a few people", "{n} gets clear by talking with people {n} trusts. You can help most by asking questions."],
  lunar: ["Take about a month", "{n} sees a big decision differently from week to week. Give it time, and don't push for a quick answer."],
};
/** By profile line: how they learn, and what they do with it. */
const LEARN: Record<number, [short: string, text: string]> = {
  1: ["Read up on it first", "{n} likes to know the facts before trying something."],
  2: ["Practice in private", "{n} gets good at things alone, and may not notice how good."],
  3: ["Try it and see", "{n} learns by doing, and mistakes are part of how it works."],
  4: ["Learn from friends", "{n} picks things up from people {n} knows well."],
  5: ["Solve a real problem", "{n} learns fastest when somebody needs a practical answer."],
  6: ["Watch, then do", "{n} takes a long view and gets wiser about this with age."],
};
export function designText(d: { type: string; authority: string; profile: string }, name: string) {
  const t = TYPE[d.type], a = DECIDE[d.authority];
  const lines = d.profile.split("/").map((x) => LEARN[Number(x)]).filter(Boolean);
  if (!t || !a || !lines.length) return null;
  const say = (s: string) => withName(s, name);
  return {
    works: t.works,
    deciding: { short: a[0], text: say(a[1]) },
    learning: { short: lines[0][0], text: say(lines.map((l) => l[1]).join(" ")) },
    good: { short: t.good, text: say(t.goodText) },
    hard: { short: t.hard, text: say(t.hardText) },
  };
}
export const ALL_OVERVIEW_COPY = { SUN, MOON, NUMBER, BIRTHDAY, TYPE, DECIDE, LEARN };
