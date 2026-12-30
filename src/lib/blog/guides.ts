/**
 * Two kinds of public post that sit beside the weekly outlook and the
 * glossary, written for search and for AI answer engines:
 *
 *   holiday  one post per witch's holiday (the eight sabbats of the Wheel of
 *            the Year) each year, with rituals a beginner can actually do.
 *            Public at /holidays/[slug], e.g. /holidays/yule-2026.
 *   lesson   chart-teaching posts: where in a birth chart astrologers look
 *            for marriage, fame, creativity and the rest. Public at
 *            /astrology/[slug].
 *
 * Both are shaped like a glossary page (a short direct answer, then sections,
 * then a few questions with answers), because that is the shape search
 * engines and AI assistants quote. Claude drafts them; they stay drafts until
 * an admin reads them on /admin/blog and presses Publish.
 *
 * Facts are fed in, never made up: the holiday history comes from the app's
 * source-checked practice notes (lib/dolly/practiceKnowledge) and the rituals
 * start from the app's own ritual library (lib/ritualCatalog), so the website
 * and the app say the same thing.
 */

import Anthropic from "@anthropic-ai/sdk";
import * as Astronomy from "astronomy-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createMessageResilient } from "@/lib/aiModel";
import { WRITING_RULES } from "@/lib/weekAhead/write";
import { STARTER_TERMS, termSlug } from "@/lib/blog/explainers";
import { PRACTICE_NOTES } from "@/lib/dolly/practiceKnowledge";
import { ALL_RITUALS } from "@/lib/ritualCatalog";
import { postReader } from "@/lib/blog/preview";

// ── The holidays ────────────────────────────────────────────────────────────

export interface Holiday {
  key: string;
  name: string;
  /** Other names people search for. */
  also: string[];
  /** The ritual library's eventType for it, where the app has rituals. */
  ritualEvent?: string;
  /** The day it falls on in a given year, as a Central calendar date "YYYY-MM-DD". */
  dateIn: (year: number) => string;
}

