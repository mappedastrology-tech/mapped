/**
 * Which folder a Dolly chat belongs in.
 *
 * Chats sort themselves. Three things can decide, and the first that has an
 * answer wins:
 *
 *   1. The reader moved it. That is saved on the chat's first message, so it
 *      goes wherever the chat goes: their phone, their laptop, a new device.
 *      The messages are already one JSON column, so this needs no new column.
 *   2. The one short AI call that already titles each chat also names a
 *      folder (see api/dolly/summarize). No extra call is made for it.
 *   3. The words in the chat. This works at once, offline, and on every old
 *      chat, so the folders are never empty while a title is on its way.
 *
 * Everything here is pure, so it is tested without a page.
 */

import { dollyBody, parseDollyReply } from "@/lib/dollyReply";

export const DOLLY_TOPICS = ["tarot", "connections", "chart", "sky", "recaps", "other"] as const;
export type DollyTopic = (typeof DOLLY_TOPICS)[number];

/** Folders the title call may choose. A recap is only ever made on purpose. */
const SORTABLE: ReadonlySet<string> = new Set(["tarot", "connections", "chart", "sky", "other"]);

export interface TopicInfo {
  label: string;
  /** Art already in the app. */
  art: string;
  /** Said in an empty folder and under its name. */
  about: string;
  /** The button that starts a chat inside the folder. */
  start: string;
  placeholder: string;
  starters: readonly string[];
}

export const TOPIC_INFO: Record<DollyTopic, TopicInfo> = {
  tarot: {
    label: "Tarot",
    art: "/tarot/classic/major-17.webp",
    about: "Dolly puts every chat about your cards here.",
    start: "Start a tarot chat",
    placeholder: "Ask about your cards",
    starters: ["What do my recent cards have in common?", "Help me understand a card I pulled", "Which card is most like me right now?"],
  },
  connections: {
    label: "Connections",
    art: "/images/learn/case/gemini.webp",
    about: "Dolly puts every chat about the people in your life here.",
    start: "Start a chat about someone",
    placeholder: "Ask about someone in your life",
    starters: ["How do I start a hard conversation?", "What do I need from the people close to me?", "Why do we keep having the same argument?"],
  },
  chart: {
    label: "My chart",
    art: "/images/learn/almanac-sunday-sun.webp",
    about: "Dolly puts every chat about you and your birth chart here.",
    start: "Start a chat about you",
    placeholder: "Ask about you or your chart",
    starters: ["What should I know about myself right now?", "What patterns do I keep repeating?", "What's my biggest blind spot?"],
  },
  sky: {
    label: "The sky",
    art: "/moons/waning-gibbous.webp",
    about: "Dolly puts every chat about the moon, the planets and your days here.",
    start: "Start a chat about the sky",
    placeholder: "Ask about today's sky",
    starters: ["What's the sky doing to me today?", "What does this week look like for me?", "What does the next full moon mean for me?"],
  },
  recaps: {
    label: "Month recaps",
    art: "/images/learn/case/letter.webp",
    about: "A look back at what you and Dolly talked about each month.",
    start: "Start a new chat",
    placeholder: "Ask about your month",
    starters: [],
  },
  other: {
    label: "Everything else",
    art: "/images/today/crystal-ball.webp",
    about: "Chats that don't fit another folder go here.",
    start: "Start a new chat",
    placeholder: "Ask Dolly anything",
    starters: ["Help me think through a decision", "Give me a small ritual for tonight", "What can you help me with?"],
  },
};

/** The four that get a colored tile, in the order they show. */
export const MAIN_TOPICS = ["tarot", "connections", "chart", "sky"] as const;

/** A folder the reader named. Kept apart from the built-in ones by its prefix. */
const OWN = "own:";
export const FOLDER_NAME_MAX = 28;

export type FolderId = DollyTopic | `own:${string}`;

export function ownFolder(name: string): FolderId | null {
  const clean = name.replace(/\s+/g, " ").trim().slice(0, FOLDER_NAME_MAX).trim();
  if (!clean) return null;
  // Typing "Tarot" means the folder that is already called that.
  const builtIn = DOLLY_TOPICS.find((t) => TOPIC_INFO[t].label.toLowerCase() === clean.toLowerCase());
  if (builtIn && builtIn !== "recaps") return builtIn;
  return `${OWN}${clean}`;
}

export const isOwnFolder = (id: string): boolean => id.startsWith(OWN);

export function folderLabel(id: FolderId): string {
  return isOwnFolder(id) ? id.slice(OWN.length) : TOPIC_INFO[id as DollyTopic]?.label ?? TOPIC_INFO.other.label;
}

/** A folder id read back from storage, or null when it isn't one. */
export function asFolder(v: unknown): FolderId | null {
  if (typeof v !== "string") return null;
  if ((DOLLY_TOPICS as readonly string[]).includes(v)) return v as DollyTopic;
  if (isOwnFolder(v)) {
    const name = v.slice(OWN.length).trim();
    return name && name.length <= FOLDER_NAME_MAX ? (v as FolderId) : null;
  }
  return null;
}

