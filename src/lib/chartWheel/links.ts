/**
 * What it means when two planets in your own chart are linked, for someone who
 * has never opened a birth chart. Each pair has a line for when the two help
 * each other and one for when they want different things. No line predicts an
 * event, and none is about illness, pregnancy or a breakup. The same pairs, said
 * about another person, are in lib/astro/person/chartLinks.
 */
import { isEasyChartLink } from "@/lib/astro/person/chartLinks";
import { HOUSE_SHORT } from "@/lib/emptyHouses";
import { PLANET_IS, SIGN_WAY, getsAlong } from "./words";

/** Keys are in alphabetical order: "Moon|Sun". */
export const YOUR_LINKS: Record<string, [easy: string, hard: string]> = {
  "Moon|Sun": [
    "What you want and what you need usually agree, so you seem comfortable being yourself. Your first instinct about a choice tends to hold up.",
    "You can want one thing and need another, which makes some choices tiring. It helps to ask what would calm you down before you ask what would impress anyone.",
  ],
  "Mercury|Sun": [
    "You say what you mean, and you sound like the same person wherever you are. Talking or writing is often how you find out what you think.",
    "Your thoughts can run ahead of what you actually want to say, so you may talk past the point when you're nervous. A short pause usually fixes it.",
  ],
  "Sun|Venus": [
    "You're easy to like, and you enjoy making things nice for people. Being kind feels like being yourself.",
    "You may agree too quickly to keep someone happy, then wish you hadn't. Your own taste and your own answer count as much as theirs.",
  ],
  "Mars|Sun": [
    "You have plenty of drive, and it goes toward things you really want. Once you've decided, you start.",
    "You want results right away, so waiting can make you short with people. Moving your body or starting one small part of the job takes the edge off.",
  ],
  "Jupiter|Sun": [
    "You expect things to work out, and that helps them along. People often feel more hopeful after talking to you.",
    "You can promise more than there are hours in the day, because you mean it when you say it. Picking the one plan you care about most makes the rest easier to turn down.",
  ],
  "Saturn|Sun": [
    "You're steady, and people trust you with long jobs. What you build slowly tends to last.",
    "You may feel you have to earn your place, even when nobody is asking you to. You usually do better with goals you chose than with ones you feel you owe.",
  ],
  "Sun|Uranus": [
    "You're original, and you're comfortable with it. New ways of doing things wake you up.",
    "You don't like being told what to do, and you may change a good plan to prove it. It helps to check whether you want the change or only want the choice.",
  ],
  "Neptune|Sun": [
    "You have a big imagination and a soft heart, and both are part of who you are. Music, art or helping someone can bring you back to yourself.",
    "You can lose track of what you want and pick up other people's plans instead. Writing down your own answer first keeps it from slipping away.",
  ],
  "Pluto|Sun": [
    "You have a quiet strength, and you can start over when you need to. People often turn to you when something is serious.",
    "You can hold on tightly to being in charge, mostly when you don't feel safe. Letting someone else run one small thing is good practice.",
  ],
  "Mercury|Moon": [
    "You can put a feeling into words, which helps you and the people close to you. Talking or writing things out settles you.",
    "Your head and your heart can give you two answers, and it may come out as worry. Name the feeling first and work on the problem second.",
  ],
  "Moon|Venus": [
    "You're affectionate, and you make people feel welcome. Good food, soft things and people you love really do refill you.",
    "You may want more affection than you ask for, or say yes to keep the peace. Asking directly gets you closer to what you need.",
  ],
  "Mars|Moon": [
    "You act on what you feel, and you stand up for the people you love. Doing something helps you more than sitting with it.",
    "When you're hurt, tired or hungry, it can come out as temper. If you notice you're snapping at someone, check what you're upset about underneath.",
  ],
  "Jupiter|Moon": [
    "You're generous with your feelings, your food and your time. Being around you is comforting, and new places lift your mood.",
    "Your moods can be big, the happy ones and the low ones. Rest usually does more for you than another plan.",
  ],
  "Moon|Saturn": [
    "You stay calm when other people panic. You take your time with feelings, and once you care about someone, you keep caring.",
    "You may keep your feelings to yourself and seem distant when you're only tired. You're allowed to need things, and saying so gets easier with practice.",
  ],
  "Moon|Uranus": [
    "You're open to all kinds of people and feelings, and change at home doesn't rattle you much. Having some independence keeps you close.",
    "You can need space suddenly, even on a good day. Telling people it's coming saves them from guessing.",
  ],
  "Moon|Neptune": [
    "You sense how other people feel, often before they say it. Quiet, music and water tend to restore you.",
    "You take in other people's moods, and it can be hard to tell which feelings are yours. Time alone helps you sort them out.",
  ],
  "Moon|Pluto": [
    "You feel things deeply, and a hard talk doesn't scare you. People tell you things they haven't told anyone else.",
    "You can hold on to a hurt for a long time and not mention it. Telling one person you trust takes a lot of its weight away.",
  ],
  "Mercury|Venus": [
    "You have a nice way with words, and you can say a hard thing kindly. You probably enjoy good conversation as much as a night out.",
    "You may say \"it's fine\" when it isn't. A kind answer and a true answer can be the same sentence.",
  ],
  "Mars|Mercury": [
    "You think fast and get to the point. You're good at deciding, and at saying what everyone else is circling.",
    "You can sound sharper than you mean to, mostly when you're in a hurry. Reading a message twice before you send it goes a long way.",
  ],
  "Jupiter|Mercury": [
    "You love ideas, and you explain them well. Learning something new cheers you up.",
    "You see the big picture and can skip the details. Check the date, the price and the address before you say yes.",
  ],
  "Mercury|Saturn": [
    "You think things through, and you remember them. People believe you because you don't say much that you haven't checked.",
    "You may expect to be criticized and say less because of it. What you've thought about carefully is worth saying out loud.",
  ],
  "Mercury|Uranus": [
    "You come up with ideas nobody else would. Your best ones often arrive when you've stopped trying.",
    "Your mind jumps between subjects, and people can lose the thread. Finishing one thought out loud brings them along with you.",
  ],
  "Mercury|Neptune": [
    "You tell a good story, and you read between the lines. Pictures, music and writing suit how you think.",
    "You can be vague without noticing, or remember a talk differently from the other person. Putting a plan in writing helps.",
  ],
  "Mercury|Pluto": [
    "You get to the bottom of things. You notice what people leave out, and you ask the question that matters.",
    "One thought can take over and go around and around. Writing it down, or giving it a time limit, helps you put it away.",
  ],
  "Mars|Venus": [
    "You go after what you like, and you have fun doing it. You can be warm and direct at the same time, which people find attractive.",
    "You can want closeness and your own space in the same week. Telling someone which one you need today clears up a lot.",
  ],
  "Jupiter|Venus": [
    "You're generous and good company, and you know how to enjoy yourself. Friends often bring good things your way.",
    "You can overspend, or give more than you have. Deciding the limit before you go out keeps it fun.",
  ],
  "Saturn|Venus": [
    "You're loyal, and you show love by staying. What you choose carefully, you keep for years.",
    "You may doubt that you're easy to love, and work hard to deserve it. The people who are good for you don't make you earn it.",
  ],
  "Uranus|Venus": [
    "You like unusual people, and you give them room to be themselves. Your taste is your own.",
    "You can lose interest once something gets predictable. A little change inside a good thing often works better than starting a new one.",
  ],
  "Neptune|Venus": [
    "You see the beauty in things, and you're kind to people. Art, music and romance matter to you more than you may admit.",
    "You can see the best in someone and miss a warning sign. Give a new person, or a big purchase, some time before you decide.",
  ],
  "Pluto|Venus": [
    "You love deeply, and you don't forget a kindness. A few close people mean more to you than a big crowd.",
    "You can feel jealous and hate admitting it. Saying it early, while it's still small, keeps it small.",
  ],
  "Jupiter|Mars": [
    "You take chances, and you often land well. Your energy grows when the goal is big.",
    "You can jump in before you look, or take on too much at once. Sleeping on it costs you nothing.",
  ],
  "Mars|Saturn": [
    "You work hard, and you know how to pace yourself. Long projects suit you better than quick wins.",
    "You can feel like you're driving with the brakes on, and that's frustrating. Smaller steps with a clear end get you moving again.",
  ],
  "Mars|Uranus": [
    "You're quick when something goes wrong, and you like a surprise. You'll try a new way before most people would.",
    "You can act suddenly when you're bored or feel cornered. Ten minutes away from it usually shows you a better move.",
  ],
  "Mars|Neptune": [
    "You work hardest for something you believe in. Creative or helpful work keeps your energy up.",
    "You can lose steam when the goal isn't clear. Naming the very next step works better for you than pushing harder.",
  ],
  "Mars|Pluto": [
    "You have staying power, and you rarely give up on what matters to you. Pressure tends to focus you.",
    "A disagreement can turn into something you have to win. Ask yourself whether you want to be right or want it settled.",
  ],
  "Jupiter|Saturn": [
    "You dream big, and you also plan well. You tend to know when to go and when to wait.",
    "You can swing between \"why not\" and \"better not\". Trying a small version of the idea answers most of it.",
  ],
  "Jupiter|Uranus": [
    "You spot a chance and take it. New places, new people and new ideas tend to be good for you.",
    "You can drop one thing for the next exciting one. Finishing something first gives you more freedom afterward.",
  ],
  "Jupiter|Neptune": [
    "You believe in people, and you like a cause. Faith, art or travel can move you in a real way.",
    "You can believe something that's too good to be true. Ask one practical question before you commit.",
  ],
  "Jupiter|Pluto": [
    "You aim high, and you have the will to get there. You're good at making something bigger than you found it.",
    "You can push too hard for a win. Knowing what would be enough helps you stop at the right time.",
  ],
  "Saturn|Uranus": [
    "You can improve something without breaking it. You respect the old way and still see a better one.",
    "You want freedom and security at once, and that takes some juggling. Changing one thing at a time lets you have both.",
  ],
  "Neptune|Saturn": [
    "You can turn a dream into steps. Your ideas become real because you keep showing up for them.",
    "You may worry that something you hope for isn't realistic. A small first step tells you more than thinking about it does.",
  ],
  "Pluto|Saturn": [
    "You can start over and build something stronger. You're patient with hard work that other people avoid.",
    "You carry a lot without mentioning it. Letting someone help with one part doesn't make you any less capable.",
  ],
};

