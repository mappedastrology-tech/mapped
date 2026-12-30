/**
 * What the Insights tab says: every finding in the chart as a title, a one-line
 * answer and the longer text behind it. components/chart/InsightsTab draws them.
 */

import { ELEMENT_MISSING, ELEMENT_THEMES, GROUP_MEANS, HOUSE_THEMES, PLANET_THEMES, SIGN_THEMES, calledAs, planetThemes, planetsInShort } from "@/lib/chartWheel/themes";
import {
  type ChartAnalysis,
  type ChartPattern,
  type Planet,
} from "@/lib/chartAnalysis";
import {
  getPatternInterpretation,
  getCriticalDegreeInterpretation,
  getDignityInterpretation,
  getMoonPhaseInterpretation,
  getSectInterpretation,
  getElementBalanceInterpretation,
  getModalityBalanceInterpretation,
  getHouseEmphasisInterpretation,
  getRetrogradeInterpretation,
  getMutualReceptionInterpretation,
  getFinalDispositorInterpretation,
  getSingletonInterpretation,
  getUnaspectedInterpretation,
} from "@/lib/chartInsights";
import { SIGN_FULL } from "@/lib/knowledge";
import { DIGNITY_MEANS, DIGNITY_NAME } from "@/lib/chartWheel/words";
import type { Contradiction, Stellium } from "@/lib/contradictions";
import { emptyHouseReadings, EMPTY_HOUSES_INTRO } from "@/lib/emptyHouses";
import { degreeInSign } from "@/lib/astro/degrees";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** What a specific planet represents in one short phrase */
const PLANET_THEME: Record<string, string> = {
  Sun: "your identity",
  Moon: "your emotions",
  Mercury: "how you think and communicate",
  Venus: "what you love and value",
  Mars: "your drive and anger",
  Jupiter: "your sense of growth and luck",
  Saturn: "your discipline and fears",
  Uranus: "your need for freedom",
  Neptune: "your imagination and illusions",
  Pluto: "your deepest transformations",
  Chiron: "your core wound and healing gift",
  Lilith: "your raw, unfiltered side",
  "North Node": "where you're growing toward",
  "South Node": "what you're growing away from",
  "Ascendant": "how people first see you",
  "Midheaven": "your public reputation",
};

