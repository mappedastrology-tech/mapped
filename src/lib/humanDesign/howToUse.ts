/**
 * Short, first-visit wording for the Human Design page: one sentence on what a
 * type is like, what to do when something comes up, and how to decide. The
 * long descriptions live in content.typesAuthorities.ts.
 *
 * The reader has never seen a Human Design chart, so nothing here uses a term
 * from it.
 */

import type { AuthorityId, HdType } from "./data";

export const HD_INTRO =
  "Human design turns the moment you were born into a map of how your energy works and how you make good decisions. It started in 1987 and draws on astrology and the I Ching, an ancient Chinese book.";

export const TYPE_IN_ONE_LINE: Record<HdType, string> = {
  Generator: "You have steady energy for the things you enjoy, and you do your best work when you respond to what life brings you.",
  "Manifesting Generator": "You have a lot of energy and you move fast, and you do best when you respond to something before you jump in.",
  Projector: "You see how people and things really work, and you do best when someone has asked for your advice.",
  Manifestor: "You are built to get things started, and you do best when you tell people what you are about to do.",
  Reflector: "You pick up on the mood of the people and places around you, and you do best when you give yourself time.",
};

export const STRATEGY_STEP: Record<HdType, string> = {
  Generator: "Wait for something to respond to, such as a question or an offer, before you commit.",
  "Manifesting Generator": "Wait for something to respond to, such as a question or an offer, before you jump in.",
  Projector: "Wait to be asked before you give advice or take on something big.",
  Manifestor: "Tell the people it affects before you act.",
  Reflector: "Give a big decision about a month, which is one full cycle of the moon.",
};

export const DECIDING_STEP: Record<AuthorityId, string> = {
  emotional: "Sleep on it until your feelings settle, because you see a choice more clearly when you are calm.",
  sacral: "Notice your gut's first yes or no, and trust it over a list of pros and cons.",
  splenic: "Trust the quiet first feeling you get, because it usually comes only once.",
  ego: "Ask yourself whether you truly want it, and say yes only if you do.",
  selfProjected: "Talk it through out loud with someone you trust, and listen to what you hear yourself say.",
  mental: "Talk it through with a few people you trust, somewhere you feel good.",
  lunar: "Talk it through with people you trust over about a month, and see which answer keeps coming back.",
};
