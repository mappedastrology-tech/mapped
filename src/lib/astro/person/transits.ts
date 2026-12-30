/**
 * Today's sky and someone else's chart, for the Transits tab in Connections.
 *
 * The reader is that person's partner, relative or friend, so a line says what
 * the person may be feeling and how to be good company. It never predicts an
 * event, an illness, a pregnancy, a breakup or a loss, and it never tells the
 * reader what the other person is thinking as a fact.
 *
 * T[transiting planet][planet in their chart] = easy title, easy line, harder
 * title, harder line. {n} is the person's first name.
 */
import { angleWords, isEasyChartLink, partOf, withName } from "./chartLinks";
import { SIGN_FULL } from "@/lib/knowledge";

type Line = [easyTitle: string, easy: string, hardTitle: string, hard: string];

const T: Record<string, Record<string, Line>> = {
  Sun: {
    Sun: ["A good day to ask for something", "{n} is likely to feel relaxed and open. It's a nice time to bring up plans.", "A tired day", "{n} may feel a little flat or out of step."],
    Moon: ["An easy day at home", "{n} may feel content and glad of company.", "A sensitive day", "{n}'s feelings may be close to the surface."],
    Mercury: ["A good day to talk", "{n} is likely to be clear and chatty.", "Crossed wires", "{n} may miss a detail or feel misheard."],
    Venus: ["A sweet day together", "{n} may be in an affectionate mood.", "In the mood for a treat", "{n} may want comfort more than a to-do list."],
    Mars: ["Ready to get moving", "{n} may have energy to spare.", "A short fuse", "{n} may be impatient with small delays."],
    Jupiter: ["A cheerful day", "{n} may be generous and up for fun.", "A bit too much of everything", "{n} may say yes to more than fits in a day."],
    Saturn: ["A productive day", "{n} may enjoy getting something finished.", "A heavy to-do list", "{n} may feel weighed down by duties."],
    Uranus: ["A day for something new", "{n} may like a change of plan.", "A restless day", "{n} may not want to be pinned down."],
    Neptune: ["A dreamy day", "{n} may enjoy music, art or doing very little.", "A foggy day", "{n} may be forgetful or tired."],
    Pluto: ["Quiet confidence", "{n} may feel sure about something.", "Hard to let go", "{n} may dig in over a small thing."],
  },
  Mercury: {
    Sun: ["{n} wants to talk", "{n} may have a lot to say and be easy to understand.", "Lots on {n}'s mind", "{n} may talk fast or lose track of the point."],
    Moon: ["Feelings into words", "{n} may find it easier to say how {n} feels.", "Head and heart disagree", "{n} may say one thing and feel another."],
    Mercury: ["Quick thinking", "{n} may be full of ideas and questions.", "Slow replies", "Messages may take {n} longer than usual."],
    Venus: ["Kind words", "{n} may enjoy a compliment or a long chat.", "Too polite to say", "{n} may hint that something is wrong when it would help to say it."],
    Mars: ["Straight to the point", "{n} may make decisions quickly.", "Sharp words", "{n} may sound more annoyed than {n} is."],
    Jupiter: ["Big ideas", "{n} may want to plan a trip or learn something.", "Promises pile up", "{n} may agree to too many things."],
    Saturn: ["A serious talk goes well", "{n} may be ready to work through practical details.", "Worried about details", "{n} may see only what could go wrong."],
    Uranus: ["A clever idea", "{n} may come up with something nobody expected.", "Jumping around", "{n} may change the subject a lot."],
    Neptune: ["Good with stories", "{n} may enjoy a film, a song or a daydream.", "Mixed-up plans", "{n} may get a time or a place wrong."],
    Pluto: ["Getting to the bottom of it", "{n} may want an honest talk.", "Stuck on one thought", "{n} may keep going back to the same subject."],
  },
  Venus: {
    Sun: ["{n} is good company", "{n} may feel warm and easy to be with.", "Wanting to be liked", "{n} may give in too easily to keep the peace."],
    Moon: ["Soft and affectionate", "{n} may enjoy being looked after.", "Needing a little extra", "{n} may want more attention than {n} asks for."],
    Mercury: ["Sweet messages", "A note or a call from you is likely to land well.", "Skipping the hard part", "{n} may avoid an awkward subject."],
    Venus: ["Everything feels nicer", "{n} may enjoy beauty, food and friends.", "Different tastes", "{n} may not be in the mood for what usually works."],
    Mars: ["Playful energy", "{n} may enjoy a date, a game or a dance.", "Mixed signals", "{n} may want closeness and space on the same day."],
    Jupiter: ["In a generous mood", "{n} may want to treat people.", "Easy to overspend", "{n} may buy more than planned."],
    Saturn: ["Loyal and steady", "{n} may show care through practical help.", "A little shy", "{n} may hold back affection without meaning to."],
    Uranus: ["Up for a surprise", "{n} may like something out of the ordinary.", "Easily bored", "{n} may cancel a plan for a better one."],
    Neptune: ["Drawn to pretty things", "{n} may enjoy a quiet, pretty evening.", "Seeing what {n} hopes for", "{n} may overlook something practical."],
    Pluto: ["Deep affection", "{n} may want real closeness over small talk.", "Wanting to feel chosen", "{n} may need to hear where {n} stands with you."],
  },
  Mars: {
    Sun: ["Energy to finish things", "{n} may get through a lot.", "Quick to argue", "{n} may be more competitive than usual."],
    Moon: ["Standing up for {n}'s people", "{n} may be protective and quick to help.", "Easily annoyed", "{n} may react before thinking it over."],
    Mercury: ["Quick decisions", "{n} may cut straight to an answer.", "Heated talks", "{n} may turn a chat into a debate."],
    Venus: ["Confident and fun", "{n} may make the first move.", "Pushing and pulling", "{n} may want things to go {n}'s way."],
    Mars: ["A burst of energy", "{n} may want to start something.", "Lots of restless energy", "{n} may need to run, lift or clean something."],
    Jupiter: ["Going for it", "{n} may take a chance on something.", "Overdoing it", "{n} may take on too much and pay for it later."],
    Saturn: ["Steady effort", "{n} may make progress on a hard job.", "Stop and start", "{n} may feel held back by rules or delays."],
    Uranus: ["A bold change", "{n} may break out of a routine.", "Acting on impulse", "{n} may decide something in a hurry."],
    Neptune: ["Working for a cause", "{n} may put effort into something meaningful.", "Low on steam", "{n} may start and stop, and a nap may help."],
    Pluto: ["Strong will", "{n} may push through something difficult.", "A power struggle", "{n} may dig in, so choose your battles."],
  },
  Jupiter: {
    Sun: ["Feeling lucky", "{n} may feel more confident and willing to try things.", "Reaching for a lot", "{n} may take on more than there is time for."],
    Moon: ["Lighter at home", "{n} may feel more hopeful and at ease.", "Big feelings", "{n}'s moods may swing wider than usual."],
    Mercury: ["Learning something", "{n} may enjoy a class, a book or a big conversation.", "Too many tabs open", "{n} may be busy with ideas and short on time."],
    Venus: ["Enjoying life", "{n} may be happier in company and freer with kindness.", "Treats add up", "{n} may spend or promise a little too much."],
    Mars: ["Brave and busy", "{n} may be ready for a challenge.", "Going too fast", "{n} may skip the careful step."],
    Jupiter: ["A new chapter", "{n} may be thinking about what to hope for next.", "Rethinking a hope", "{n} may question a goal that used to feel right."],
    Saturn: ["Patience pays off", "{n} may see progress on something slow.", "Grow or hold steady", "{n} may feel torn between more and enough."],
    Uranus: ["New people and plans", "{n} may welcome a change or a chance invitation.", "Itching for a change", "{n} may want to shake something up."],
    Neptune: ["Inspired", "{n} may feel drawn to art, faith or helping others.", "Hopes run high", "{n} may expect a lot from something new."],
    Pluto: ["Aiming higher", "{n} may feel determined about a big goal.", "All or nothing", "{n} may push hard for one result."],
  },
  Saturn: {
    Sun: ["Building something", "{n} may be focused and proud of slow progress.", "A lot on {n}'s shoulders", "{n} may feel tested or tired."],
    Moon: ["Steady feelings", "{n} may feel calm and reliable.", "A need for more quiet", "{n} may feel tired or a little alone, and may not say so."],
    Mercury: ["Clear and careful", "{n} may make good long-term plans.", "Hard to find the words", "{n} may be quieter or more worried than usual."],
    Venus: ["Commitment feels good", "{n} may value the people who stay.", "Needing a little reassurance", "{n} may need to hear that {n} matters to you."],
    Mars: ["Slow and strong", "{n} may work steadily at something.", "Feeling blocked", "{n} may be frustrated that things take so long."],
    Jupiter: ["A sensible dream", "{n} may turn a hope into a plan.", "Hope meets limits", "{n} may have to choose between two good things."],
    Saturn: ["Growing up a little", "{n} may feel surer of what matters.", "Taking stock", "{n} may be deciding what to keep and what to let go."],
    Uranus: ["A change that lasts", "{n} may improve something without upsetting it.", "Old rules, new ideas", "{n} may feel stuck between the two."],
    Neptune: ["Making it real", "{n} may give shape to an idea.", "Doubting a dream", "{n} may wonder if something is worth the effort."],
    Pluto: ["Quiet determination", "{n} may finish something that others gave up on.", "Under pressure", "{n} may carry more than {n} mentions."],
  },
  Uranus: {
    Sun: ["Trying something different", "{n} may feel free to be more like {n:self}.", "Needing room to change", "{n} may surprise people with a new direction."],
    Moon: ["Open to change at home", "{n} may enjoy a new routine.", "Changeable moods", "{n} may want closeness one day and space the next."],
    Mercury: ["Fresh ideas", "{n} may see an old problem in a new way.", "A busy mind", "{n} may find it hard to switch off."],
    Venus: ["New tastes, new people", "{n} may be drawn to something unexpected.", "Needing some breathing room", "{n} may want more time for {n:self}, and may come back in a better mood."],
    Mars: ["A sudden push", "{n} may finally act on something.", "Hard to sit still", "{n} may act quickly, so a second look helps."],
    Jupiter: ["A lucky surprise", "{n} may say yes to something new.", "Too many options", "{n} may find it hard to choose."],
    Saturn: ["Updating the rules", "{n} may drop a habit that no longer fits.", "Restless with duty", "{n} may question a commitment."],
    Uranus: ["Freer than before", "{n} may care less about what others expect.", "Time for something new", "{n} may look back and want to do a few things differently."],
    Neptune: ["An unusual dream", "{n} may imagine a different way to live.", "Unsettled plans", "{n} may not know what comes next yet."],
    Pluto: ["A clean break", "{n} may let go of something with relief.", "Change that can't wait", "{n} may feel pushed to move on from something."],
  },
  Neptune: {
    Sun: ["More gentle than usual", "{n} may feel creative and kind.", "Unsure of the way", "{n} may be rethinking who {n} wants to be."],
    Moon: ["Tuned in to others", "{n} may be tender and quick to understand.", "Easily overwhelmed", "{n} may soak up other people's moods."],
    Mercury: ["A vivid imagination", "{n} may enjoy writing, music or photos.", "Hard to pin down", "{n} may be vague, so check the plan twice."],
    Venus: ["Moved by beauty", "{n} may find something lovely in small things.", "Hoping for the best", "{n} may see people the way {n} wishes they were."],
    Mars: ["Gentle strength", "{n} may do best helping someone else.", "Low energy", "{n} may lose steam, and rest may help more than a push."],
    Jupiter: ["Faith in people", "{n} may feel generous and hopeful.", "A bit too trusting", "{n} may need a second opinion on something."],
    Saturn: ["Softer about rules", "{n} may go easier on people, {n:self} included.", "A plan loses its shape", "{n} may feel unsure about something long term."],
    Uranus: ["Curious about life", "{n} may be drawn to unusual ideas.", "Drifting", "{n} may want change without knowing which one."],
    Neptune: ["Quiet inspiration", "{n} may return to something {n} used to love.", "Rethinking what matters", "{n} may let go of an old dream to make room for another."],
    Pluto: ["Letting go gently", "{n} may forgive something old.", "Something unspoken", "{n} may sense a change and not have words for it."],
  },
  Pluto: {
    Sun: ["Growing stronger", "{n} may be sure of what {n} wants.", "A slow change of direction", "{n} may be changing in ways that take time to explain."],
    Moon: ["Deeper trust", "{n} may open up more than usual.", "Strong feelings", "{n} may be working through something old."],
    Mercury: ["Seeing clearly", "{n} may understand something that was puzzling.", "A mind that won't rest", "{n} may think about one subject a great deal."],
    Venus: ["Loving more deeply", "{n} may care more about fewer people.", "A closer look at what matters", "{n} may be working out who and what deserves the most care."],
    Mars: ["Real willpower", "{n} may get through something demanding.", "Hard to back down", "{n} may push for control when {n} feels pushed."],
    Jupiter: ["A big goal", "{n} may work toward something large.", "Wanting more", "{n} may be ambitious and short of rest."],
    Saturn: ["Rebuilding", "{n} may replace something shaky with something solid.", "A heavy load", "{n} may be dealing with rules or duties that feel too big."],
    Uranus: ["Ready for change", "{n} may welcome a change that others find sudden.", "Shaking things up", "{n} may be impatient with how things have been."],
    Neptune: ["New beliefs", "{n} may see something spiritual or creative differently.", "Old ideals fade", "{n} may be less sure of something {n} believed."],
    Pluto: ["Knowing what lasts", "{n} may feel surer about what to keep.", "Letting go", "{n} may be clearing out something from the past."],
  },
};

