import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  LOCAL_CHAT_LIMIT, isChatId, mergeChats, newChatId, putLocalChat, removeLocalChats, type DollyChat, type LocalChats,
} from "../src/lib/dollyChats";

/*
 * Two chats on one day used to share one row, so the second replaced the
 * first while the page said it was kept.
 */

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const chat = (id: string, day: string, at: string, text = id): DollyChat<string> => ({
  id, day, messages: [text], updated_at: `${day}T${at}:00.000Z`,
});
const ids = (l: DollyChat<string>[]) => l.map((c) => c.id);

test("two chats on the same day are both kept, on the device and in the list", () => {
  const first = chat(A, "2026-12-26", "09:00");
  const second = chat(B, "2026-12-26", "15:00");
  const local = putLocalChat(putLocalChat({}, first, true), second, true);
  assert.deepEqual(Object.keys(local).sort(), [A, B]);
  assert.deepEqual(ids(mergeChats({ saved: [second, first], old: [], local })), [B, A]);
  assert.deepEqual(ids(mergeChats({ saved: null, old: null, local })), [B, A], "offline too");
});

test("the chat on screen doesn't push another one from the same day out of the list", () => {
  const first = chat(A, "2026-12-26", "09:00");
  const current = chat(B, "2026-12-26", "15:00");
  assert.deepEqual(ids(mergeChats({ saved: [first], old: [], local: {}, current })), [B, A]);
});

test("chats from the older one-a-day table still show, and a continued one shows once", () => {
  const old = [chat(A, "2026-12-20", "09:00", "before"), chat(B, "2026-12-19", "09:00")];
  const saved = [{ ...chat(A, "2026-12-20", "09:00", "continued"), updated_at: "2026-12-26T10:00:00.000Z" }];
  const list = mergeChats({ saved, old, local: {} });
  assert.deepEqual(ids(list), [A, B]);
  assert.deepEqual(list[0].messages, ["continued"]);
});

test("database and browser dates in different formats still compare", () => {
  const saved = [{ ...chat(A, "2026-12-26", "09:00", "older"), updated_at: "2026-12-26T09:00:00+00:00" }];
  const local = putLocalChat({}, chat(A, "2026-12-26", "09:05", "newer"), false);
  assert.deepEqual(mergeChats({ saved, old: [], local })[0].messages, ["newer"]);
});

test("a chat that never reached the account stays; one deleted elsewhere goes", () => {
  const local = putLocalChat(putLocalChat({}, chat(A, "2026-12-26", "09:00"), true), chat(B, "2026-12-26", "10:00"), false);
  assert.deepEqual(ids(mergeChats({ saved: [], old: [], local })), [B]);
  assert.equal(mergeChats({ saved: null, old: [], local }).length, 2, "not when the account couldn't be read");
});

test("early device copies of a day the account has are not listed twice", () => {
  const local: LocalChats<string> = {
    "convo-1-abc": { messages: ["x"], updated_at: "2026-12-20T09:00:00.000Z", day: "2026-12-20" },
    "2026-12-18": { messages: ["y"], updated_at: "2026-12-18T09:00:00.000Z" },
  };
  assert.deepEqual(ids(mergeChats({ saved: [], old: [chat(A, "2026-12-20", "09:00")], local })), [A, "2026-12-18"]);
});

test("deleting one chat leaves the other from that day", () => {
  const local = putLocalChat(putLocalChat({}, chat(A, "2026-12-26", "09:00"), true), chat(B, "2026-12-26", "10:00"), true);
  assert.deepEqual(Object.keys(removeLocalChats(local, [A])), [B]);
});

test("the device keeps the newest chats, up to its limit", () => {
  let local: LocalChats<string> = {};
  for (let i = 0; i < LOCAL_CHAT_LIMIT + 5; i++) {
    local = putLocalChat(local, { id: `c${i}`, day: "2026-12-26", messages: ["m"], updated_at: new Date(1e12 + i * 1000).toISOString() }, true);
  }
  assert.equal(Object.keys(local).length, LOCAL_CHAT_LIMIT);
  assert.ok(!local.c0 && local[`c${LOCAL_CHAT_LIMIT + 4}`]);
});

test("new ids fit the database's id column", () => {
  assert.ok(isChatId(newChatId()));
  assert.ok(!isChatId("convo-1766-abc") && !isChatId(null));
  const real = globalThis.crypto.randomUUID;
  try {
    Object.defineProperty(globalThis.crypto, "randomUUID", { value: undefined, configurable: true });
    assert.ok(isChatId(newChatId()));
  } finally {
    Object.defineProperty(globalThis.crypto, "randomUUID", { value: real, configurable: true });
  }
});

test("the page saves by chat, never by day", () => {
  const src = readFileSync("src/app/(tabs)/dolly/page.tsx", "utf8");
  assert.match(src, /onConflict: "id"/);
  assert.doesNotMatch(src, /onConflict: "user_id,day"/);
  assert.doesNotMatch(src, /\.eq\("day"/, "a delete by day would take the day's other chats with it");
});

test("the new table is private to its owner and the old one keeps its rule for older phone builds", () => {
  const sql = readFileSync("supabase/migrations/20261226_dolly_chats.sql", "utf8");
  assert.match(sql, /enable row level security/);
  assert.equal(sql.match(/create policy/g)?.length, 4);
  assert.match(sql, /on delete cascade/);
  assert.doesNotMatch(sql, /^\s*(alter|drop) table (if exists )?public\.dolly_conversations/m);
});
