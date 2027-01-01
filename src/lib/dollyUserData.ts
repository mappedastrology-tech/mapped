import type { SupabaseClient } from "@supabase/supabase-js";
import { computeNumerology, type NumerologyProfile } from "@/lib/numerology";
import { computeChineseZodiac } from "@/lib/chineseZodiac";
import { currentZodiacYear, relationsToYear, elementToYear, formatZodiacDate } from "@/lib/chineseZodiacGuide";
import { computeHumanDesign, CENTER_GATES, CENTER_NAMES, GATE_TO_CENTER, type Activation, type CenterId, type HumanDesignProfile } from "@/lib/humanDesign";
import { circuitOf, CIRCUIT_GROUPS } from "@/lib/humanDesign/circuits";
import { DECIDING_STEP, STRATEGY_STEP } from "@/lib/humanDesign/howToUse";
import { getChannel, getGate } from "@/lib/humanDesign/content";
import { buildJournalContext } from "@/lib/dollyCrossFeature";
import { daysSinceBirthday } from "@/lib/birthday";

/**
 * Everything else a person has in Mapped, for Dolly.
 *
 * Before this, Dolly saw what the two chat screens happened to send her: the
 * latest birth chart, today's sky, the people on their map (placements only),
 * the journal as it sat in THIS device's storage, and the single most recent
 * tarot pull. Numerology and Human Design — both whole tabs of the app, and
 * both systems her prompt says she knows "cold" — never reached her at all.
 * Asked "what's my life path number?" she had to work it out from a birth
 * date, or decline. Nor did the synastry the Maps tab already computes for
 * each person, the tarot history, rituals they've done and how they felt,
 * their palm reading, their personality matches, journal reflections or what
 * they've studied in Learn.
 *
 * WHOSE DATA. This is read on the server through the Supabase client built
 * from the caller's own session token (lib/apiAuth getAuthedContext), so
 * row-level security applies: auth.uid() is the signed-in user and every
 * table here only returns their rows. Each query ALSO filters on user_id —
 * belt and braces, so a policy loosened by mistake later cannot widen what
 * Dolly sees. Nothing here uses the service-role key.
 *
 * WHAT IS LEFT OUT, on purpose: billing and payment records, push devices,
 * AI usage, bug reports, promo codes, notification logs, their location
 * coordinates, account email and profile photo. None of it helps her answer
 * a question about their life, and some of it is not hers to hold.
 *
 * SIZE. Each section is a summary with its own cap, and the whole is capped
 * again, so the prompt stays a few thousand characters however much someone
 * has saved. It travels in the CACHED half of the prompt (it changes when
 * they do something in the app, not between messages), so a long
 * conversation pays for it once. The few lines that change by the day
 * (personal day number, today's horoscope) go in the volatile half instead.
 */

// ── Limits ────────────────────────────────────────────────────────────────────

export const USER_DATA_LIMITS = {
  /** The whole stable block, after every section has been built. A backstop. */
  stableTotal: 10_000,
  /**
   * Each group gets its own share, so a full map of people can never crowd
   * out the tarot, rituals and the rest (a single trim at the end would cut
   * whatever came last).
   */
  relationshipsChars: 3_600,
  activityChars: 4_000,
  people: 12,
  aspectsPerPerson: 4,
  themesPerPerson: 2,
  tarot: 8,
  rituals: 8,
  customRituals: 10,
  reflections: 2,
  reflectionChars: 500,
  palmOthers: 6,
} as const;

// ── Row shapes (only the columns we select) ───────────────────────────────────

export interface UdChartRow {
  name?: string | null;
  birth_date?: string | null;
  birth_time?: string | null;
  unknown_time?: boolean | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone?: string | null;
}

export interface UdProfileRow {
  name?: string | null;
  birth_time_precision?: string | null;
  birth_time_window?: string | null;
  day_night_known?: boolean | null;
  is_daytime?: boolean | null;
  birth_time_rectified_data?: unknown;
}

export interface UdConnectionRow {
  name?: string | null;
  relationship?: string | null;
  unknown_time?: boolean | null;
  synastry?: {
    crossAspects?: { p1Name?: string; p1Sign?: string; p2Name?: string; p2Sign?: string; aspect?: string; orb?: number }[];
    themes?: { title?: string; score?: number; summary?: string }[];
    harmony?: number;
    tension?: number;
  } | null;
}

export interface UdTarotRow {
  read_at?: string | null;
  spread_name?: string | null;
  deck?: string | null;
  cards?: { name?: string; position?: string; reversed?: boolean }[] | null;
}

export interface UdRitualRow {
  ritual_title?: string | null;
  completed_at?: string | null;
  mood_word?: string | null;
  fit_rating?: string | null;
  moon_phase?: string | null;
}

export interface UdCustomRitualRow {
  data?: { title?: string; intentionText?: string; inRotation?: boolean } | null;
}

export interface UdPalmRow {
  person_name?: string | null;
  is_self?: boolean | null;
  hand?: string | null;
  reading?: {
    summary?: string;
    sections?: { title?: string; headline?: string }[];
    notableMarkings?: { name?: string }[];
  } | null;
}