/** Get a specific, meaningful description for a planet pair + aspect type */
function pairDescription(p1: string, p2: string, aspect: string): string {
  const key = [p1, p2].sort().join("+");
  const asp = aspect.toLowerCase();

  // Planet-pair specific descriptions — concrete, behavioral, recognizable
  const PAIR_DESCRIPTIONS: Record<string, Record<string, string>> = {
    "Mars+Sun": {
      conjunction: "You don't deliberate — you decide and move. People notice your energy the moment you walk into a room. You'd rather apologize later than ask permission first.",
      opposition: "You want things but then sabotage yourself chasing them the wrong way. You might start a project with fire and then pick a fight that derails it.",
      trine: "When you want something, you just go get it. There's no gap between deciding and doing — you make it look easy even when it's not.",
      square: "You get in your own way. You'll commit to something and then do the exact thing that makes it harder — like snapping at the person you need on your side.",
      sextile: "You're good at backing up your intentions with action, but only when you actually pause and think about your approach first.",
    },
    "Mercury+Moon": {
      conjunction: "You process feelings by talking them out. You might call a friend at midnight to untangle how you feel, or write in your notes app when you can't sleep. Your mood changes how you think.",
      opposition: "Your gut says one thing and your brain says another. You'll feel strongly about something but then talk yourself out of it — or vice versa. Decision-making gets exhausting.",
      trine: "People come to you when they need to feel heard, because you naturally put emotions into words. You're the friend who texts exactly the right thing.",
      square: "You say the wrong thing when you're emotional. Your mouth runs ahead of your feelings, and you end up explaining yourself a lot — \"that's not what I meant.\"",
      sextile: "You can talk through how you feel, but it takes conscious effort. Journaling or voice memos help you connect what you're thinking to what you're actually feeling.",
    },
    "Moon+Sun": {
      conjunction: "What you feel is what people see — you can't fake it. When you're happy it's obvious, when you're upset everyone knows. There's no poker face here.",
      opposition: "The person you are at work and the person you are at home feel like different people. You might feel one way inside but perform something completely different.",
      trine: "You're emotionally consistent — people trust you because your outside matches your inside. You don't have a lot of internal conflict about who you are.",
      square: "What you need to feel safe and what you're trying to become keep bumping into each other. Growth feels uncomfortable because it means leaving your comfort zone.",
      sextile: "You're mostly at peace with yourself, but you do your best when you actively check in with how you're feeling instead of just pushing through.",
    },
    "Mercury+Sun": {
      conjunction: "You identify with your ideas — when someone disagrees with your opinion, it can feel personal. You're probably known for being articulate or having strong takes.",
      opposition: "You sometimes say things that don't represent who you actually are. Or you'll have a clear thought but struggle to express it in a way that lands.",
      trine: "Explaining yourself comes naturally. You can usually find the right words, and people tend to understand what you're about pretty quickly.",
      square: "There's a gap between what you mean and what you say. Misunderstandings happen more than they should, and you spend energy clarifying yourself.",
      sextile: "You communicate well when you take a beat before speaking. Your best writing and conversations happen when you're intentional, not reactive.",
    },
    "Sun+Venus": {
      conjunction: "People are drawn to you — there's a warmth that makes others want to be around you. You probably care a lot about aesthetics, whether that's how you dress, your space, or your Instagram.",
      opposition: "What you find beautiful and what you project outward don't always match. You might attract people who like a version of you that isn't the real one.",
      trine: "You have good taste and it shows without you trying. People find you likeable and you make spaces, outfits, and playlists that just work.",
      square: "You want to be liked so badly it sometimes costs you. You might agree with people you don't actually agree with, or buy things you can't afford to look a certain way.",
      sextile: "Your charm comes through when you relax. You have taste and warmth, but it shows best when you stop trying to perform and just be yourself.",
    },
    "Moon+Venus": {
      conjunction: "Comfort and beauty are the same thing for you. A messy room genuinely affects your mood. You probably have a very specific way you like your bed, your coffee, your space.",
      opposition: "What makes you feel safe and what you're attracted to are different things. You might pick partners who excite you but don't comfort you, or vice versa.",
      trine: "You create warmth wherever you go. Your home probably feels inviting, you give thoughtful gifts, and people relax around you.",
      square: "Your emotional needs and your romantic desires don't always agree. You might crave closeness but then feel suffocated, or want independence but feel lonely.",
      sextile: "Your relationships and emotional life support each other when you put care into both. Date nights, cooking together, shared rituals — small things matter a lot.",
    },
    "Jupiter+Saturn": {
      conjunction: "You dream big but always have a plan B. You're the person who researches every angle before committing, then goes all in. Cautious optimism is your default.",
      opposition: "Part of you wants to take the leap and part of you is making a spreadsheet about why you shouldn't. Every big decision feels like a tug-of-war.",
      trine: "You're naturally good at turning big ideas into real things. You can see the vision AND the steps to get there, which makes you surprisingly effective.",
      square: "You either overcommit and burn out, or overthink and miss the window. Finding the sweet spot between ambition and realism is your ongoing project.",
      sextile: "When you deliberately balance your optimism with your planning, you're unstoppable. But you have to consciously bring both to the table.",
    },
    "Neptune+Uranus": {
      conjunction: "This is a generational marker — your age group shares a blend of idealism and disruption. You grew up questioning systems and imagining alternatives that older generations hadn't considered.",
      opposition: "Your generation feels pulled between radical change and dreamy idealism. You want to fix the world but can't always agree on the vision.",
      trine: "Your generation combines innovation with imagination in a way that feels natural. New technology and creative vision go hand in hand for your age group.",
      square: "Your generation inherited tension between idealism and rebellion. You want change but the direction isn't always clear, which creates collective restlessness.",
      sextile: "Your generation has an easier time blending tech-forward thinking with compassion when you're intentional about it.",
    },
    "Chiron+Venus": {
      conjunction: "Love may be where your most tender spot lives. Some people with this aspect are drawn to people who confirm their worries about themselves, and others hold back from closeness because it feels risky.",
      opposition: "You may be drawn to people who touch an old sore spot. Some people with this aspect notice that the partner they can't stop thinking about is the one who stirs up something unresolved.",
      trine: "Art, beauty and real connection can do a lot for you. A good song, a kind gesture or a moment of closeness can help you relax a guard you have carried for a long time.",
      square: "Relationships can bring up old feelings. Some people with this aspect pull away when someone gets close, and others stay in a situation longer than they want to because leaving feels harder.",
      sextile: "Love can be genuinely healing for you, but only when you choose people who are safe enough to be vulnerable with. It doesn't happen by accident.",
    },
    "Mars+Venus": {
      conjunction: "When you want someone or something, you go after it hard. There's no slow burn for you — attraction and action happen at the same time.",
      opposition: "What you want and how you pursue it are at odds. You might come on too strong when you should be gentle, or hold back when you should make a move.",
      trine: "Your romantic and sexual energy are aligned. You flirt naturally, pursue gracefully, and generally know when to push and when to pull back.",
      square: "Passion creates drama in your love life. Arguments that turn into makeups, attractions that don't make logical sense, relationships that run hot and cold.",
      sextile: "When you balance desire with tenderness, your relationships thrive. The effort is in remembering that what you want and what you need aren't always the same.",
    },
    "North Node+South Node": {
      opposition: "This is built into every chart — it's the tension between your familiar patterns and where life is pushing you to grow. The South Node is your comfort zone, the North Node is your homework.",
      conjunction: "Your past and future direction are unusually aligned. The skills you already have are pointing you where you need to go.",
    },
    "Mars+Saturn": {
      conjunction: "You have incredible endurance but you feel blocked a lot. It's like driving with the parking brake on — all that power, held back. When you finally let it go, you're unstoppable.",
      opposition: "You alternate between forcing things and giving up. The middle ground — steady, patient effort — is what works best but feels hardest.",
      trine: "You're naturally disciplined about effort. You can train for months, grind through tedious work, and still show up the next day. Other people burn out where you keep going.",
      square: "Things may sometimes feel like they take twice as long as they should, and authority can be a sore point. That friction can also build real toughness over time.",
      sextile: "You work best with structure. Give yourself deadlines, routines, and clear goals and your energy flows. Without them you feel scattered.",
    },
    "Jupiter+Sun": {
      conjunction: "You naturally take up space. People see you as confident, generous, maybe a little much. You think big and expect things to work out — and they often do.",
      opposition: "You inflate yourself in some areas and deflate in others. You might oversell your abilities, or feel like a fraud despite real accomplishments.",
      trine: "Good things tend to find you. Not because you're lucky, but because your optimism makes you say yes to things others pass on — and it pays off.",
      square: "You overcommit, overpromise, or overestimate what you can handle. Your ambition writes checks your schedule can't cash, and you end up stretched thin.",
      sextile: "Opportunities come when you actively put yourself out there. You have to show up for the luck to find you, but when you do, things tend to expand.",
    },
    "Moon+Saturn": {
      conjunction: "You may be the one who holds things together when others fall apart. Some people with this aspect learned to keep their feelings to themselves, and it helps to make room for them on purpose.",
      opposition: "You feel guilty about your own needs. Taking a sick day, asking for help, crying in front of someone — it all feels like weakness, even though it isn't.",
      trine: "You handle hard times better than most. While others spiral, you get quiet and figure it out. People trust you in a crisis because you're steady.",
      square: "You suppress your feelings until they come out sideways — as control, criticism, or withdrawing. Learning to say 'I need something' is your ongoing edge.",
      sextile: "You can access your emotions when you create space for them. Therapy, journaling, long walks — you need a structured container to let yourself feel.",
    },
    "Mercury+Venus": {
      conjunction: "You have a way with words when it comes to aesthetics, compliments, and smoothing things over. Your texts are well-crafted. You probably agonize over the right emoji.",
      opposition: "What you think is right and what you want are in tension. You'll know a relationship isn't working but keep it going because it feels good.",
      trine: "You say sweet things naturally and mean them. You're good at making people feel appreciated, and your taste in music, art, and words tends to be solid.",
      square: "You sugarcoat things when you should be honest, or blurt out something harsh when you meant to be kind. Diplomacy is a skill you're still sharpening.",
      sextile: "When you take time to choose your words, you communicate with both honesty and grace. Writing a card, picking the right song — small gestures are your strength.",
    },
    "Pluto+Sun": {
      conjunction: "You're intense and people feel it. You don't do small talk well, but you're the person others come to when they need someone who won't flinch at the hard stuff.",
      opposition: "Power dynamics follow you. You either take control or give it away completely — finding equal footing is the work.",
      trine: "You reinvent yourself periodically and it doesn't break you. Where others fear change, you shed old versions of yourself and keep going.",
      square: "Control is your thing. You either grip too tight or rebel against anyone who tries to control you. Trust doesn't come easy, but when it does it's total.",
      sextile: "You handle deep change well when you see it coming. Planned transitions — new city, new career, ending something that isn't working — suit you.",
    },
    "Moon+Pluto": {
      conjunction: "Your feelings don't have a dimmer switch — they're either off or all the way up. You notice what people aren't saying, you sense the undercurrent in a room, and you can't do surface-level anything.",
      opposition: "You swing between needing intense closeness and needing total space. Partners may feel like you're pulling them in and then shutting them out.",
      trine: "You recover from emotional hits that would flatten other people. Breakups, loss, betrayal — you go deep into the pain and come back stronger.",
      square: "Jealousy, possessiveness, or fear of abandonment come up more than you'd like. The feelings are real but they can take over if you don't catch them.",
      sextile: "Deep emotional processing comes naturally when you give yourself the tools — therapy, honest conversations, sitting with discomfort instead of running from it.",
    },
    "Mars+Pluto": {
      conjunction: "When you commit to something, your intensity is almost scary. You don't half-do anything. This makes you incredibly effective but can intimidate people around you.",
      opposition: "You clash with authority or anyone who tries to control you. Power struggles at work, with family, in relationships — they keep showing up until you find a healthier way to handle them.",
      trine: "You can endure things that would break most people. Long-haul projects, grueling physical challenges, emotional endurance — you have reserves others don't.",
      square: "Anger may build up quietly for you. Some people with this aspect hold it in until it comes out all at once, so finding regular, safe ways to release it can help.",
      sextile: "Your intensity is an asset when channeled deliberately. High-stakes situations, competitive environments, and difficult projects actually bring out your best.",
    },
    "Neptune+Sun": {
      conjunction: "You're highly empathetic but your sense of self can be slippery. You absorb other people's moods, and sometimes you're not sure which feelings are yours.",
      opposition: "You idealize things — people, jobs, places — and then feel crushed when reality doesn't match. Learning to love what's real instead of what's imagined is key.",
      trine: "You're naturally creative and spiritually attuned. Music, art, nature, meditation — these aren't hobbies for you, they're how you stay connected to yourself.",
      square: "You struggle with escapism. Whether it's daydreaming, scrolling, drinking, or just checking out — you retreat when reality gets uncomfortable.",
      sextile: "Your imagination enhances your life when you ground it in something real — a creative project, a spiritual practice, helping someone tangibly.",
    },
    "Moon+Neptune": {
      conjunction: "You feel everything — other people's sadness, the mood of a room, the energy of a song. It's beautiful but exhausting. You need a lot of alone time to decompress.",
      opposition: "You confuse your feelings with other people's feelings, or with what you wish you felt. Figuring out what YOU actually need, separate from everyone else, is ongoing work.",
      trine: "Your intuition is genuinely useful. You get gut feelings about people and situations that usually turn out right. Trusting that instinct serves you well.",
      square: "You absorb emotions like a sponge and then don't know why you're anxious or sad. Boundaries — emotional ones, not just physical — are essential for you.",
      sextile: "Your intuition works well when you pair it with something grounding — a walk, a journal entry, a conversation with someone practical.",
    },
    "Saturn+Sun": {
      conjunction: "You tend to take responsibility seriously. Some people with this aspect took on a lot from an early age, and many are very capable while still wondering whether they have done enough.",
      opposition: "You want to be taken seriously but feel like the rules are stacked against you. Authority figures are either mentors or obstacles — rarely neutral.",
      trine: "You tend to build things that last. Your work ethic is quiet and steady, and the results tend to add up over the years.",
      square: "You're your own harshest critic. No matter what you accomplish, there's a voice that says it should have been more, sooner, better. That voice is lying.",
      sextile: "Discipline and ambition serve you when you use them consciously, but you have to actively choose rest too. You're not a machine, even if you sometimes try to be.",
    },
    "Mars+Mercury": {
      conjunction: "You're sharp-tongued and quick. You win arguments, finish other people's sentences, and get impatient when someone takes forever to make their point.",
      opposition: "You think one thing and do another. Or you'll have a plan and then act impulsively in the opposite direction. Your brain and your body are on different schedules.",
      trine: "You think fast and act fast. You're good in emergencies, great at debates, and you can make decisions under pressure without freezing.",
      square: "You argue. A lot. Not always out loud — sometimes it's internal — but your mind is always sparring with something. Learning when to engage and when to let it go is key.",
      sextile: "You communicate best when the stakes are real. Small talk bores you, but give you something meaningful to debate or solve and you come alive.",
    },
    "Jupiter+Venus": {
      conjunction: "You love big. Big gestures, big pleasures, big generosity. You're the one who picks up the check, plans the party, and gives gifts people actually want.",
      opposition: "You want everything and struggle to prioritize. The fancy dinner AND the savings account, the exciting person AND the stable one. Choosing feels like losing.",
      trine: "Good things come to you in love and money more easily than most. Not because you're passive, but because you attract abundance naturally.",
      square: "You overdo it. Too much spending, too much eating, too much saying yes. Moderation isn't fun for you, but it's the thing that keeps the good stuff sustainable.",
      sextile: "Generosity pays off for you when it's deliberate. Random acts of kindness, thoughtful gifts, hosting friends — putting love into action brings it back to you.",
    },
    "Chiron+Sun": {
      conjunction: "Your tender spot may be part of how people know you. Some people with this aspect have come through something hard, and others come to them because they can tell.",
      opposition: "Some people with this aspect notice that jobs, people and challenges keep returning to the same sore spot. Each round can be a chance to handle it a little differently.",
      trine: "What you have been through can give you real understanding. You may notice things about life that people with an easier road have not had to learn.",
      square: "A tender spot and your ambitions can rub against each other. Some people with this aspect notice a voice asking 'who am I to do this?' right when they are about to take a step forward.",
      sextile: "Growth tends to come when you choose it on purpose, through honest reflection, creative work, or talking with someone you trust, such as a counselor.",
    },
    "Chiron+Moon": {
      conjunction: "Your feelings about being cared for may be tender. Some people with this aspect give a lot of care to others and find it hard to accept care themselves.",
      opposition: "Your emotional needs and a tender spot can get tangled together. You might want comfort and still find it hard to ask for it.",
      trine: "Caring for others is how you heal. You're naturally good at emotional support, and giving it repairs something in you too.",
      square: "Being vulnerable can feel exposing for you. Being seen when you are not okay, crying in front of someone or asking for help may take real courage.",
      sextile: "You heal through emotional honesty, but you have to choose it actively. Safe relationships and intentional emotional risks are what move you forward.",
    },
    "Saturn+Venus": {
      conjunction: "You take love seriously — maybe too seriously. You might feel like you have to earn affection, or that relationships require constant work to be real.",
      opposition: "You want connection but duty keeps getting in the way. You cancel plans for work, choose responsibility over fun, and then wonder why you feel lonely.",
      trine: "You build real, lasting relationships. Not the flashy kind — the kind where someone shows up for you at 3am or stays through the boring years.",
      square: "Love may sometimes feel like something you have to earn. Some people with this aspect doubt they are lovable even when the evidence says otherwise, and building that trust takes time.",
      sextile: "Love gets better as you get older. Your relationships improve with time and intention — the steady, reliable kind of love suits you.",
    },
    "Sun+Uranus": {
      conjunction: "You can't do normal. The 9-to-5, the expected path, the way everyone else does it — it physically doesn't work for you. You need your own lane.",
      opposition: "You want freedom AND belonging, which creates whiplash. You commit to something and then feel trapped, or you stay free and feel untethered.",
      trine: "Your weirdness is your strength. The things that made you feel different growing up become your biggest assets as an adult.",
      square: "You blow things up when they get too stable. Quitting a good job, ending a fine relationship, moving across the country on a whim — you disrupt your own life.",
      sextile: "You thrive when you build some freedom into your structure. Freelance schedules, unconventional arrangements, flex time — you need room to breathe.",
    },
    "Mercury+Saturn": {
      conjunction: "You think carefully and thoroughly. You're not the fastest speaker but when you talk, it's well-considered. You might have felt like a slow learner early on, but you outpace everyone over time.",
      opposition: "Doubt undercuts your ideas. You'll have a good thought and then immediately find three reasons it won't work. Analysis paralysis is real for you.",
      trine: "You're a natural planner. Lists, outlines, pro-con charts — you think in organized structures and it serves you well in school, work, and life.",
      square: "You second-guess yourself constantly. Your inner critic edits every thought before it leaves your mouth, which makes you careful but also exhaustingly cautious.",
      sextile: "Clear thinking comes when you give yourself structure — time-blocking, outlines, studying. An organized environment unlocks your best ideas.",
    },
    "Jupiter+Moon": {
      conjunction: "You feel everything BIG. Joy is ecstatic, sadness is devastating, hope is boundless. Your emotional range is wider than most people's and you need room for all of it.",
      opposition: "You swing between emotional excess and emotional distance. One day you're adopting every stray cat, the next you need everyone to leave you alone.",
      trine: "You bounce back from hard times better than most. Your emotional resilience is genuine — you grieve, then find something to be grateful for, then keep going.",
      square: "You make emotional promises you can't keep. You'll commit to helping everyone and then feel overwhelmed, or your optimism covers up real problems that need attention.",
      sextile: "Your emotional life expands when you actively nurture it — travel, new experiences, learning. Stagnation is what makes you moody, not the hard stuff.",
    },
  };

  const pairDesc = PAIR_DESCRIPTIONS[key]?.[asp];
  if (pairDesc) return pairDesc;

  // Fallback: build a planet-specific description with concrete language
  const t1 = PLANET_THEME[p1] || p1.toLowerCase();
  const t2 = PLANET_THEME[p2] || p2.toLowerCase();

  const aspectVerbs: Record<string, string> = {
    conjunction: `The part of you that handles ${t1} and the part that handles ${t2} are wired together — you can't activate one without the other showing up.`,
    opposition: `${capitalize(t1)} and ${t2} are on opposite ends of your chart. In practice, you swing between the two — leaning into one means neglecting the other for a while.`,
    trine: `${capitalize(t1)} and ${t2} work together without you having to think about it. This is a natural strength you probably take for granted.`,
    square: `${capitalize(t1)} and ${t2} are in constant friction. It's uncomfortable but it's also what pushes you to actually do something about both.`,
    sextile: `${capitalize(t1)} and ${t2} can support each other, but only when you actively bring them together. It's a skill, not an accident.`,
    quincunx: `${capitalize(t1)} and ${t2} don't naturally understand each other. You have to keep making small adjustments — it never fully clicks, but you get better at it.`,
  };

  return aspectVerbs[asp] || `${capitalize(t1)} and ${t2} are linked in your chart — each one colors how the other shows up in your life.`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function ordinalHouse(n: number): string {
  const ordinals: Record<number, string> = {
    1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th", 6: "6th",
    7: "7th", 8: "8th", 9: "9th", 10: "10th", 11: "11th", 12: "12th",
  };
  return ordinals[n] || `${n}th`;
}

function signName(abbr: string): string {
  return SIGN_FULL[abbr] || abbr;
}

/**
 * Break a reading into paragraphs.
 *
 * The interpretations arrive as one long string — six or seven sentences with
 * nothing between them — and were rendered as a single block. Stacked ten
 * cards deep that is a wall, and the eye has nowhere to rest or resume. This
 * does not touch a word of the copy; it only decides where the breaks go.
 *
 * Any breaks the copy already carries are honoured as written. Otherwise
 * sentences are grouped in pairs, which is short enough to scan and long
 * enough that a reading does not turn into a list of disconnected lines.
 */
export function toParagraphs(text: string): string[] {
  const authored = text.split(/\n+/).map((t) => t.trim()).filter(Boolean);
  if (authored.length > 1) return authored;

  const sentences = text.match(/[^.!?]+[.!?]+["')\]]*\s*/g);
  if (!sentences || sentences.length < 4) return [text.trim()];

  const out: string[] = [];
  for (let i = 0; i < sentences.length; i += 2) {
    out.push(sentences.slice(i, i + 2).join("").trim());
  }
  // A single trailing sentence reads as an afterthought; fold it back.
  if (out.length > 1 && (out[out.length - 1].match(/[.!?]/g) ?? []).length === 1 && out[out.length - 1].length < 90) {
    out[out.length - 2] = `${out[out.length - 2]} ${out.pop()}`;
  }
  return out;
}

// ─── 1. Chart Patterns ────────────────────────────────────────────────────────

/* ─── Plain-language glossaries ─── */

const PLANET_MEANING: Record<string, string> = {
  "Sun": "your core identity and ego",
  "Moon": "your emotions and inner needs",
  "Mercury": "how you think and communicate",
  "Venus": "how you love and what you value",
  "Mars": "your drive, anger, and ambition",
  "Jupiter": "where you seek growth and abundance",
  "Saturn": "where you face limits and build discipline",
  "Uranus": "where you rebel and seek freedom",
  "Neptune": "your imagination, spirituality, and blind spots",
  "Pluto": "where you transform and confront power",
  "Chiron": "your deepest wound and how you heal others through it",
  "North Node": "the direction your life is growing toward",
  "South Node": "old patterns you're learning to move beyond",
  "Lilith": "your raw, unfiltered side that refuses to conform",
};

const SIGN_MEANING: Record<string, string> = {
  "Aries": "bold, impulsive, action-first energy",
  "Taurus": "steady, sensual, security-seeking energy",
  "Gemini": "curious, restless, quick-thinking energy",
  "Cancer": "nurturing, protective, emotionally deep energy",
  "Leo": "expressive, proud, attention-seeking energy",
  "Virgo": "analytical, service-oriented, perfectionist energy",
  "Libra": "harmonizing, relationship-focused, justice-seeking energy",
  "Scorpio": "intense, secretive, all-or-nothing energy",
  "Sagittarius": "adventurous, philosophical, freedom-loving energy",
  "Capricorn": "ambitious, disciplined, legacy-building energy",
  "Aquarius": "unconventional, humanitarian, big-picture energy",
  "Pisces": "intuitive, compassionate, boundary-dissolving energy",
};

const HOUSE_MEANING: Record<number, string> = {
  1: "your identity and how you present yourself",
  2: "your money, possessions, and self-worth",
  3: "your communication, siblings, and daily environment",
  4: "your home, family, and emotional roots",
  5: "your creativity, romance, and self-expression",
  6: "your daily routines, health, and work habits",
  7: "your partnerships and one-on-one relationships",
  8: "shared resources, intimacy, and transformation",
  9: "your beliefs, higher learning, and long-distance travel",
  10: "your career, public reputation, and legacy",
  11: "your friendships, communities, and hopes for the future",
  12: "your subconscious, solitude, and hidden patterns",
};

/** What does a wound (Chiron) in this sign actually feel like? */
const CHIRON_IN_SIGN: Record<string, string> = {
  "Aries": "asserting yourself or putting yourself first may feel uncomfortable, so you might hold back or push harder than you mean to",
  "Taurus": "your sense of worth or security may feel shaky at times, even when things are going well",
  "Gemini": "you may worry that your ideas or your voice will not be taken seriously, so you might over-explain or go quiet",
  "Cancer": "a feeling of emotional safety may be something you long for, so you might care for everyone else or find it hard to let others care for you",
  "Leo": "being seen and being overlooked can both feel uncomfortable, so recognition may feel exciting and exposing at once",
  "Virgo": "you may hold yourself to very high standards and find it hard to feel satisfied with your own work",
  "Libra": "you may work hard to keep the peace, sometimes at the cost of your own needs",
  "Scorpio": "trust may be something you give carefully, so you might want deep connection and still guard yourself",
  "Sagittarius": "questions about meaning and belief may weigh on you, and you might swing between strong faith and doubt",
  "Capricorn": "you may feel that your achievements never quite count, even when you work harder than anyone",
  "Aquarius": "you may feel different from the people around you while still wanting a community",
  "Pisces": "other people's feelings may affect you strongly, and boundaries can be hard to hold",
};

/** What does a wound (Chiron) showing up in this house look like in daily life? */
const CHIRON_IN_HOUSE: Record<number, string> = {
  1: "This tends to show up in how you present yourself. You might feel self-conscious about being fully seen.",
  2: "This tends to show up around money and self-worth. You might undercharge, feel guilty about wanting nice things, or link your value to what you earn.",
  3: "This tends to show up in everyday conversations. You might feel talked over or misunderstood at times.",
  4: "This tends to show up around home and family. You might long for a place that feels fully like home.",
  5: "This tends to show up when you create, perform or fall in love. You might hold back out of worry that it will not be good enough.",
  6: "This tends to show up in daily work and routines. You might push yourself hard or feel that you are never doing quite enough.",
  7: "This tends to show up in your closest relationships. You might worry about being too much or not enough for someone.",
  8: "This tends to show up around intimacy, shared money and deep trust. Letting someone all the way in may take time.",
  9: "This tends to show up around beliefs, education and travel. You might question whether your view of the world is valid.",
  10: "This tends to show up in your career and public life. You might feel that your achievements never fully count.",
  11: "This tends to show up in friendships and groups. You might wonder whether you truly belong.",
  12: "This tends to show up in your private inner life. You might carry feelings that are hard to name.",
};

/** What does a specific planet feel like when it's under pressure (as a t-square apex)? Keyed by planet, uses sign+house for specificity. */
function apexFeeling(planet: string, sign: string, house: number | null): string {
  if (planet === "Chiron") {
    const signFeel = CHIRON_IN_SIGN[sign] || "there may be a tender spot that is hard to put into words";
    const houseFeel = CHIRON_IN_HOUSE[house || 0] || "";
    return `Because Chiron is the focal point of this pattern, it centers on a tender spot: ${signFeel}. ${houseFeel} The other two planets keep drawing attention to it, which can be uncomfortable. Many people find that working with it over time makes them good at helping others with the same thing.`;
  }
  if (planet === "Moon") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because your Moon is the apex, your emotional life absorbs all the pressure. You might feel emotionally squeezed — like your needs are always complicated by competing demands${hm ? `, especially around ${hm}` : ""}. ${sign === "Scorpio" ? "With Moon in Scorpio, you feel everything intensely and don't let anyone see it." : sign === "Cancer" ? "With Moon in Cancer, you absorb everyone else's emotions on top of your own." : sign === "Capricorn" ? "With Moon in Capricorn, you try to tough it out and handle your feelings like a task — but they don't work that way." : sign === "Aries" ? "With Moon in Aries, you react first and process later — the emotional pressure comes out as flashes of anger or impatience." : `With Moon in ${sign}, your emotional responses take on a ${(SIGN_MEANING[sign] || "").split(",")[0] || sign.toLowerCase()} quality.`} You need to actively protect your peace because this pattern won't give it to you for free.`;
  }
  if (planet === "Sun") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because your Sun is the apex, your identity is under constant pressure. You might struggle with who you really are versus who the competing demands in your life want you to be${hm ? `, especially around ${hm}` : ""}. It's exhausting — but it forges an unusually strong, tested sense of self. People who haven't earned their identity the hard way can't always relate to the depth you bring.`;
  }
  if (planet === "Mars") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because Mars is the apex, your drive and temper take the hit. You might swing between pushing too hard and burning out, or between aggression and paralysis${hm ? `, particularly around ${hm}` : ""}. ${sign === "Scorpio" ? "Mars in Scorpio means this pressure goes underground — you hold it in until it erupts." : sign === "Aries" ? "Mars in Aries means you act first and deal with consequences later — the pressure makes you impulsive but also incredibly fast." : sign === "Capricorn" ? "Mars in Capricorn means you channel the pressure into relentless ambition — you won't stop until you've built something undeniable." : `Mars in ${sign} colors this with ${(SIGN_MEANING[sign] || "").split(",")[0] || sign.toLowerCase()} energy.`} The friction makes you restless but also genuinely driven in a way that coasters never are.`;
  }
  if (planet === "Venus") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because Venus is the apex, your relationships and values absorb all the tension. You might feel like love is always complicated — like you're choosing between what you want and what you think you should want${hm ? `, especially in ${hm}` : ""}. The friction refines your taste and deepens your capacity for love, but it rarely feels easy.`;
  }
  if (planet === "Mercury") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because Mercury is the apex, your mind never rests. You might overthink, second-guess yourself, or feel like your words are always being tested${hm ? `, particularly around ${hm}` : ""}. The upside: the constant pressure makes you a sharper, more nuanced communicator and thinker than most people will ever be.`;
  }
  if (planet === "Saturn") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because Saturn is the apex, you feel like you're always hitting walls and having to prove yourself${hm ? `, especially around ${hm}` : ""}. The pressure from the other two planets makes you disciplined out of necessity, not choice. It's heavy — but it builds real, lasting competence that people who had it easy simply don't have.`;
  }
  if (planet === "Jupiter") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because Jupiter is the apex, your sense of meaning and growth absorbs the pressure. You might overcommit, over-promise, or feel like you can never expand enough${hm ? ` in the area of ${hm}` : ""}. The friction pushes you toward genuine wisdom rather than surface-level optimism — you earn your beliefs.`;
  }
  if (planet === "Pluto") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because Pluto is the apex, power dynamics and transformation are your pressure point${hm ? `, concentrated around ${hm}` : ""}. You might feel like you're constantly being forced to let go of control or confront uncomfortable truths. The friction gives you unusual psychological depth — you understand what most people avoid looking at.`;
  }
  if (planet === "Neptune") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because Neptune is the apex, your ideals and imagination absorb the hit${hm ? `, especially around ${hm}` : ""}. You might struggle with disillusionment when reality doesn't match your vision, or escape into fantasy when the tension gets too much. But the friction also gives you extraordinary creative sensitivity and spiritual depth.`;
  }
  if (planet === "Uranus") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because Uranus is the apex, your need for freedom and independence takes the pressure${hm ? `, especially in ${hm}` : ""}. You might feel like you're constantly being forced to break free or do things differently, even when you'd rather fit in. The friction makes you a natural innovator who can't settle for conventional.`;
  }
  if (planet === "North Node") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because your North Node is the apex, your life direction is being constantly pushed by the other two planets${hm ? `, pulling you toward growth in ${hm}` : ""}. It can feel like the universe won't let you stay comfortable — every time you settle, something disrupts it and nudges you forward.`;
  }
  if (planet === "South Node") {
    const hm = house ? HOUSE_MEANING[house] : "";
    return `Because your South Node is the apex, old habits and patterns absorb the tension${hm ? `, particularly around ${hm}` : ""}. You might keep falling back into familiar behaviors even as life pressures you to evolve. The friction is ultimately trying to move you beyond what's comfortable.`;
  }
  return `The tension concentrates here — it's uncomfortable, but it's where you develop real competence and depth over time.`;
}

