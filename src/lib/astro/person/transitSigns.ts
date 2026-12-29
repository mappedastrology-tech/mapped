/**
 * "Ways it might show up", for the Transits tab in Connections, and how strong
 * a transit is.
 *
 * Each transit gets one everyday example from the visiting planet, one from the
 * planet it touches and one from the house it passes through. An example is
 * given once on a page, so a long list never repeats itself.
 *
 * The person can be a partner, a relative, a child or a friend, so no line is
 * about dating, and none predicts an event, an illness, a pregnancy, a breakup
 * or a loss. {n} is their first name.
 */
import { withName } from "./chartLinks";

type Signs = { easy: string[]; hard: string[] };

/** By the planet in the sky. */
const VISIT: Record<string, Signs> = {
  Sun: {
    easy: ["{n} may speak up sooner than usual.", "People may notice something {n} did well.", "Getting out of the house may do {n} good.", "{n} may have a clear idea of what the day is for."],
    hard: ["{n} may want a thank you and not ask for one.", "Two plans may compete for the same day.", "{n} may prefer to do something alone this time.", "A small remark may hurt {n}'s pride."],
  },
  Mercury: {
    easy: ["Messages may go back and forth quickly.", "A form or an errand may finally get done.", "{n} may ask good questions.", "A short trip or a phone call may go well."],
    hard: ["A message may be read in the wrong tone.", "{n} may forget where something was put.", "Plans may need to be said twice.", "{n} may explain something at great length."],
  },
  Venus: {
    easy: ["{n} may dress up or tidy up for no special reason.", "A compliment may stay with {n} all day.", "{n} may be happy to share.", "Good food or music may set the mood."],
    hard: ["{n} may say \"I don't mind\" and mean something else.", "Something pretty may be hard to resist.", "{n} may look for a little praise.", "{n} may put comfort ahead of a chore."],
  },
  Mars: {
    easy: ["{n} may start a job that has been waiting.", "A workout or a long walk may feel good.", "{n} may volunteer before anyone else does.", "{n} may be the first one ready to go."],
    hard: ["Slow traffic or a long line may bother {n}.", "{n} may interrupt more than usual.", "{n} may take on the hardest job in the house to let off steam.", "A small disagreement may get loud."],
  },
  Jupiter: {
    easy: ["An invitation may turn into something bigger.", "{n} may talk about a trip or a class.", "Someone may offer {n} good advice.", "{n} may be quicker to laugh things off."],
    hard: ["The calendar may fill up faster than {n} expects.", "{n} may promise a favor and run out of time.", "A simple plan may grow into a large one.", "{n} may skip over the small print."],
  },
  Saturn: {
    easy: ["{n} may keep to a routine and like it.", "An older person's advice may be useful to {n}.", "Something {n} has worked on for a long time may take shape.", "{n} may say no to one thing in order to finish another."],
    hard: ["Things may take longer than {n} was told.", "{n} may be harder on {n:self} than anyone else is.", "{n} may turn down fun to get something done.", "Rules or paperwork may use up {n}'s patience."],
  },
  Uranus: {
    easy: ["{n} may rearrange a room, a schedule or a look.", "A new friend may be quite different from the old ones.", "A last-minute plan may turn out well.", "{n} may fix an old problem with a new tool."],
    hard: ["{n} may change plans at short notice.", "Being told what to do may bother {n} more than usual.", "{n} may drop a project halfway through for a newer one.", "{n} may keep odd hours for a while."],
  },
  Neptune: {
    easy: ["A song, a film or a dream may stay with {n}.", "{n} may want time near water or somewhere quiet.", "{n} may guess how someone feels without being told.", "{n} may give time to a cause or to someone who needs it."],
    hard: ["{n} may leave a question half answered.", "Dates and times may slip {n}'s mind.", "{n} may say yes and feel unsure afterward.", "{n} may drift off in the middle of a conversation."],
  },
  Pluto: {
    easy: ["{n} may clear out a closet, a phone or an old habit.", "{n} may ask questions that get to the heart of things.", "{n} may stick with something long after others stop.", "{n} may trust one person with something private."],
    hard: ["{n} may hold on tightly to one opinion.", "{n} may keep something private and hint that it's there.", "{n} may want to know every detail before agreeing.", "{n} may return to an old subject that seemed finished."],
  },
};