export interface UdResonanceRow {
  library?: string | null;
  primary_id?: string | null;
}

export interface UdReflectionRow {
  cadence?: string | null;
  period_start?: string | null;
  period_end?: string | null;
  content?: string | null;
}

export interface UdCourseRow {
  course_id?: string | null;
  completed_lesson_ids?: string[] | null;
  completed_at?: string | null;
  best_score?: number | null;
}

export interface UdCertificateRow {
  course_title?: string | null;
  score?: number | null;
  issued_at?: string | null;
}

export interface UdHoroscopeRow {
  date?: string | null;
  response?: { headline?: string; horoscope?: string; vibes?: string[]; avoid?: string[] } | null;
}

export interface DollyUserDataRows {
  chart: UdChartRow | null;
  profile: UdProfileRow | null;
  numerologyName: string | null;
  connections: UdConnectionRow[];
  tarot: UdTarotRow[];
  rituals: UdRitualRow[];
  customRituals: UdCustomRitualRow[];
  palms: UdPalmRow[];
  resonance: UdResonanceRow[];
  reflections: UdReflectionRow[];
  /** Raw journal rows, used only when the client sent no journal. */
  journal: unknown[];
  courses: UdCourseRow[];
  certificates: UdCertificateRow[];
  horoscope: UdHoroscopeRow | null;
}

export const EMPTY_USER_DATA: DollyUserDataRows = {
  chart: null, profile: null, numerologyName: null, connections: [], tarot: [], rituals: [],
  customRituals: [], palms: [], resonance: [], reflections: [], journal: [], courses: [],
  certificates: [], horoscope: null,
};

// ── Loading ───────────────────────────────────────────────────────────────────

/**
 * Read it all, in parallel, through the caller's own RLS-scoped client.
 *
 * Every read is independent and failure-tolerant: a missing table or a
 * policy refusal leaves that section empty rather than costing the reply.
 * `needJournal` is false when the client already sent the journal, which
 * saves the one read that can be large.
 */
export async function loadDollyUserData(
  supabase: SupabaseClient,
  userId: string,
  opts: { needJournal: boolean; now?: Date } = { needJournal: true },
): Promise<DollyUserDataRows> {
  const now = opts.now ?? new Date();
  const yesterday = new Date(now.getTime() - 36 * 60 * 60 * 1000).toISOString().slice(0, 10);

  // A query builder is a thenable, not a Promise; wrap each so one bad table
  // never rejects the rest.
  // Takes a function, not the query, so a throw while BUILDING the query
  // (a client that rejects an unknown table synchronously) is caught too.
  const safe = async <T>(q: () => PromiseLike<{ data: T | null; error: unknown }>, fallback: T): Promise<T> => {
    try {
      const { data, error } = await q();
      return error || data == null ? fallback : data;
    } catch {
      return fallback;
    }
  };

  const [
    chart, profile, nameSetting, connections, tarot, rituals, customRituals, palms,
    resonance, reflections, journal, courses, certificates, horoscope,
  ] = await Promise.all([
    safe<UdChartRow | null>(
      () => supabase.from("charts").select("name, birth_date, birth_time, unknown_time, latitude, longitude, timezone")
        .eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      null,
    ),
    safe<UdProfileRow | null>(
      () => supabase.from("profiles").select("name, birth_time_precision, birth_time_window, day_night_known, is_daytime, birth_time_rectified_data")
        .eq("id", userId).maybeSingle(),
      null,
    ),
    safe<{ value: unknown } | null>(
      () => supabase.from("user_settings").select("value").eq("user_id", userId).eq("key", "numerology-fullname").maybeSingle(),
      null,
    ),
    safe<UdConnectionRow[]>(
      () => supabase.from("connections").select("name, relationship, unknown_time, synastry")
        .eq("user_id", userId).order("created_at", { ascending: true }).limit(USER_DATA_LIMITS.people),
      [],
    ),
    safe<UdTarotRow[]>(
      () => supabase.from("tarot_readings").select("read_at, spread_name, deck, cards")
        .eq("user_id", userId).order("read_at", { ascending: false }).limit(USER_DATA_LIMITS.tarot),
      [],
    ),
    safe<UdRitualRow[]>(
      () => supabase.from("ritual_completions").select("ritual_title, completed_at, mood_word, fit_rating, moon_phase")
        .eq("user_id", userId).order("completed_at", { ascending: false }).limit(USER_DATA_LIMITS.rituals),
      [],
    ),
    safe<UdCustomRitualRow[]>(
      () => supabase.from("custom_rituals").select("data")
        .eq("user_id", userId).order("updated_at", { ascending: false }).limit(USER_DATA_LIMITS.customRituals),
      [],
    ),
    safe<UdPalmRow[]>(
      () => supabase.from("palm_readings").select("person_name, is_self, hand, reading")
        .eq("user_id", userId).order("updated_at", { ascending: false }).limit(1 + USER_DATA_LIMITS.palmOthers * 2),
      [],
    ),
    safe<UdResonanceRow[]>(
      () => supabase.from("resonance_assignments").select("library, primary_id")
        .eq("user_id", userId).eq("is_current", true),
      [],
    ),
    safe<UdReflectionRow[]>(
      () => supabase.from("journal_reflections").select("cadence, period_start, period_end, content")
        .eq("user_id", userId).order("period_end", { ascending: false }).limit(USER_DATA_LIMITS.reflections),
      [],
    ),
    opts.needJournal
      ? safe<unknown[]>(
        () => supabase.from("journal_entries").select("date, prompt_text, content, mood, tags, is_burn, created_at")
          .eq("user_id", userId).order("created_at", { ascending: false }).limit(1000),
        [],
      )
      : Promise.resolve([] as unknown[]),
    safe<UdCourseRow[]>(
      () => supabase.from("course_progress").select("course_id, completed_lesson_ids, completed_at, best_score")
        .eq("user_id", userId),
      [],
    ),
    safe<UdCertificateRow[]>(
      () => supabase.from("certificates").select("course_title, score, issued_at").eq("user_id", userId),
      [],
    ),
    safe<UdHoroscopeRow | null>(
      () => supabase.from("horoscope_cache").select("date, response")
        .eq("user_id", userId).gte("date", yesterday).order("date", { ascending: false }).limit(1).maybeSingle(),
      null,
    ),
  ]);

  const rawName = nameSetting?.value;
  const numerologyName = typeof rawName === "string" && rawName.trim() ? rawName.trim() : null;

  return {
    chart, profile, numerologyName, connections, tarot, rituals, customRituals, palms,
    resonance, reflections, journal, courses, certificates, horoscope,
  };
}