/** What sorting needs to know about a message. */
export interface TopicMessage {
  role: "user" | "assistant";
  content: string;
  notice?: boolean;
  crisis?: boolean;
  /** On the first message only: the folder the reader chose. */
  folder?: string;
  /** On the first message only: the month a recap is about, as YYYY-MM. */
  recap?: string;
}

const WORDS: Record<"tarot" | "connections" | "chart" | "sky", RegExp> = {
  tarot:
    /\b(tarot|oracle|cards?|spread|celtic cross|reversed|major arcana|minor arcana|(?:ace|two|three|four|five|six|seven|eight|nine|ten|page|knight|queen|king) of (?:cups|swords|wands|pentacles)|the (?:fool|magician|high priestess|empress|emperor|hierophant|lovers|chariot|hermit|wheel of fortune|hanged man|tower|star|world))\b/gi,
  connections:
    /\b(relationships?|partner|husband|wife|spouse|boyfriend|girlfriend|fianc[eé]e?|my ex|crush|dating|married|marriage|compatib\w*|synastry|composite|mom|mum|mother|dad|father|parents?|sister|brother|sibling|daughter|son|kids?|child|children|cousin|aunt|uncle|grandm\w+|grandf\w+|friend|friends|best friend|roommate|boss|coworker|co-worker|in-laws?|between us|break ?up)\b/gi,
  chart:
    /\b(my chart|birth chart|natal|(?:my|a) (?:sun|moon|rising|ascendant|midheaven|mercury|venus|mars|jupiter|saturn|uranus|neptune|pluto|chiron|lilith|north node|south node)|rising sign|sun sign|moon sign|(?:\d+(?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth) house|placements?|life path|numerology|human design|projector|generator|manifestor|reflector|blind spot|about myself|about me|patterns?|my purpose|my strengths?|who i am|am i)\b/gi,
  sky:
    /\b(sky|transits?|retrograde|full moon|new moon|moon phase|the moon|eclipse|equinox|solstice|horoscope|today|tonight|tomorrow|this week|this month|next week|next month|mercury rx|season)\b/gi,
};

const count = (text: string, re: RegExp): number => (text.match(re) ?? []).length;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The first of the reader's people that a chat names, in the reader's own
 * words. First names, because nobody types a full one. Names of one letter
 * are skipped: "A" would match half of all sentences.
 */
export function personIn(messages: readonly TopicMessage[], people: readonly string[]): string | null {
  const said = messages.filter((m) => m.role === "user" && !m.notice).map((m) => m.content).join("\n");
  if (!said) return null;
  let best: { name: string; at: number } | null = null;
  for (const full of people) {
    const first = full.trim().split(/\s+/)[0] ?? "";
    if (first.length < 2) continue;
    // Capital first letter as typed: "Will", "Mark" and "Grace" are words too.
    const at = said.search(new RegExp(`(?<![\\p{L}\\p{N}])${escape(first)}(?![\\p{L}\\p{N}])`, "u"));
    if (at >= 0 && (!best || at < best.at)) best = { name: first, at };
  }
  return best?.name ?? null;
}

/** Sort by the words alone. */
export function topicFromWords(messages: readonly TopicMessage[], people: readonly string[] = []): DollyTopic {
  const score = { tarot: 0, connections: 0, chart: 0, sky: 0 };
  const asked = messages.filter((m) => m.role === "user" && !m.notice && !m.crisis);
  // The question that started it says what the chat is about. Later ones wander.
  asked.forEach((m, i) => {
    const weight = i === 0 ? 4 : 1;
    for (const k of Object.keys(score) as (keyof typeof score)[]) {
      score[k] += Math.min(count(m.content, WORDS[k]), 3) * weight;
    }
  });
  if (personIn(messages, people)) score.connections += 6;
  // What her answers rested on. A nudge, not a verdict: she cites the chart in
  // nearly every answer, whatever it was about.
  for (const m of messages) {
    if (m.role !== "assistant" || m.notice || m.crisis) continue;
    for (const tag of parseDollyReply(m.content).meta?.tags ?? []) {
      if (tag.kind === "card") score.tarot += 2;
      else if (tag.kind === "sky") score.sky += 0.5;
      else score.chart += 0.5;
    }
  }
  const order = ["tarot", "connections", "sky", "chart"] as const;
  const top = order.reduce((a, b) => (score[b] > score[a] ? b : a));
  return score[top] >= 1 ? top : "other";
}

/** The folder a chat shows in. `named` is what the title call answered, if it has. */
export function folderOf(
  messages: readonly TopicMessage[],
  named?: string | null,
  people: readonly string[] = [],
): FolderId {
  const first = messages[0];
  if (first?.recap) return "recaps";
  const moved = asFolder(first?.folder);
  if (moved) return moved;
  if (named && SORTABLE.has(named)) return named as DollyTopic;
  return topicFromWords(messages, people);
}

/** The same chat, filed somewhere else. */
export function moveTo<M extends TopicMessage>(messages: readonly M[], folder: FolderId): M[] {
  return messages.map((m, i) => (i === 0 ? { ...m, folder } : m));
}

/* ── The title call ───────────────────────────────────────────────────── */

const NAMED_AS: Record<string, DollyTopic> = {
  tarot: "tarot", connections: "connections", chart: "chart", sky: "sky", other: "other",
};

/**
 * Read "folder | title" back from the model. Anything unexpected is treated as
 * a plain title, which is what the call returned before it named folders.
 */
export function readTitleReply(raw: string): { summary: string; topic: DollyTopic | null } {
  const clean = (s: string) => s.trim().replace(/^["'\s]+|["'\s.]+$/g, "").slice(0, 64);
  const line = raw.trim().split("\n")[0] ?? "";
  const m = /^\W*([a-z]+)\s*\|\s*(.+)$/i.exec(line);
  const topic = m ? NAMED_AS[m[1].toLowerCase()] ?? null : null;
  return topic ? { summary: clean(m![2]), topic } : { summary: clean(line), topic: null };
}

/* ── Month recaps ─────────────────────────────────────────────────────── */

export interface RecapMonth {
  /** YYYY-MM */
  month: string;
  /** Chats held that month, not counting recaps. */
  chats: number;
  /** The month isn't over, so the recap can't be made yet. */
  early: boolean;
  /** The saved recap, once there is one. */
  chatId: string | null;
}

export const monthName = (month: string, withYear = false): string => {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", withYear ? { month: "long", year: "numeric" } : { month: "long" });
};

/** The last day of a month, 28 to 31. */
export const lastDayOf = (month: string): number => {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
};

/**
 * Months that have a recap or could have one, newest first. A month is ready
 * on its last day, on the reader's own calendar. `today` is YYYY-MM-DD.
 */
export function recapMonths(
  chats: readonly { id: string; day: string; messages: readonly TopicMessage[] }[],
  today: string,
): RecapMonth[] {
  const by = new Map<string, RecapMonth>();
  const at = (month: string) => {
    let r = by.get(month);
    if (!r) {
      r = { month, chats: 0, early: false, chatId: null };
      by.set(month, r);
    }
    return r;
  };
  for (const c of chats) {
    const recap = c.messages[0]?.recap;
    if (recap) {
      const r = at(recap);
      // Newest first in, so the first one met is the one to keep.
      if (!r.chatId) r.chatId = c.id;
    } else if (c.messages.some((m) => m.role === "user")) {
      at(c.day.slice(0, 7)).chats += 1;
    }
  }
  const now = today.slice(0, 7);
  return [...by.values()]
    .filter((r) => r.month <= now)
    .map((r) => ({ ...r, early: r.month === now && Number(today.slice(8, 10)) < lastDayOf(now) }))
    .sort((a, b) => b.month.localeCompare(a.month));
}

export const recapQuestion = (month: string): string => `Look back at my ${monthName(month)} with me.`;

/**
 * What Dolly is told alongside that question: the reader's own first question
 * from each chat, and the start of her answer. She already answered all of it
 * once, so nothing new is shared with her. Kept short enough to stay under the
 * limit on one message.
 */
export function recapNotes(
  month: string,
  chats: readonly { day: string; messages: readonly TopicMessage[] }[],
  max = 3000,
): string {
  const mine = chats
    .filter((c) => c.day.startsWith(month) && !c.messages[0]?.recap)
    // A chat that needed the support card is never brought back up.
    .filter((c) => !c.messages.some((m) => m.crisis))
    .sort((a, b) => a.day.localeCompare(b.day));
  const each = Math.max(60, Math.min(320, Math.floor(max / Math.max(1, mine.length)) - 24));
  const short = (s: string, n: number) => {
    const t = s.replace(/\s+/g, " ").trim();
    return t.length > n ? `${t.slice(0, n).trimEnd()}…` : t;
  };
  let out = "";
  for (const c of mine) {
    const q = c.messages.find((m) => m.role === "user" && !m.notice)?.content;
    if (!q) continue;
    const a = c.messages.find((m) => m.role === "assistant" && !m.notice && !m.crisis)?.content;
    const ask = short(q, Math.ceil(each * 0.55));
    const line = `- ${monthName(month)} ${Number(c.day.slice(8, 10))}. I asked: ${ask}${a ? ` You said: ${short(dollyBody(a), Math.floor(each * 0.45))}` : ""}\n`;
    if (out.length + line.length > max) break;
    out += line;
  }
  return [
    recapQuestion(month),
    "",
    `These are the chats we had in ${monthName(month, true)}, oldest first:`,
    out.trimEnd(),
    "",
    "Tell me what I kept coming back to, what I decided if I decided anything, and one thing worth picking up again. Use only what is in these notes. If there are only a few chats, keep it short.",
  ].join("\n");
}
