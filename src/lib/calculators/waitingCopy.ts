import type { CenterId } from "@/lib/humanDesign/data";

/**
 * The openings shown after a free chart, from the longer readings a free
 * account opens (kb_planet_in_sign, read Dec 30, 2026). Each pair is the
 * sentence people can read and the one that fades out under it. They are the
 * account's own words, trimmed, with long dashes and half sentences tidied, so a change to a reading
 * there belongs here too. Kept in the page, so nothing about someone's chart
 * is sent anywhere to show them.
 */
type Pair = [reads: string, fades: string];

export type WaitingPlanet = "Venus" | "Moon" | "Sun" | "Mars";
export const WAITING_TITLE: Record<WaitingPlanet, string> = {
  Venus: "How you love",
  Moon: "What you need from people",
  Sun: "What gets in your way",
  Mars: "How you go after what you want",
};

export const WAITING: Record<WaitingPlanet, Record<string, Pair>> = {
  Venus: {
    Aries: ["You bring passion and excitement to relationships.", "You pursue your love interest directly and without apology."],
    Taurus: ["You’re not flashy in love, but you’re dependable in a way that slowly becomes irreplaceable.", "People feel deeply valued in your presence because you’re fully there."],
    Gemini: ["You’re a generous, attentive partner who makes others feel special through conversation and interest.", "You’re not naturally possessive or intense."],
    Cancer: ["You need reassurance that you’re valued and that the bond is safe.", "You’re affectionate, tender, and generous with those you trust."],
    Leo: ["You love openly and without apology.", "You’re warm, generous, and make your partner feel special and desired."],
    Virgo: ["You may struggle to relax into romance.", "Your tendency to point out what could be improved can feel harsh to lovers who want acceptance."],
    Libra: ["You value loyalty and fidelity in return for your devotion.", "You’re attracted to partners who respect equality and can engage you intellectually."],
    Scorpio: ["You demand total emotional honesty from partners and you can sense dishonesty instantly.", "You’ve given them something irreplaceable and you need to know it’s safe."],
    Sagittarius: ["You need a partner who has their own life, interests, and ambitions.", "You’re loving but you need to be able to miss someone to appreciate them."],
    Capricorn: ["You attract mature, accomplished partners who value tradition and depth.", "Your loyalty creates the kind of partnership that endures."],
    Aquarius: ["Friends often come first; your partner must accept this without insecurity.", "You’re drawn to partners who are self-sufficient and won’t cling."],
    Pisces: ["Your partners feel genuinely seen and loved in ways others can’t offer.", "Beware of loving someone’s potential rather than their reality."],
  },
  Moon: {
    Aries: ["You need emotional excitement and freedom in relationships.", "You want a partner who’s active and has a life of their own."],
    Taurus: ["You show love through reliability.", "You’re the emotional anchor in your relationships, offering genuine comfort because you’ve grounded yourself first."],
    Gemini: ["You’re emotionally approachable and curious about others’ inner worlds.", "You listen well and communicate your feelings clearly, though you sometimes skip over the deeper layers."],
    Cancer: ["You offer profound emotional attunement and rarely judge others’ feelings.", "In family and close bonds, you’re the one holding the emotional thread."],
    Leo: ["You’re a deeply loyal and warm-hearted friend and partner.", "You show your emotions openly and generously offer your heart."],
    Virgo: ["You need people who understand that your constant suggestions come from genuine concern.", "A partner who respects your need for space and clarity feels like emotional safety."],
    Libra: ["You feel secure when both people’s needs are heard equally.", "You attract emotionally literate, relationship-focused partners."],
    Scorpio: ["You need a partner who isn’t afraid of emotional intensity.", "You want to be known completely, but you’ll only reveal yourself to someone who’s earned it."],
    Sagittarius: ["You’re warm and generous with partners but need space to breathe.", "You don’t want to be someone’s whole world, and you don’t want them to be yours."],
    Capricorn: ["You’re uncomfortable with emotional dramatics but profoundly dedicated to those you commit to.", "Others sense your competence and trust you with their vulnerabilities."],
    Aquarius: ["You connect best with people who respect your need for independence.", "You show love through loyalty to ideals rather than romantic gestures."],
    Pisces: ["Your empathy is magnetic.", "People confide in you and sense your genuine care."],
  },
  Sun: {
    Aries: ["Your impatience makes you quit things before they’re ready.", "You can be so focused on the next challenge that you don’t finish what you’ve started."],
    Taurus: ["Complacency can sneak in when you’re too content.", "You may resist growth because the new feels uncomfortable."],
    Gemini: ["Your biggest challenge is developing staying power and depth.", "You can scatter yourself thin across too many projects, ideas, and people."],
    Cancer: ["You may retreat inward when vulnerable, or become defensive when your loyalty isn’t returned.", "Learning to separate self-worth from how much you’re needed is key."],
    Leo: ["Pride can isolate you or make you defensive about criticism.", "You may overshadow others’ needs in your drive to lead."],
    Virgo: ["You risk becoming so focused on problems that you miss the beauty of what’s working.", "Your self-criticism can be harsh enough to undermine your confidence."],
    Libra: ["You can lose yourself in making others comfortable.", "Standing alone in your truth feels destabilizing."],
    Scorpio: ["Your need for control can make you rigid.", "You sometimes test people to see if they’ll stay, and the testing itself drives them away."],
    Sagittarius: ["Your optimism can become denial.", "You over-promise and under-deliver because you genuinely believe you can do everything."],
    Capricorn: ["You can become so focused on the climb that you forget to enjoy the view.", "Learning to warm up emotionally and show vulnerability without losing your power is essential."],
    Aquarius: ["You can feel like an outsider even in your tribe.", "Identity confusion arises when you lose touch with what you actually want."],
    Pisces: ["You’re still finding where your identity ends and others’ begins.", "Saying no without guilt takes practice."],
  },
  Mars: {
    Aries: ["You compete to win, and you like to be first.", "You work best in short bursts of intense effort."],
    Taurus: ["You build toward goals methodically, compounding effort into tangible results.", "In work and life, you’re reliable and consistent, showing up day after day."],
    Gemini: ["Boredom kills your drive faster than defeat.", "You can push forward on multiple fronts simultaneously, though this can dilute your force."],
    Cancer: ["You’re uncomfortable with direct confrontation or raw competition.", "You’re capable of fierce action, but only when emotionally invested."],
    Leo: ["You attack life and your ambitions with boldness and creativity.", "Competition energizes you rather than intimidates you."],
    Virgo: ["You approach challenges by breaking them into manageable steps.", "You’re drawn to work that has real impact and visible results."],
    Libra: ["You get what you want by winning people over.", "Your action style is collaborative and considerate of others’ needs."],
    Scorpio: ["You work best alone or in small trusted groups.", "When you commit to a goal, nothing stops you."],
    Sagittarius: ["You’re always training for something, planning a trip, or starting a project that excites you.", "Your energy comes in bursts of enthusiasm."],
    Capricorn: ["You’re the person who makes five-year plans and actually follows them.", "Your energy is channeled into what matters most."],
    Aquarius: ["Your energy comes in bursts rather than steady flame.", "You’re a strategist who thinks several moves ahead; your actions serve a larger vision."],
    Pisces: ["You’re most energized by meaningful work, creative projects, and causes you believe in.", "Your anger is rare but devastating, erupting when boundaries are violated."],
  },
};

