/** Tarot and oracle decks. Found in the Dec 26 2026 feature test. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { ALL_CARDS, getCardImagePath, SPREADS } from "../src/lib/tarot";
import { tarotMeanings } from "../src/lib/tarotMeanings";
import { ORACLE_DECKS } from "../src/lib/oracleDecks";
import { STORE_DECKS } from "../src/lib/deckStore";
import { isSouthern, toPull, bannerPull, specialDaysForYear } from "../src/lib/tarotSpecialDays";
import { newReadingId, TAROT_HISTORY_LIMIT } from "../src/lib/tarotJournal";
import { APP_SKY } from "../src/components/tarot/skySource";

/* A small stand-in for the account, with one key for everyone's readings. */
const store = new Map<string, string>();
const g = globalThis as Record<string, unknown>;
g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };

test("every card in every deck has its own name, picture and words", () => {
  const file = (p: string) => existsSync(`public${p.split("?")[0]}`);
  assert.equal(new Set(ALL_CARDS.map((c) => c.name)).size, 78);
  for (const c of ALL_CARDS) {
    assert.ok(file(getCardImagePath(c.id)!), c.id);
    const m = tarotMeanings[c.id];
    assert.ok(m.upright && m.reversed && m.love && m.career && m.spiritual, c.id);
  }
  for (const d of ORACLE_DECKS) {
    // Saved readings and the server's daily card both go by the name.
    assert.equal(new Set(d.cards.map((c) => c.animal)).size, d.cards.length, `${d.id} has two cards with one name`);
    assert.equal(d.cards.length, d.cardCount, d.id);
    assert.equal(STORE_DECKS.find((s) => s.id === d.id)?.cardCount, d.cardCount, d.id);
    for (const c of d.cards) assert.ok(file(c.image) && c.meaning && c.keyword, `${d.id} ${c.id}`);
  }
  for (const s of SPREADS) assert.equal(s.positions.length, s.cardCount, s.id);
});

test("what a card's words say is on it matches the picture", () => {
  assert.match(tarotMeanings["cups-8"].upright, /seven cups gathered together and an eighth/);
  assert.match(tarotMeanings["major-10"].upright, /sword/);
});

test("Argentina, Brazil and Chile are south of the equator, however the phone spells them", () => {
  for (const z of ["America/Buenos_Aires", "America/Argentina/Buenos_Aires", "America/Sao_Paulo", "America/Bahia", "America/Santiago", "America/Punta_Arenas", "Australia/Sydney", "Pacific/Auckland", "Africa/Maseru"]) assert.ok(isSouthern(z), z);
  for (const z of ["America/Chicago", "Europe/London", "Asia/Tokyo", "America/Bogota", "Asia/Kolkata", "America/Mexico_City", ""]) assert.ok(!isSouthern(z || "UTC"), z);
});

test("New Year's cards name the seasons as they fall where you live", () => {
  const day = { key: "2027-01-01", kind: "new-year" as const, title: "New Year" };
  assert.deepEqual(toPull(day).positions.map((p) => p.name), ["Winter", "Spring", "Summer", "Fall"]);
  assert.deepEqual(toPull(day, true).positions.map((p) => p.name), ["Summer", "Fall", "Winter", "Spring"]);
  assert.equal(bannerPull(new Date(2027, 0, 1, 12), APP_SKY, [], { southern: true }).now?.positions[0].name, "Summer");
});

test("a February 29 birthday falls on the 28th in other years", () => {
  const at = (y: number) => specialDaysForYear(y, APP_SKY, { birthday: { month: 2, day: 29 } }).find((d) => d.kind === "birthday")?.key;
  assert.deepEqual([at(2027), at(2028)], ["2027-02-28", "2028-02-29"]);
});

test("two readings made in the same instant get different ids, and years of them fit", () => {
  const now = new Date();
  assert.ok(new Set(Array.from({ length: 40 }, () => newReadingId(now))).size > 30);
  assert.ok(TAROT_HISTORY_LIMIT >= 5000);
  for (const f of ["src/app/(tabs)/tarot/TarotPageContent.tsx", "src/components/web/WebTarot.tsx"]) {
    assert.doesNotMatch(readFileSync(f, "utf8"), /`(web-)?\$\{Date\.now\(\)\}`/, f);
  }
});

test("syncing: deletes made elsewhere stick, all rows are read, and a clash of ids loses nothing", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:9";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test";
  const { supabase } = await import("../src/lib/supabase");
  const { syncTarotReadings, getTarotHistoryKey, unsentReadingCount } = await import("../src/lib/completionSync");
  const me = "11111111-1111-4111-8111-111111111111";
  const table = new Map<string, Record<string, unknown>>();
  for (let i = 0; i < 1200; i++) table.set(`r${i}`, { id: `r${i}`, user_id: me, read_at: new Date(1.7e12 + i * 1000).toISOString(), deck: "classic-tarot", spread_name: "x", cards: [] });
  table.set("same", { id: "same", user_id: "someone-else" });
  const query = () => {
    const q: Record<string, unknown> = {};
    let range = [0, 999];
    const rows = () => [...table.values()].filter((r) => r.user_id === me);
    Object.assign(q, { select: () => q, eq: () => q, order: () => q, range: (a: number, b: number) => { range = [a, b]; return q; },
      then: (f: (v: unknown) => unknown) => Promise.resolve({ data: rows().slice(range[0], range[1] + 1), error: null }).then(f),
      upsert: async (rs: Record<string, unknown>[]) => {
        if (rs.some((r) => table.has(r.id as string) && table.get(r.id as string)!.user_id !== me)) return { error: { code: "42501", message: "row-level security" } };
        for (const r of rs) table.set(r.id as string, r);
        return { error: null };
      } });
    return q;
  };
  (supabase as unknown as Record<string, unknown>).from = query;
  (supabase.auth as unknown as Record<string, unknown>).getSession = async () => ({ data: { session: { user: { id: me } } } });
  const key = getTarotHistoryKey(me);
  const mine = (): { id: string }[] => JSON.parse(store.get(key) ?? "[]");
  await syncTarotReadings();
  assert.equal(mine().length, 1200);
  table.delete("r5"); // deleted on another device
  store.set(key, JSON.stringify([{ id: "same", date: "2026-12-26T00:00:00Z", cards: [{ name: "The Star" }] }, { id: "new", date: "2026-12-26T00:00:01Z", cards: [] }, ...mine()]));
  assert.equal(unsentReadingCount(me), 2);
  await syncTarotReadings();
  assert.ok(!table.has("r5") && !mine().some((r) => r.id === "r5"), "the deleted reading came back");
  assert.equal(table.get("same")!.user_id, "someone-else");
  assert.equal([...table.values()].filter((r) => r.user_id === me).length, 1201);
  assert.equal(mine().length, 1201);
  assert.equal(unsentReadingCount(me), 0);
});
