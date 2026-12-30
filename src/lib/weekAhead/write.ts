/**
 * Writes a week-ahead post from the week's computed sky.
 *
 * Claude writes the words; the sky does not come from Claude. Every event,
 * date and time is passed in from lib/weekAhead/sky, and the model is told to
 * use only those, so a post can be wrong in tone but not about the sky.
 *
 * The result is a DRAFT. Nothing written here is published or emailed until
 * an admin reads it and presses Publish on /admin/blog.
 *
 * The writing rules below are Taylor's, collected from her own corrections.
 * They are the product: change them only on her word.
 */

import Anthropic from "@anthropic-ai/sdk";
import { createMessageResilient } from "@/lib/aiModel";
import { SIGNS } from "@/lib/astro/skyCalendar";
import { areaFor } from "@/lib/blog/bySign";
import { centralWhen, weekLabel, whoFeelsIt, type SkyEvent } from "@/lib/weekAhead/sky";

export type SignName = (typeof SIGNS)[number];

export interface WeekSection {
  /** ISO instant of the event this section covers (one of the input events). */
  at: string;
  /** e.g. "The Sun moves into Capricorn" */
  heading: string;
  /** A short plain name for what it feels like, e.g. "Plans get fuzzy". */
  plainName: string;
  /** 3 to 5 sentences. */
  body: string;
  /** One or two sentences on who feels it most and how. */
  who?: string;
  /** The signs that feel it most, computed from the sky (lib/weekAhead/sky whoFeelsIt). */
  whoSigns?: string[];
}

export interface WeekAheadDraft {
  title: string;
  dek: string;
  intro: string;
  sections: WeekSection[];
  /** One paragraph per sign, read for your Rising first, then your Sun. */
  signs: Record<SignName, string>;
  /** Short lines for emails: "Wednesday night: the Full Moon in Cancer." */
  datesToKnow: string[];
}

export const WRITING_RULES = `
Who you are writing for: someone who has never opened a birth chart. They know their Sun sign from social media and not much else.

How Mapped sounds: a warm, steady guide with dry, loving humor. Flat and observational, never sassy, never a "girl boss" voice, never scolding the reader. Plain everyday words.

Rules you must follow:
1. Say what each event MEANS for the reader's week: what they might notice, what it is good for, what to be careful about. Dates, degrees and which planet moved where are not the content on their own. Every mention of a planet, sign or aspect must come with what it means in plain words.
2. The first time you use a term a beginner might not know (square, trine, retrograde, Full Moon, house, Rising), explain it in the same sentence in everyday words.
3. Every line is a complete sentence with a subject and a verb. No sentence fragments, no headline-style clipped phrases in body text.
4. Never use the setup-then-reversal pattern ("X says this. Y disagrees." / "Most people think... but..." / "It's not X, it's Y."). State the point directly.
5. No phrases that sound nice but carry no information ("the cosmos invites you", "energy shifts", "the universe is conspiring"). If a sentence would be true of any week, cut it.
6. Describe tendencies, never predictions. Say "it's easier to..." or "you may notice...", never "you will...".
7. No medical, legal or financial advice, and no claims about anyone's health, money or relationships ending or starting.
8. No em dashes. Use commas or full stops.
9. Use only the events, dates and times you are given. Do not add planets, aspects or dates that are not in the list. Times are Central.
10. Each event comes with the part of life it lands in for every sign. Use exactly that part of life in the sign's paragraph, in everyday words ("your work and reputation"), and never work it out yourself or give a house number.
11. Never use the phrases "plain words" or "plain language" in what you write.
`.trim();