const ymdCentral = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const fixed = (m: number, d: number) => (year: number) => `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const season = (which: "mar_equinox" | "jun_solstice" | "sep_equinox" | "dec_solstice") =>
  (year: number) => ymdCentral(Astronomy.Seasons(year)[which].date);

/** Northern-hemisphere dates, in calendar order. The solstices and equinoxes are computed. */
export const HOLIDAYS: Holiday[] = [
  { key: "imbolc", name: "Imbolc", also: ["Brigid's Day", "Candlemas"], dateIn: fixed(2, 1) },
  { key: "ostara", name: "Ostara", also: ["Spring equinox"], ritualEvent: "spring-equinox", dateIn: season("mar_equinox") },
  { key: "beltane", name: "Beltane", also: ["May Day"], dateIn: fixed(5, 1) },
  { key: "litha", name: "Litha", also: ["Midsummer", "Summer solstice"], ritualEvent: "summer-solstice", dateIn: season("jun_solstice") },
  { key: "lughnasadh", name: "Lughnasadh", also: ["Lammas"], dateIn: fixed(8, 1) },
  { key: "mabon", name: "Mabon", also: ["Autumn equinox"], ritualEvent: "autumn-equinox", dateIn: season("sep_equinox") },
  { key: "samhain", name: "Samhain", also: ["Halloween", "The witches' new year"], dateIn: fixed(10, 31) },
  { key: "yule", name: "Yule", also: ["Winter solstice", "The longest night"], ritualEvent: "winter-solstice", dateIn: season("dec_solstice") },
];

export const holidaySlug = (h: Holiday, year: number) => `${h.key}-${year}`;

/** The holiday and year a post's slug names, e.g. "yule-2026". */
export function holidayFromSlug(slug: string): { holiday: Holiday; year: number } | null {
  const m = /^([a-z]+)-(\d{4})$/.exec(slug);
  const h = m ? HOLIDAYS.find((x) => x.key === m[1]) : undefined;
  return h && m ? { holiday: h, year: Number(m[2]) } : null;
}

const SEASON_OF: Record<string, "mar_equinox" | "jun_solstice" | "sep_equinox" | "dec_solstice"> = {
  ostara: "mar_equinox", litha: "jun_solstice", mabon: "sep_equinox", yule: "dec_solstice",
};

/** For the solstices and equinoxes, the moment it happens in Central time, e.g. "2:50 PM". */
export function holidayMomentCentral(h: Holiday, year: number): string | null {
  const which = SEASON_OF[h.key];
  if (!which) return null;
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" })
    .format(Astronomy.Seasons(year)[which].date);
}

/** The app's paintings for a holiday post: the header, then the pictures beside each part. */
export function holidayArt(h: Holiday): { hero: string; scenes: string[] } {
  // Each sabbat has its own almanac painting (the Yule log, the Beltane fire),
  // so the hero uses it. The solstice and equinox paintings show candles.
  const almanac = `/images/learn/almanac-${h.key}.webp`;
  return { hero: almanac, scenes: ["/rituals/pp-long-night.webp", "/rituals/tier1-sunset-reflection.webp", "/rituals/tier1-simmer-pot.webp", "/rituals/tier0-letter-to-future.webp"] };
}

/** App art that matches what a ritual uses, so an oranges ritual shows oranges. */
const RITUAL_ART: [RegExp, string][] = [
  [/orange|citrus|simmer|cinnamon|clove/i, "/rituals/tier1-simmer-pot.webp"],
  [/sunset|sun go|west|first light|sunrise/i, "/rituals/tier1-sunset-reflection.webp"],
  [/letter|paper|jar|slip|write/i, "/rituals/tier0-letter-to-future.webp"],
  [/bath|salt/i, "/rituals/tier1-salt-bath.webp"],
  [/tea\b/i, "/rituals/tier1-kitchen-tea.webp"],
  [/bay leaf/i, "/rituals/tier1-bay-leaf-wish.webp"],
  [/plant|garden|seed/i, "/rituals/tier1-houseplant-blessing.webp"],
  [/rain/i, "/rituals/tier1-rain-ritual.webp"],
  [/walk/i, "/rituals/tier0-walking-release.webp"],
  [/door|threshold/i, "/rituals/tier1-doorway-pause.webp"],
  [/water/i, "/rituals/tier1-glass-of-water.webp"],
];
export function ritualArt(r: { name: string; needs?: string[] }, fallback: string): string {
  const text = `${r.name} ${(r.needs ?? []).join(" ")}`;
  return RITUAL_ART.find(([re]) => re.test(text))?.[1] ?? fallback;
}

/** The holidays that fall on or after `from` (Central) within `days` days, soonest first. */
export function upcomingHolidays(from = new Date(), days = 365): { holiday: Holiday; year: number; date: string }[] {
  const today = ymdCentral(from);
  const until = ymdCentral(new Date(from.getTime() + days * 86400000));
  const y = Number(today.slice(0, 4));
  const out: { holiday: Holiday; year: number; date: string }[] = [];
  for (const year of [y, y + 1]) {
    for (const h of HOLIDAYS) {
      const date = h.dateIn(year);
      if (date >= today && date <= until) out.push({ holiday: h, year, date });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** The practice notes a holiday post may draw its facts from. */
function holidayFacts(h: Holiday): string {
  const wanted = new Set(["The Wheel of the Year (the eight sabbats)", "Candle magic", "Candle colors in tradition",
    "Altars and the witch's tools", "Closed and living traditions", "Kitchen herbs in spellwork", "Working with the moon"]);
  if (h.key === "samhain") wanted.add("Ancestor work");
  const notes = PRACTICE_NOTES.filter((n) => wanted.has(n.title) || n.keywords.includes(h.key));
  return notes.map((n) => `- ${n.title}: ${n.text}`).join("\n");
}

/** The app's own rituals for a holiday, if the ritual library has any. */
function holidayRituals(h: Holiday): string {
  const list = h.ritualEvent ? ALL_RITUALS.filter((r) => r.eventType === h.ritualEvent).slice(0, 5) : [];
  return list.map((r) => `- ${r.title} (${r.duration}): ${r.description} Steps: ${r.steps.join(" / ")}`).join("\n");
}

// ── The chart lessons ───────────────────────────────────────────────────────

export interface LessonTopic {
  topic: string;
  question: string;
  /** The house astrologers look at first, shown on the lesson's chart wheel and "At a glance" box. */
  house?: number;
  /** The planet astrologers check, where one is the usual first look. */
  planet?: string;
  /** The app's painting for the lesson's header. */
  art: string;
}

/** What beginners ask a chart to tell them, in the order worth writing. */
export const LESSON_TOPICS: LessonTopic[] = [
  { topic: "Marriage", question: "What in your birth chart shows marriage?", house: 7, planet: "Venus", art: "/planets/venus.webp" },
  { topic: "Love", question: "How do you read love in your birth chart?", house: 5, planet: "Venus", art: "/planets/venus.webp" },
  { topic: "Career", question: "What in your birth chart shows your career?", house: 10, planet: "Saturn", art: "/planets/saturn.webp" },
  { topic: "Fame", question: "What in your birth chart shows fame?", house: 10, planet: "the Sun", art: "/images/learn/almanac-sunday-sun.webp" },
  { topic: "Creativity", question: "What in your birth chart shows creativity?", house: 5, planet: "the Sun", art: "/signs/sign.leo.webp" },
  { topic: "Money", question: "What in your birth chart shows money?", house: 2, planet: "Venus", art: "/planets/jupiter.webp" },
  { topic: "Friendship", question: "What in your birth chart shows friendship?", house: 11, art: "/signs/sign.aquarius.webp" },
  { topic: "Home and family", question: "What in your birth chart shows home and family?", house: 4, planet: "the Moon", art: "/images/learn/almanac-monday-moon.webp" },
  { topic: "Communication", question: "What in your birth chart shows how you communicate?", house: 3, planet: "Mercury", art: "/planets/mercury.webp" },
  { topic: "Life purpose", question: "What in your birth chart shows your life purpose?", planet: "the Sun", art: "/images/learn/almanac-sunday-sun.webp" },
  { topic: "Spirituality", question: "What in your birth chart shows spirituality and intuition?", house: 12, art: "/signs/sign.pisces.webp" },
  { topic: "Travel", question: "What in your birth chart shows travel?", house: 9, planet: "Jupiter", art: "/planets/jupiter.webp" },
];

export const lessonSlug = (topic: string) => termSlug(`${topic} in your birth chart`);

// ── Reading published posts ─────────────────────────────────────────────────

/** One dated row on a daily post: a stretch (from and to), a single day (from), or words where the dates run past the year. */
export interface GuideDate { from?: string; to?: string; text?: string; name: string; note?: string }

/**
 * One section of a post. Every post has heading and body. Paragraphs in body
 * are split by an empty line, and lines that start with "- " make a list. The
 * rest is optional and only the daily post (DailyArticle) shows it.
 */
export interface GuideSection {
  heading: string;
  body: string;
  /** The short name on the pinned links. */
  nav?: string;
  /** The date, or a word or two, beside the section on the line down the page. */
  when?: string;
  /** A smaller line under it. */
  sub?: string;
  /** Two sections in a row, "do" then "wait", sit side by side. */
  panel?: "do" | "wait";
  /** Makes a table of dates, and a calendar when they fit in four months. */
  dates?: GuideDate[];
  art?: { src: string; alt: string };
  /** On a moon phase post: what the section is for, so MoonArticle knows where it goes. */
  role?: "when" | "mean" | "ritual" | "signs";
  /** The ritual's own name, like "Seed planting". */
  name?: string;
  /** The day a stop on the path is about, YYYY-MM-DD. The Moon is drawn as it looks that evening. */
  day?: string;
  /** On the first section of a moon phase post. */
  moon?: MoonFacts;
}

/** What a moon phase post is about: the exact moment, the sign it is in, and whether you can see it. */
export interface MoonFacts { at: string; sign: string; see?: string; about?: string }

export interface Guide {
  id: string;
  slug: string;
  kind: "holiday" | "lesson" | "article";
  /** For an article: "daily" for the day's post, "moon" for a moon phase. The month by sign is read by lib/blog/posts. */
  category?: string | null;
  hero_image?: string | null;
  term: string;
  title: string;
  answer: string;
  dek: string;
  explainer_sections: GuideSection[];
  rituals: Ritual[];
  faq: { q: string; a: string }[];
  related: string[];
  occurs_on: string | null;
  status: "draft" | "published";
  published_at: string | null;
  updated_at: string;
}

export interface Ritual {
  name: string;
  time: string;
  /** When in the day to do it, e.g. "At sunset", "After dark", "Before bed", "Next morning". The post lays the rituals out in this order. */
  when?: string;
  needs: string[];
  steps: string[];
  note?: string;
}


const COLS = "id, slug, kind, term, title, answer, dek, explainer_sections, rituals, faq, related, occurs_on, status, published_at, updated_at, category, hero_image";

export async function publishedGuides(kind: Guide["kind"]): Promise<Guide[]> {
  const { db, drafts } = await postReader();
  if (!db) return [];
  const all = db.from("blog_posts").select(COLS).eq("kind", kind);
  const q = drafts ? all : all.eq("status", "published");
  if (kind === "article") {
    const { data } = await q.neq("category", "month").order("published_at", { ascending: false }).limit(400);
    return (data ?? []) as Guide[];
  }
  const { data } = kind === "holiday" ? await q.order("occurs_on", { ascending: false }) : await q.order("term");
  return (data ?? []) as Guide[];
}

export async function publishedGuide(kind: Guide["kind"], slug: string): Promise<Guide | null> {
  const { db, drafts } = await postReader();
  if (!db) return null;
  const q = db.from("blog_posts").select(COLS).eq("kind", kind).eq("slug", slug);
  const { data } = await (drafts ? q : q.eq("status", "published")).maybeSingle();
  return (data as Guide) ?? null;
}

const POST_PATH = { "week-ahead": "/blog", article: "/blog", holiday: "/holidays", lesson: "/astrology" } as const;

/** Published posts that name a glossary word as one they use, newest first, for the word's own page. */
export async function postsUsing(term: string, limit = 6): Promise<{ href: string; title: string; dek: string }[]> {
  const { db, drafts } = await postReader();
  if (!db) return [];
  const all = db.from("blog_posts").select("slug, kind, title, dek").in("kind", Object.keys(POST_PATH)).contains("related", JSON.stringify([term]));
  const { data } = await (drafts ? all : all.eq("status", "published")).order("published_at", { ascending: false }).limit(limit);
  return ((data ?? []) as { slug: string; kind: keyof typeof POST_PATH; title: string; dek: string }[])
    .map((p) => ({ href: `${POST_PATH[p.kind]}/${p.slug}`, title: p.title, dek: p.dek }));
}

// ── Writing ─────────────────────────────────────────────────────────────────

const SECTIONS = {
  type: "array", minItems: 3, maxItems: 6,
  items: {
    type: "object",
    properties: {
      heading: { type: "string", description: "A question a beginner would ask next." },
      body: { type: "string", description: "2 to 5 sentences answering it." },
    },
    required: ["heading", "body"],
  },
} as const;

const FAQ = {
  type: "array", minItems: 3, maxItems: 5,
  items: { type: "object", properties: { q: { type: "string" }, a: { type: "string", description: "1 or 2 sentences." } }, required: ["q", "a"] },
} as const;

const BASE_PROPS = {
  title: { type: "string" },
  answer: { type: "string", description: "The direct answer in 2 or 3 sentences, 35 to 60 words. It must make sense quoted on its own." },
  dek: { type: "string", description: "One sentence for search results and link previews, under 155 characters." },
  sections: SECTIONS,
  faq: FAQ,
  related: { type: "array", items: { type: "string" }, maxItems: 6, description: "Glossary terms from the list you were given that a reader should read next." },
} as const;

const HOLIDAY_TOOL: Anthropic.Messages.Tool = {
  name: "save_holiday",
  description: "Save the finished holiday post.",
  input_schema: {
    type: "object",
    properties: {
      ...BASE_PROPS,
      title: { type: "string", description: "'<Name> <year>: ' then a plain promise of what the post gives, e.g. 'Yule 2026: what it is and three simple rituals'." },
      rituals: {
        type: "array", minItems: 2, maxItems: 4,
        description: "Rituals a beginner can do at home in under 30 minutes with things they already own.",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            time: { type: "string", description: "e.g. '15 minutes'" },
            when: { type: "string", description: "When in the holiday to do it, two or three words, e.g. 'At sunset', 'After dark', 'Before bed', 'Next morning'. List the rituals in this order through the day." },
            needs: { type: "array", items: { type: "string" }, description: "Everyday things only." },
            steps: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 8, description: "Each step one complete sentence." },
            note: { type: "string", description: "Optional: a safety note or a simpler version." },
          },
          required: ["name", "time", "when", "needs", "steps"],
        },
      },
    },
    required: ["title", "answer", "dek", "sections", "rituals", "faq", "related"],
  },
};

const LESSON_TOOL: Anthropic.Messages.Tool = {
  name: "save_lesson",
  description: "Save the finished chart lesson.",
  input_schema: { type: "object", properties: { ...BASE_PROPS, title: { type: "string", description: "The question a beginner would type, ending in a question mark." } }, required: ["title", "answer", "dek", "sections", "faq", "related"] },
};

const GUIDE_RULES = `
These pages are public and evergreen, so these also apply:
- You are describing a practice. Say "in astrology, the 7th house stands for..." or "many witches mark Yule by...". Never claim planets cause events or that rituals change the world, and never argue that they don't.
- Do not mention Mapped, any app, or any product. The page adds its own sign-up.
- Do not invent statistics, history, dates, names of gods, or quotes. Use only the facts you are given for history and tradition, and frame them as tradition.
`.trim();

const HOLIDAY_RULES = `
For a holiday post:
- Say plainly what the day is, when it falls this year, and what people traditionally do, using only the facts given. Mention that the eight-festival Wheel of the Year as a set is a modern pagan calendar built on older seasonal customs.
- Do not build rituals around candles; Taylor is tired of candle rituals. Use other traditional customs for the day, like evergreens, dried oranges, food, water, writing, walking or the window.
- Never use the phrases "plain words" or "plain language" anywhere in the post.
- Rituals must be safe and simple: never leave a flame unattended, nothing is swallowed, burned indoors beyond a candle, or put on skin. Respect closed traditions: do not borrow practices from a living closed tradition.
- Base the rituals on the app's own rituals when they are given, rewritten in plain steps. Each step is one complete sentence that tells the reader exactly what to do.
- Include one section on what the sky is doing that day (for example, the Sun entering Capricorn at the winter solstice) and what astrologers read it as meaning for the reader.
`.trim();

const LESSON_RULES = `
For a chart lesson:
- Teach the reader where to look in their own chart, step by step, as if they have never opened one: which house (and what a house is), which planet, and how to find them on a chart wheel. Then say what different placements tend to describe, with two or three short examples.
- Say clearly that no single placement decides anything about a person's life, and that astrologers read the whole chart together.
- Never predict whether someone will marry, become famous, get rich or have children. Describe what the chart is read as showing about how a person approaches that part of life.
`.trim();

type Written = { title: string; answer: string; dek: string; sections: { heading: string; body: string }[]; faq: { q: string; a: string }[]; related: string[]; rituals?: Ritual[] };

async function write(tool: Anthropic.Messages.Tool, system: string, prompt: string): Promise<Written> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  const client = new Anthropic({ apiKey });
  const msg = await createMessageResilient(client, {
    max_tokens: 4000,
    system,
    tools: [tool],
    tool_choice: { type: "tool", name: tool.name },
    messages: [{ role: "user", content: prompt }],
  });
  const block = msg.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error("The model did not return a post");
  const d = block.input as Written;
  if (!d.answer || !Array.isArray(d.sections) || d.sections.length === 0) throw new Error("The post came back incomplete");
  const allowed = new Set(STARTER_TERMS.map((t) => t.term.toLowerCase()));
  d.related = (d.related ?? []).filter((r) => allowed.has(r.toLowerCase()));
  return d;
}

const otherTerms = () => STARTER_TERMS.map((t) => t.term).join(", ");

export async function writeHoliday(h: Holiday, year: number): Promise<Written> {
  const date = h.dateIn(year);
  const rituals = holidayRituals(h);
  return write(HOLIDAY_TOOL, `You write Mapped's public posts on the witch's holidays.\n\n${WRITING_RULES}\n\n${GUIDE_RULES}\n\n${HOLIDAY_RULES}`, [
    `Write the ${h.name} ${year} post. ${h.name} (also called ${h.also.join(", ")}) falls on ${date} this year in the northern hemisphere.`,
    `Facts you may use, from Mapped's source-checked notes:\n${holidayFacts(h)}`,
    rituals ? `The app's own rituals for this day:\n${rituals}` : "",
    `Glossary terms you may list as related: ${otherTerms()}.`,
    "Save it with the save_holiday tool.",
  ].filter(Boolean).join("\n\n"));
}

