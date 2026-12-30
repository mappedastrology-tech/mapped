/**
 * What a link inside one chart means, so that every aspect on a person's page
 * can be opened. Three charts use it:
 *   self      their birth chart           "{n}" is their first name
 *   together  the blended (composite) chart, about the two of you
 *   year      their solar return, about one year
 *
 * Each pair has its own line for an easy angle and a harder one. No line
 * predicts an event, and none is a verdict on anyone's character.
 */

export type ChartKind = "self" | "together" | "year";
export interface ChartLink { p1Name: string; p2Name: string; aspect: string }

type Pair = Record<ChartKind, [easy: string, hard: string]>;

const PAIRS: Record<string, Pair> = {
  "Moon|Sun": {
    self: ["What {n} wants and what {n} needs usually agree, so {n} tends to seem at ease.", "{n} can want one thing and need another, which makes some choices tiring."],
    together: ["What you enjoy together also makes you both feel safe.", "What you enjoy together and what you each need to feel safe can pull in different directions. Take turns choosing."],
    year: ["{n} may feel settled about where life is going.", "{n} may feel torn between a goal and some rest."],
  },
  "Mercury|Sun": {
    self: ["{n} speaks up easily and sounds like the same person everywhere.", "{n} can talk past the point when nervous, so give it a minute."],
    together: ["You explain yourselves well to each other.", "You both like to have the last word, so let one go now and then."],
    year: ["{n} may find the right words more easily.", "{n} may be thinking about one subject a lot."],
  },
  "Sun|Venus": {
    self: ["{n} is easy to like and enjoys making things nice.", "{n} can give in too fast to keep someone happy."],
    together: ["You simply enjoy being around each other.", "You can avoid a needed talk because things feel so pleasant."],
    year: ["{n} may feel more liked and more generous.", "{n} may say yes to more treats or invitations than there is time for."],
  },
  "Mars|Sun": {
    self: ["{n} has plenty of drive and uses it well.", "{n} can be impatient, and a slow line or a slow answer shows it."],
    together: ["You get a lot done when you work on the same thing.", "You can get competitive with each other, so pick a shared goal."],
    year: ["{n} may have the energy to finish something big.", "{n} may be quicker to argue than usual."],
  },
  "Jupiter|Sun": {
    self: ["{n} expects things to work out, and that helps them along.", "{n} can promise more than there are hours in the day."],
    together: ["You make each other more hopeful.", "You can both overdo it, so agree on a limit first."],
    year: ["{n} may feel lucky and ready to try more.", "{n} may take on too much at once."],
  },
  "Saturn|Sun": {
    self: ["{n} is steady and can be trusted with a long job.", "{n} may feel a need to earn approval. Hearing \"well done\" matters here."],
    together: ["You can count on each other for the long haul.", "Duty can take over, so leave room for fun."],
    year: ["{n} may make real progress through patience.", "{n} may feel tested or tired, and it helps to share the load."],
  },
  "Sun|Uranus": {
    self: ["{n} is original and comfortable with it.", "{n} doesn't like being told what to do, and may change plans to prove it."],
    together: ["You keep each other from getting stuck in a routine.", "Plans change often between you, so keep a few that never move."],
    year: ["{n} may enjoy trying a new way of living.", "{n} may feel restless and want a change quickly."],
  },
  "Neptune|Sun": {
    self: ["{n} has a rich imagination and a soft heart.", "{n} can be unsure of what {n} wants, and may borrow other people's plans."],
    together: ["You share dreams and forgive each other easily.", "You may each picture things differently, so say what you mean."],
    year: ["{n} may be drawn to art, faith or helping others.", "{n} may feel foggy about a goal for a while."],
  },
  "Pluto|Sun": {
    self: ["{n} has quiet strength and gets through hard things.", "{n} can hold on tightly to being in charge."],
    together: ["You bring out each other's strength.", "You can both want control, so share the decisions on purpose."],
    year: ["{n} may feel ready to let go of something old.", "{n} may struggle over who gets to decide something."],
  },
  "Mercury|Moon": {
    self: ["{n} can say what {n} is feeling.", "{n}'s head and heart can disagree, and it may come out as worry."],
    together: ["You can talk about feelings without it getting awkward.", "One of you may explain while the other wants a hug."],
    year: ["{n} may find it easier to talk things out.", "{n} may overthink small worries."],
  },
  "Moon|Venus": {
    self: ["{n} is affectionate and good at making people feel welcome.", "{n} may want more affection than {n} asks for."],
    together: ["Kindness comes easily between you.", "You show care in different ways, so tell each other which ones count."],
    year: ["{n} may feel warm toward people and enjoy simple comforts.", "{n} may need more reassurance than usual."],
  },
  "Mars|Moon": {
    self: ["{n} stands up for the people {n} loves.", "{n} can snap when {n} is hurt or hungry."],
    together: ["You protect each other and act quickly when it matters.", "Tempers can rise fast, so take a break before you answer."],
    year: ["{n} may feel brave about something personal.", "{n} may feel irritable on some days, and moving around helps."],
  },
  "Jupiter|Moon": {
    self: ["{n} is generous with feelings, food and time.", "{n}'s moods can be big, both the happy ones and the low ones."],
    together: ["You cheer each other up without much effort.", "You can both avoid a sad subject by planning something fun."],
    year: ["{n} may feel hopeful and more at home.", "{n} may comfort {n:self} with spending or snacks."],
  },
  "Moon|Saturn": {
    self: ["{n} stays calm when other people panic.", "{n} may keep feelings to {n:self} and seem distant when {n} is only tired."],
    together: ["You feel safe because you both keep your word.", "Warm words can be rare, so say them on purpose."],
    year: ["{n} may feel steadier and more grown up.", "{n} may feel a little alone, so check in often."],
  },
  "Moon|Uranus": {
    self: ["{n} is open to all kinds of people and feelings.", "{n} may suddenly need space, even on a good day."],
    together: ["You give each other room and enjoy surprises.", "Closeness can come and go, so agree on one thing that stays the same."],
    year: ["{n} may enjoy a change at home or in routine.", "{n}'s moods may change without much warning."],
  },
  "Moon|Neptune": {
    self: ["{n} senses how other people feel.", "{n} takes in other people's moods and can get worn out."],
    together: ["You often know how the other one feels.", "You may guess wrong about a mood, so ask."],
    year: ["{n} may feel more creative and tender.", "{n} may be easily overwhelmed, and quiet helps."],
  },
  "Moon|Pluto": {
    self: ["{n} feels deeply and isn't afraid of a hard talk.", "{n} can hold on to a hurt for a long time."],
    together: ["You trust each other with things you tell nobody else.", "Jealousy or old hurts can come up, so name them early."],
    year: ["{n} may work through an old feeling.", "{n} may feel things strongly and not know why."],
  },
  "Mercury|Venus": {
    self: ["{n} has a nice way with words.", "{n} may say \"it's fine\" when it isn't."],
    together: ["You talk kindly to each other and laugh a lot.", "You may both soften bad news until it gets lost."],
    year: ["{n} may enjoy writing, talking and seeing friends.", "{n} may find it hard to say no nicely."],
  },
  "Mars|Mercury": {
    self: ["{n} thinks fast and gets to the point.", "{n} can sound sharper than {n} means to."],
    together: ["You make decisions quickly.", "Your talks can turn into debates, so agree when to stop."],
    year: ["{n} may speak up about something that matters.", "{n} may argue by text, so suggest a call."],
  },
  "Jupiter|Mercury": {
    self: ["{n} loves ideas and explains them well.", "{n} can skip the details, so check the dates."],
    together: ["You learn from each other all the time.", "You can talk a plan up and forget to check it."],
    year: ["{n} may enjoy learning or teaching something.", "{n} may agree to things before reading the small print."],
  },
  "Mercury|Saturn": {
    self: ["{n} thinks things through and remembers them.", "{n} may expect criticism and speak less because of it."],
    together: ["You're good at serious talks and long plans.", "Talks can feel like meetings, so make time to be silly."],
    year: ["{n} may concentrate well and finish something.", "{n} may feel stuck for words or worried about getting them wrong."],
  },
  "Mercury|Uranus": {
    self: ["{n} comes up with ideas that nobody else would.", "{n} can jump between subjects and lose people."],
    together: ["Your conversations never get dull.", "You interrupt each other without meaning to."],
    year: ["{n} may have a run of good ideas.", "{n} may feel scattered or sleep badly."],
  },
  "Mercury|Neptune": {
    self: ["{n} tells a good story and reads between the lines.", "{n} can be vague, so confirm the plan."],
    together: ["You understand each other's hints.", "You can walk away with two versions of the same talk."],
    year: ["{n} may do well with writing, music or photos.", "{n} may mix up times and places."],
  },
  "Mercury|Pluto": {
    self: ["{n} gets to the bottom of things.", "{n} can fixate on one idea and find it hard to drop."],
    together: ["You can talk about almost anything.", "A question can feel like pressure, so ask if it's a good time."],
    year: ["{n} may work out something that was puzzling.", "{n} may go over the same worry many times."],
  },
  "Mars|Venus": {
    self: ["{n} goes after what {n} likes and has fun doing it.", "{n} can want closeness and independence at the same time."],
    together: ["You enjoy doing things together.", "You may want different speeds, so take turns setting the pace."],
    year: ["{n} may feel more playful and confident.", "{n} may argue over money or small tastes."],
  },
  "Jupiter|Venus": {
    self: ["{n} is generous and good company.", "{n} can overspend or over-treat."],
    together: ["You treat each other well and enjoy life.", "Treats can add up, so set a loose budget."],
    year: ["{n} may enjoy a warm, social stretch.", "{n} may go a bit over budget."],
  },
  "Saturn|Venus": {
    self: ["{n} is loyal and shows love by staying.", "{n} may doubt that {n} is easy to love. Saying so out loud helps."],
    together: ["You keep your promises to each other.", "Affection can get formal, so be a little silly."],
    year: ["{n} may take a relationship more seriously.", "{n} may feel shy about asking for affection."],
  },
  "Uranus|Venus": {
    self: ["{n} likes unusual people and gives them room.", "{n} can lose interest when things get predictable."],
    together: ["You keep things fresh between you.", "One of you may want space just as the other wants closeness."],
    year: ["{n} may meet new people or change a style.", "{n} may feel unsure about what {n} likes for a while."],
  },
  "Neptune|Venus": {
    self: ["{n} sees the beauty in things and is kind to people.", "{n} may see the best in someone and miss a warning sign."],
    together: ["You're gentle with each other.", "You can expect each other to be perfect, so leave room for faults."],
    year: ["{n} may enjoy music, art and quiet company.", "{n} may find it hard to see a person or a price clearly."],
  },
  "Pluto|Venus": {
    self: ["{n} loves deeply and remembers kindness.", "{n} can feel jealous and hate admitting it."],
    together: ["You're fiercely loyal to each other.", "Either of you can hold on too tightly, so keep other friendships going."],
    year: ["{n} may care more deeply about fewer people.", "{n} may feel possessive, so be clear and patient."],
  },
  "Jupiter|Mars": {
    self: ["{n} takes chances and often lands well.", "{n} can leap before looking."],
    together: ["You make each other braver.", "You can rush into something expensive, so sleep on it."],
    year: ["{n} may have the energy for a big push.", "{n} may overdo exercise, work or plans."],
  },
  "Mars|Saturn": {
    self: ["{n} works hard and paces it well.", "{n} can feel held back and get frustrated."],
    together: ["You can finish a long project as a team.", "One of you pushes while the other slows down, so agree on a date."],
    year: ["{n} may get a hard job done.", "{n} may feel blocked, and a smaller goal helps."],
  },
  "Mars|Uranus": {
    self: ["{n} is quick in a crisis and likes a surprise.", "{n} can act suddenly when bored or cornered."],
    together: ["You're great at last-minute plans.", "Small annoyances can flare up fast, so step away for ten minutes."],
    year: ["{n} may break a habit in one go.", "{n} may be hasty, so encourage a second look."],
  },
  "Mars|Neptune": {
    self: ["{n} works hardest for something {n} believes in.", "{n} can lose steam when the goal isn't clear."],
    together: ["You do well making something or helping someone.", "Effort can drift, so decide who does what."],
    year: ["{n} may put real effort into a dream.", "{n} may feel tired for no clear reason, and rest helps."],
  },
  "Mars|Pluto": {
    self: ["{n} has staying power and rarely gives up.", "{n} can turn a disagreement into something {n} has to win."],
    together: ["Very little stops you when you agree.", "Arguments can turn into contests, so set some limits while you're calm."],
    year: ["{n} may be unusually determined.", "{n} may feel strong anger, and a safe outlet helps."],
  },
  "Jupiter|Saturn": {
    self: ["{n} dreams big and plans well.", "{n} can swing between \"why not\" and \"better not\"."],
    together: ["Your plans are both hopeful and realistic.", "One of you says yes while the other says wait."],
    year: ["{n} may build something at a good pace.", "{n} may be unsure whether to grow or hold steady."],
  },
  "Jupiter|Uranus": {
    self: ["{n} spots a chance and takes it.", "{n} can drop one thing for the next exciting one."],
    together: ["You both say yes to an adventure.", "It's hard to pin the two of you down, so choose a few firm plans."],
    year: ["{n} may get an unexpected chance.", "{n} may want more freedom than the week allows."],
  },
  "Jupiter|Neptune": {
    self: ["{n} believes in people.", "{n} can believe something that's too good to be true."],
    together: ["You share hopes, faith or a love of art.", "You can talk each other into a dream without a plan."],
    year: ["{n} may feel inspired.", "{n} may expect a lot, so keep one foot on the ground."],
  },
  "Jupiter|Pluto": {
    self: ["{n} aims high and has the will to get there.", "{n} can push too hard for a win."],
    together: ["You can achieve a lot as a team.", "You may argue about the right way to succeed."],
    year: ["{n} may feel ambitious in a good way.", "{n} may not know when to stop."],
  },
  "Saturn|Uranus": {
    self: ["{n} improves things without breaking them.", "{n} wants both freedom and security, and that takes juggling."],
    together: ["You can change a habit and make it last.", "You may argue over whether to change something or leave it alone."],
    year: ["{n} may make a sensible change.", "{n} may feel stuck between old and new."],
  },
  "Neptune|Saturn": {
    self: ["{n} can turn a dream into steps.", "{n} may worry that a hope isn't realistic."],
    together: ["You can make something imagined into something real.", "One of you dreams while the other points out problems."],
    year: ["{n} may give an old hope some structure.", "{n} may feel unsure of a long-term plan."],
  },
  "Pluto|Saturn": {
    self: ["{n} can start over and build something stronger.", "{n} carries a lot without mentioning it."],
    together: ["You stick with each other through hard times.", "You can both dig in, so take turns saying sorry first."],
    year: ["{n} may clear out something that no longer works.", "{n} may feel under pressure, so offer real help."],
  },
};