/** What does having a pile-up of planets in this sign actually feel like in daily life? */
function stelliumSignFeeling(sign: string, planets: string[]): string {
  const count = planets.length;
  const SIGN_FEEL: Record<string, string> = {
    "Aries": `Having ${count} planets in Aries means you're wired to go first, move fast, and figure things out by doing — not planning. You're impatient with slowness and hate being told to wait. You probably start a lot of projects, speak before you think, and get bored once the novelty wears off. But you also have incredible courage and an ability to act when everyone else is frozen.`,
    "Taurus": `Having ${count} planets in Taurus means comfort, stability, and the physical world are absolutely central to who you are. You need things you can touch, taste, and rely on. Change makes you anxious, not because you're weak, but because your entire system is built for consistency. You're probably stubborn in ways that frustrate people — but also loyal and dependable in ways they can't live without.`,
    "Gemini": `Having ${count} planets in Gemini means your mind is always running. You're curious about everything, bored by repetition, and probably juggling multiple interests, projects, or conversations at once. People might call you scattered — but you're actually processing more information than most people can handle. You learn by talking, and you need constant mental stimulation or you check out.`,
    "Cancer": `Having ${count} planets in Cancer means your emotional life runs the show. You feel things deeply, remember everything, and your home and family are the center of your universe. You might come across as tough or funny on the outside, but inside you're processing everyone's emotions — including your own. You need a safe space to retreat to, and you'll build one no matter where you are.`,
    "Leo": `Having ${count} planets in Leo means self-expression, recognition, and creativity are non-negotiable for you. You need to be seen, appreciated, and doing something that feels meaningful and special. This isn't vanity — it's your actual life force. When you're not creating or performing or leading, something dies inside. You're generous, dramatic, and impossible to ignore.`,
    "Virgo": `Having ${count} planets in Virgo means your mind is always analyzing, organizing, and trying to improve things. You notice what's wrong before you notice what's right. You hold yourself to impossibly high standards, and you probably do the same to others (even if you don't say it out loud). You're the person who quietly fixes things, notices the details, and feels guilty when you rest.`,
    "Libra": `Having ${count} planets in Libra means relationships and fairness are the center of your world. You think in pairs, you hate conflict, and you can see every side of every argument — which makes decisions agonizing. You need beauty, harmony, and partnership to feel whole. People might think you're indecisive, but really you're weighing every option because you genuinely care about getting it right.`,
    "Scorpio": `Having ${count} planets in Scorpio means you experience life at maximum intensity. You don't do anything halfway — when you're in, you're ALL in, and when you're done, you're gone. You see through people's facades and you can't stand anything fake or shallow. Trust matters enormously to you, and a breach of it can be very hard to get past. You're private, powerful, and transforming constantly — even when it hurts.`,
    "Sagittarius": `Having ${count} planets in Sagittarius means freedom, meaning, and adventure are what you live for. You need a big-picture reason for everything — routine without purpose makes you restless. You're probably blunt, optimistic, and always looking at the next horizon. You'd rather be uncomfortably free than comfortably trapped. Rules feel like suggestions, and you learn by living, not studying.`,
    "Capricorn": `Having ${count} planets in Capricorn means ambition, structure, and achievement define you. You're playing a long game that most people can't even see. You take responsibility seriously — maybe too seriously. Success matters to you, not for status, but because you need to build something that proves you earned your place.`,
    "Aquarius": `Having ${count} planets in Aquarius means you think differently from almost everyone around you. You see systems, patterns, and possibilities that others miss. You care deeply about fairness and the bigger picture, sometimes at the expense of personal warmth. You probably felt like an outsider growing up — and part of you still does. You don't follow trends; you accidentally start them.`,
    "Pisces": `Having ${count} planets in Pisces means you feel everything — yours, theirs, the room's, the world's. Your boundaries are thin and your imagination is enormous. You might retreat into art, music or daydreams when reality gets too heavy. You understand suffering intuitively, and people come to you when they need someone who truly gets it. You're more perceptive than people realize.`,
  };
  return (SIGN_FEEL[sign] || `Having ${count} planets in ${sign} means this sign's energy dominates your personality in a way that's hard to miss.`) + "\n\n";
}

