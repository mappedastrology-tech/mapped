/**
 * Which Dolly chats exist, and how the copies of one chat are kept in step.
 *
 * The first table, dolly_conversations, allows one row per person per day, so
 * a second chat on the same day replaced the first. Each chat now has its own
 * id from its first message and its own row in dolly_chats. The older table is
 * still read, and still written by phone builds that shipped before this.
 *
 * Everything here is pure, so the page only has to fetch and store.
 */

export const DOLLY_CHATS_TABLE = "dolly_chats";
/** One row per person per day. Read for older chats; new ones never go here. */
export const DOLLY_OLD_TABLE = "dolly_conversations";

/** Chats kept on the device. */
export const LOCAL_CHAT_LIMIT = 50;

export interface DollyChat<M> {
  id: string;
  day: string; // YYYY-MM-DD the chat was started, on the reader's calendar
  messages: M[];
  updated_at: string;
}

export interface LocalChat<M> {
  messages: M[];
  updated_at: string;
  day?: string;
  /** Written since each chat got its own id. Older entries were one per day. */
  own?: boolean;
  /** The account has this chat, so if it's gone from there it was deleted. */
  synced?: boolean;
}

export type LocalChats<M> = Record<string, LocalChat<M>>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The database's id column only takes a UUID; early local ids weren't one. */
export function isChatId(id: string | null | undefined): id is string {
  return !!id && UUID.test(id);
}

export function newChatId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // randomUUID is missing outside secure contexts; this isn't a secret.
  return "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
}

function dayOf<M>(key: string, chat: LocalChat<M>): string {
  if (chat.day) return chat.day;
  return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : chat.updated_at.slice(0, 10);
}

/** Put one chat in the device's copy. No other chat is touched. */
export function putLocalChat<M>(all: LocalChats<M>, chat: DollyChat<M>, synced: boolean): LocalChats<M> {
  const next: LocalChats<M> = {
    ...all,
    [chat.id]: { messages: chat.messages, updated_at: chat.updated_at, day: chat.day, own: true, synced },
  };
  return Object.fromEntries(
    Object.entries(next)
      .sort((a, b) => b[1].updated_at.localeCompare(a[1].updated_at))
      .slice(0, LOCAL_CHAT_LIMIT),
  );
}

export function removeLocalChats<M>(all: LocalChats<M>, ids: Iterable<string>): LocalChats<M> {
  const gone = new Set(ids);
  return Object.fromEntries(Object.entries(all).filter(([id]) => !gone.has(id)));
}

/**
 * The history list, newest first.
 *
 * `saved` and `old` are null when that table couldn't be read, which is
 * different from an empty one: a chat the device knows was saved is only
 * treated as deleted when the account was actually asked.
 */
export function mergeChats<M>(from: {
  saved: DollyChat<M>[] | null;
  old: DollyChat<M>[] | null;
  local: LocalChats<M>;
  current?: DollyChat<M> | null;
}): DollyChat<M>[] {
  const byId = new Map<string, DollyChat<M>>();
  const add = (c: DollyChat<M>) => {
    if (!c.messages?.length) return;
    const have = byId.get(c.id);
    // An older chat carried on here is in both tables. The later one wins.
    if (!have || Date.parse(c.updated_at) > Date.parse(have.updated_at)) byId.set(c.id, c);
  };
  (from.saved ?? []).forEach(add);
  (from.old ?? []).forEach(add);

  const accountRead = from.saved !== null && from.old !== null;
  const accountDays = new Set((from.old ?? []).map((c) => c.day));
  for (const [id, chat] of Object.entries(from.local)) {
    if (!chat?.messages?.length) continue;
    const day = dayOf(id, chat);
    if (!byId.has(id)) {
      if (chat.synced && accountRead) continue; // deleted on another device
      if (!chat.own && accountDays.has(day)) continue; // the same day's chat under an early id
    }
    add({ id, day, messages: chat.messages, updated_at: chat.updated_at });
  }

  // What's on screen is always the latest version of itself.
  if (from.current?.messages.length) byId.set(from.current.id, from.current);

  return [...byId.values()].sort(
    (a, b) => b.day.localeCompare(a.day) || Date.parse(b.updated_at) - Date.parse(a.updated_at),
  );
}