/** Slow planets with each other: shared by everyone born within a few years. */
const SHARED: Record<ChartKind, string> = {
  self: "Most people close to {n}'s age have this link too, so it says more about a generation than about {n}.",
  together: "People born in the same years as the two of you share this link, so it works quietly in the background.",
  year: "Everyone has this link around the same time, so it says little about {n}'s own year.",
};

/** A planet's part of life, to follow "how {n}" or "how the two of you". */
const PART: Record<string, { self: string; together: string; topic: string }> = {
  Sun: { self: "who {n} is at heart", together: "what keeps you together", topic: "Being yourself" },
  Moon: { self: "what helps {n} feel safe", together: "what helps you both feel safe", topic: "Feeling safe" },
  Mercury: { self: "how {n} thinks and talks", together: "how you talk to each other", topic: "Talking" },
  Venus: { self: "how {n} shows love", together: "how you show you care", topic: "Affection" },
  Mars: { self: "how {n} goes after things", together: "how you get things done", topic: "Drive" },
  Jupiter: { self: "what makes {n} hopeful", together: "what you hope for", topic: "Hope" },
  Saturn: { self: "what {n} takes seriously", together: "what you take seriously", topic: "Responsibility" },
  Uranus: { self: "where {n} wants freedom", together: "where you each need freedom", topic: "Freedom" },
  Neptune: { self: "what {n} dreams about", together: "what you dream about", topic: "Dreams" },
  Pluto: { self: "where {n} changes the most", together: "where you change each other", topic: "Change" },
  Ascendant: { self: "how {n} comes across", together: "how others see you", topic: "First impressions" },
  Midheaven: { self: "what {n} is known for", together: "what you're known for", topic: "Reputation" },
};