const SAVE_TOOL: Anthropic.Messages.Tool = {
  name: "save_week_ahead",
  description: "Save the finished week-ahead post.",
  input_schema: {
    type: "object",
    properties: {
      title: { type: "string", description: "Starts with 'The week ahead: ' then the date range given." },
      dek: { type: "string", description: "One sentence naming the two or three biggest events in everyday words." },
      intro: { type: "string", description: "Three or four sentences: what the week holds overall and one practical suggestion." },
      sections: {
        type: "array",
        description: "One section per major event, in date order. Minor events can be folded into a nearby section or left out.",
        items: {
          type: "object",
          properties: {
            at: { type: "string", description: "The ISO instant of the event, copied exactly from the input." },
            heading: { type: "string" },
            plainName: { type: "string", description: "Two to six words for what it feels like, e.g. 'A good day to talk'." },
            body: { type: "string", description: "Three to five sentences." },
            who: { type: "string", description: "One or two complete sentences on who feels this event most, naming only the signs listed as 'Most felt by' for it, and what it tends to bring up for them in plain words. Tell the reader to check their Rising first, then their Sun." },
          },
          required: ["at", "heading", "plainName", "body", "who"],
        },
      },
      signs: {
        type: "object",
        description: "One paragraph (two or three sentences) for each of the twelve signs.",
        properties: Object.fromEntries(SIGNS.map((s) => [s, { type: "string" }])),
        required: [...SIGNS],
      },
      datesToKnow: {
        type: "array",
        items: { type: "string" },
        description: "Three to five short complete sentences for an email, e.g. 'Wednesday night brings the Full Moon in Cancer.'",
      },
    },
    required: ["title", "dek", "intro", "sections", "signs", "datesToKnow"],
  },
};

function eventLines(events: SkyEvent[]): string {
  return events.map((e) => {
    const w = centralWhen(e.at);
    const signs = e.kind === "aspect" ? ` (${e.bodies[0]} in ${e.signs[0]}, ${e.bodies[1]} in ${e.signs[1]})` : "";
    return `- ${e.at} | ${w.weekday} ${w.day}, ${w.time} Central | ${e.weight} | ${e.label}${signs} | Most felt by: ${whoFeelsIt(e).join(", ")}`;
  }).join("\n");
}

/**
 * Which part of life each event lands in, sign by sign. Worked out here
 * because the drafts of Dec 19 and 26, 2026 had the model count the houses
 * and it put the Full Moon in the wrong one for half the signs.
 */
export function areaLines(events: SkyEvent[]): string {
  return SIGNS.map((s) => `- ${s}: ${events.map((e) => `${e.label} = ${e.signs.map((x) => areaFor(s, x)).join(" and ")}`).join("; ")}`).join("\n");
}

export async function writeWeekAhead(monday: Date, events: SkyEvent[]): Promise<WeekAheadDraft> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  const client = new Anthropic({ apiKey });
  const range = weekLabel(monday);

  const msg = await createMessageResilient(client, {
    max_tokens: 6000,
    system: `You write Mapped's weekly "week ahead" astrology post.\n\n${WRITING_RULES}`,
    tools: [SAVE_TOOL],
    tool_choice: { type: "tool", name: SAVE_TOOL.name },
    messages: [{
      role: "user",
      content: `Write the week-ahead post for ${range}.\n\nThe week's sky (computed, in order):\n${eventLines(events)}\n\nThe part of life each event lands in, for each sign:\n${areaLines(events)}\n\nSave it with the save_week_ahead tool.`,
    }],
  });

  const block = msg.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error("The model did not return a post");
  const draft = block.input as WeekAheadDraft;

  // Keep only sections that point at a real event, so a section can't invent one.
  const real = new Set(events.map((e) => e.at));
  draft.sections = (draft.sections ?? []).filter((s) => real.has(s.at));
  // "Who feels it most" signs come from the sky, not from the model.
  const byAt = new Map(events.map((e) => [e.at, e]));
  for (const s of draft.sections) {
    const e = byAt.get(s.at);
    if (e) s.whoSigns = whoFeelsIt(e);
  }
  for (const s of SIGNS) if (typeof draft.signs?.[s] !== "string") throw new Error(`Missing the ${s} paragraph`);
  return draft;
}
