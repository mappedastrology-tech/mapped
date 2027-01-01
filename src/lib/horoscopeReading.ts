/**
 * The shape of a written horoscope, and the one place that reads it.
 *
 * The prompt asked for JSON and the route hoped for it. In the last week of
 * December 2026 three of eight readings came back misshapen: one closed the
 * object early and started again until it ran out of room, one had a stray
 * bracket, one stopped before the advice. Each was paid for and thrown away,
 * and the person kept the short local reading with no sign anything failed.
 *
 * HOROSCOPE_FORMAT makes the shape a rule of the request instead of a wish in
 * the prompt. readHoroscope still checks, because an answer that runs out of
 * room or is refused can come back incomplete.
 */

export const HOROSCOPE_FORMAT = {
  type: "json_schema" as const,
  schema: {
    type: "object",
    properties: {
      headline: { type: "string" },
      horoscope: { type: "string" },
      vibes: { type: "array", items: { type: "string" } },
      avoid: { type: "array", items: { type: "string" } },
    },
    required: ["headline", "horoscope", "vibes", "avoid"],
    additionalProperties: false,
  },
};

/** A reading is about 400 tokens. Twice that and more, so none is cut short. */
export const HOROSCOPE_MAX_TOKENS = 1200;

/** Sent with the error when an answer couldn't be used, so the page tries once more. */
export const HOROSCOPE_UNREADABLE = "horoscope_unreadable";

export interface WrittenHoroscope {
  headline: string;
  horoscope: string;
  vibes: string[];
  avoid: string[];
}

const lines = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];

/**
 * The reading, or why there isn't one.
 *
 * `why` goes in the server log, so it names the fault and never quotes the
 * answer: a horoscope is about a person, and a log is no place for it.
 */
export function readHoroscope(message: {
  stop_reason?: string | null;
  content: { type: string; text?: string }[];
}): { reading: WrittenHoroscope } | { why: string } {
  if (message.stop_reason && message.stop_reason !== "end_turn") return { why: `stopped early (${message.stop_reason})` };
  const text = message.content.filter((b) => b.type === "text").at(-1)?.text?.trim();
  if (!text) return { why: "no text in the answer" };
  let got: Record<string, unknown>;
  try {
    got = JSON.parse(text);
  } catch {
    return { why: "not valid JSON" };
  }
  const horoscope = typeof got?.horoscope === "string" ? got.horoscope.trim() : "";
  const vibes = lines(got?.vibes).slice(0, 4);
  const avoid = lines(got?.avoid).slice(0, 4);
  const missing = [!horoscope && "horoscope", !vibes.length && "vibes", !avoid.length && "avoid"].filter(Boolean);
  if (missing.length) return { why: `missing ${missing.join(", ")}` };
  const headline = typeof got.headline === "string" && got.headline.trim() ? got.headline.trim() : "Your day";
  return { reading: { headline, horoscope, vibes, avoid } };
}
