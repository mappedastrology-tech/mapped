/**
 * Checking Dolly's metadata line against the chart before it is sent.
 *
 * Her reply opens with one line of JSON (lead / tags / follow — see
 * lib/dollyReply.ts), written BEFORE the prose. The UI depends on that order:
 * chips and the headline paint at the top of the bubble and must arrive first.
 * The cost of that order is that the model commits to a headline before it has
 * written the answer, and once (Dec 13 2026 panel run) the headline said
 * "Venus rules you" on a Virgo-rising chart while the body, worked out more
 * carefully, said Mercury.
 *
 * So the order stays, the model is now told the chart ruler outright (see
 * chartRulerLine in lib/dollyContext.ts), and this runs on the finished meta
 * line as a backstop: a lead or chip that contradicts the chart data is
 * dropped. Dropping, not rewriting — a missing headline is harmless, a
 * corrected one would be words nobody wrote.
 *
 * What it checks, deliberately narrow so it never drops something true:
 *   - a chart-ruler claim naming the wrong planet (lead or any tag);
 *   - a "chart" chip naming a natal placement whose sign or house differs from
 *     the data. "sky" and "card" chips are about transits and tarot and are
 *     left alone, as is any lead that does not name a ruler — a lead like
 *     "Saturn in Aries is testing you" is usually about the sky, not the chart.
 */

import { chartRulerNames, expandSign, type ChartContext } from "@/lib/dollyContext";

const PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const PLANET_RE = PLANETS.join("|");

/** "Venus rules you", "your chart ruler is Venus", "Venus, your chart ruler" → "Venus". */
const RULER_CLAIMS: RegExp[] = [
  new RegExp(`\\b(${PLANET_RE})\\b[^.!?]{0,24}?\\brul(?:es|ing) (?:you|your chart|your rising|your ascendant)\\b`, "i"),
  new RegExp(`\\b(?:chart )?ruler\\b[^.!?]{0,16}?\\b(${PLANET_RE})\\b`, "i"),
  new RegExp(`\\b(${PLANET_RE})\\b[^.!?]{0,16}?\\byour (?:chart )?ruler\\b`, "i"),
  new RegExp(`\\bruled by (${PLANET_RE})\\b`, "i"),
];

/** The planet a piece of text says is the chart ruler, or null if it makes no such claim. */
export function rulerClaim(text: string): string | null {
  for (const re of RULER_CLAIMS) {
    const m = re.exec(text);
    if (m) {
      const name = m[1];
      return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
    }
  }
  return null;
}

function contradictsRuler(text: string, chart: ChartContext): boolean {
  const named = rulerClaim(text);
  if (!named) return false;
  const ok = chartRulerNames(chart);
  if (!ok.length) return false; // nothing to check against (e.g. no birth time)
  return !ok.includes(named);
}

const SIGN_WORDS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const PLACEMENT_RE = new RegExp(`\\b(${PLANET_RE})\\s+in\\s+(?:the\\s+)?(${SIGN_WORDS.join("|")}|\\d{1,2})(?:st|nd|rd|th)?\\b`, "i");

/** A "chart" chip like "Venus in Leo" or "Saturn in the 10th" that the natal data contradicts. */
function contradictsPlacement(label: string, chart: ChartContext): boolean {
  const m = PLACEMENT_RE.exec(label);
  if (!m) return false;
  const planet = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
  const where = m[2];
  const p = chart.planets?.find((x) => x.name === planet);
  if (!p) return false;
  if (/^\d+$/.test(where)) {
    if (chart.unknownTime) return true; // no houses without a birth time
    if (p.house == null) return false;
    return parseInt(String(p.house), 10) !== parseInt(where, 10);
  }
  const claimed = where.toLowerCase();
  if (planet === "Moon" && chart.unknownTime && chart.moonRange?.changesSign) {
    return ![chart.moonRange.start, chart.moonRange.end].some((s) => expandSign(s).toLowerCase() === claimed);
  }
  return expandSign(p.sign).toLowerCase() !== claimed;
}

/**
 * Takes the raw first line of a reply, returns the line to send.
 *
 * Anything that is not a JSON object goes back untouched: lib/dollyReply
 * already treats a malformed line as prose, and this must not change that.
 */
export function checkMetaLine(line: string, chart: ChartContext | undefined | null): string {
  if (!chart) return line;
  let meta: Record<string, unknown>;
  try {
    const parsed = JSON.parse(line);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return line;
    meta = parsed as Record<string, unknown>;
  } catch {
    return line;
  }

  let changed = false;
  if (typeof meta.lead === "string" && contradictsRuler(meta.lead, chart)) {
    delete meta.lead;
    changed = true;
  }
  if (Array.isArray(meta.tags)) {
    const kept = meta.tags.filter((t) => {
      if (!t || typeof t !== "object") return true;
      const tt = t as Record<string, unknown>;
      const label = typeof tt.label === "string" ? tt.label : "";
      if (contradictsRuler(label, chart)) return false;
      if ((tt.kind ?? "chart") === "chart" && contradictsPlacement(label, chart)) return false;
      return true;
    });
    if (kept.length !== meta.tags.length) {
      meta.tags = kept;
      changed = true;
    }
  }
  return changed ? JSON.stringify(meta) : line;
}