/** What does having a pile-up of planets in this house actually feel like? */
function stelliumHouseFeeling(house: number, planets: string[]): string {
  const count = planets.length;
  const HOUSE_FEEL: Record<number, string> = {
    1: `Having ${count} planets in your 1st house means everything starts with YOU. Your personality, appearance, and first impressions dominate your life. You're someone people notice immediately — for better or worse, you can't blend in. Your sense of self is complex because so many different parts of your psyche are fighting to define "who you are."`,
    2: `Having ${count} planets in your 2nd house means money, possessions, and self-worth are central to your story. You probably think about finances and security more than most people. Your relationship with what you own and what you're worth (not just financially, but as a person) is intense and complicated.`,
    3: `Having ${count} planets in your 3rd house means your mind and your words are where all the action is. You're probably always reading, writing, texting, talking, or learning something. Siblings, neighbors, and your immediate environment play outsized roles in your life. Your brain never really shuts off.`,
    4: `Having ${count} planets in your 4th house means home and family are everything to you. Your childhood, your parents, and your emotional roots shape every other part of your life. You need a home base that feels safe — without it, nothing else works. Family dynamics (whether loving or complicated) are the story of your life.`,
    5: `Having ${count} planets in your 5th house means creativity, romance, and self-expression are your whole world. You need to create, perform, or play to feel alive. Love affairs, children, hobbies, art — these aren't side activities for you, they're the main event. You probably fall hard and create obsessively.`,
    6: `Having ${count} planets in your 6th house means daily routines, work, and health consume your attention. You're probably very particular about how you do things — your system for getting through the day matters more to you than most people would understand. You show love through service and you feel best when you're useful.`,
    7: `Having ${count} planets in your 7th house means relationships are the center of your universe. You discover who you are through other people — partners, close friends, even rivals. Being alone for long stretches probably feels wrong. Your partnerships are intense and complicated because so much of your energy pours into them. The people you choose to be with define your life more than almost anything else.`,
    8: `Having ${count} planets in your 8th house means you live in the deep end. Intimacy, shared money, psychological intensity, power dynamics, death and rebirth — these aren't topics you avoid, they're your daily reality. You've probably been through more transformative experiences than most people your age. Nothing about your inner life is surface-level.`,
    9: `Having ${count} planets in your 9th house means meaning, truth, and the big picture are what drive you. You need a philosophy, a belief system, or a quest. Travel, higher education, and exposure to different cultures and ideas aren't luxuries — they're necessities for your sanity. You're always asking "why" and "what does this all mean."`,
    10: `Having ${count} planets in your 10th house means career, reputation, and legacy are where your energy concentrates. You're ambitious — probably more than you let on. What you're known for publicly matters deeply to you. You've probably been thinking about your "life's work" since you were young, even if you couldn't name it.`,
    11: `Having ${count} planets in your 11th house means community, friendship, and the future are your world. You're drawn to groups, causes, and big-picture visions. Your friend circle isn't casual — it's central to who you are. You probably care more about making the world better than about personal glory, even though that's also complicated.`,
    12: `Having ${count} planets in your 12th house means your inner life is enormous — and mostly invisible to others. You're processing things beneath the surface that most people never access: subconscious patterns, spiritual experiences, hidden grief, transcendent creativity. You need solitude to function, and you're more psychically sensitive than you might admit.`,
  };
  return (HOUSE_FEEL[house] || `Having ${count} planets in your ${ordinalHouse(house)} house means this area of life dominates your chart in an extremely concentrated way.`) + "\n\n";
}

