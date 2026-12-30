/**
 * Every line Mapped can send. All of them are Dolly.
 *
 * THE VOICE IS NOT A NEW ONE. Dolly already exists, and her persona is written
 * down in src/app/api/dolly/route.ts — that file is the source of truth and
 * this one follows it. The notifications had been coming from nobody in
 * particular, which is why they read like an app talking. She is:
 *
 *   - warm, direct, insightful; a wise friend, not a fortune teller
 *   - second person, always
 *   - real talk, not toxic positivity
 *   - conversational, like texting someone who knows you
 *   - funny, a little irreverent, occasionally blunt
 *   - never emoji
 *
 * THE RULE THAT MATTERS MOST is the one her prompt makes explicit: ground every
 * astrological point in real life. Not "your Moon in Scorpio means you feel
 * deeply" but "you probably have a hard time letting things go". The astrology
 * is the frame; their life is the content. Applied here, that is the difference
 * between "It goes backwards through your 7th house" and "conversations you
 * thought were finished aren't" — the first is about astrology, the second is
 * about a Tuesday.
 *
 * SHE CAN SAY "I". That is new, and it is the one place the evidence and the
 * persona agree loudly: a named narrator is what people screenshot, and the
 * largest headline dataset available found first-person SINGULAR strongly
 * positive while first-person plural was the one pronoun with a significant
 * negative effect. So "I left you a question" — never "we".
 *
 * TWO FAILURE MODES THIS WAS WRITTEN OUT OF, both caught by Taylor:
 *
 * HEDGING. The first draft cushioned nearly every line — "if you want one",
 * "worth knowing", "a good night to", "no pressure". Each is a small kindness;
 * thirty-seven of them read as timid. Dolly doesn't hedge. She says the thing.
 *
 * PROCEDURE. "Not a day for starting things. Wait 48 hours, then decide" is a
 * manual, not a person. She still tells you to sit tight — the difference is
 * whether she sounds like she's reading it off a card.
 *
 * Both are enforced by test, because a voice that lives only in a docstring
 * drifts by the third line somebody adds.
 *
 * SIX MECHANICAL RULES, which are not matters of taste:
 *
 * 1. THE SPECIFIC THING GOES IN THE TITLE. Apple Intelligence and Android 16
 *    both summarise and rank notifications before the person sees them, reading
 *    the opening. Say which planet, which moon, which house.
 * 2. TITLE <= 30 CHARACTERS, BODY <= 110. No OS enforces a limit; what exists is
 *    display truncation that varies by device, lock screen, app-name length and
 *    Android skin, so these sit at the conservative end of the vendor range.
 *    Enforced by test against the longest real substitutions.
 * 3. NO EMOJI. The largest study available — four billion notifications, 2025 —
 *    found the effect is category-dependent and NEGATIVE in the nearest category
 *    to this one. Enforced by test.
 * 4. SPECIFICITY COMES FROM THE CHART, NEVER FROM BEHAVIOUR. The line between
 *    personal and creepy is not how specific you are, it is whether the person
 *    can trace how you knew. A birth time they typed in is traceable. "You open
 *    this at 2am a lot" is equally accurate and reads as surveillance.
 * 5. NOTHING SENSITIVE ON THE LOCK SCREEN. Apple's own guidance: you cannot
 *    predict what someone is doing when a notification arrives. Assume a
 *    stranger is reading over their shoulder.
 * 6. NO URGENCY PRESSURE AND NO DOOM. "Hurry" and "don't miss" test well in
 *    retail and would poison a daily ritual. Enforced by test.
 *
 * Variants are chosen by what is TRUE, never at random — the old library picked
 * with pickRandom, which is how someone got told "tonight" on the wrong night.
 */

import type { NotificationCategory } from "./catalogue";

/** Limits for a push someone writes by hand on the admin page. */
export const MAX_TITLE = 30;
export const MAX_BODY = 110;

/**
 * Limits for the automatic alerts. Rewritten in Dec 2026 in plain, whole
 * sentences that say what the sky means for the reader and explain every
 * term, for someone who has never opened a chart (Taylor approved the style
 * on ten samples). That needs more room than the old one-liners: the lock
 * screen shows the first line or two, which is why the meaning comes first,
 * and the rest shows when the notification is opened.
 */
export const ALERT_MAX_TITLE = 50;
export const ALERT_MAX_BODY = 260;

export interface CopyTemplate {
  category: NotificationCategory;
  /** Named so the caller can ask for the variant that matches the facts. */
  variant: string;
  title: string;
  body: string;
}