/** By the planet in their chart. */
const TOUCHED: Record<string, Signs> = {
  Sun: {
    easy: ["{n} may stand a little taller.", "{n} may know what {n} wants and say so.", "{n} may enjoy being asked to lead.", "{n} may feel more like {n:self}."],
    hard: ["{n} may wonder if anyone sees the effort.", "{n} may resist being told what to do.", "{n} may question a role that used to fit.", "{n} may want a day with nobody else's plans in it."],
  },
  Moon: {
    easy: ["{n} may cook, tidy or call home.", "{n} may sleep well and wake up in a good mood.", "{n} may want people around the table.", "{n} may tell you how {n} feels without being asked."],
    hard: ["{n} may go quiet and say nothing is wrong.", "{n} may want to stay in when plans say go out.", "An old memory may come up at an odd moment.", "{n} may need more rest than the week allows."],
  },
  Mercury: {
    easy: ["{n} may pick up a book, a puzzle or a new subject.", "{n} may explain something hard in a simple way.", "{n} may finally answer the messages that piled up.", "{n} may be funnier than usual."],
    hard: ["{n} may lose the thread of a long talk.", "{n} may go over the same decision many times.", "{n} may correct small mistakes out loud.", "{n} may read bad news into a short reply."],
  },
  Venus: {
    easy: ["{n} may send a kind message out of nowhere.", "{n} may enjoy making something look nice.", "{n} may be more affectionate than usual.", "{n} may want to see friends."],
    hard: ["{n} may wonder who would show up for {n}.", "{n} may compare gifts, favors or attention.", "{n} may not like anything in the closet or on the menu.", "{n} may agree out loud and disagree in private."],
  },
  Mars: {
    easy: ["{n} may move faster and get more done.", "{n} may say what {n} wants without a long lead-in.", "{n} may enjoy some friendly competition.", "{n} may tackle a repair or a heavy job."],
    hard: ["{n} may slam a door or a drawer and be fine an hour later.", "{n} may have plenty of energy and nowhere to put it.", "{n} may turn a game into a contest.", "{n} may give up on something and start again the next day."],
  },
  Jupiter: {
    easy: ["{n} may look on the bright side.", "{n} may plan something months ahead.", "{n} may be generous with time or advice.", "{n} may see the bigger picture in a small setback."],
    hard: ["{n} may expect more than one weekend can hold.", "{n} may exaggerate a little.", "{n} may argue over what's right and fair.", "{n} may feel restless with an ordinary week."],
  },
  Saturn: {
    easy: ["{n} may be the one who remembers the details.", "{n} may finish a long job and be proud of it.", "{n} may set a limit and keep to it.", "{n} may take on a duty without complaint."],
    hard: ["{n} may count what's left to do and skip what's done.", "{n} may feel responsible for something that isn't {n}'s job.", "{n} may find it hard to ask for help.", "{n} may be strict about time or money."],
  },
  Uranus: {
    easy: ["{n} may try something that surprises people.", "{n} may enjoy being the odd one out.", "{n} may find a faster way to do an old job.", "{n} may make an unusual choice and be happy with it."],
    hard: ["{n} may say no just because it was expected to be yes.", "{n} may want to leave early.", "{n} may break a rule that seems pointless.", "{n} may find a normal week dull."],
  },
  Neptune: {
    easy: ["{n} may get lost in a hobby.", "{n} may be moved by something small.", "{n} may forgive a mistake quickly.", "{n} may talk about faith, art or meaning."],
    hard: ["{n} may avoid a decision and hope it settles itself.", "{n} may believe a story too quickly.", "{n} may lose track of time.", "{n} may feel let down by someone {n} looked up to."],
  },
  Pluto: {
    easy: ["{n} may face something {n} used to avoid.", "{n} may be calm when others panic.", "{n} may let an old grudge go.", "{n} may see through an excuse."],
    hard: ["{n} may test whether someone can be trusted.", "{n} may find it hard to share control.", "{n} may watch and wait before saying anything.", "{n} may care a great deal about something that looks small."],
  },
};

