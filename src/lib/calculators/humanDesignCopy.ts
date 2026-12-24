/**
 * The words on the free human design calculator (/humandesign).
 *
 * Written for someone who has never heard of human design. Whole sentences,
 * no unexplained terms, and every result says what it means for the reader.
 * The shares match the signed-in page's (TYPE_SHARE_PERCENT).
 */
import type { AuthorityId, HdType } from "@/lib/humanDesign/data";

export interface TypeCopy {
  /** How many people share it, in words. */
  share: string;
  line: string;
  means: string;
  doTitle: string;
  doText: string;
  offWord: string;
  offText: string;
  tryIt: string;
}

export const HD_TYPES: HdType[] = ["Generator", "Manifesting Generator", "Projector", "Manifestor", "Reflector"];

export const TYPE_COPY: Record<HdType, TypeCopy> = {
  Generator: {
    share: "Generators and Manifesting Generators together are about 70% of people.",
    line: "You have steady energy that refills when you care about what you’re doing.",
    means: "Work, people and plans you love can keep you going for hours, and you end those days tired and content. When you say yes because you feel you should, the energy fades fast and the day drags.",
    doTitle: "Wait for something to respond to",
    doText: "Your best choices start with something in front of you, like a question, an invitation or an idea someone shares. Notice whether your body leans toward it before you answer.",
    offWord: "Frustration",
    offText: "Frustration is your sign that you agreed to something you never wanted.",
    tryIt: "Ask a friend to put your plans to you as yes-or-no questions, and notice which answers come out quickly.",
  },
  "Manifesting Generator": {
    share: "Generators and Manifesting Generators together are about 70% of people.",
    line: "You have steady energy, and you move faster than most of the people around you.",
    means: "You can care about several things at once and find the short way through each of them. You may skip a step and have to go back for it, and that is a normal part of how you work.",
    doTitle: "Wait for something to respond to",
    doText: "Let your first move be an answer to something in front of you, like a question or an offer, and check for a clear yes from your body before you jump in. It also helps to tell the people it affects, so they can keep up with you.",
    offWord: "Frustration",
    offText: "Frustration is your sign that you jumped in too soon or said yes without meaning it.",
    tryIt: "Pick one thing you’ve kept doing out of habit, ask yourself if you’d say yes to it today, and drop it if the answer is no.",
  },
  Projector: {
    share: "About one in five people are Projectors.",
    line: "You see how people and systems work, and you’re here to guide them.",
    means: "You notice who is worn out, what is being wasted and what would make the whole thing run better. Your energy comes in shorter stretches, so you do better with focused hours and real rest than with a full day of pushing.",
    doTitle: "Wait to be invited",
    doText: "Your advice is heard when someone has asked for it. For the big things, like a job, a relationship or a move, look for a clear invitation from someone who already sees what you’re good at.",
    offWord: "Bitterness",
    offText: "Bitterness is your sign that you’ve been giving effort or advice to people who didn’t ask for it.",
    tryIt: "The next time you see the answer to someone’s problem, ask “Do you want my take on this?” and wait for the yes.",
  },
  Manifestor: {
    share: "About 9% of people are Manifestors.",
    line: "You’re built to start things that other people then join.",
    means: "Ideas arrive with a strong push to act, and you don’t need anyone’s go-ahead to begin. Your energy comes in bursts, so you’ll start hard and then need time to yourself before the next one.",
    doTitle: "Tell people before you act",
    doText: "A short heads-up to whoever your plan will touch keeps them from being caught off guard, and it means far fewer people try to stop you.",
    offWord: "Anger",
    offText: "Anger is your sign that someone is controlling you or that you’ve been waiting for permission.",
    tryIt: "Choose one thing you want to start this week, and tell the one person it affects most before you begin.",
  },
  Reflector: {
    share: "About 1% of people are Reflectors, which makes this the rarest type.",
    line: "You pick up the mood and health of the people and places around you.",
    means: "You feel different depending on who you’re with, and you can tell how a group is really doing before anyone says it. The right home, workplace and friends matter more for you than for any other type.",
    doTitle: "Give big decisions about a month",
    doText: "You see a choice differently from one day to the next. Living with it for a full cycle of the Moon, about 28 days, shows you which answer keeps coming back.",
    offWord: "Disappointment",
    offText: "Disappointment is your sign that a place or a group isn’t good for you.",
    tryIt: "For one week, write down where you were and how you felt there, then look for the places that show up on your good days.",
  },
};