/** Look up a planet's sign + house from the planets array, with plain-language meanings */
function planetInfo(planets: Planet[], name: string): {
  sign: string; house: number | null; planetMeaning: string; signMeaning: string; houseMeaning: string;
} {
  const p = planets.find((pl) => pl.name === name);
  const sign = p ? signName(p.sign) : "";
  const house = p?.house ? parseInt(p.house, 10) : null;
  return {
    sign,
    house,
    planetMeaning: PLANET_MEANING[name] || name.toLowerCase(),
    signMeaning: SIGN_MEANING[sign] || "",
    houseMeaning: house ? (HOUSE_MEANING[house] || "") : "",
  };
}

/** Generate a personalized, beginner-friendly interpretation for a chart pattern */
function personalizePattern(pattern: ChartPattern, planets: Planet[]): string {
  const type = pattern.type;

  if (type === "t-square") {
    const apex = pattern.details.apex;
    const others = pattern.planets.filter((p) => p !== apex);
    const apexInfo = planetInfo(planets, apex);
    const p1Info = planetInfo(planets, others[0]);
    const p2Info = planetInfo(planets, others[1]);

    // Build a narrative synthesis, not a glossary
    let text = "";

    // Explain what a t-square IS first
    text += `A t-square means three planets are locked in a triangle of friction — two are in opposition (pulling you in opposite directions) and both square a third planet (the apex), which bears the brunt of the pressure.\n\n`;

    // Now explain THEIR specific one as a story
    text += `In your chart, the two opposing forces are:\n\n`;
    text += `• ${others[0]} in ${p1Info.sign || "your chart"}`;
    if (p1Info.house) text += `, ${ordinalHouse(p1Info.house)} house`;
    text += ` — this is ${p1Info.planetMeaning}`;
    if (p1Info.signMeaning) text += `, filtered through ${p1Info.signMeaning}`;
    if (p1Info.houseMeaning) text += `. It plays out in the area of ${p1Info.houseMeaning}`;
    text += `.\n\n`;

    text += `• ${others[1]} in ${p2Info.sign || "your chart"}`;
    if (p2Info.house) text += `, ${ordinalHouse(p2Info.house)} house`;
    text += ` — this is ${p2Info.planetMeaning}`;
    if (p2Info.signMeaning) text += `, filtered through ${p2Info.signMeaning}`;
    if (p2Info.houseMeaning) text += `. It plays out in the area of ${p2Info.houseMeaning}`;
    text += `.\n\n`;

    text += `These two are in opposition — they want different things and you feel pulled between them.\n\n`;

    text += `All that tension funnels into ${apex}`;
    if (apexInfo.sign) text += ` in ${apexInfo.sign}`;
    if (apexInfo.house) text += `, ${ordinalHouse(apexInfo.house)} house`;
    text += ` — ${apexInfo.planetMeaning}`;
    if (apexInfo.houseMeaning) text += `, specifically in the area of ${apexInfo.houseMeaning}`;
    text += `.\n\n`;

    // Synthesize what it actually FEELS like — using sign+house-specific descriptions
    text += `What this feels like: `;
    text += apexFeeling(apex, apexInfo.sign, apexInfo.house);

    return text;
  }

  if (type === "stellium") {
    const isSign = pattern.details.locationType === "sign";
    const houseNum = !isSign ? parseInt(pattern.details.location.replace(/\D/g, ""), 10) || null : null;
    const houseMeaning = houseNum ? (HOUSE_MEANING[houseNum] || "") : "";
    const signFull = isSign ? signName(pattern.details.location) : "";
    // Friendly display name — "Scorpio" for sign, "your 7th house" for house
    const locDisplay = isSign ? signFull : `your ${ordinalHouse(houseNum || 0)} house`;

    const planetDescs = pattern.planets.map((p) => {
      const info = planetInfo(planets, p);
      return `• ${p} — ${info.planetMeaning}`;
    });

    let text = `You have ${pattern.planets.length} planets together in ${locDisplay}`;
    if (houseNum && houseMeaning) text += ` (the area of ${houseMeaning})`;
    text += `. Many charts have a group like this, and it shows where a lot of your attention goes.\n\n`;

    // Explain what it FEELS like in concrete terms
    if (isSign && signFull) {
      text += stelliumSignFeeling(signFull, pattern.planets);
    } else if (houseNum) {
      text += stelliumHouseFeeling(houseNum, pattern.planets);
    }

    text += `Here's what each planet brings to this pile-up:\n\n${planetDescs.join("\n")}\n\n`;

    // Blend the actual planets' themes so a Sun/Mercury/Pluto stellium reads
    // differently from a Moon/Venus/Jupiter one in the same sign.
    const meanings = pattern.planets
      .map((p) => PLANET_MEANING[p])
      .filter((m): m is string => Boolean(m));
    const blendList =
      meanings.length >= 2
        ? meanings.length === 2
          ? `${meanings[0]} and ${meanings[1]}`
          : `${meanings.slice(0, -1).join(", ")}, and ${meanings[meanings.length - 1]}`
        : "";

    text += `What this means in practice: `;
    if (blendList) {
      text += `it's specifically ${blendList} that are all wired into ${locDisplay}. These aren't separate dials you can adjust one at a time — turn one and the others move with it. `;
    } else {
      text += `imagine ${pattern.planets.length} people all trying to talk at once in the same room — that's your inner life around ${(houseNum ? houseMeaning : signFull) || "this area"}. `;
    }
    text += `You can build real depth here. `;
    text += `But it also means other parts of life can feel underdeveloped by comparison. `;
    text += `The key is to lean into this as your superpower while deliberately giving attention to the areas that don't come as naturally.`;
    return text;
  }

  if (type === "grand-trine") {
    const element = pattern.details.element || "the same element";
    const ELEMENT_FEEL: Record<string, string> = {
      fire: "action, inspiration, and confidence. Things you try in these areas tend to work without much struggle — you have natural charisma, enthusiasm, and the ability to motivate yourself and others",
      earth: "practical matters, material stability, and getting things done. You have a natural ability to build, earn, and create tangible results without overthinking it",
      air: "thinking, communicating, and connecting with people. Ideas come easily to you, social situations feel natural, and you can see patterns and connections that others miss",
      water: "emotions, intuition, and deep understanding. You read people effortlessly, feel your way through situations accurately, and have a natural emotional intelligence that others envy",
    };

    const planetDescs = pattern.planets.map((p) => {
      const info = planetInfo(planets, p);
      let desc = `• ${p} (${info.planetMeaning})`;
      if (info.sign) desc += ` in ${info.sign}`;
      if (info.house) desc += `, ${ordinalHouse(info.house)} house — ${info.houseMeaning}`;
      return desc;
    });

    let text = `A grand trine means three planets form a perfect flowing triangle — energy circulates easily between them with no friction. It's a rare gift.\n\n`;
    text += `Yours is in ${element}:\n\n${planetDescs.join("\n")}\n\n`;
    text += `What this feels like: ${ELEMENT_FEEL[element.toLowerCase()] || "things flow naturally in this area"}. `;
    text += `The risk with a grand trine is complacency — because it comes so easily, you might never push yourself to fully develop this talent. `;
    text += `If you deliberately invest in these areas, what's already effortless becomes extraordinary.`;
    return text;
  }

  if (type === "grand-cross") {
    const planetDescs = pattern.planets.map((p) => {
      const info = planetInfo(planets, p);
      let desc = `• ${p} (${info.planetMeaning})`;
      if (info.sign) desc += ` in ${info.sign}`;
      if (info.house) desc += `, ${ordinalHouse(info.house)} house — ${info.houseMeaning}`;
      return desc;
    });
    let text = `A grand cross is one of the most intense patterns possible — four planets are locked in a box of tension, each one pulling against all the others. No matter which direction you turn, something pushes back.\n\n`;
    text += `Your four points:\n\n${planetDescs.join("\n")}\n\n`;
    text += `What this feels like: every time you resolve one problem, another flares up. ${pattern.planets[0]} and ${pattern.planets[2]} pull you one way, ${pattern.planets[1]} and ${pattern.planets[3]} pull the other — and all four create friction with each other. `;
    text += `There's no easy release valve. It's genuinely exhausting, and people who don't have this pattern can't fully understand the pressure. `;
    text += `But grand cross people develop extraordinary resilience and multi-dimensional competence. You learn to hold contradictions because you have no other choice — and that ability is rare and powerful.`;
    return text;
  }

  if (type === "yod") {
    const apex = pattern.details.apex;
    const others = pattern.planets.filter((p) => p !== apex);
    const apexInfo = planetInfo(planets, apex);
    const p1Info = planetInfo(planets, others[0]);
    const p2Info = planetInfo(planets, others[1]);

    let text = `A yod is called the "finger of fate." Two planets work together easily and both point their energy at a third planet from awkward angles. That third planet feels a persistent, nagging compulsion to act, change, or evolve — like fate keeps tapping you on the shoulder.\n\n`;
    text += `The finger points at: ${apex} (${apexInfo.planetMeaning})`;
    if (apexInfo.sign) text += ` in ${apexInfo.sign}`;
    if (apexInfo.house) text += `, ${ordinalHouse(apexInfo.house)} house — ${apexInfo.houseMeaning}`;
    text += `.\n\n`;
    text += `Pushing it forward:\n`;
    text += `• ${others[0]} (${p1Info.planetMeaning})`;
    if (p1Info.sign) text += ` in ${p1Info.sign}`;
    if (p1Info.house) text += `, ${ordinalHouse(p1Info.house)} house — ${p1Info.houseMeaning}`;
    text += `\n`;
    text += `• ${others[1]} (${p2Info.planetMeaning})`;
    if (p2Info.sign) text += ` in ${p2Info.sign}`;
    if (p2Info.house) text += `, ${ordinalHouse(p2Info.house)} house — ${p2Info.houseMeaning}`;
    text += `\n\n`;
    text += `What this feels like: you have a persistent, hard-to-explain sense that something about ${apexInfo.houseMeaning || apexInfo.planetMeaning} needs to change. `;
    text += `It's not a crisis — it's more like a quiet, lifelong redirect. People with yods often feel drawn toward a specific calling or mission that they can't easily articulate but can't ignore either.`;
    return text;
  }

  if (type === "kite") {
    const planetDescs = pattern.planets.map((p) => {
      const info = planetInfo(planets, p);
      let desc = `• ${p} (${info.planetMeaning})`;
      if (info.sign) desc += ` in ${info.sign}`;
      if (info.house) desc += `, ${ordinalHouse(info.house)} house — ${info.houseMeaning}`;
      return desc;
    });
    let text = `A kite is one of the best patterns you can have. Three of your planets flow together effortlessly (natural talent), and a fourth planet adds just enough tension to give that talent a purpose and a direction. Talent + motivation in one package.\n\n`;
    text += `Your kite:\n\n${planetDescs.join("\n")}\n\n`;
    text += `What this feels like: you have genuine natural ability in these areas AND a built-in drive to actually use it. `;
    text += `Many naturally talented people coast because nothing pushes them. You have the push built in — a specific goal, tension, or relationship that channels all that effortless ability into real results.`;
    return text;
  }

  if (type === "mystic-rectangle") {
    const planetDescs = pattern.planets.map((p) => {
      const info = planetInfo(planets, p);
      let desc = `• ${p} (${info.planetMeaning})`;
      if (info.sign) desc += ` in ${info.sign}`;
      if (info.house) desc += `, ${ordinalHouse(info.house)} house — ${info.houseMeaning}`;
      return desc;
    });
    let text = `A mystic rectangle is a balanced structure — it has real tension (planets pulling in opposite directions) but also natural outlets (planets that help resolve that tension). Think of it as a bridge that holds weight precisely because the forces balance each other.\n\n`;
    text += `Your rectangle:\n\n${planetDescs.join("\n")}\n\n`;
    text += `What this feels like: you have real tensions in your life — genuine push-pull between competing needs — but you also have natural channels for resolving them. `;
    text += `Where other people get stuck in conflict, you find practical, creative solutions almost instinctively. `;
    text += `This pattern gives you an unusual ability to turn friction into something productive rather than destructive.`;
    return text;
  }

  // Fallback to generic
  return getPatternInterpretation(type)?.detail || "";
}

