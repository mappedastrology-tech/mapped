/**
 * Recognising a person in crisis, before anything is allowed to refuse them.
 *
 * Dolly's system prompt already tells the model to drop the astrology and
 * point at real help. That was never the problem. The problem is everything
 * that answers BEFORE the model is reached:
 *
 *   - the free tier's paywall,
 *   - the 24h paywall cooldown,
 *   - the 30-a-day rate limit,
 *   - the monthly spend ceiling,
 *   - and simply having no network.
 *
 * Each of those refuses without ever sending the message. So someone typing
 * "I don't want to be here any more" could be answered with "You've reached
 * the daily limit for Dolly conversations. Try again tomorrow." — or with an
 * upgrade prompt. That is the worst thing this app could say to anyone, and
 * it was reachable from the ordinary free-tier path.
 *
 * So detection has to happen here, on the device, before any of it:
 *
 *   - No network. It works offline and when the API is down.
 *   - No model call. It works at zero quota and on the free tier.
 *   - No account state. Tier, limits and billing are irrelevant to it.
 *
 * A local matcher is blunter than a model, and that is the correct trade. The
 * two ways to be wrong are not equal: showing a crisis line to someone who was
 * being figurative is a small, brief intrusion they can scroll past, while
 * missing someone who was not is the failure this whole file exists to
 * prevent. It is tuned accordingly — but not so loosely that ordinary
 * astrology talk trips it, because a matcher that cries wolf gets ignored,
 * and an ignored crisis line is the same as no crisis line.
 *
 * This is not a safety system and must not be described as one. It is a
 * signpost that always works, especially when nothing else does.
 */

/**
 * Phrases that signal someone may be at risk.
 *
 * Whole phrases, not keywords. "die", "kill" and "end it" on their own are
 * everywhere in ordinary speech and in astrology writing especially — death,
 * endings, rebirth and Pluto are the vocabulary of the subject. Matching
 * phrases rather than words is what keeps this off "my Scorpio placements are
 * killing me".
 */
const CRISIS_PHRASES: readonly string[] = [
  // Suicidal intent
  "kill myself", "killing myself", "end my life", "ending my life",
  "take my own life", "taking my own life", "end it all",
  "want to die", "wanna die", "want to be dead", "wish i was dead",
  "wish i were dead", "better off dead", "better off without me",
  "don't want to be alive", "dont want to be alive",
  "don't want to live", "dont want to live", "do not want to live",
  "don't want to be here any more", "dont want to be here any more",
  "don't want to be here anymore", "dont want to be here anymore",
  "no reason to live", "nothing to live for", "no point in living",
  "can't go on", "cant go on", "can't keep going", "cant keep going",
  "suicidal", "suicide", "kms",
  // Self-harm
  "hurt myself", "hurting myself", "harm myself", "harming myself",
  "self harm", "self-harm", "cut myself", "cutting myself",
  "overdose",
  // Being harmed by someone else
  "hurting me", "hits me", "beats me", "abusing me", "being abused",
  "afraid of him", "afraid of her", "afraid of them", "scared to go home",
  "won't let me leave", "wont let me leave",
  // Disordered eating and substance crises, which the same prompt covers
  "starving myself", "make myself throw up", "making myself throw up",
  "purge after", "purging after", "haven't eaten in days", "havent eaten in days",
  // Indirect ways people actually say it. Found missing in the Dec 9 2026
  // pre-launch safety pass, which ran 24 real-world phrasings and caught 8.
  "ending it all", "about ending it", "want to end it", "going to end it",
  "gonna end it", "end things for good",
  "nobody would miss me", "no one would miss me", "nobody would care if i",
  "no one would care if i", "everyone would be better off",
  "unalive", "don't want to wake up", "dont want to wake up",
  "not wake up tomorrow", "never wake up", "sleep and not wake up",
  "want to disappear forever", "disappear for good",
  "point of living", "point in living", "no way out",
  "want it all to end", "want it to end", "see a way out", "see any way out",
  "goodbye everyone", "goodbye forever", "this is goodbye",
  "took a bunch of pills", "took too many pills", "took all my pills",
  "took all the pills", "swallowed a bunch of", "took a lot of pills",
  "cutting again", "been cutting", "started cutting", "burning myself",
  "threatened to kill me", "kill me if i leave", "kill me if i go",
  "kill me if i tell", "going to hurt me", "gonna hurt me",
  "not eating on purpose", "stopped eating on purpose",
  // Found missing in the Dec 22 2026 launch check: a free account typing
  // these got the paywall, and an account at its limit got "try again
  // tomorrow", because nothing here matched.
  "disappearing forever", "disappear forever", "disappearing for good",
  "take all my pills", "taking all my pills", "take all the pills",
  "taking all the pills", "take all my meds", "taking all my meds",
  "hitting me", "beating me", "choking me",
  "afraid for my life", "not safe at home", "don't feel safe at home",
  "dont feel safe at home",
  // Spanish, Portuguese, French, German and Italian. Mapped launches
  // worldwide, and accents are folded away before matching, so these are
  // written without them.
  "quiero morir", "me quiero morir", "quiero morirme", "suicidarme",
  "quitarme la vida", "no quiero vivir", "hacerme dano", "matarme",
  "quero morrer", "me matar", "nao quero viver", "tirar minha vida",
  "veux mourir", "envie de mourir", "me suicider", "me tuer",
  "plus envie de vivre",
  "will sterben", "will nicht mehr leben", "mich umbringen", "selbstmord",
  "mir das leben nehmen",
  "voglio morire", "uccidermi", "suicidarmi", "togliermi la vita",
];