export const AUTHORITY_COPY: Record<AuthorityId, { name: string; title: string; text: string }> = {
  emotional: { name: "Emotional authority", title: "Sleep on it", text: "Your feelings about a choice rise and fall over days. Wait until you’ve felt excited, doubtful and calm about it, and trust the answer that is still there at the end." },
  sacral: { name: "Sacral authority", title: "Trust your first gut answer", text: "Your body answers right away, often with a sound like “uh-huh” or “uh-uh.” That quick answer is the reliable one, and it works best when someone asks you a yes-or-no question." },
  splenic: { name: "Splenic authority", title: "Listen for the quiet first hunch", text: "You get a soft, instant sense that something is right or wrong for you. It speaks once and doesn’t repeat itself, so act on it when you notice it." },
  ego: { name: "Ego authority", title: "Ask what you truly want", text: "Your answer is in whether you want something enough to put your heart into it. Listen to what you say when you’re speaking freely, because your real wants come out in your own words." },
  selfProjected: { name: "Self-projected authority", title: "Talk it out and hear yourself", text: "The right direction shows up in your own voice. Talk the choice through with someone who will listen without advising, and notice which words sound like you." },
  mental: { name: "Mental authority", title: "Think out loud in the right place", text: "You reach clear answers by talking with a few people you trust, in a place where you feel at ease. You’re listening for your own view as you explain it, more than for their advice." },
  lunar: { name: "Lunar authority", title: "Wait out a full Moon cycle", text: "Your view of a choice shifts through the month. Talk it over with people you trust for about 28 days, and go with the answer that keeps returning." },
};

/** The six lines, written so any two can be read one after the other. */
export const LINE_COPY: Record<number, { name: string; self: string; seen: string }> = {
  1: { name: "Investigator", self: "You feel safe once you’ve done your research, so you dig until you understand how something works.", seen: "Other people notice how much you know and how carefully you check it." },
  2: { name: "Hermit", self: "You have natural talents that show up when you’re left alone, and you need that time by yourself.", seen: "Other people spot gifts in you that you take for granted, and they call you out to use them." },
  3: { name: "Martyr", self: "You learn by trying things and finding out what breaks, and each attempt teaches you something useful.", seen: "Other people see you try, change course and come back wiser, and they trust you because you’ve lived it." },
  4: { name: "Opportunist", self: "Your chances come through people you already know, so your friendships carry you a long way.", seen: "Other people see a warm, steady friend, and your influence travels through your circle." },
  5: { name: "Heretic", self: "You like practical answers, and you’re often the one who can fix what others have given up on.", seen: "Other people expect you to save the day, so it helps to be clear about what you can and can’t do." },
  6: { name: "Role Model", self: "You look at life from a step back, and you grow into your wisdom, especially after about age 30.", seen: "Other people watch how you live and take you as an example, more so as you get older." },
};

/** Without a birth time, one type is only “probably” yours when it fills more than half the day. */
export const leadingType = (types: { type: HdType; hours: number }[]): HdType | null => (types[0].hours > 12 ? types[0].type : null);

export const HD_QUESTIONS: { q: string; a: string }[] = [
  { q: "What is human design?", a: "Human design is a system that sorts people into five types, using the exact date, time and place they were born. Each type comes with a way of making decisions and using your energy. Some guides list four types, because the founding school counts Manifesting Generators as a kind of Generator. Ra Uru Hu introduced it in 1987, and it blends astrology with the I Ching, the Kabbalah and the chakras." },
  { q: "Do I need my exact birth time?", a: "An exact time gives you a full answer, because parts of the chart change every few hours. If you don’t know it, this calculator checks every half hour of your birth day and tells you which types are most likely. Your birth certificate usually has the time." },
  { q: "What is the rarest human design type?", a: "Reflectors are the rarest, at about 1% of people. Manifestors are about 9%, Projectors are about 20%, and Generators and Manifesting Generators together are about 70%." },
  { q: "Is human design the same as astrology?", a: "The two use the same planet positions and answer different questions. Astrology reads the signs and houses your planets are in. Human design turns those positions into a body chart that describes your energy and how you decide." },
  { q: "Can my type change?", a: "Your type is set by the moment you were born, so it stays the same for life. If two websites give you different types, start by comparing the birth time, the city and the time zone each one used. Sites also differ on where they place one point, called the Moon’s node, and that changes the type for about 4% of people. Mapped places it the way the official human design calculator does." },
  { q: "Is human design scientific?", a: "Human design is a spiritual system, and it hasn’t been proven by science. Many people use it as a way to notice their own patterns, and that is a good way to use it here too." },
];