/**
 * The angles written the way an astrologer says them.
 *
 * "Mercury opposes your Midheaven" is 30 characters and crowds the line;
 * "Mercury opposes your MC" is 23 and is also what people actually call it.
 */
export const SHORT_POINT: Record<string, string> = {
  Midheaven: "career point",
  Imum_Coeli: "home point",
  Ascendant: "rising sign",
  Descendant: "partner point",
  "North Node": "North Node",
  "South Node": "South Node",
};

export function shortPoint(name: string): string {
  return SHORT_POINT[name] ?? name;
}

/* ─── What things mean, in plain words ─── */

/** What each sign is about, said so someone new to astrology follows it. */
export const SIGN_MEANING: Record<string, { theme: string; newMoon: string; fullMoon: string }> = {
  Aries: { theme: "the sign of courage and fresh starts",
    newMoon: "choose something that takes a little nerve",
    fullMoon: "tempers and impatience may run high, so pick your battles" },
  Taurus: { theme: "the sign of comfort, money and the body",
    newMoon: "choose something that makes your days more comfortable or your money steadier",
    fullMoon: "money and comfort are on your mind, so notice what you're holding on to" },
  Gemini: { theme: "the sign of conversation and curiosity",
    newMoon: "choose something you want to learn or say",
    fullMoon: "news and conversations come to a head, so say what you mean" },
  Cancer: { theme: "the sign of home and family",
    newMoon: "choose something that makes home feel better",
    fullMoon: "feelings about the people closest to you may run high" },
  Leo: { theme: "the sign of creativity and being seen",
    newMoon: "choose something you'd be proud to show people",
    fullMoon: "you want to be noticed, so share the thing you made" },
  Virgo: { theme: "the sign of health, habits and details",
    newMoon: "choose one habit you want to build",
    fullMoon: "small problems you've ignored come up, so fix the one that bugs you most" },
  Libra: { theme: "the sign of relationships and fairness",
    newMoon: "choose something you want from a relationship",
    fullMoon: "something in a relationship comes to a head, so look for what's fair to you both" },
  Scorpio: { theme: "the sign of intimacy and deep feelings",
    newMoon: "choose something you're ready to be honest about",
    fullMoon: "feelings you've kept quiet come to the surface, so be honest with yourself" },
  Sagittarius: { theme: "the sign of travel, learning and big ideas",
    newMoon: "choose something that stretches you, like a trip or a class",
    fullMoon: "you want more freedom, so notice what feels too small for you now" },
  Capricorn: { theme: "the sign of hard work and long-term goals",
    newMoon: "choose something you can make steady progress on",
    fullMoon: "work and responsibility come to a head, so finish what you can and rest" },
  Aquarius: { theme: "the sign of friends, groups and doing things your own way",
    newMoon: "choose something that makes your life more your own",
    fullMoon: "friendships and groups come to a head, so notice who really shows up for you" },
  Pisces: { theme: "the sign of dreams, rest and intuition",
    newMoon: "choose something you've been dreaming about",
    fullMoon: "you may feel tired or tender, so rest and trust your gut" },
};