/** By the house of their chart the planet is passing through. */
const AROUND: Record<number, Signs> = {
  1: { easy: ["{n} may try a new look or a new start.", "People may see a different side of {n}."], hard: ["{n} may feel looked at more than {n} likes.", "{n} may be unsure how {n} comes across."] },
  2: { easy: ["{n} may sort out a budget or save for something.", "{n} may take good care of something {n} owns."], hard: ["{n} may worry over what something costs.", "{n} may not want to lend something."] },
  3: { easy: ["{n} may be in touch with a sibling, a cousin or a neighbor.", "{n} may make several short trips in one day."], hard: ["A group chat may wear {n} out.", "Errands may eat up {n}'s day."] },
  4: { easy: ["{n} may fix up a room at home.", "{n} may enjoy a family story or an old photo."], hard: ["Home may feel crowded or untidy to {n}.", "A family matter may be on {n}'s mind."] },
  5: { easy: ["{n} may go back to a hobby.", "{n} may play, draw, sing or make something."], hard: ["{n} may feel there's no time for fun.", "{n} may take a game or a hobby too seriously."] },
  6: { easy: ["{n} may settle into a better daily routine.", "{n} may enjoy looking after a pet or a garden."], hard: ["Small chores may pile up around {n}.", "Work or school may ask a lot of {n} from day to day."] },
  7: { easy: ["{n} may do better with company than alone.", "{n} may work something out with one other person."], hard: ["{n} may feel that a deal isn't quite even.", "{n} may want someone else to decide."] },
  8: { easy: ["{n} may have an honest talk about something private.", "{n} may settle a shared bill or a shared plan."], hard: ["{n} may be guarded about money or secrets.", "{n} may find it hard to owe a favor."] },
  9: { easy: ["{n} may look up flights, classes or a new subject.", "{n} may enjoy a talk about beliefs."], hard: ["{n} may wish to be somewhere else.", "{n} may argue about politics, faith or facts."] },
  10: { easy: ["{n}'s work may be noticed by someone who matters.", "{n} may talk about a goal in public."], hard: ["{n} may bring work or school worries home.", "{n} may feel judged by results."] },
  11: { easy: ["{n} may hear from a friend or join a group.", "{n} may make a wish list for the years ahead."], hard: ["{n} may feel left out of a plan.", "{n} may outgrow a group."] },
  12: { easy: ["{n} may enjoy a quiet hour with the door closed.", "{n} may write, pray or simply think."], hard: ["{n} may keep a worry to {n:self}.", "{n} may disappear for a while to rest."] },
};

export interface Shown { transitPlanet: string; natalPlanet: string; transitHouse?: number }
/** Up to three examples. `said` holds the lines already on the page, and is added to. */
export function waysItShows(t: Shown, easy: boolean, name: string, said: Set<string>): string[] {
  const side = easy ? "easy" : "hard";
  return [VISIT[t.transitPlanet], TOUCHED[t.natalPlanet], t.transitHouse ? AROUND[t.transitHouse] : undefined].flatMap((s) => {
    const line = s?.[side].find((x) => !said.has(x));
    if (!line) return [];
    said.add(line);
    return [withName(line, name)];
  });
}

/** The strength score in a word. The score itself comes from lib/transitIntensity. */
export function strengthWord(score: number): string {
  return score >= 75 ? "At its peak" : score >= 55 ? "Very strong" : score >= 38 ? "Strong" : score >= 20 ? "Moderate" : score >= 10 ? "Subtle" : "Faint";
}
/** For the tests, which read every line. */
export const ALL_TRANSIT_SIGNS = { VISIT, TOUCHED, AROUND };
