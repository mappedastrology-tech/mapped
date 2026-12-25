/**
 * The composite chart, read as the relationship itself: two charts blended
 * into one. The lines suit partners, relatives and friends alike, so nothing
 * here is about romance. Each entry is a first line and one thing to try.
 */
import type { SignKey } from "./signs";

type Line = [lead: string, more: string];

/** Two words for the page's headline, from the blended Sun. */
export const TOGETHER_TITLE: Record<SignKey, string> = {
  Ari: "Bold and lively", Tau: "Steady and warm", Gem: "Curious and playful", Can: "Close and caring",
  Leo: "Warm and generous", Vir: "Helpful and down to earth", Lib: "Kind and fair", Sco: "Deep and loyal",
  Sag: "Free and hopeful", Cap: "Solid and serious", Aqu: "Friendly and original", Pis: "Gentle and dreamy",
};

export const TOGETHER_SUN: Record<SignKey, Line> = {
  Ari: ["You bring out each other's courage, and you're happiest when something is happening.", "Friendly competition is fun until someone gets hurt, so check in when a joke turns sharp."],
  Tau: ["You make each other feel settled, and you enjoy the simple things together.", "It's easy to fall into a rut, so try one new place or meal every now and then."],
  Gem: ["You stay close by talking, joking and trying new things.", "When life gets dull, plan something that neither of you has done before."],
  Can: ["You look after each other, and being together can feel like being at home.", "Keep a few plans with other people too, so neither of you feels responsible for everything."],
  Leo: ["You cheer each other on, and other people enjoy being around you.", "Take turns being the one who gets the attention."],
  Vir: ["You make each other's lives run better, often in small and practical ways.", "Say thank you as often as you suggest an improvement."],
  Lib: ["You treat each other fairly, and you try to keep things pleasant.", "A small disagreement won't break anything, so say what you actually want."],
  Sco: ["You don't stay on the surface for long, and you keep each other's secrets.", "Be open early about jealousy or worry, because guessing makes it bigger."],
  Sag: ["You help each other see more of the world and laugh about it.", "Let a sad moment be sad for a while before you cheer each other up."],
  Cap: ["You build things together, and you both take that seriously.", "Put something fun on the calendar and treat it as firmly as work."],
  Aqu: ["You're good friends to each other, and you do things your own way.", "Say the warm thing out loud, because it can go without saying for too long."],
  Pis: ["You sense how the other one feels, often before anything is said.", "Ask instead of assuming, and give each other time to rest."],
};

export const TOGETHER_MOON: Record<SignKey, Line> = {
  Ari: ["Feelings come out quickly between you, and they pass quickly too.", "A short pause before answering keeps a small upset small."],
  Tau: ["You feel closest when life is calm and nothing has to change.", "Shared meals and slow evenings do more for you than big events."],
  Gem: ["You feel closest when you're talking, even about nothing much.", "When things go quiet, a message or a silly question brings you back."],
  Can: ["You feel closest when you're looking after each other.", "Say when you need care, so nobody has to guess."],
  Leo: ["You feel closest when you make a fuss over each other.", "Celebrate small wins, because they count here."],
  Vir: ["You feel closest when daily life runs smoothly.", "Shared routines, like cooking or a standing walk, do more for you than big gestures."],
  Lib: ["You feel closest when things are peaceful and fair.", "Clear up a disagreement the same day, so it doesn't wait under the surface."],
  Sco: ["You feel closest when you can tell each other the truth.", "Trust builds slowly here, and keeping a confidence matters a great deal."],
  Sag: ["You feel closest when you're laughing or going somewhere.", "Make room for a serious talk now and then, even on a good day."],
  Cap: ["You feel closest when you can count on each other.", "A kind word helps, because effort alone can go unnoticed."],
  Aqu: ["You feel closest when each of you has room to be different.", "Plan regular time together, so that space doesn't turn into distance."],
  Pis: ["You feel closest in quiet moments, with music, water or a film.", "Check whose mood you're carrying when a day feels heavy."],
};

export const TOGETHER_RISING: Record<SignKey, Line> = {
  Ari: ["People see the two of you as lively and quick to act.", "Friends may count on you to get a plan moving, so choose which ones you want."],
  Tau: ["People see the two of you as calm and dependable.", "Others may lean on you for that, so save some energy for yourselves."],
  Gem: ["People see the two of you as fun to talk to.", "You can seem busier than you are close, so show the caring side too."],
  Can: ["People see the two of you as kind and close.", "It can be hard for others to join in, so invite them on purpose."],
  Leo: ["People see the two of you as warm and fun to be around.", "You may often end up hosting, so save some evenings for only the two of you."],
  Vir: ["People see the two of you as organized and helpful.", "You're likely to be asked for favors, and it's fine to say no to some."],
  Lib: ["People see the two of you as a good match.", "Things don't have to look perfect, so let friends see an ordinary day."],
  Sco: ["People see the two of you as private and a little hard to read.", "Tell a few trusted friends how you're doing, so you have support."],
  Sag: ["People see the two of you as open and up for anything.", "Check with each other before you say yes to an invitation."],
  Cap: ["People see the two of you as serious and capable.", "Let others see you being silly sometimes."],
  Aqu: ["People see the two of you as a bit unusual, and they like it.", "You don't have to explain how you do things to everyone."],
  Pis: ["People see the two of you as gentle and easy to be with.", "Others may bring you their troubles, so keep some time to yourselves."],
};

/** Saturn by house in the blended chart. Needs both birth times. */
export const TOGETHER_SATURN: Record<number, Line> = {
  1: ["You can be careful with each other, and it takes a while to relax.", "Spend time together with nothing to achieve."],
  2: ["Money can be a tender subject between you.", "Agree on a simple plan for it, and look at it again every few months."],
  3: ["Talks can turn serious or get put off.", "Ten minutes of catching up each day keeps things from piling up."],
  4: ["Family matters and home can bring extra duties.", "Decide together what you owe to others and what you keep for yourselves."],
  5: ["Fun can slip to the bottom of the list.", "Put it on the calendar, and protect it the way you protect work."],
  6: ["Work and chores can crowd out time together.", "Agree on who does what, and look at it again every few months."],
  7: ["You take your promises to each other seriously, and that can feel heavy.", "Talk about what you expect, so that nobody has to guess."],
  8: ["Trust takes time here, especially around money and secrets.", "Share a little more than feels natural, and go slowly."],
  9: ["You may believe different things about the big questions.", "Ask where a belief comes from before you argue with it."],
  10: ["Work and reputation can come between you.", "Check that a goal is something you both want."],
  11: ["Friends and groups can take effort to fit in.", "Keep a few people you both enjoy, and let the rest be optional."],
  12: ["Some worries go unsaid between you.", "Ask \"is anything on your mind?\" on an ordinary day, not only on a bad one."],
};
