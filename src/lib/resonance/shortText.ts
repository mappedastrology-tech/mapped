/**
 * The archetype page's own wording: short, whole sentences for someone who has
 * never seen an archetype before. Like content.ts, every one of the 96 is put
 * together from its theme (12) and its style (8), so each part has a sentence
 * from both. The longer passages in content.ts are what Dolly and the saved
 * results use; nothing here changes which archetype someone gets.
 */

import { ARCHETYPE_BY_ID, type DomainId, type ModeId } from "./archetypes";
import { FACET_ORDER, TRAIT_ORDER, type FacetId, type TraitId, type TraitVec } from "./traits";

/** A heading, and the sentence under it. */
type Part = [title: string, text: string];
interface Theme { line: string; means: string; trips: Part; learning: Part; love: Part; work: Part }
interface Style { line: string; means: string; trips: string; learning: string; love: string; work: string }

const THEME: Record<DomainId, Theme> = {
  flame: {
    line: "You have a strong will",
    means: "You bring energy with you, and things that were stuck start moving once you arrive.",
    trips: ["You push too hard", "You can take intensity for progress, and wear out people who can't keep up with you."],
    learning: ["Let yourself rest", "Not everything is yours to start, and what you do start needs looking after."],
    love: ["You love hard and fast", "The practice is staying once things calm down."],
    work: ["You are best at the start", "Launches, turnarounds and first pushes suit you, and long upkeep wears on you."],
  },
  tide: {
    line: "You feel what others feel",
    means: "You notice the mood of a room before anyone says a word, and you can go along with change instead of fighting it.",
    trips: ["You take on everyone's feelings", "Other people's moods become yours, and it gets hard to tell which feelings are your own."],
    learning: ["Know where you end", "You learn which feelings are yours and which belong to someone else, so your kindness doesn't wear you out."],
    love: ["You love all the way in", "You get close quickly, and the practice is keeping a self of your own."],
    work: ["You read people well", "You do your best work with people and their feelings, and cold, rigid places drain you."],
  },
  stone: {
    line: "You are steady",
    means: "People lean on you, because what you build holds up and what you promise gets done.",
    trips: ["You won't budge", "You can take stubbornness for strength, and carry weight that was never yours to carry alone."],
    learning: ["Learn to bend", "Giving way is sometimes the stronger choice, and it keeps you from breaking."],
    love: ["You love for the long haul", "You are steady, and the practice is not letting routine stand in for closeness."],
    work: ["You see things through", "You do your best work where being reliable matters, and constant changes wear you out."],
  },
  wind: {
    line: "You live in ideas",
    means: "You see how things connect, and you can explain what other people only sense.",
    trips: ["You stay in your head", "You can talk about a thing instead of doing it, and feel finished once you understand it."],
    learning: ["Pick one idea", "You learn to stay with one idea until it is real, instead of trading it for the next one."],
    love: ["You fall for a mind", "Good conversation is how you get close, and the practice is letting touch and feeling in too."],
    work: ["You are paid to think", "Writing, planning, analyzing and teaching suit you, and repetitive work dulls you."],
  },
  root: {
    line: "You go below the surface",
    means: "You aren't afraid of hard truths, in yourself or in anyone else, so you can go where other people won't.",
    trips: ["You go quiet and brood", "You can hide, and stay with dark thoughts longer than is good for you."],
    learning: ["Bring it into the light", "What you find is meant to be shared, so you learn to say it out loud."],
    love: ["You want to be fully known", "You want someone to see all of you, and the practice is trusting them with the parts you hide."],
    work: ["You can handle the truth", "You do your best work where honesty is the job, and places that fake cheerfulness wear on you."],
  },
  star: {
    line: "You look toward what could be",
    means: "You can picture a better future, and other people find their direction by it.",
    trips: ["You live in the future", "You can take the dream for the real thing, and get so far ahead that people lose you."],
    learning: ["Take one real step", "You learn to turn the dream into something you can do today."],
    love: ["You love an ideal", "The practice is loving the real, imperfect person in front of you."],
    work: ["You need it to mean something", "You do your best work showing people what is possible, and work with no purpose empties you."],
  },
  thread: {
    line: "You hold people together",
    means: "You remember who needs what, and you look after the bonds that keep a group together.",
    trips: ["You give too much", "You can tie yourself to people who drain you, and take being needed for being loved."],
    learning: ["Let some ties go", "You can care about people without being tied to them, and some ties are ready to end."],
    love: ["You love by taking care", "The practice is letting someone take care of you."],
    work: ["You bring people together", "You do your best work looking after a team, and places where everyone is out for themselves hurt you."],
  },
  crown: {
    line: "You take charge",
    means: "You can carry a lot of responsibility, and you say no when a no is needed.",
    trips: ["You try to control it", "You can guard a line long after it matters, and find it hard to let anyone else be in charge."],
    learning: ["You don't have to win", "You learn to lead yourself first, and to lead other people by helping and sharing."],
    love: ["You protect the people you love", "The practice is letting yourself be held, and letting someone else lead."],
    work: ["You are good in charge", "You do your best work leading and deciding, and being micromanaged wears you down."],
  },
  forge: {
    line: "You make things well",
    means: "You turn rough material into something real, and your standards make everything around you better.",
    trips: ["You never call it done", "You can chase perfect, hide inside your work, and be harder on yourself than anyone else is."],
    learning: ["Finish it and share it", "Something finished and shared is worth more than something perfect that nobody sees."],
    love: ["You love by doing", "You make things and fix things for people, and the practice is saying it in words too."],
    work: ["You care about doing it right", "You do your best work with real materials and a high standard, and sloppy work frustrates you."],
  },
  path: {
    line: "You keep moving",
    means: "You move easily between groups and places that don't usually mix, and you help others cross over too.",
    trips: ["You leave too early", "You can go before things get hard, and take moving for growing."],
    learning: ["Stay for a while", "Some places are meant to be lived in, so you learn to arrive instead of passing through."],
    love: ["You love the adventure", "The practice is staying once the newness wears off."],
    work: ["You are good with change", "You do your best work in the middle of a change, and a role that never moves feels like a cage."],
  },
  bell: {
    line: "You put things into words",
    means: "You say what a whole group is feeling, and people listen when you speak.",
    trips: ["You talk more than you listen", "You can care more about being heard than about hearing, and take being loud for being right."],
    learning: ["Leave some silence", "Listening is half of talking, and you learn when to hold back."],
    love: ["You love out loud", "Talking is how you get close, and the practice is being quiet together too."],
    work: ["You need to be heard", "Speaking, writing and naming things suit you, and work that keeps you silent frustrates you."],
  },
  wheel: {
    line: "You move in cycles",
    means: "You know when it is time to start something, and when it is time to let it end.",
    trips: ["You wait for the perfect time", "You can go around in circles and call it progress, or hold on to something that is already over."],
    learning: ["Pick a day and begin", "Good timing helps you, but not everything has to wait for its season."],
    love: ["You love for the long run", "The practice is showing up on an ordinary day too."],
    work: ["You think in seasons", "You do your best work on slow, long changes, and strict deadlines wear you down."],
  },
};