// ── Formatting helpers ────────────────────────────────────────────────────────

const day = (s?: string | null) => (s ? String(s).slice(0, 10) : "");
const clean = (s: unknown, max = 200) => {
  const t = typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "";
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

function numLabel(n: { value: number; isMaster?: boolean; karmicDebt?: number | null }): string {
  const bits = [String(n.value)];
  if (n.isMaster) bits.push("master number");
  if (n.karmicDebt) bits.push(`karmic debt ${n.karmicDebt}`);
  return bits.length > 1 ? `${bits[0]} (${bits.slice(1).join(", ")})` : bits[0];
}

// ── Sections ──────────────────────────────────────────────────────────────────

/** Numerology core numbers — the ones that never change. */
export function buildNumerologySection(n: NumerologyProfile | null, nameUsed: string): string {
  if (!n) return "";
  const named = !!nameUsed.trim() && n.expression.value > 0;
  const lines = [
    `### Numerology (Pythagorean, from ${named ? `the name "${clean(nameUsed, 80)}" and ` : ""}their birth date)`,
    `- Life Path: ${numLabel(n.lifePath)}`,
    ...(named ? [
      `- Expression (Destiny): ${numLabel(n.expression)}`,
      `- Soul Urge (Heart's Desire): ${numLabel(n.soulUrge)}`,
      `- Personality: ${numLabel(n.personality)}`,
    ] : []),
    `- Birthday: ${numLabel(n.birthday)}`,
    ...(named ? [`- Maturity: ${numLabel(n.maturity)}`] : []),
  ];
  if (!named) lines.push("- Expression, Soul Urge, Personality and Maturity: not known. They need the full birth name, which they haven't saved. Never work these out from a first name; if they ask, say they can add their full birth name on the Numerology page.");
  if (named && n.karmicLessons?.length) lines.push(`- Karmic Lessons (numbers missing from the name): ${n.karmicLessons.join(", ")}`);
  if (named && n.hiddenPassion?.length) lines.push(`- Hidden Passion: ${n.hiddenPassion.join(", ")}`);
  const pin = n.pinnacles?.find((p) => p.active);
  // Challenges run alongside the pinnacle with the same index.
  const chal = pin ? n.challenges?.find((c) => c.index === pin.index) : undefined;
  if (pin) lines.push(`- Current Pinnacle: ${pin.value}${pin.endAge != null ? ` (until about age ${pin.endAge})` : " (for the rest of life)"}`);
  if (chal) lines.push(`- Current Challenge: ${chal.value}`);
  return lines.join("\n");
}

/** Personal year / month / day — these move with the calendar, so volatile. */
export function buildNumerologyCycles(n: NumerologyProfile | null, now: Date): string {
  if (!n) return "";
  return `\n## Numerology cycles today (${now.toISOString().slice(0, 10)})\nPersonal Year ${n.personalYear}, Personal Month ${n.personalMonth}, Personal Day ${n.personalDay}.`;
}

export function buildHumanDesignSection(hd: HumanDesignProfile | null, unknownTime: boolean): string {
  if (unknownTime) {
    return "### Human Design\nNot available: Human Design needs an exact birth time and theirs is unknown. Say so plainly if they ask, rather than guessing a type.";
  }
  if (!hd) return "";
  const centers = (ids: CenterId[]) => ids.map((c) => CENTER_NAMES[c]).join(", ") || "none";
  const side = (acts: Activation[]) => acts.map((a) => `${a.body} ${a.gate}.${a.line}`).join(", ");
  const gate = (n: number) => `${n} ${(getGate(n)?.name ?? "").replace(/^Gate \d+ — /, "")}`.trim();
  // Open with an active gate and open with none are read differently.
  const hasGate = (c: CenterId) => CENTER_GATES[c].some((g) => hd.activeGates.includes(g));
  const [sun, earth, designSun, designEarth] = hd.incarnationCross.gates;
  const lines = [
    "### Human Design",
    `- Type: ${hd.type}. Strategy: ${hd.strategy}. ${STRATEGY_STEP[hd.type]} Signature: ${hd.signature}. Not-self theme: ${hd.notSelf}.`,
    `- Authority: ${hd.authorityName}. How they decide: ${DECIDING_STEP[hd.authority]} Any advice you give on deciding must match this.${
      hd.authority === "sacral" || hd.authority === "splenic" ? " Their answer comes in the moment, so never tell them to wait an hour, a day or overnight and check again. That is advice for Emotional authority." : ""}`,
    `- Profile: ${hd.profile} (${hd.profileName})`,
    `- Definition: ${hd.definitionName}`,
    `- Defined centers: ${centers(hd.definedCenters)}`,
    `- Open centers with at least one active gate: ${centers(hd.openCenters.filter(hasGate))}`,
    `- Completely open centers (no active gates): ${centers(hd.openCenters.filter((c) => !hasGate(c)))}`,
    ...(hd.definedChannels.length
      ? ["- Defined channels, each with its centers and the family (circuit group) it belongs to. Use these families exactly:",
        ...hd.definedChannels.map(({ gates: [a, b] }) => {
          const { group } = circuitOf(a, b);
          return `  - ${a}-${b} ${(getChannel(a, b)?.name ?? "").replace(/^The Channel of /, "")}: gate ${a} in the ${CENTER_NAMES[GATE_TO_CENTER[a]]}, gate ${b} in the ${CENTER_NAMES[GATE_TO_CENTER[b]]}. ${group} family.`;
        }),
        ...[...new Set(hd.definedChannels.map(({ gates: [a, b] }) => circuitOf(a, b).group))]
          .map((g) => `  - The ${g} family is about ${CIRCUIT_GROUPS[g].about}.`)]
      : ["- Defined channels: none"]),
    `- Strongest gates: ${gate(sun)} (conscious Sun), ${gate(earth)} (conscious Earth), ${gate(designSun)} (unconscious Sun), ${gate(designEarth)} (unconscious Earth)`,
    `- Incarnation Cross, from those four gates: ${hd.incarnationCross.angle} ${hd.incarnationCross.name}`,
    `- Every conscious gate, as gate.line: ${side(hd.personality)}`,
    `- Every unconscious gate, as gate.line: ${side(hd.design)}`,
    "- These are all their active gates. Any other gate is not active in their chart. Mapped does not work out the four arrows (variables) for anyone, so say that if they ask for theirs and don't guess.",
  ];
  return lines.join("\n");
}

export function buildChineseZodiacSection(z: ReturnType<typeof computeChineseZodiac>, unknownTime: boolean): string {
  if (!z) return "";
  const secret = unknownTime ? "" : `, secret (hour) animal ${z.secretAnimal}`;
  const lines = [`### Chinese zodiac`, `- ${z.yearName} (year animal ${z.animal}), inner (month) animal ${z.innerAnimal}${secret}.`];
  // What the current Chinese year means for their sign, in the same words the
  // profile pop-up uses, so Dolly and the app agree. Changes at Chinese New Year.
  const y = currentZodiacYear();
  if (y) {
    lines.push(`- This Chinese year: ${y.yearName}, ${formatZodiacDate(y.start)} to ${formatZodiacDate(y.end)}. For their sign, by tradition: ${relationsToYear(z.animal, y.animal).map((r) => r.text).join(" ")} ${elementToYear(z.element, y.element)}`);
  }
  return lines.join("\n");
}

export function buildBirthTimeSection(p: UdProfileRow | null): string {
  if (!p) return "";
  const bits: string[] = [];
  if (p.birth_time_precision) bits.push(`precision: ${clean(p.birth_time_precision, 40)}`);
  if (p.birth_time_window) bits.push(`window they gave: ${clean(p.birth_time_window, 60)}`);
  if (p.day_night_known) bits.push(p.is_daytime ? "born in daytime" : "born at night");
  if (p.birth_time_rectified_data) bits.push("they've used the birth-time rectification tool");
  return bits.length ? `### How sure their birth time is\n${bits.join("; ")}.` : "";
}

/**
 * The synastry the Maps tab already worked out for each person.
 *
 * Without it, every compatibility question had Dolly redo cross-aspects in
 * her head from two lists of placements. These are the app's own numbers, so
 * what she says now matches what the Maps screen shows them.
 */
export function buildRelationshipsSection(conns: UdConnectionRow[]): string {
  const withSyn = conns.filter((c) => c?.name && c.synastry && Array.isArray(c.synastry.crossAspects));
  if (!withSyn.length) return "";
  const lines = [
    "## Compatibility the app already calculated (synastry between THE USER and each person)",
    "In each aspect line the first planet is THE USER's, the second is the OTHER person's. Never swap them.",
  ];
  const people = withSyn.slice(0, USER_DATA_LIMITS.people);
  // Counted and sorted here: asked who they're most like, she read down the
  // list and missed somebody, or compared only the few spelled out below.
  const counted = people.filter((c) => typeof c.synastry!.harmony === "number");
  if (counted.length > 2) {
    const ranked = [...counted].sort((a, b) => b.synastry!.harmony! - a.synastry!.harmony! || (a.synastry!.tension ?? 0) - (b.synastry!.tension ?? 0));
    lines.push(
      `Everyone, from most tight easy contacts to fewest: ${ranked.map((c) => `${clean(c.name, 40)} ${c.synastry!.harmony} easy and ${c.synastry!.tension ?? 0} tense`).join("; ")}.`,
      "Asked who they're most alike or closest to by chart, go by this order. Name a placement only if it's on that person's own list: sharing one planet's sign doesn't mean sharing the ones around it.",
    );
  }
  let used = lines.join("\n").length;
  for (let i = 0; i < people.length; i++) {
    const c = people[i];
    const s = c.synastry!;
    const before = lines.length;
    const head = [`### You and ${clean(c.name, 60)}${c.relationship ? ` (${clean(c.relationship, 40)})` : ""}`];
    if (typeof s.harmony === "number" || typeof s.tension === "number") {
      head.push(`Tight easy contacts: ${s.harmony ?? 0}; tight tense contacts: ${s.tension ?? 0}.`);
    }
    if (c.unknown_time) head.push(`Their birth time is unknown, so their Rising and houses are not known.`);
    lines.push(head.join(" "));
    const aspects = (s.crossAspects || [])
      .filter((a) => a?.p1Name && a?.p2Name && a?.aspect)
      .slice(0, USER_DATA_LIMITS.aspectsPerPerson)
      .map((a) => `  - your ${a.p1Name}${a.p1Sign ? ` in ${a.p1Sign}` : ""} ${a.aspect} their ${a.p2Name}${a.p2Sign ? ` in ${a.p2Sign}` : ""}${typeof a.orb === "number" ? ` (${a.orb.toFixed(1)}° orb)` : ""}`);
    if (aspects.length) lines.push("Strongest contacts:", ...aspects);
    const themes = (s.themes || [])
      .filter((t) => t?.title)
      .slice(0, USER_DATA_LIMITS.themesPerPerson)
      .map((t) => `  - ${clean(t.title, 60)}${t.summary ? `: ${clean(t.summary, 160)}` : ""}`);
    if (themes.length) lines.push("Themes:", ...themes);
    const added = lines.slice(before).join("\n").length + 1;
    if (used + added > USER_DATA_LIMITS.relationshipsChars && i > 0) {
      lines.length = before;
      const left = people.length - i;
      lines.push(`(${left} more ${left === 1 ? "person" : "people"} on their map: ${people.slice(i).map((p) => clean(p.name, 40)).join(", ")}. The detail is in Connections; work from their charts if asked.)`);
      break;
    }
    used += added;
  }
  return lines.join("\n");
}

export function buildResonanceSection(rows: UdResonanceRow[], lookup: (library: string, id: string) => string | null): string {
  const found = rows
    .filter((r) => r?.library && r?.primary_id)
    .map((r) => {
      const name = lookup(r.library!, r.primary_id!);
      return name ? `- ${r.library}: ${name}` : null;
    })
    .filter(Boolean) as string[];
  return found.length ? `### Their personality matches in the app (from their chart)\n${found.join("\n")}` : "";
}

export function buildPalmSection(rows: UdPalmRow[]): string {
  const valid = rows.filter((r) => r?.reading?.summary);
  if (!valid.length) return "";
  const lines = ["### Palm readings they've done in the app"];
  const self = valid.filter((r) => r.is_self);
  for (const r of self.slice(0, 2)) {
    lines.push(`- Their own ${r.hand ? `${r.hand} ` : ""}hand: ${clean(r.reading!.summary, 220)}`);
    const heads = (r.reading!.sections || []).map((s) => (s?.title && s?.headline ? `${s.title}: ${s.headline}` : "")).filter(Boolean);
    if (heads.length) lines.push(`  ${clean(heads.join("; "), 400)}`);
  }
  const others = valid.filter((r) => !r.is_self && r.person_name).slice(0, USER_DATA_LIMITS.palmOthers);
  for (const r of others) {
    lines.push(`- ${clean(r.person_name, 40)}'s hand (someone else's, read by the user): ${clean(r.reading!.summary, 160)}`);
  }
  return lines.length > 1 ? lines.join("\n") : "";
}

export function buildTarotHistorySection(rows: UdTarotRow[]): string {
  const valid = rows.filter((r) => Array.isArray(r?.cards) && r.cards!.length);
  if (!valid.length) return "";
  const lines = [`### Their recent tarot and oracle pulls (newest first)`];
  for (const r of valid.slice(0, USER_DATA_LIMITS.tarot)) {
    const cards = r.cards!
      .filter((c) => c?.name)
      .map((c) => `${c.position ? `${clean(c.position, 30)}: ` : ""}${clean(c.name, 40)}${c.reversed ? " (reversed)" : ""}`)
      .join("; ");
    const label = [day(r.read_at), r.spread_name ? clean(r.spread_name, 40) : "", r.deck && r.deck !== "tarot" ? `${clean(r.deck, 30)} deck` : ""]
      .filter(Boolean).join(", ");
    lines.push(`- ${label}: ${clean(cards, 300)}`);
  }
  lines.push("These are the cards that came up. If they ask about one that isn't here, it's a card they're curious about: never say they pulled it.");
  return lines.join("\n");
}

export function buildPracticeSection(rituals: UdRitualRow[], custom: UdCustomRitualRow[]): string {
  const lines: string[] = [];
  const done = rituals.filter((r) => r?.ritual_title);
  if (done.length) {
    lines.push("### Rituals they've done recently (newest first)");
    for (const r of done.slice(0, USER_DATA_LIMITS.rituals)) {
      const how = [r.mood_word ? `felt ${clean(r.mood_word, 30)}` : "", r.fit_rating ? `fit: ${clean(r.fit_rating, 20)}` : "", r.moon_phase ? clean(r.moon_phase, 30) : ""]
        .filter(Boolean).join(", ");
      lines.push(`- ${day(r.completed_at)} ${clean(r.ritual_title, 80)}${how ? ` (${how})` : ""}`);
    }
  }
  const titles = custom.map((c) => clean(c?.data?.title, 80)).filter(Boolean);
  if (titles.length) {
    lines.push(`### Custom rituals they've made\n${titles.slice(0, USER_DATA_LIMITS.customRituals).map((t) => `- ${t}`).join("\n")}`);
  }
  return lines.join("\n");
}

export function buildReflectionsSection(rows: UdReflectionRow[]): string {
  const valid = rows.filter((r) => r?.content?.trim());
  if (!valid.length) return "";
  const lines = ["### Journal reflections the app wrote for them (summaries of their own entries)"];
  for (const r of valid.slice(0, USER_DATA_LIMITS.reflections)) {
    lines.push(`- ${r.cadence ? `${clean(r.cadence, 20)} ` : ""}${day(r.period_start)} to ${day(r.period_end)}: ${clean(r.content, USER_DATA_LIMITS.reflectionChars)}`);
  }
  return lines.join("\n");
}

const humanizeCourse = (id: string) =>
  id.replace(/[-_]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\b\w/g, (c) => c.toUpperCase());

export function buildLearningSection(courses: UdCourseRow[], certs: UdCertificateRow[], titleOf: (id: string) => string | null): string {
  const lines: string[] = [];
  const name = (id: string) => titleOf(id) || humanizeCourse(id);
  const finished = courses.filter((c) => c?.course_id && c.completed_at).map((c) => name(c.course_id!));
  const going = courses
    .filter((c) => c?.course_id && !c.completed_at && (c.completed_lesson_ids?.length ?? 0) > 0)
    .map((c) => `${name(c.course_id!)} (${c.completed_lesson_ids!.length} lessons done)`);
  if (finished.length) lines.push(`- Finished: ${finished.join(", ")}`);
  if (going.length) lines.push(`- In progress: ${going.join(", ")}`);
  const certNames = certs.filter((c) => c?.course_title).map((c) => clean(c.course_title, 60));
  if (certNames.length) lines.push(`- Certificates earned: ${certNames.join(", ")}`);
  return lines.length ? `### What they've studied in Learn\n${lines.join("\n")}` : "";
}

export function buildHoroscopeSection(h: UdHoroscopeRow | null): string {
  const r = h?.response;
  if (!r?.headline && !r?.horoscope) return "";
  const lines = [`\n## The daily horoscope the app showed them (${day(h!.date)})`];
  if (r.headline) lines.push(`Headline: ${clean(r.headline, 120)}`);
  if (r.horoscope) lines.push(clean(r.horoscope, 600));
  if (r.vibes?.length) lines.push(`Lean into: ${r.vibes.slice(0, 3).map((v) => clean(v, 40)).join(", ")}`);
  if (r.avoid?.length) lines.push(`Go easy on: ${r.avoid.slice(0, 3).map((v) => clean(v, 40)).join(", ")}`);
  lines.push("If they mention today's horoscope, this is what they read. Stay consistent with it.");
  return lines.join("\n");
}

// ── Lookups (lazy so the libraries load only on the server path that needs them)

async function resonanceLookup(): Promise<(library: string, id: string) => string | null> {
  try {
    const [{ ARCHETYPE_BY_ID }, { ANIMAL_BY_ID }, { DEITY_BY_ID }, { CHARACTER_BY_ID }] = await Promise.all([
      import("@/lib/resonance/archetypes"),
      import("@/lib/resonance/animals"),
      import("@/lib/resonance/deities"),
      import("@/lib/resonance/characters"),
    ]);
    const maps: Record<string, Record<string, { name?: string; tagline?: string }>> = {
      archetype: ARCHETYPE_BY_ID, animal: ANIMAL_BY_ID, deity: DEITY_BY_ID, character: CHARACTER_BY_ID,
    };
    return (library, id) => {
      const g = maps[library]?.[id];
      return g?.name ? `${g.name}${g.tagline ? ` — ${clean(g.tagline, 90)}` : ""}` : null;
    };
  } catch {
    return () => null;
  }
}

async function courseLookup(): Promise<(id: string) => string | null> {
  try {
    const { ALL_COURSES } = await import("@/lib/learn/registry");
    const byId = new Map(ALL_COURSES.map((c) => [c.id, c.title]));
    return (id) => byId.get(id) ?? null;
  } catch {
    return () => null;
  }
}

// ── Assembly ──────────────────────────────────────────────────────────────────

/**
 * A note when it's their birthday (by their own clock when the client sent its
 * time zone), or was in the last few days, so Dolly can say happy birthday.
 */
export function buildBirthdaySection(birthDate: string | null | undefined, now: Date, timeZone?: string): string {
  let days: number | null;
  try { days = daysSinceBirthday(birthDate, now, timeZone); } catch { days = daysSinceBirthday(birthDate, now); }
  if (days == null || days > 6 || !birthDate) return "";
  const age = (() => {
    const [by] = birthDate.split("-").map(Number);
    const y = new Date(now.getTime() - days * 86400000).getUTCFullYear();
    return y - by;
  })();
  if (days === 0) {
    return `\n## Their birthday\nToday is their birthday, their ${age}${ordinalSuffix(age)}. The first time they write to you today, open with a short, warm happy birthday before you answer. Mapped shows them a birthday reading from the banner on Home (their solar return, their number and tarot card for the year, a look back at last year); you can point them to it when it fits.`;
  }
  return `\n## Their birthday\nTheir ${age}${ordinalSuffix(age)} birthday was ${days === 1 ? "yesterday" : `${days} days ago`}. If you haven't already, you can wish them a happy belated birthday once, briefly. Their birthday reading is still on Home.`;
}

function ordinalSuffix(n: number): string {
  const s = n % 100;
  if (s >= 11 && s <= 13) return "th";
  return ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
}

export interface DollyUserDataBlocks {
  /** Cached half of the prompt. */
  stable: string;
  /** Changes by the day. */
  volatile: string[];
  /** Their journal from the server, only when asked for (the client sent none). */
  journal: string;
  /** The same content in pieces, so the route can send only what a question needs. */
  sections: DollyUserDataSections;
}

export interface DollyUserDataSections {
  /** Numerology, Chinese zodiac and birth-time notes. Short, and always sent. */
  core: string;
  /** Type, strategy, authority and profile on one line. Always sent. */
  humanDesignGlance: string;
  /** The whole Human Design section: centers, channels, gates, cross. */
  humanDesign: string;
  /** Matches, palms, tarot history, rituals, reflections, Learn. */
  activity: string;
  /** What `activity` holds, as a short list ("8 tarot pulls, a palm reading"). */
  activityHolds: string;
  /** The horoscope the app showed them today. */
  horoscope: string;
  /** What changes by the day and is always sent: birthday, numerology cycles. */
  daily: string[];
  /** The saved compatibility for the people named, or for everyone. */
  compatibility: (names?: readonly string[]) => string;
  lifePath: number | null;
  humanDesignType: string | null;
  /** Names of the cards in their saved pulls, for lib/dolly/savedAnswers. */
  pulledCards: string[];
}

/**
 * Turn the rows into prompt text. Pure apart from the two lazy lookups, which
 * tests can replace.
 */
export async function buildDollyUserData(
  rows: DollyUserDataRows,
  opts: {
    now?: Date;
    /** True when the client did not send a journal; then the server copy is used. */
    includeServerJournal?: boolean;
    /** The device's IANA time zone, so "today" is their today. */
    timeZone?: string;
    lookups?: { resonance?: (library: string, id: string) => string | null; course?: (id: string) => string | null };
  } = {},
): Promise<DollyUserDataBlocks> {
  const now = opts.now ?? new Date();
  const chart = rows.chart;
  const unknownTime = !!chart?.unknown_time || !chart?.birth_time;

  // The full birth name they saved on the Numerology page, and only that. The
  // name on a chart is often a first name, and gave her name numbers the page
  // itself won't show.
  const nameUsed = rows.numerologyName?.trim() || "";
  let numerology: NumerologyProfile | null = null;
  if (chart?.birth_date) {
    try { numerology = computeNumerology(nameUsed, chart.birth_date, { now }); } catch { numerology = null; }
  }

  let hd: HumanDesignProfile | null = null;
  if (!unknownTime && chart?.birth_date && chart.birth_time && chart.latitude != null && chart.longitude != null) {
    try {
      hd = computeHumanDesign({
        birthDate: chart.birth_date,
        birthTime: chart.birth_time,
        latitude: Number(chart.latitude),
        longitude: Number(chart.longitude),
        timezone: chart.timezone,
      });
    } catch { hd = null; }
  }

  let zodiac: ReturnType<typeof computeChineseZodiac> = null;
  if (chart?.birth_date) {
    try { zodiac = computeChineseZodiac(chart.birth_date, unknownTime ? null : chart.birth_time); } catch { zodiac = null; }
  }

  const numerologyText = buildNumerologySection(numerology, nameUsed);
  const humanDesignText = chart?.birth_date ? buildHumanDesignSection(hd, unknownTime) : "";
  const zodiacText = buildChineseZodiacSection(zodiac, unknownTime);
  const birthTimeText = buildBirthTimeSection(rows.profile);
  const systems = [numerologyText, humanDesignText, zodiacText, birthTimeText].filter(Boolean);

  const resLookup = opts.lookups?.resonance ?? (rows.resonance.length ? await resonanceLookup() : () => null);
  const crsLookup = opts.lookups?.course ?? (rows.courses.length ? await courseLookup() : () => null);

  const activity = [
    buildResonanceSection(rows.resonance, resLookup),
    buildPalmSection(rows.palms),
    buildTarotHistorySection(rows.tarot),
    buildPracticeSection(rows.rituals, rows.customRituals),
    buildReflectionsSection(rows.reflections),
    buildLearningSection(rows.courses, rows.certificates, crsLookup),
  ].filter(Boolean);

  const parts: string[] = [];
  const systemsBlock = (list: string[]) => (list.length
    ? "\n## NATAL — their other systems (calculated by the app from their birth data, the same numbers the Numerology and Human Design tabs show)\n"
      + "Use these exact values. Never work out a different life path, type or profile yourself.\n\n"
      + list.join("\n\n")
    : "");
  if (systems.length) parts.push(systemsBlock(systems));
  const rel = buildRelationshipsSection(rows.connections);
  if (rel) parts.push(`\n${rel}`);
  // Most useful first, whole sections only, within the group's share.
  const keptActivity: string[] = [];
  let activityUsed = 0;
  for (const sec of activity) {
    if (activityUsed + sec.length > USER_DATA_LIMITS.activityChars && keptActivity.length) continue;
    keptActivity.push(sec.length > USER_DATA_LIMITS.activityChars ? `${sec.slice(0, USER_DATA_LIMITS.activityChars)}…` : sec);
    activityUsed += Math.min(sec.length, USER_DATA_LIMITS.activityChars) + 2;
  }
  const activityText = keptActivity.length
    ? "\n## What they've done in the app (their own records, newest first)\n"
      + "Bring these up when they help answer what they asked: warmly, as things they did, never as a list read back to them.\n\n"
      + keptActivity.join("\n\n")
    : "";
  if (activityText) parts.push(activityText);

  let stable = parts.join("\n");
  if (stable.length > USER_DATA_LIMITS.stableTotal) {
    stable = `${stable.slice(0, USER_DATA_LIMITS.stableTotal)}\n[…more of their app history exists but was trimmed for length]`;
  }

  const daily = [
    buildBirthdaySection(chart?.birth_date, now, opts.timeZone),
    buildNumerologyCycles(numerology, now),
  ].filter(Boolean);
  const horoscope = buildHoroscopeSection(rows.horoscope);
  const volatile = [...daily, horoscope].filter(Boolean);
  // The route puts this through the same "Their journal" block, with the same
  // instructions, as a journal the client sent.
  const journal = opts.includeServerJournal && rows.journal.length ? buildJournalContext(rows.journal) : "";

  const nameKey = (n: unknown) => String(n ?? "").trim().toLowerCase();
  const sections: DollyUserDataSections = {
    core: systemsBlock([numerologyText, zodiacText, birthTimeText].filter(Boolean)),
    humanDesignGlance: hd
      ? `Human Design: ${hd.type}, strategy "${hd.strategy}", ${hd.authorityName} authority, profile ${hd.profile}.`
      : humanDesignText ? "Human Design: not available, because it needs an exact birth time and theirs is unknown." : "",
    humanDesign: hd ? `\n${humanDesignText}` : "",
    activity: activityText,
    activityHolds: activityHolds(rows),
    horoscope,
    daily,
    compatibility: (names) => {
      const wanted = names ? new Set(names.map(nameKey)) : null;
      const text = buildRelationshipsSection(wanted ? rows.connections.filter((c) => wanted.has(nameKey(c?.name))) : rows.connections);
      return text ? `\n${text}` : "";
    },
    lifePath: numerology?.lifePath.value ?? null,
    humanDesignType: hd?.type ?? null,
    pulledCards: rows.tarot.flatMap((r) => (Array.isArray(r?.cards) ? r.cards : []).map((c) => c?.name ?? "")).filter(Boolean),
  };
  return { stable, volatile, journal, sections };
}

/** "3 personality matches, a palm reading, 8 tarot pulls": what is on file, without the contents. */
function activityHolds(rows: DollyUserDataRows): string {
  const n = (count: number, one: string, many: string) => (count ? `${count} ${count === 1 ? one : many}` : "");
  return [
    n(rows.resonance.length, "personality match", "personality matches"),
    n(rows.palms.length, "palm reading", "palm readings"),
    n(rows.tarot.length, "recent tarot or oracle pull", "recent tarot and oracle pulls"),
    n(rows.rituals.length, "ritual they've done", "rituals they've done"),
    n(rows.customRituals.length, "ritual they made", "rituals they made"),
    n(rows.reflections.length, "journal reflection", "journal reflections"),
    n(rows.courses.length, "Learn course", "Learn courses"),
  ].filter(Boolean).join(", ");
}