/** The smaller points: what each adds to the part of life it touches. */
const POINT: Record<string, { name: string; easy: Record<ChartKind, string>; hard: Record<ChartKind, string> }> = {
  Node: {
    name: "a direction to grow in",
    easy: { self: "growing as a person comes more easily through this", together: "you help each other grow here", year: "this may point {n} in a good direction" },
    hard: { self: "old habits can get in the way of growing here", together: "you may repeat an old pattern here until you talk about it", year: "an old habit may come up here" },
  },
  Chiron: {
    name: "a tender spot",
    easy: { self: "what {n} has been through has made {n} kinder here", together: "you're good at comforting each other here", year: "{n} may find some healing here" },
    hard: { self: "there's a tender spot here, so be gentle", together: "you can touch each other's sore spots here, so go gently", year: "an old hurt may feel closer to the surface here" },
  },
  Lilith: {
    name: "a side that won't be told what to do",
    easy: { self: "{n} is comfortable being bold here", together: "you can be completely yourselves here", year: "{n} may speak up here" },
    hard: { self: "{n} may have been told to tone this down, and doesn't want to", together: "one of you may feel judged here, so listen first", year: "{n} may push back here if anyone tries to take charge" },
  },
  Vertex: {
    name: "turning points",
    easy: { self: "helpful people often come into {n}'s life through this", together: "meeting each other may have changed something here", year: "someone new may matter here" },
    hard: { self: "important meetings can stir this up", together: "big changes in your lives can stir this up", year: "someone may make {n} rethink this" },
  },
};
const pointOf = (n: string): string | null => (n === "North Node" || n === "South Node" ? "Node" : POINT[n] ? n : null);