/** The four halves of the chart, as the end of "your only planet …". */
const HALF: Record<string, string> = { above: "in the top half of your chart", below: "in the bottom half of your chart", east: "in the left half of your chart", west: "in the right half of your chart" };

/** Which angular house is this planet in? Returns readable label. */
const ANGULAR_HOUSE_ROLE: Record<number, string> = {
  1: "your 1st house — how you present yourself and your identity",
  4: "your 4th house — home, family, and emotional foundations",
  7: "your 7th house — partnerships and close relationships",
  10: "your 10th house — career, reputation, and public life",
};

/** Cadent house meaning for beginner context */
const CADENT_HOUSE_ROLE: Record<number, string> = {
  3: "your 3rd house — everyday communication, siblings, and learning",
  6: "your 6th house — daily routines, health habits, and work ethic",
  9: "your 9th house — beliefs, higher education, and exploration",
  12: "your 12th house — your inner world, dreams, and subconscious",
};

// ─── The findings ─────────────────────────────────────────────────────────────

export interface Finding {
  key: string;
  /** The planets it is about, drawn beside it. */
  bodies?: string[];
  title: string;
  /** The answer, in a line. */
  line: string;
  /** What the planets, signs or houses it names stand for, then what that means here, a paragraph to a line. It shows without a tap. */
  about: string;
  /** The longer text, one part to a heading. */
  parts: { label?: string; text: string }[];
}

const HARD_PATTERNS = new Set(["t-square", "grand-cross", "yod"]);
const FLOWING_PATTERNS = new Set(["grand-trine", "kite", "mystic-rectangle"]);
const COUNT = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const andList = (l: string[]) => l.join(", ").replace(/, ([^,]+)$/, " and $1");

/** Each pull between two signs, in a line. Keyed by the theme in lib/contradictions. */
export const TENSION_LINE: Record<string, string> = {
  "Intensity vs. Freedom": "One wants closeness, one wants space",
  "Control vs. Detachment": "One holds on, one steps back",
  "Depth vs. Lightness": "One wants to go deep, one wants to keep moving",
  "Security vs. Adventure": "One wants steady, one wants new",
  "Tradition vs. Revolution": "One likes the familiar, one likes change",
  "Heart vs. Head": "One feels it, one thinks it through",
  "Softness vs. Structure": "One wants comfort, one wants discipline",
  "Self vs. Others": "One wants to lead, one wants to agree",
  "Order vs. Surrender": "One organizes, one lets go",
  "Details vs. Big Picture": "One checks everything, one looks far ahead",
  "Discipline vs. Expression": "One holds back, one wants to shine",
  "Caution vs. Risk": "One plans, one leaps",
};
/** "Self vs. Others" as "Self and others". */
const themeName = (theme: string) => { const [a, b] = theme.split(" vs. "); return b ? `${a} and ${b === "Big Picture" ? "the big picture" : b.toLowerCase()}` : theme; };

/** "One wants closeness, one wants space" said about the two planets themselves: the line keeps their order. */
const bothSides = (c: Contradiction) => {
  const [a, b] = (TENSION_LINE[c.theme] ?? "").split(", one ").map((x) => x.replace(/^One /, ""));
  const side = (p: string, sign: string, does?: string) => `${calledAs(p)} stands for ${PLANET_THEMES[p]?.short ?? "a part of you"}, and yours is in ${signName(sign)}${does ? `, so that side of you ${does}` : ""}.`;
  return `${side(c.planet1, c.sign1, a)} ${side(c.planet2, c.sign2, b)}`;
};
export const tensionFindings = (list: Contradiction[]): Finding[] => list.map((c, i) => ({
  key: `tension-${i}`, bodies: [c.planet1, c.planet2], title: themeName(c.theme),
  about: bothSides(c),
  line: TENSION_LINE[c.theme] ?? `${c.planet1} in ${signName(c.sign1)}, ${c.planet2} in ${signName(c.sign2)}`,
  parts: [{ label: `${c.planet1} in ${signName(c.sign1)} and ${c.planet2} in ${signName(c.sign2)}`, text: c.summary }],
}));