export async function writeLesson(t: LessonTopic): Promise<Written> {
  return write(LESSON_TOOL, `You write Mapped's public lessons on reading a birth chart.\n\n${WRITING_RULES}\n\n${GUIDE_RULES}\n\n${LESSON_RULES}`, [
    `Write the lesson that answers: ${t.question}`,
    `Glossary terms you may list as related: ${otherTerms()}.`,
    "Save it with the save_lesson tool.",
  ].join("\n\n"));
}

async function upsertDraft(db: SupabaseClient, slug: string, row: Record<string, unknown>) {
  const { data: existing } = await db.from("blog_posts").select("id, status").eq("slug", slug).maybeSingle();
  if (existing?.status === "published") return { slug, created: false, reason: "already published" };
  const res = existing
    ? await db.from("blog_posts").update(row).eq("id", existing.id)
    : await db.from("blog_posts").insert({ slug, ...row });
  if (res.error) throw new Error(res.error.message);
  return { slug, created: true, reason: existing ? "redrafted" : "drafted" };
}

/** Draft (or redraft) a holiday post. Never touches a published one. */
export async function draftHoliday(db: SupabaseClient, key: string, year: number) {
  const h = HOLIDAYS.find((x) => x.key === key);
  if (!h) throw new Error("Unknown holiday");
  const d = await writeHoliday(h, year);
  return upsertDraft(db, holidaySlug(h, year), {
    kind: "holiday", term: h.name, occurs_on: h.dateIn(year), category: null,
    title: d.title, dek: d.dek, answer: d.answer, intro: "",
    explainer_sections: d.sections, rituals: d.rituals ?? [], faq: d.faq, related: d.related,
    status: "draft", updated_at: new Date().toISOString(),
  });
}