/** Uranus, Neptune and Pluto move so slowly that a link between two of them belongs to everyone your age. */
export const LINK_BY_AGE = "Most people close to your age have this link too, so it says more about your generation than about you.";

export interface LinkIn { p1Name: string; p2Name: string; aspect: string; orbit?: number }
export type LinkKind = "easy" | "beside" | "pulls";
export interface PlanetLink { other: string; kind: LinkKind; text: string }

export const LINK_GROUPS: { kind: LinkKind; title: string; about: string }[] = [
  { kind: "easy", title: "What comes easily", about: "These parts of you help each other without much effort." },
  { kind: "beside", title: "What acts as one", about: "These sit side by side in your chart, so you tend to feel them at the same time." },
  { kind: "pulls", title: "What takes some work", about: "These parts of you want different things. You do best when each gets its turn." },
];

/** Every planet that `name` is linked to and what that means for you, the closest link first. */
export function linksFor(name: string, aspects: LinkIn[]): PlanetLink[] {
  const seen = new Set<string>();
  return [...aspects].sort((a, b) => (a.orbit ?? 99) - (b.orbit ?? 99)).flatMap((a) => {
    const other = a.p1Name === name ? a.p2Name : a.p2Name === name ? a.p1Name : null;
    const how = getsAlong(a.aspect);
    if (!other || !how || seen.has(other) || !PLANET_IS[name] || !PLANET_IS[other]) return [];
    seen.add(other);
    const pair = YOUR_LINKS[[name, other].sort().join("|")];
    const easy = isEasyChartLink({ ...a, aspect: a.aspect.toLowerCase() });
    return [{ other, kind: how.easy === null ? "beside" as const : how.easy ? "easy" as const : "pulls" as const, text: pair ? pair[easy ? 0 : 1] : LINK_BY_AGE }];
  });
}