/** How two linked planets sit, and what that does. */
const LINK: Record<string, [string, string]> = {
  conjunction: ["side by side", "They act as one"], opposition: ["opposite each other", "They pull opposite ways"],
  trine: ["in easy flow", "They work together easily"], square: ["in friction", "They rub against each other"],
  sextile: ["in cooperation", "They help each other when you try"], quincunx: ["at an awkward angle", "They take some adjusting"],
  semisquare: ["in mild friction", "They nag at each other"], sesquiquadrate: ["in building tension", "The strain builds slowly"],
  quintile: ["in a creative link", "They spark ideas"], biquintile: ["in a creative link", "They spark ideas"],
};
const POINTS = new Set(["North Node", "South Node", "Lilith", "Chiron", "Ceres", "Pallas", "Juno", "Vesta", "Part of Fortune", "Vertex"]);
/** The closest links between planets, the tightest first. */
export function linkFindings(analysis: ChartAnalysis): (Finding & { together: string })[] {
  // Two planets lead over a point such as Lilith, however tight.
  const point = (p: string) => (POINTS.has(p) ? 1 : 0);
  return [...analysis.tightAspects].sort((a, b) => Math.max(point(a.p1), point(a.p2)) - Math.max(point(b.p1), point(b.p2)) || a.orb - b.orb).map((t) => {
    const [how, does] = LINK[t.aspect.toLowerCase()] ?? [t.aspect, "They color each other"];
    return {
      key: `link-${t.p1}-${t.p2}`, bodies: [t.p1, t.p2], title: `${t.p1} and ${t.p2}`, together: `${t.p1} and ${t.p2}, ${how}`, line: does, about: planetsInShort([t.p1, t.p2]),
      parts: [{ label: `${capitalize(how)}, ${t.orb.toFixed(1)}° from exact`, text: pairDescription(t.p1, t.p2, t.aspect) }],
    };
  });
}

/** What each kind of standout degree means for the themes just named. */
const DEGREE_MEANS: Record<string, string> = {
  "last call": "Yours is at the very end of its sign, so you may feel in a hurry about these.",
  "fresh start": "Yours has only just entered its sign, so you may feel like a beginner with these, and keen to learn.",
  "turning point": "Astrologers link this degree with first steps, so starting something here can feel like a big moment.",
  "power degree": "Astrologers link this degree with staying power, so once you commit to something here, you tend to stick with it.",
  "crossroads": "Astrologers link this degree with choices, so you may often have to pick between two good options here.",
};
const SUN_MEANS: Record<string, string> = {
  cazimi: "Yours is almost exactly where the Sun is, which astrologers count as a quiet strength.",
  combust: "Yours is so close to the Sun that this can feel like just who you are, and you may not notice it until someone points it out.",
};
/** What else is particular to this chart. */
export function chartFindings(analysis: ChartAnalysis, planets: Planet[], stelliums: Stellium[]): Finding[] {
  const out: Finding[] = [];
  // The full meaning the first time a planet comes up, and a short one after that.
  const told = new Set<string>(), lone = new Set<string>();
  const themes = (p: string) => { const again = told.has(p); told.add(p); return again ? planetsInShort([p]) : planetThemes(p); };
  // A planet that stands alone says its full meaning on its own card, whatever came before.
  const aloneThemes = (p: string) => { const again = lone.has(p); lone.add(p); told.add(p); return again ? planetsInShort([p]) : planetThemes(p); };
  const signThemes = (sign: string) => (SIGN_THEMES[sign] ? `${signName(sign)}'s themes are ${SIGN_THEMES[sign].is}. They show up ${SIGN_THEMES[sign].day}.` : "");
  for (const m of analysis.mutualReceptions) {
    const t = getMutualReceptionInterpretation(m.planet1, signName(m.sign1), m.planet2, signName(m.sign2));
    out.push({ key: `mr-${m.planet1}-${m.planet2}`, bodies: [m.planet1, m.planet2], title: `${m.planet1} and ${m.planet2}`, line: "They help each other, from each other's signs", about: planetsInShort([m.planet1, m.planet2]), parts: [{ label: "Mutual reception", text: t.summary }] });
  }
  for (const s of stelliums) {
    out.push({ key: `sign-${s.sign}`, bodies: s.planets.slice(0, 3), title: `${COUNT[s.planets.length]} in ${signName(s.sign)}`, line: andList(s.planets), about: `A group of three or more like this is called a stellium.\n${signThemes(s.sign)}`, parts: [{ text: s.summary }] });
  }
  analysis.patterns.forEach((p, i) => {
    const t = getPatternInterpretation(p.type), detail = personalizePattern(p, planets), names = andList(p.planets);
    const house = p.type === "stellium" && p.details.locationType !== "sign" ? parseInt(p.details.location.replace(/\D/g, ""), 10) || 0 : 0;
    const kind = p.type === "stellium" ? "Concentration" : HARD_PATTERNS.has(p.type) ? "Hard pattern" : FLOWING_PATTERNS.has(p.type) ? "Flowing pattern" : "Pattern";
    const title = p.type === "stellium" ? `${COUNT[p.planets.length]} ${house ? `in your ${ordinalHouse(house)} house` : `in ${signName(p.details.location)}`}` : t?.title || p.type;
    const apex = p.details.apex, element = p.details.element?.toLowerCase();
    const about = p.type === "stellium" ? (house && HOUSE_THEMES[house] ? `This house is about ${HOUSE_THEMES[house].is}. It shows up ${HOUSE_THEMES[house].day}.` : signThemes(p.details.location))
      : apex ? `${themes(apex)}\nThe other two are what push on it. ${planetsInShort(p.planets.filter((x) => x !== apex))}`
      : element && ELEMENT_THEMES[element] ? `${GROUP_MEANS[element]} Those things tend to come easily to you.\n${planetsInShort(p.planets)}`
      : planetsInShort(p.planets);
    out.push({
      key: `pattern-${i}`, about, bodies: (p.details.apex ? [p.details.apex, ...p.planets.filter((x) => x !== p.details.apex)] : p.planets).slice(0, 3), title,
      line: p.type === "t-square" ? `${names}, with the pressure on ${p.details.apex}` : p.type === "grand-trine" ? `${names}, all in ${p.details.element} signs` : names,
      parts: [...(t?.summary ? [{ label: kind, text: t.summary }] : []), { text: detail }],
    });
  });
  if (analysis.finalDispositor) {
    const t = getFinalDispositorInterpretation(analysis.finalDispositor);
    out.push({ key: "dispositor", bodies: [analysis.finalDispositor], title: t.title, line: `${analysis.finalDispositor} has the last word`, about: themes(analysis.finalDispositor), parts: [{ label: "Final dispositor", text: t.summary }] });
  }
  analysis.singletons.forEach((s, i) => {
    const t = getSingletonInterpretation(s.planet, s.type);
    const kind = ({ cardinal: "starter", fixed: "sustainer", mutable: "adapter" } as Record<string, string>)[s.value.toLowerCase()] ?? s.value;
    out.push({ key: `single-${i}`, bodies: [s.planet], title: t.title, line: `${s.planet} is your only planet ${s.type === "hemisphere" ? HALF[s.value] : `in ${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind} sign`}`, about: `${aloneThemes(s.planet)}\n${analysis.singletons.findIndex((x) => x.planet === s.planet) === i ? `${GROUP_MEANS[kind.toLowerCase()] ?? ""} ${calledAs(s.planet)} is the only one you have there, so it counts for more.\n${PLANET_THEMES[s.planet]?.extra ?? ""}` : `${GROUP_MEANS[kind.toLowerCase()] ?? ""} It counts for more here too.`}`.trim(), parts: [{ label: "Singleton", text: t.summary }] });
  });
  for (const p of analysis.unaspectedPlanets) {
    const t = getUnaspectedInterpretation(p);
    out.push({ key: `alone-${p}`, bodies: [p], title: t.title, line: `${p} has no close links`, about: `${aloneThemes(p)}\nOn its own, it works separately from your other planets. ${PLANET_THEMES[p]?.alone ?? ""}`.trim(), parts: [{ label: "Unaspected", text: t.summary }] });
  }
  for (const c of analysis.combustPlanets) {
    const line = c.type === "cazimi" ? "At the heart of the Sun, which makes it strong" : c.type === "combust" ? `So close that your ${c.planet} feels like part of who you are` : `Close enough that the Sun outshines your ${c.planet}`;
    const name = c.type === "cazimi" ? "Cazimi" : c.type === "combust" ? "Combust" : "Under the beams";
    out.push({ key: `sun-${c.planet}`, bodies: [c.planet, "Sun"], title: `${c.planet} and the Sun`, line, about: `${planetsInShort([c.planet])} ${SUN_MEANS[c.type] ?? "Yours is close to the Sun, so it can take some effort to get this across to people."}`, parts: [{ label: `${name}, ${c.distanceFromSun.toFixed(1)}° from the Sun`, text: `${c.planet} is ${planetInfo(planets, c.planet).planetMeaning}. ${getCriticalDegreeInterpretation(c.type, c.planet, "").summary}` }] });
  }
  for (const c of analysis.criticalDegrees) {
    const t = getCriticalDegreeInterpretation(c.type, c.planet, signName(c.sign)), info = planetInfo(planets, c.planet);
    // One planet can stand out for two reasons, such as 0° of Cancer.
    const same = out.find((f) => f.key === `degree-${c.planet}`);
    if (same) { same.line += ` and ${t.title.toLowerCase()}`; same.about += ` ${DEGREE_MEANS[t.title.toLowerCase()] ?? ""}`; same.parts.push({ label: t.title, text: t.summary }); continue; }
    out.push({
      key: `degree-${c.planet}`, bodies: [c.planet], title: `${c.planet} at ${degreeInSign(c.position)}° ${signName(c.sign)}`, line: `A degree that stands out: ${t.title.toLowerCase()}`, about: `${themes(c.planet)}\n${DEGREE_MEANS[t.title.toLowerCase()] ?? ""}`.trim(),
      parts: [{ text: `${c.planet} is ${info.planetMeaning}.${info.house ? ` It sits in your ${ordinalHouse(info.house)} house${info.houseMeaning ? ` (${info.houseMeaning})` : ""}.` : ""}` }, { label: t.title, text: t.summary }],
    });
  }
  return out;
}