/** Something the reader can do, by the part of the person it touches. */
const IDEA: Record<string, [easy: string, hard: string]> = {
  Sun: ["Tell {n} something you admire.", "Give {n} credit, and let {n} set the pace."],
  Moon: ["Share a meal or a quiet evening.", "Ask how {n} is doing, and offer practical help before advice."],
  Mercury: ["Call, and leave time to talk.", "Keep messages short, and confirm the plan."],
  Venus: ["Plan something nice together.", "Say something kind without being asked."],
  Mars: ["Do something active together.", "Don't rush an answer, and suggest a walk."],
  Jupiter: ["Say yes to one of {n}'s ideas.", "Help {n} pick one thing."],
  Saturn: ["Notice the effort out loud.", "Take one task off {n}'s list."],
  Uranus: ["Try something new together.", "Keep plans loose, and give {n} room."],
  Neptune: ["Go to something beautiful together.", "Check the facts for {n}, gently."],
  Pluto: ["Ask a real question, and listen.", "Be patient, and don't push for an explanation."],
};

export interface TransitLink { transitPlanet: string; natalPlanet: string; aspect: string }
const asLink = (t: TransitLink) => ({ p1Name: t.transitPlanet, p2Name: t.natalPlanet, aspect: t.aspect });

/** Two planets blending is easy or hard by the visiting planet: these ask for effort. */
const HEAVY = new Set(["Mars", "Saturn", "Uranus", "Neptune", "Pluto"]);
export function isEasyTransit(t: TransitLink): boolean {
  return t.aspect === "conjunction" ? !HEAVY.has(t.transitPlanet) : isEasyChartLink(asLink(t));
}

