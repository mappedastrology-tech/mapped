/**
 * Shapes Dolly's streamed text on its way to the client.
 *
 * The clients (mobile Dolly tab, desktop WebDolly, and app builds already in
 * people's hands) only ever APPEND the text they receive, so anything this
 * changes has to be decided before the text is sent. Two jobs:
 *
 * 1. The metadata line. Held until its newline arrives (a few dozen tokens —
 *    the UI already shows typing dots until then, see parseDollyReply), run
 *    through checkMetaLine, then sent. If the reply does not open with "{" it
 *    is prose and passes straight through.
 *
 * 2. Running out of room. A long answer was cut off mid-word ("not ch") when it
 *    hit max_tokens. Normal replies stream exactly as before; only once a reply
 *    gets near the cap does this start holding back the unfinished sentence at
 *    the end. If the model then stops on max_tokens, that fragment is dropped
 *    and a short note is added instead, so the reply ends on a whole sentence.
 *    If it finishes normally, the held text is sent.
 *
 * 3. A metadata line in the wrong place. Now and then the model writes its JSON
 *    line at the END of a reply, and the chat would print it under the answer.
 *    A line that opens with "{" waits until it is clear what it is; JSON at the
 *    very end is dropped, anything else is sent.
 */

import { checkMetaLine } from "@/lib/dollyMetaCheck";
import type { ChartContext } from "@/lib/dollyContext";

/** Shown when a reply hit the token cap. In Dolly's voice; tells them what to do. */
export const CUT_OFF_NOTE = "(I ran out of room there. Ask me to keep going and I'll pick it up.)";

/** Rough characters per output token, on the low side so the guard starts early. */
const CHARS_PER_TOKEN = 3.2;
/** Start holding back sentence tails once the reply passes this share of the cap. */
const GUARD_FROM = 0.75;
/** A meta line longer than this without a newline is not a meta line. */
const MAX_META = 2000;

/** Index just past the last sentence end (". ", "!", "?", a newline), or -1. */
function lastSentenceEnd(text: string): number {
  let best = -1;
  const re = /[.!?]["')\]]?(?=\s)|\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) best = m.index + m[0].length;
  return best;
}

export interface DollyStreamShaper {
  /** Feed a text delta; returns what to send now (may be ""). */
  push(text: string): string;
  /** End of stream; returns whatever is left to send. */
  finish(stopReason: string | null | undefined): string;
}

export function createDollyStreamShaper(opts: { chart?: ChartContext | null; maxTokens: number }): DollyStreamShaper {
  const guardChars = Math.floor(opts.maxTokens * CHARS_PER_TOKEN * GUARD_FROM);
  let metaDone = false;
  let metaBuf = "";
  let sent = 0;        // characters of prose released so far
  let held = "";       // prose held back while guarding

  let tail = "";       // a possible JSON line at the end, waiting to be known

  /** Everything except a last line that could still turn out to be JSON. */
  function beforeTail(text: string): string {
    const all = tail + text;
    const m = all.length ? /\n\s*(?:\{[^\n]*\s*)?$/.exec(all) : null;
    if (!m || all.length - m.index > MAX_META) {
      tail = "";
      return all;
    }
    tail = all.slice(m.index);
    return all.slice(0, m.index);
  }

  /** What was waiting, unless it is the JSON line. */
  function endTail(): string {
    const t = tail;
    tail = "";
    const line = t.trim();
    if (!line.startsWith("{")) return t;
    try { JSON.parse(line); return ""; } catch { return t; }
  }

  function releaseProse(chunk: string): string {
    const text = beforeTail(chunk);
    if (!text) return "";
    if (sent + held.length + text.length < guardChars) {
      sent += text.length;
      return text;
    }
    // Near the cap: release up to the last complete sentence, hold the rest.
    held += text;
    const cut = lastSentenceEnd(held);
    if (cut <= 0) return "";
    const out = held.slice(0, cut);
    held = held.slice(cut);
    sent += out.length;
    return out;
  }

  return {
    push(text: string): string {
      if (metaDone) return releaseProse(text);
      metaBuf += text;
      const trimmed = metaBuf.trimStart();
      if (!trimmed) return "";
      if (!trimmed.startsWith("{")) {
        metaDone = true;
        const all = metaBuf;
        metaBuf = "";
        return releaseProse(all);
      }
      const nl = metaBuf.indexOf("\n");
      if (nl === -1) {
        if (metaBuf.length > MAX_META) {
          metaDone = true;
          const all = metaBuf;
          metaBuf = "";
          return releaseProse(all);
        }
        return "";
      }
      metaDone = true;
      const lead = metaBuf.slice(0, nl);
      const rest = metaBuf.slice(nl);
      metaBuf = "";
      const ws = lead.length - lead.trimStart().length;
      const checked = lead.slice(0, ws) + checkMetaLine(lead.slice(ws), opts.chart);
      return checked + releaseProse(rest);
    },

    finish(stopReason): string {
      let out = metaBuf; // a stream that ended inside the meta line: send as-is
      metaBuf = "";
      const last = endTail();
      if (stopReason === "max_tokens") {
        held = "";
        out += `${out.endsWith("\n") ? "\n" : "\n\n"}${CUT_OFF_NOTE}`;
        return out;
      }
      out += held + last;
      held = "";
      return out;
    },
  };
}