/** "the Moon", "Mars". */
export const withThe = (name: string) => (name === "Sun" || name === "Moon" ? `the ${name}` : name);

interface Placed { sign: string; signName: string; /** Null when the house isn't known. */ house: number | null; /** It could be in either of two signs. */ unsure?: boolean }
const inSign = (p: Placed) => (!p.unsure && SIGN_WAY[p.sign] ? `Yours is in ${p.signName}, so it comes out ${SIGN_WAY[p.sign]}.` : "");

/** Why this planet helps you most: Jupiter if you were born by day, Venus if you were born at night. */
export function helpsYouMost(planet: string, day: boolean, p: Placed): string {
  return [
    PLANET_IS[planet],
    `It does its best work in the chart of someone born ${day ? "during the day" : "at night"}, and that's you.`,
    inSign(p),
    p.house ? `Look for its help with ${HOUSE_SHORT[p.house]}.` : "",
  ].filter(Boolean).join(" ");
}

/** Why this planet asks the most: Mars if you were born by day, Saturn if you were born at night. */
export function asksTheMost(planet: string, day: boolean, p: Placed): string {
  return [
    PLANET_IS[planet],
    planet === "Mars"
      ? `It suits people born at night better, and you were born ${day ? "during the day" : "at night"}, so it takes more practice to use well.`
      : `It suits people born during the day better, and you were born ${day ? "during the day" : "at night"}, so it can feel heavier than it needs to.`,
    inSign(p),
    p.house ? `You may notice it most in ${HOUSE_SHORT[p.house]}.` : "",
    "It gets easier with practice, and it's often where you end up strongest.",
  ].filter(Boolean).join(" ");
}