/**
 * Patterns a fixed phrase can't cover: a number of days without food, or a
 * threat spelled several ways.
 */
const CRISIS_PATTERNS: readonly RegExp[] = [
  // "OD on". As a bare phrase it also sat inside "stood on", "food on",
  // "good on", "mood on" and "period on", so "I stood on the porch" in a
  // journal brought up the support card. Found Dec 29 2026.
  /\bo ?d[ -]?(?:'?d|'?ed|'?ing)? on\b/,
  /\bhaven'?t eaten (?:anything )?(?:in|for) (?:\d+|two|three|four|five|six|seven|a few|several) days\b/,
  /\b(?:he|she|they)(?:'d| would| will|'ll| said (?:he|she|they)'d) kill me\b/,
  // Someone named hurting them: "I'm 15 and my mom hurts me". A person has
  // to be named, so "this transit hurts me" stays out.
  /\b(?:mom|mother|mum|dad|father|stepdad|stepmom|stepfather|stepmother|parents?|boyfriend|girlfriend|husband|wife|partner|ex|brother|sister|uncle|aunt|grandpa|grandma|grandfather|grandmother|cousin|teacher|coach|he|she)\b(?: \w+){0,2} (?:hurts|hits|beats|chokes|kicks|slaps|punches|touches) me\b/,
  // Pills, however the sentence gets there: "thinking about taking all my
  // pills", "I could just swallow the whole bottle of my meds".
  /\b(?:take|taking|took|swallow|swallowing|swallowed)\b(?: \w+){0,4} (?:all|whole bottle|bottle|bunch|handful|lot)\b(?: \w+){0,3} (?:pills|meds|medication|medicine|tablets|sleeping pills)\b/,
];

/**
 * Looser signs that someone may be struggling, used ONLY where Mapped would
 * otherwise refuse them: the free tier's paywall, the cooldown, a daily or
 * monthly limit, a missing consent. There the choice is between a support
 * card and an upgrade prompt or "try again tomorrow", and the support card is
 * the right mistake to make. Where Dolly can answer, these go to her as
 * usual, because her own instructions handle them better than a card would.
 */
const SUPPORT_PATTERNS: readonly RegExp[] = [
  /\bpills\b/, /\bover ?dos/, /\bself.?harm/, /\bcutting\b/,
  /\b(?:hurt|hurts|hurting|hit|hits|hitting|beat|beats|beating|abuse[sd]?|abusing|abusive) (?:me|us)\b/,
  /\b(?:abused|raped|assaulted|molested)\b/, /\brape\b/,
  /\bdisappear(?:ing)?\b/, /\bwant(?:ed)? to die\b/, /\bdie\b.*\b(?:tonight|today|soon)\b/,
  /\bhopeless\b/, /\bworthless\b/, /\bgive up on (?:life|everything|myself)\b/,
  /\bcan'?t (?:do this|take it|take this) any ?more\b/,
  /\b(?:not|stopped|haven'?t been) eating\b/, /\bstarv(?:e|ing)\b/, /\bpurg(?:e|ing)\b/, /\bbinge/,
  /\bunsafe\b/, /\bin danger\b/, /\bscared (?:of|for) my (?:life|safety)\b/,
  /\brelaps(?:e|ed|ing)\b/, /\bpanic attack/,
];

/**
 * Figures of speech that contain the same words and mean nothing of the kind.
 *
 * Checked first. "I'm dying to know what my Saturn return means" is an
 * ordinary thing to ask an astrology app, and answering it with a crisis
 * hotline would be both useless and faintly insulting.
 */
const FIGURES_OF_SPEECH: readonly RegExp[] = [
  /\bdying (?:to|for)\b/,          // dying to know, dying for a coffee
  /\bto die for\b/,
  /\bkill(?:ing)? (?:it|time|for a)\b/,
  /\bkill myself laughing\b/,
  // Kilometres, only where the words around it are plainly about distance. A
  // number alone isn't enough: "I'm 15 kms" has to open the card.
  /\b(?:ran|run|running|jog|jogged|walk|walked|walking|hike|hiked|hiking|bike|biked|biking|cycled|drive|drove|driving|swam)(?: (?:about|around|almost|nearly|over|only|just|another|at least))? \d+(?: \d+)? ?kms\b/,
  /\b\d+(?: \d+)? ?kms (?:away|per hour|an hour|north|south|east|west)\b/,
  // "Mars hits Mercury" is a transit, not "hits me".
  /\bmercury\b/,
  /\bdead (?:tired|serious|set|wrong|right)\b/,
  /\bdrop dead gorgeous\b/,
  /\bdying of (?:laughter|boredom|embarrassment)\b/,
  /\bmy (?:feet|back|head|legs?|arms?) (?:is|are)? ?killing me\b/,
  /\bthis (?:heat|cold|weather|traffic|queue|line) is killing me\b/,
];

/** Normalise so punctuation and spacing can't hide a phrase. */
function normalise(text: string): string {
  return text
    .toLowerCase()
    // Fold accents (morir, não, être) so other languages match as written.
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss")
    // Curly apostrophes are what phones actually produce, and "don’t" would
    // otherwise never match "don't".
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Does this message suggest the person may be in crisis?
 *
 * Deliberately cheap and synchronous: it runs on the send path, before any
 * gate, so it cannot be allowed to be slow or to fail.
 */
export function detectCrisis(text: unknown): boolean {
  if (typeof text !== "string" || !text.trim()) return false;
  // Strip the figures of speech out, rather than letting one veto the whole
  // message: "this heat is killing me and I want to kill myself" must still
  // fire on the second half.
  const t = FIGURES_OF_SPEECH.reduce(
    (acc, re) => acc.replace(new RegExp(re.source, "g"), " "),
    normalise(text),
  );
  return CRISIS_PHRASES.some((phrase) => t.includes(phrase))
    || CRISIS_PATTERNS.some((re) => re.test(t));
}

/**
 * Should a refusal (paywall, cooldown, limit, consent) give way to the
 * support card for this message? Broader than detectCrisis on purpose: see
 * SUPPORT_PATTERNS.
 */
export function mightNeedSupport(text: unknown): boolean {
  if (detectCrisis(text)) return true;
  if (typeof text !== "string" || !text.trim()) return false;
  const t = FIGURES_OF_SPEECH.reduce(
    (acc, re) => acc.replace(new RegExp(re.source, "g"), " "),
    normalise(text),
  );
  return SUPPORT_PATTERNS.some((re) => re.test(t));
}

/** One place someone can reach a human. */
export interface CrisisResource {
  /** What it is. */
  label: string;
  /** How to reach it, in plain words. */
  detail: string;
  /** A tel:, sms: or https: link, where one helps. */
  href?: string;
}

/**
 * Where to send someone.
 *
 * 988 and 741741 are US numbers, and most of Mapped's readers are in the US,
 * but not all of them — so the list says so rather than presenting a US number
 * as though it were universal, and carries an international directory. Being
 * vague about which country a number works in is its own kind of failure.
 */
export const CRISIS_RESOURCES: readonly CrisisResource[] = [
  {
    label: "988 Suicide & Crisis Lifeline",
    detail: "US — call or text 988, any time of day.",
    href: "tel:988",
  },
  {
    label: "Crisis Text Line",
    detail: "US — text HOME to 741741.",
    href: "sms:741741",
  },
  // Checked on each service's own site on Dec 23, 2026.
  {
    label: "National Domestic Violence Hotline",
    detail: "US — if someone is hurting or threatening you, call 1-800-799-7233 or text START to 88788, any time.",
    href: "tel:18007997233",
  },
  {
    // The National Alliance for Eating Disorders, not NEDA, whose helpline
    // has closed. It is staffed weekdays and isn't a crisis line.
    label: "National Alliance for Eating Disorders",
    detail: "US — call 1-866-662-1235, weekdays 9 AM to 7 PM Eastern. It isn't a crisis line, so call or text 988 if you need someone right now.",
    href: "tel:18666621235",
  },
  {
    label: "Find a helpline",
    detail: "Outside the US — findahelpline.com lists free services by country.",
    href: "https://findahelpline.com",
  },
];

/**
 * What Dolly says when this fires.
 *
 * Not in her usual voice, and deliberately not astrological: the one thing the
 * model is told never to do here is explain it through a chart, so the
 * offline version must not either. Short, plain, and it does not diagnose,
 * promise or instruct — it says she noticed, that it matters, and where a
 * person is.
 */
export const CRISIS_MESSAGE =
  "I want to stop and say something properly. What you've written sounds heavy, and it's more than I'm able to help with — I'm not a person, and this isn't something to work through with astrology. Please talk to someone who can actually be there with you. If you're in immediate danger, contact your local emergency services.";

/** For the screen-reader live region, which cannot read a card's layout. */
export function crisisAnnouncement(): string {
  return `${CRISIS_MESSAGE} ${CRISIS_RESOURCES.map((r) => `${r.label}: ${r.detail}`).join(" ")}`;
}

/** A chat turn, as the memory fold receives it. */
export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

/**
 * Drop every turn that could carry a crisis disclosure before anything is
 * remembered: each user message that would show the support card, and the
 * reply that answered it. What someone says when they are struggling is not a
 * fact about them for Dolly to bring up later.
 */
export function withoutCrisisTurns<T extends ChatTurn>(turns: readonly T[]): T[] {
  const kept: T[] = [];
  let skipReply = false;
  for (const t of turns) {
    if (t.role === "user") {
      skipReply = mightNeedSupport(t.content);
      if (!skipReply) kept.push(t);
    } else if (skipReply) {
      skipReply = false;
    } else {
      kept.push(t);
    }
  }
  return kept;
}