export interface TransitReading { title: string; text: string; idea: string; easy: boolean }
export function transitReading(t: TransitLink, name: string): TransitReading | null {
  const line = T[t.transitPlanet]?.[t.natalPlanet];
  if (!line) return null;
  const easy = isEasyTransit(t);
  return {
    title: withName(line[easy ? 0 : 2], name),
    text: withName(line[easy ? 1 : 3], name),
    idea: withName(IDEA[t.natalPlanet]?.[easy ? 0 : 1] ?? "", name),
    easy,
  };
}

/** "The Sun in Capricorn makes a trine to June's Sun in Taurus. That's one of the easiest angles…" */
export function transitAstrology(t: TransitLink & { transitSign?: string; natalSign?: string }, name: string): string {
  const [angle, kind] = angleWords(t.aspect).split(/, (?:which means )?/);
  if (!angle) return "";
  const sign = (s?: string) => (s ? ` in ${SIGN_FULL[s] ?? s}` : "");
  const what = /^(?:one|an?) /.test(kind) ? `, ${kind}` : t.aspect === "conjunction" ? ", so the two share nearly the same spot in the zodiac" : ", so the two sit across the zodiac and work best with balance";
  return `${theBody(t.transitPlanet)}${sign(t.transitSign)} makes ${angle} with ${name}'s ${t.natalPlanet}${sign(t.natalSign)}${what}.`;
}
/** What the visiting planet stands for, next to the part of them it touches. */
const STANDS_FOR: Record<string, string> = {
  Sun: "attention and energy", Mercury: "talk and thinking", Venus: "affection and pleasure", Mars: "drive and impatience",
  Jupiter: "growth and optimism", Saturn: "patience, limits and effort", Uranus: "change and surprise", Neptune: "dreams and uncertainty", Pluto: "slow, deep change",
};
export function transitMeans(t: TransitLink, name: string): string {
  const part = partOf(t.natalPlanet, name);
  return STANDS_FOR[t.transitPlanet] && part ? `${theBody(t.transitPlanet)} stands for ${STANDS_FOR[t.transitPlanet]}, and ${name}'s ${t.natalPlanet} shows ${part}.` : "";
}
export const theBody = (b: string) => (b === "Sun" || b === "Moon" ? `The ${b}` : b);

export const SLOW = new Set(["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]);
/** For the tests, which read every line. */
export const ALL_TRANSIT_COPY = { T, IDEA, STANDS_FOR };