/** Conjunctions of these pairs ask for effort; the rest blend well. */
const HARD_MEETINGS = new Set([
  "Mars|Saturn", "Mars|Pluto", "Mars|Uranus", "Mars|Neptune", "Mars|Moon", "Moon|Saturn", "Moon|Pluto", "Moon|Uranus",
  "Saturn|Sun", "Pluto|Sun", "Mercury|Saturn", "Mercury|Pluto", "Saturn|Venus", "Pluto|Venus", "Saturn|Uranus", "Neptune|Saturn", "Pluto|Saturn",
]);
const key = (l: ChartLink) => [l.p1Name, l.p2Name].sort().join("|");

export function isEasyChartLink(l: ChartLink): boolean {
  if (l.aspect === "trine" || l.aspect === "sextile") return true;
  if (l.aspect !== "conjunction") return false;
  if ([l.p1Name, l.p2Name].some((n) => n === "Chiron" || n === "Lilith")) return false;
  return !HARD_MEETINGS.has(key(l));
}


/** Put the name in, and "myself"-type words as "their own" would read. */
export function withName(text: string, name: string): string {
  return text.replace(/\{n:self\}/g, "themselves").replace(/\{n\}/g, name);
}

/** The part of someone a planet stands for: "what helps June feel safe". */
export const partOf = (body: string, name: string): string => withName(PART[body]?.self ?? "", name);