const STYLE: Record<ModeId, Style> = {
  kindler: {
    line: "you never wait long to begin",
    means: "Things begin because you took the first step.",
    trips: "You also start more than you finish.",
    learning: "Stay after the first spark, for the slower part.",
    love: "You fall quickly, and boredom is hard on you.",
    work: "You shine when something is brand new.",
  },
  builder: {
    line: "you build things that last",
    means: "You don't stop at the start, and you put things together so that they hold.",
    trips: "You also keep to the plan after it should have changed.",
    learning: "Notice when it is good enough, and stop adding.",
    love: "You build trust slowly, and it holds.",
    work: "You shine at systems and results that last.",
  },
  warden: {
    line: "you protect what matters",
    means: "You keep the important things from getting lost.",
    trips: "You also hold on too tightly, even when a change is needed.",
    learning: "Some things last because you let them change.",
    love: "You are loyal, protective and hard to shake.",
    work: "You shine at keeping standards high and things running.",
  },
  breaker: {
    line: "you end what isn't working",
    means: "You end what needs to end, and that makes room for what comes next.",
    trips: "You also tear down things that were still working.",
    learning: "Build something in the space you clear.",
    love: "Being close to you changes people.",
    work: "You shine at shaking things up and cutting what isn't working.",
  },
  seer: {
    line: "you see what other people miss",
    means: "You see what is really going on while everyone else looks at the surface.",
    trips: "You also watch when it is time to act.",
    learning: "Turn what you see into something you do.",
    love: "You notice more than a partner may expect.",
    work: "You shine at working out what is really going on.",
  },
  mender: {
    line: "you fix what is broken",
    means: "You repair what other people gave up on.",
    trips: "You also look after everyone but yourself.",
    learning: "Let someone take care of you too.",
    love: "People feel safe enough to fall apart near you.",
    work: "You shine at repairing what is damaged.",
  },
  trickster: {
    line: "you make your own way",
    means: "When there is no clear way through, you make one out of what you have.",
    trips: "You also reach for a clever way out when an honest answer was needed.",
    learning: "Sometimes the straight road is the clever one.",
    love: "You keep a partner surprised and rarely bored.",
    work: "You shine at workarounds and problems with no manual.",
  },
  sovereign: {
    line: "you own how it turns out",
    means: "You take full responsibility, so other people can get on with their part.",
    trips: "You also keep hold when it is time to hand something over.",
    learning: "The strongest leaders hand some of the power away.",
    love: "You are devoted, and people can count on you.",
    work: "You shine at owning the whole thing.",
  },
};