/** Draft (or redraft) a chart lesson. Never touches a published one. */
export async function draftLesson(db: SupabaseClient, topic: string) {
  const t = LESSON_TOPICS.find((x) => x.topic.toLowerCase() === topic.trim().toLowerCase())
    ?? { topic: topic.trim().slice(0, 60), question: `What in your birth chart shows ${topic.trim().toLowerCase()}?`, art: "/images/learn/almanac-sunday-sun.webp" };
  if (!t.topic) throw new Error("Give a topic");
  const d = await writeLesson(t);
  return upsertDraft(db, lessonSlug(t.topic), {
    kind: "lesson", term: t.topic, category: null,
    title: d.title || t.question, dek: d.dek, answer: d.answer, intro: "",
    explainer_sections: d.sections, faq: d.faq, related: d.related,
    status: "draft", updated_at: new Date().toISOString(),
  });
}

/**
 * For the Saturday job: draft the next holiday if it falls within three
 * weeks and has no post yet, so there is time to read it and publish it
 * before the day.
 */
export async function draftUpcomingHoliday(db: SupabaseClient, from = new Date()) {
  const next = upcomingHolidays(from, 21)[0];
  if (!next) return { created: false, reason: "no holiday in the next three weeks" };
  const slug = holidaySlug(next.holiday, next.year);
  const { data: existing } = await db.from("blog_posts").select("id").eq("slug", slug).maybeSingle();
  if (existing) return { slug, created: false, reason: "already drafted" };
  return draftHoliday(db, next.holiday.key, next.year);
}

/** For the Saturday job: draft the next chart lesson that has no post yet. */
export async function draftNextLesson(db: SupabaseClient) {
  const { data } = await db.from("blog_posts").select("slug").eq("kind", "lesson");
  const have = new Set((data ?? []).map((r) => r.slug));
  const next = LESSON_TOPICS.find((t) => !have.has(lessonSlug(t.topic)));
  if (!next) return { created: false, reason: "every lesson topic has a post" };
  return draftLesson(db, next.topic);
}