/** The same for human design centers, from CENTER_CONTENT, said without the system's own terms. */
export const CENTER_WAITING: Record<CenterId, Record<"defined" | "open", Pair>> = {
  head: {
    defined: ["You wonder about the same kinds of questions again and again, and they keep your mind moving.", "The urge to make sense of things never fully switches off."],
    open: ["You soak up other people’s questions, which makes you curious and open-minded.", "You can feel pressure to answer questions that were never yours."],
  },
  ajna: {
    defined: ["You think in a steady, consistent way, and people can depend on it.", "Your conclusions can feel more settled than the moment calls for."],
    open: ["Your mind can hold many points of view at once, so you learn easily.", "You may act certain about something because it feels safer."],
  },
  throat: {
    defined: ["You have a reliable way of saying what you mean, and you can speak up on your own timing.", "Sometimes you talk because the urge to speak has built up."],
    open: ["You can change how you speak to suit the room, and you speak well for other people.", "You may talk to get noticed when you’d do better to wait until you’re asked."],
  },
  g: {
    defined: ["You know who you are and where you’re headed, even when things around you change.", "Other people often feel calmer near you because of it."],
    open: ["You can be many different people in many different places.", "You may worry that you’re lost when you haven’t picked a direction yet."],
  },
  heart: {
    defined: ["You have steady willpower, and you can make a promise and keep it.", "The urge to prove yourself can push you too far."],
    open: ["You have nothing to prove, and you can tell how sure of themselves other people are.", "You may promise too much to win approval you didn’t need to earn."],
  },
  sacral: {
    defined: ["You have deep energy that comes back when the work is right for you.", "Your gut tells you clearly what you want to do."],
    open: ["You take in the energy around you and make it bigger.", "It can be hard to tell when you’ve had enough, so you keep going until you’re worn out."],
  },
  solarPlexus: {
    defined: ["Your feelings rise and fall on their own rhythm.", "You see a choice more clearly after you’ve felt a few different ways about it."],
    open: ["You feel things deeply because you pick up what other people are feeling.", "You may keep quiet about the truth to keep the peace."],
  },
  spleen: {
    defined: ["You have good instincts, and they speak up quietly to keep you safe and well.", "People tend to trust you quickly."],
    open: ["You notice what keeps people well, because you pick up on how they feel.", "You may hold on to things, people and habits that are bad for you because letting go feels unsafe."],
  },
  root: {
    defined: ["You handle pressure in a steady way, and it gives you the fuel to get started.", "You may always feel that you should be doing something."],
    open: ["You can get a great deal done under pressure, though the pressure comes and goes.", "You may rush through things because you want the stress to be over."],
  },
};

/** What a free account's reading of each planet is split into, as the chart page titles them. */
export const READING_PARTS = ["What it means for you", "In your life", "In love", "The hard part", "Where you grow"];

/** The first sentence of a longer text, and the start of what follows, without long dashes. */
export function opening(text: string): Pair {
  const t = text.replace(/\s*—\s*/g, ", ").replace(/'/g, "’");
  const cut = t.search(/[.!?]\s/);
  return cut < 0 ? [t, ""] : [t.slice(0, cut + 1), t.slice(cut + 2)];
}