/** What a planet's strength means for the themes just named. */
const STRENGTH_MEANS: Record<string, string> = {
  domicile: "Yours come naturally, and other people may ask you for help with them.", exaltation: "Yours are among your best strengths, so trust yourself with them.",
  detriment: "Yours take more effort, and you often end up finding your own way of doing them.", fall: "Yours can feel harder than they look for other people, and practice makes a real difference.",
};
const BEST_FIRST = ["domicile", "exaltation", "detriment", "fall"];
export function strengthFindings(analysis: ChartAnalysis, planets: Planet[]): { headline: string; rows: Finding[] } {
  const notable = analysis.dignities.filter((d) => d.dignity !== "peregrine").sort((a, b) => BEST_FIRST.indexOf(a.dignity) - BEST_FIRST.indexOf(b.dignity));
  const home = notable.filter((d) => d.dignity === "domicile").map((d) => d.planet), high = notable.filter((d) => d.dignity === "exaltation").map((d) => d.planet);
  const the = (l: string[]) => andList(l.map((p) => (p === "Sun" || p === "Moon" ? `the ${p}` : p))).replace(/^t/, "T");
  const headline = home.length ? `${the(home)} ${home.length > 1 ? "are" : "is"} right at home`
    : high.length ? `${the(high)} ${high.length > 1 ? "are" : "is"} at ${high.length > 1 ? "their" : "its"} best`
    : notable.length === 1 ? `${the([notable[0].planet])} works harder` : `${COUNT[notable.length]} planets work harder`;
  return {
    headline,
    rows: notable.map((d) => {
      const info = planetInfo(planets, d.planet), t = getDignityInterpretation(d.planet, d.dignity, signName(d.sign));
      return {
        key: `dignity-${d.planet}`, bodies: [d.planet], title: `${d.planet} in ${signName(d.sign)}`, line: `${DIGNITY_NAME[d.dignity]}: ${DIGNITY_MEANS[d.dignity]}`, about: `${planetThemes(d.planet)}\n${STRENGTH_MEANS[d.dignity] ?? ""}`.trim(),
        parts: [{ text: `${d.planet} is ${info.planetMeaning}. Yours is in ${signName(d.sign)}${info.signMeaning ? `, with ${info.signMeaning}` : ""}${info.house ? `. It sits in your ${ordinalHouse(info.house)} house${info.houseMeaning ? ` (${info.houseMeaning})` : ""}` : ""}.` }, { text: t.summary }],
      };
    }),
  };
}

const ELEMENT_WAY: Record<string, string> = { fire: "quick to act", earth: "practical and steady", air: "quick to connect ideas", water: "led by feeling" };
const MODE_WAY: Record<string, string> = { cardinal: "start things", fixed: "keep things going", mutable: "adapt" };
export function balanceFindings({ elementBalance: el, modalityBalance: mo }: ChartAnalysis) {
  const lead = el.dominant.length <= 2 ? el.dominant : [];
  const missing = el.lacking.length ? `No planets in ${andList(el.lacking)} signs` : "";
  const mode = mo.dominant.length && mo.dominant.length <= 2 ? `You ${mo.dominant.map((m) => MODE_WAY[m]).join(" and you ")}` : "You do a bit of each";
  return {
    headline: lead.length ? `${capitalize(andList(lead))} ${lead.length > 1 ? "lead" : "leads"}` : "An even mix",
    elements: (["fire", "air", "earth", "water"] as const).map((name) => ({ name, count: el[name] })),
    mix: { key: "mix", title: "What the mix means", line: capitalize([lead.map((e) => ELEMENT_WAY[e]).join(", "), missing && (lead.length ? missing.replace(/^N/, "n") : missing)].filter(Boolean).join(", ")) || "No one element runs the show", about: el.lacking.map((e) => ELEMENT_MISSING[e]).filter(Boolean).join(" ") || "You have at least one planet in every element, so you can call on all four.", parts: [{ text: getElementBalanceInterpretation(el).summary }] } as Finding,
    /** What each bar stands for. */
    elementIs: ELEMENT_THEMES,
    lead: lead[0] ?? null,
    modes: [["Starters", mo.cardinal], ["Sustainers", mo.fixed], ["Adapters", mo.mutable]] as [string, number][],
    mode: { key: "mode", title: "Starters, sustainers, adapters", line: `${mode}: ${mo.cardinal}, ${mo.fixed} and ${mo.mutable}`, about: [GROUP_MEANS.starter, GROUP_MEANS.sustainer, GROUP_MEANS.adapter].join("\n"), parts: [{ text: getModalityBalanceInterpretation(mo).summary }] } as Finding,
  };
}

/** Everything here needs a birth time. Without one there are no houses, and no rows. */
export function houseFindings(analysis: ChartAnalysis, planets: Planet[], houses: { number: number; sign: string }[]) {
  const empty = emptyHouseReadings(planets, houses), rows: Finding[] = [];
  const each = (names: string[], roles: Record<number, string>, then: string) => names.map((p) => {
    const info = planetInfo(planets, p);
    return { label: `${p}${info.house ? ` in ${(roles[info.house] || `your ${ordinalHouse(info.house)} house`).replace(" — ", ", ")}` : ""}`, text: `${info.planetMeaning ? `${p} represents ${info.planetMeaning}. ` : ""}${then}` };
  });
  if (analysis.angularPlanets.length) rows.push({
    key: "front", bodies: analysis.angularPlanets.slice(0, 3), title: "Front and center", line: `${andList(analysis.angularPlanets)}, easy for others to notice`, about: planetsInShort(analysis.angularPlanets),
    parts: [{ label: "Angular planets", text: "These planets sit at the four most powerful positions in any chart — the angles. Think of these as the four corners of your life: identity, home, relationships, and career. Planets here are loud. Other people notice them in you right away." },
      ...each(analysis.angularPlanets, ANGULAR_HOUSE_ROLE, "Because it's at an angle, this part of you is immediately visible to everyone around you — it shapes first impressions and can't be hidden.")],
  });
  if (analysis.cadentPlanets.length) rows.push({
    key: "behind", bodies: analysis.cadentPlanets.slice(0, 3), title: "Behind the scenes", line: `${andList(analysis.cadentPlanets)}, felt more than seen`, about: planetsInShort(analysis.cadentPlanets),
    parts: [{ label: "Cadent planets", text: "Cadent houses (3rd, 6th, 9th, 12th) are the quieter corners of your chart. Planets here work internally — shaping your thoughts, habits, beliefs, and subconscious patterns rather than being obvious to the outside world." },
      ...each(analysis.cadentPlanets, CADENT_HOUSE_ROLE, "You experience this more privately — it influences how you think and process rather than how others perceive you.")],
  });
  if (analysis.houseEmphasis.length) rows.push({
    key: "crowded", bodies: analysis.houseEmphasis[0].planets.slice(0, 3), title: "Crowded houses", line: `Your ${andList(analysis.houseEmphasis.map((h) => ordinalHouse(h.house)))} ${analysis.houseEmphasis.length > 1 ? "houses take" : "house takes"} a lot of your attention`, about: analysis.houseEmphasis.filter((h) => HOUSE_THEMES[h.house]).map((h) => `Your ${ordinalHouse(h.house)} house covers ${HOUSE_THEMES[h.house].is}.`).join("\n"),
    parts: [{ text: "When several planets share a house, you tend to spend a lot of your time and thoughts on that part of life." },
      ...analysis.houseEmphasis.map((h) => ({ label: `${ordinalHouse(h.house)} house: ${andList(h.planets)}`, text: getHouseEmphasisInterpretation(h.house).summary }))],
  });
  if (empty.length) rows.push({
    key: "empty", title: "Empty houses", line: andList(empty.map((r) => ordinalHouse(r.house))),
    about: `${empty.map((r) => `Your ${ordinalHouse(r.house)} house covers ${HOUSE_THEMES[r.house].is}.`).join("\n")}\n${empty.length === 1 ? "It has" : "They have"} no planets, which usually means less worry there.`,
    parts: [{ text: EMPTY_HOUSES_INTRO.join("\n\n") }, ...empty.map((r) => ({ label: `${ordinalHouse(r.house)} house`, text: r.text }))],
  });
  const lit = houses.length === 12 ? houses.map((h) => h.number).filter((h) => !empty.some((r) => r.house === h)) : [];
  return { rows, lit, headline: empty.length ? `${COUNT[lit.length]} are full, ${COUNT[empty.length].toLowerCase()} ${empty.length === 1 ? "is" : "are"} empty` : "Every house has a planet" };
}

export function skyFindings(analysis: ChartAnalysis, birthPhases?: { name: string; description: string }[] | null) {
  const { phase, angle, description } = analysis.moonPhase, rows: Finding[] = [];
  const read = (name: string, or: string) => { const t = getMoonPhaseInterpretation(name); return { label: t?.title, text: t?.summary || or }; };
  if (analysis.sect) {
    const day = analysis.sect.isDayChart;
    rows.push({ key: "sect", bodies: [day ? "Sun" : "Moon"], title: day ? "Born in daylight" : "Born at night", line: `${analysis.sect.benefic} is your luckiest planet`, about: `${planetThemes(analysis.sect.benefic)}\n${planetsInShort([analysis.sect.malefic])} It asks the most of you, and it gets easier with practice.`, parts: [{ label: day ? "A day chart" : "A night chart", text: getSectInterpretation(day).summary }] });
  }
  const back = analysis.retrogradePlanets;
  if (back.length) rows.push({
    key: "retrograde", bodies: back.slice(0, 3).map((r) => r.planet), title: back.length > 1 ? "Retrograde planets" : "A retrograde planet", line: andList(back.map((r) => r.planet)), about: `You tend to work these out in private first. ${planetsInShort(back.map((r) => r.planet))}`,
    parts: [{ text: "These planets appeared to move backward when you were born. You tend to work through what they stand for in private, and in your own time." },
      ...back.map((r) => ({ label: r.isPersonal ? `${r.planet}, strongly felt` : r.planet, text: getRetrogradeInterpretation(r.planet).summary }))],
  });
  return {
    // With no birth time, one or both of that day's phases, and no exact light.
    moon: birthPhases
      ? { title: birthPhases.map((p) => p.name).join(" or "), light: null, parts: birthPhases.map((p) => { const r = read(p.name, p.description); return { ...r, label: birthPhases.length > 1 ? `${p.name}: ${r.label}` : r.label }; }), unsure: birthPhases.length > 1 }
      : { title: phase, light: { illum: (1 - Math.cos((angle * Math.PI) / 180)) * 50, waning: angle > 180 }, parts: [read(phase, description)], unsure: false },
    rows,
  };
}