/** What each planet stands for, and what it means when it turns or moves. */
export const PLANET_MEANING: Record<string, {
  theme: string; area: string; retroLength: string; retroMeaning: string; retroAdvice: string;
  meets: string; sign: string;
}> = {
  Mercury: { theme: "communication and plans", area: "plans or conversations",
    retroLength: "three weeks", retroMeaning: "mix-ups in plans, texts and travel",
    retroAdvice: "Double-check the details, and save big contracts until it ends.",
    meets: "Say the thing you've been meaning to say.",
    sign: "so the way you think and talk shifts too" },
  Venus: { theme: "love and money", area: "love or money",
    retroLength: "six weeks", retroMeaning: "second thoughts about love, money and what you find beautiful",
    retroAdvice: "Hold off on big purchases and big changes to your look until it ends.",
    meets: "Make time for someone you love, or something beautiful.",
    sign: "so what you want in love and money shifts too" },
  Mars: { theme: "drive and energy", area: "your energy or a project",
    retroLength: "about ten weeks", retroMeaning: "low energy and old arguments coming back",
    retroAdvice: "Finish what's already underway before you take on anything new.",
    meets: "Use the burst of energy on something that matters, not on an argument.",
    sign: "so where you put your energy shifts too" },
  Jupiter: { theme: "luck and growth", area: "growth",
    retroLength: "four months", retroMeaning: "growth slowing down so you can look back at it",
    retroAdvice: "Review what you've built this year before you expand it.",
    meets: "This happens about once every 12 years, so say yes to the opportunity that shows up.",
    sign: "so the next year brings growth and luck there" },
  Saturn: { theme: "hard lessons", area: "a long-term plan",
    retroLength: "four and a half months", retroMeaning: "revisiting your responsibilities and long-term plans",
    retroAdvice: "Fix what isn't working in your commitments before you add new ones.",
    meets: "Expect more responsibility there, and take it seriously, because it pays off.",
    sign: "so the next few years there will ask more of you and give back more" },
  Uranus: { theme: "sudden change", area: "a change you wanted",
    retroLength: "five months", retroMeaning: "rethinking the changes you've made",
    retroAdvice: "Give recent big changes time to settle.",
    meets: "Expect something sudden there, and stay open to it.",
    sign: "so expect surprises and big changes there for years" },
  Neptune: { theme: "dreams and intuition", area: "a hope or a dream",
    retroLength: "five months", retroMeaning: "seeing clearly through something that felt confusing",
    retroAdvice: "Pay attention to what you notice about a situation you've been unsure of.",
    meets: "Things there may feel dreamy or unclear today, so check the facts before you decide.",
    sign: "so that part of life gets dreamier and harder to see clearly for years" },
  Pluto: { theme: "deep change and power", area: "a big personal change",
    retroLength: "five months", retroMeaning: "looking inward at power and control",
    retroAdvice: "Notice where you've been holding on too tightly.",
    meets: "Something there is changing for good, so let it.",
    sign: "so that part of life goes through a slow, deep change" },
};

/** What each point in someone's own chart is about. */
export const NATAL_MEANING: Record<string, string> = {
  Sun: "who you are at your core",
  Moon: "your feelings and what makes you feel safe",
  Mercury: "how you think and talk",
  Venus: "love and money",
  Mars: "your drive and your temper",
  Jupiter: "luck and growth",
  Saturn: "responsibility and discipline",
  Uranus: "how you change",
  Neptune: "your dreams",
  Pluto: "your power",
  "rising sign": "how you come across",
  Ascendant: "how you come across",
  "career point": "your career and reputation",
  Midheaven: "your career and reputation",
  "home point": "home and family",
  Imum_Coeli: "home and family",
  "partner point": "your partner",
  Descendant: "your partner",
  "North Node": "where your life is headed",
  "South Node": "old habits you're growing out of",
};

/** The part of life each house covers, by the ordinal the sender passes ("7th"). */
export const HOUSE_AREA: Record<string, string> = {
  "1st": "you and how you come across",
  "2nd": "money and what you value",
  "3rd": "conversations, errands and the people nearby",
  "4th": "home and family",
  "5th": "fun, romance and making things",
  "6th": "your routines and your health",
  "7th": "your partner and your closest one-on-one relationships",
  "8th": "trust, shared money and what you keep private",
  "9th": "travel, learning and big ideas",
  "10th": "your career and reputation",
  "11th": "friends and the groups you belong to",
  "12th": "rest and the things you keep to yourself",
};

/**
 * Fill in the plain-words slots from the plain facts, so a caller passes
 * [planet], [natal], [sign], [house] and [years] and the copy gets what they
 * mean too.
 */
function withMeanings(slots: Record<string, string | number>): Record<string, string | number> {
  const out: Record<string, string | number> = { ...slots };
  const sign = SIGN_MEANING[String(slots.sign ?? "")];
  if (sign) {
    out.signTheme ??= sign.theme;
    out.newMoonAdvice ??= sign.newMoon;
    out.fullMoonAdvice ??= sign.fullMoon;
  }
  const planet = PLANET_MEANING[String(slots.planet ?? "")];
  if (planet) {
    out.planetTheme ??= planet.theme;
    out.planetArea ??= planet.area;
    out.retroLength ??= planet.retroLength;
    out.retroMeaning ??= planet.retroMeaning;
    out.retroAdvice ??= planet.retroAdvice;
    out.meetsAdvice ??= planet.meets;
    out.signAdvice ??= planet.sign;
  }
  const natal = NATAL_MEANING[String(slots.natal ?? "")];
  if (natal) out.natalTheme ??= natal;
  const area = HOUSE_AREA[String(slots.house ?? "")];
  if (area) out.area ??= area;
  if (slots.years !== undefined && out.duration === undefined) {
    out.duration = Number(slots.years) <= 1 ? "about a year" : `about ${slots.years} years`;
  }
  return out;
}