/** What the link means. Empty when neither body has anything to say. */
export function chartLinkMeaning(l: ChartLink, kind: ChartKind, name: string): string {
  const easy = isEasyChartLink(l);
  const pair = PAIRS[key(l)];
  if (pair) return withName(pair[kind][easy ? 0 : 1], name);
  const [p1, p2] = [pointOf(l.p1Name), pointOf(l.p2Name)];
  const outer = new Set(["Uranus", "Neptune", "Pluto"]);
  if (outer.has(l.p1Name) && outer.has(l.p2Name)) return withName(SHARED[kind], name);
  const point = p1 ?? p2;
  const planet = p1 ? l.p2Name : l.p1Name;
  if (point && PART[planet]) {
    const part = kind === "together" ? PART[planet].together : PART[planet].self;
    return withName(`This link is about ${part}, and ${POINT[point][easy ? "easy" : "hard"][kind]}.`, name);
  }
  if (p1 && p2) return withName(`This link joins ${POINT[p1].name} and ${POINT[p2].name}. It stays in the background most of the time.`, name);
  if (PART[l.p1Name] && PART[l.p2Name]) {
    const side = kind === "together" ? "together" : "self";
    const [a, b] = [PART[l.p1Name][side], PART[l.p2Name][side]];
    return withName(easy ? `This link connects ${a} with ${b}, and the two support each other.` : `This link connects ${a} with ${b}, and the two can get in each other's way.`, name);
  }
  return "";
}