export interface ShortText {
  /** One sentence for under the name. */
  line: string;
  means: string;
  life: { id: "trips" | "learning" | "love" | "work"; label: string; title: string; text: string }[];
}

/** The short wording for an archetype by its id (arch.wheel.trickster). */
export function shortText(id: string): ShortText | null {
  const a = ARCHETYPE_BY_ID[id];
  if (!a) return null;
  const t = THEME[a.domain], s = STYLE[a.mode];
  const part = (id: ShortText["life"][number]["id"], label: string) => ({ id, label, title: t[id][0], text: `${t[id][1]} ${s[id]}` });
  return {
    line: `${t.line}, and ${s.line}.`,
    means: `${t.means} ${s.means}`,
    life: [part("trips", "What trips you up"), part("learning", "What you are learning"), part("love", "In love"), part("work", "At work")],
  };
}

/**
 * What the archetype behind theirs adds. When the two share a theme or a
 * style, only the half that is new, so the page doesn't say one thing twice.
 */
export function behindText(id: string, primaryId: string): string | null {
  const a = ARCHETYPE_BY_ID[id], p = ARCHETYPE_BY_ID[primaryId];
  if (!a || !p) return null;
  const parts = [a.domain !== p.domain && THEME[a.domain].means, a.mode !== p.mode && STYLE[a.mode].means].filter(Boolean);
  return parts.length ? parts.join(" ") : null;
}

/** What each trait looks like in a person, said after "You". */
const TRAIT_DO: Record<TraitId, string> = {
  initiative: "move first and don't wait", endurance: "keep going until it is finished", intensity: "go all in or not at all", stillness: "stay calm and wait for the right moment",
  analysis: "think in patterns and look for proof", intuition: "know things in your body first", vision: "look ahead to what could be", memory: "remember where things come from",
  loyalty: "stand up for your people", autonomy: "rely on yourself", magnetism: "draw people in", care: "look after people and protect them",
  expression: "put things into words", craft: "care about making things well", display: "come alive when people are watching", concealment: "work quietly and keep things to yourself",
  order: "like things organized and measured", disruption: "shake things up", adaptability: "change and improvise easily", sovereignty: "set your own rules and hold your boundaries",
  shadow: "face the dark things most people avoid", transcendence: "reach for something bigger than yourself", embodiment: "live in your senses and your body", transformation: "change by letting go of the old",
};

/** The same traits as things two patterns can have in common. */
const TRAIT_SHARED: Record<TraitId, string> = {
  initiative: "moving first", endurance: "seeing things through", intensity: "going all in", stillness: "staying calm until the right moment",
  analysis: "looking for patterns and proof", intuition: "trusting a gut feeling", vision: "looking ahead", memory: "remembering the past",
  loyalty: "standing up for the group", autonomy: "relying on yourself", magnetism: "drawing people in", care: "looking after others",
  expression: "putting things into words", craft: "making things well", display: "being seen", concealment: "working quietly, out of sight",
  order: "keeping things in order", disruption: "shaking things up", adaptability: "changing with the moment", sovereignty: "holding a boundary",
  shadow: "facing what most people avoid", transcendence: "reaching for something bigger", embodiment: "living in the senses", transformation: "changing by letting go",
};

/** Their strongest traits, each as a whole sentence. */
export function strongestTraits(traits: TraitVec, count = 6): string[] {
  return [...TRAIT_ORDER].sort((a, b) => traits[b] - traits[a]).slice(0, count).map((t) => `You ${TRAIT_DO[t]}.`);
}

/** What someone and one of their matches have most in common, as a sentence. */
export function whyMatched(user: TraitVec, match: TraitVec): string {
  const mean = TRAIT_ORDER.reduce((s, t) => s + user[t], 0) / TRAIT_ORDER.length;
  const shared = TRAIT_ORDER
    .filter((t) => match[t] > 50)
    .map((t) => ({ t, both: user[t] > mean ? (match[t] - 50) * (user[t] - mean) : 0, match: match[t] }))
    .sort((a, b) => b.both - a.both || b.match - a.match)
    .slice(0, 2);
  return `It matched because your pattern and this one are both about ${shared.map((x) => TRAIT_SHARED[x.t]).join(", and ")}.`;
}

/** The six sides a pattern is scored on, and what each one is about. */
export const FACET_ABOUT: Record<FacetId, string> = {
  drive: "This is how you start things and keep them going.",
  mind: "This is how you think, sense and remember.",
  bond: "This is how close you get to people.",
  voice: "This is how you express yourself.",
  form: "This is how you handle order and change.",
  depth: "This is how far below the surface you go.",
};

/** The six sides, strongest first. */
export const sidesInOrder = (facets: Record<FacetId, number>): FacetId[] => [...FACET_ORDER].sort((a, b) => facets[b] - facets[a]);