/** Substitute [slot] placeholders. Unfilled slots are an error, not a blank. */
export function renderCopy(
  t: CopyTemplate,
  rawSlots: Record<string, string | number> = {},
): { title: string; body: string } {
  const slots = withMeanings(rawSlots);
  const fill = (s: string) =>
    s.replace(/\[(\w+)\]/g, (whole, key: string) => {
      const v = slots[key];
      if (v === undefined || v === null || v === "") {
        throw new Error(`notification copy "${t.category}/${t.variant}" has no value for [${key}]`);
      }
      return String(v);
    });
  return { title: fill(t.title), body: fill(t.body) };
}

export const COPY: CopyTemplate[] = [
  /* ── Job 01 · the sky ───────────────────────────────────────────────── */

  { category: "new_moon", variant: "default",
    title: "New moon in [sign] tonight",
    body: "A new moon starts the Moon's monthly cycle, so tonight is the night to pick one goal. This one is in [sign], [signTheme], so [newMoonAdvice]." },
  // The tradition puts a second beat about four days after the new moon: the
  // point where an intention is supposed to be acted on rather than set.
  { category: "new_moon_act", variant: "default",
    title: "Four days since the new moon",
    body: "It's been four days since the new moon, when you picked a goal. Take one real step on it today." },

  { category: "full_moon", variant: "named",
    title: "The [name] Moon is full tonight",
    body: "A full moon is when something that has been building for two weeks comes to a head. This one is in [sign], [signTheme], so [fullMoonAdvice]." },
  { category: "full_moon", variant: "default",
    title: "Full moon in [sign] tonight",
    body: "A full moon is when something that has been building for two weeks comes to a head. This one is in [sign], [signTheme], so [fullMoonAdvice]." },

  { category: "quarter_moon", variant: "first",
    title: "The Moon is half full",
    body: "The Moon is halfway to full, and this is where the goal you set at the new moon gets hard. Keep going on it if it still matters to you." },
  { category: "quarter_moon", variant: "last",
    title: "The Moon is half dark",
    body: "The Moon is a week away from the next new moon. Clear out one thing you don't need, so you have room for what comes next." },

  // Practitioners advise AGAINST initiating under an eclipse, which is the
  // opposite of the new-moon advice, so this must never reuse that language.
  { category: "eclipses", variant: "solar",
    title: "Solar eclipse in [sign]",
    body: "A solar eclipse is a new moon that blocks the Sun, and it often brings sudden news or changes. Hold off on big decisions for two days and let things settle." },
  // Lunar eclipses are read as culminations. Name the theme and leave the
  // choosing with them: announcing an ending on a lock screen is a prediction,
  // and it lands on whoever is already afraid it's true.
  { category: "eclipses", variant: "lunar",
    title: "Lunar eclipse in [sign]",
    body: "A lunar eclipse is a full moon in Earth's shadow, and astrologers see it as a time to let go of what's finished. You get to choose what that is." },
  { category: "eclipses", variant: "saros",
    title: "This eclipse has happened before",
    body: "This eclipse belongs to the same family as one in [year]. Think back to what was changing for you then, because similar themes tend to come up again." },

  // An eclipse season is 31-37 days of real astronomy, not an invented window.
  { category: "eclipse_season", variant: "default",
    title: "Eclipse season starts",
    body: "There will be [count] eclipses in the next five weeks, and eclipses tend to bring sudden changes. Keep your plans flexible until they pass." },

  // The station, not the retrograde span, is what the tradition holds to carry
  // weight, and it is two moments a cycle rather than three weeks of nagging.
  { category: "retrograde_stations", variant: "retrograde",
    title: "[planet] turns retrograde today",
    body: "For the next [retroLength], [planet] looks like it is moving backward, which astrologers link to [retroMeaning]. [retroAdvice]" },
  { category: "retrograde_stations", variant: "direct",
    title: "[planet] is moving forward again",
    body: "[planet] has looked like it was moving backward since [month], and from today it moves normally. If [planetArea] has felt stuck since then, you should feel it start to move." },
  { category: "retrograde_stations", variant: "direct-undated",
    title: "[planet] is moving forward again",
    body: "[planet] has looked like it was moving backward for weeks, and from today it moves normally. If [planetArea] has felt stuck, you should feel it start to move." },

  { category: "retrograde_shadow", variant: "clears",
    title: "[planet] is fully back on track",
    body: "[planet] is back where it was before it turned retrograde. Whatever got delayed around [planetArea] is clear to move ahead now." },

  { category: "mercury_retrograde", variant: "default",
    title: "Mercury turns retrograde today",
    body: "For the next three weeks, Mercury looks like it is moving backward, which astrologers link to mix-ups in plans, texts and travel. Double-check the details, and save big contracts until it ends." },

  { category: "major_ingresses", variant: "default",
    title: "[planet] moves into [sign]",
    body: "[planet] is the planet of [planetTheme], and it stays in each sign for [duration]. For you it lands in the part of your chart about [area], [signAdvice]." },
  // For someone with no birth time, whose chart has no houses to land in.
  { category: "major_ingresses", variant: "no-house",
    title: "[planet] moves into [sign]",
    body: "[planet] is the planet of [planetTheme], and it stays in each sign for [duration]. [sign] is [signTheme], so that's where most people will notice the change." },

  /* ── Job 02 · your chart ────────────────────────────────────────────── */

  { category: "transit_approaching", variant: "default",
    title: "[planet] is coming to your [natal]",
    body: "In four days, [planet], the planet of [planetTheme], reaches your [natal], the part of your chart about [natalTheme]. You have a few days to get ready." },

  { category: "major_transits", variant: "conjunction",
    title: "[planet] reaches your [natal] today",
    body: "[planet] is the planet of [planetTheme], and your [natal] is the part of your chart about [natalTheme]. [meetsAdvice]" },
  { category: "major_transits", variant: "opposition",
    title: "[planet] is opposite your [natal]",
    body: "Your [natal] is the part of your chart about [natalTheme], and [planet] is the planet of [planetTheme]. Expect someone or something to pull you the other way today, and look for the middle ground." },
  { category: "major_transits", variant: "square",
    title: "[planet] is putting pressure on your [natal]",
    body: "Your [natal] is the part of your chart about [natalTheme], and [planet] is the planet of [planetTheme]. Expect a test in that part of your life today, and take it slowly." },
  { category: "major_transits", variant: "trine",
    title: "[planet] is helping your [natal]",
    body: "Your [natal] is the part of your chart about [natalTheme], and [planet] is the planet of [planetTheme]. That part of your life comes easier today, so ask for what you want." },

  { category: "solar_return", variant: "default",
    title: "Happy astrological birthday",
    body: "At [time], the Sun is back in the exact spot it was in when you were born. Astrologers treat this as the start of your personal new year, so decide what you want from the next twelve months." },
  { category: "birthday_week", variant: "default",
    title: "Your astrological birthday is near",
    body: "In [days] days, the Sun gets back to the spot it was in when you were born, which starts your personal new year. Take a few minutes this week to think about what you want from it." },

  /* ── Job 03 · something of yours is waiting ─────────────────────────── */

  // She speaks as herself here, and only here — this is the one job where
  // something is being handed over rather than reported. The question itself
  // stays behind the tap; see rule 5.
  { category: "journal_checkin", variant: "transit",
    title: "[title]",
    body: "I left you a question about this one." },
  { category: "journal_checkin", variant: "lunation",
    title: "A question for tonight",
    body: "I left one in your journal. It's about the new moon." },
  { category: "journal_checkin", variant: "quiet",
    title: "Your journal's quiet",
    body: "Been a minute. I saved you a question for when you're ready." },

  { category: "practice_reminders", variant: "saved",
    title: "Tonight's ritual",
    body: "The [occasion] one you saved. Two minutes and you're done." },

  { category: "learning_reminder", variant: "default",
    title: "Your next lesson is ready",
    body: "It picks up where you left off. Nothing is counting days." },

  /* ── Lifecycle ──────────────────────────────────────────────────────── */

  { category: "re_engagement", variant: "first",
    title: "The sky moved",
    body: "Your chart's been busy while you were gone. Want the short version?" },
  { category: "re_engagement", variant: "second",
    title: "Still here",
    body: "Your chart didn't go anywhere. Neither did I." },
  { category: "re_engagement", variant: "last",
    title: "Last one",
    body: "I'll stop after this. It's all still here whenever you come back." },
];

/** The copy for one category and variant. Throws rather than sending nothing. */
export function copyFor(category: NotificationCategory, variant: string): CopyTemplate {
  const t = COPY.find((c) => c.category === category && c.variant === variant);
  if (!t) throw new Error(`no notification copy for ${category}/${variant}`);
  return t;
}

export function variantsFor(category: NotificationCategory): CopyTemplate[] {
  return COPY.filter((c) => c.category === category);
}