/** "Sun and Moon", the way a row names a link. */
export function chartLinkName(l: ChartLink): string {
  const plain = (b: string) => (b === "Ascendant" ? "Rising" : b);
  return `${plain(l.p1Name)} and ${plain(l.p2Name)}`;
}

/** The angle's name, and what kind of angle it is. */
const ANGLE: Record<string, string> = {
  conjunction: "a conjunction, which means the two share nearly the same spot in the zodiac",
  trine: "a trine, one of the easiest angles between two planets",
  sextile: "a sextile, a friendly angle between two planets",
  square: "a square, an angle that asks for some give and take",
  opposition: "an opposition, which means the two sit across the zodiac and work best with balance",
  quincunx: "a quincunx, an angle that asks for small adjustments",
};
export const angleWords = (aspect: string): string => ANGLE[aspect] ?? "";
/** "This is a trine, one of the easiest angles between two planets. It's 1.2° from exact." */
export function chartLinkAstrology(l: { aspect: string; orbit?: number; orb?: number }): string {
  const off = l.orbit ?? l.orb;
  if (!ANGLE[l.aspect]) return "";
  return `This is ${ANGLE[l.aspect]}.${off == null || !isFinite(off) ? "" : off < 0.1 ? " It's exact." : ` It's ${off.toFixed(1)}° from exact.`}`;
}

/** One entry per real link: the South Node always repeats the North Node's. */
export function distinctChartLinks<L extends ChartLink>(links: L[]): L[] {
  const seen = new Set<string>();
  return links.filter((l) => {
    const id = [l.p1Name, l.p2Name].map((n) => pointOf(n) ?? n).sort().join("|");
    if (seen.has(id) || (id === "Node|Node") || !chartLinkMeaning(l, "self", "x")) return false;
    seen.add(id);
    return true;
  });
}

/** Give each link to the first group that claims one of its bodies, so it shows once. */
export function groupChartLinks<L extends ChartLink, G extends string>(links: L[], groups: [G, string[]][]): { groups: Record<G, L[]>; rest: L[] } {
  const out = Object.fromEntries(groups.map(([g]) => [g, []])) as unknown as Record<G, L[]>;
  const rest: L[] = [];
  for (const l of distinctChartLinks(links)) {
    const home = groups.find(([, bodies]) => bodies.includes(l.p1Name) || bodies.includes(l.p2Name));
    if (home) out[home[0]].push(l); else rest.push(l);
  }
  return { groups: out, rest };
}

/** For the tests, which read every line. */
export const ALL_CHART_COPY = { PAIRS, PART, POINT, SHARED };
