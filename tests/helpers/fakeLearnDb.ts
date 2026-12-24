/**
 * A stand-in for the learning tables, for testing the app's real saving code.
 *
 * It answers the same HTTP requests supabase-js sends, applies them to rows in
 * memory with the tables' own unique keys, and can drop a connection on
 * request — before the database hears it, or after, when only the reply is lost.
 */
import "./supabaseEnv";
import { supabase } from "../../src/lib/supabase";
import { setLearnRetryTiming } from "../../src/lib/learn/learnDb";

type Row = Record<string, unknown>;

const UNIQUE: Record<string, string[]> = {
  course_progress: ["user_id", "course_id"],
  lesson_reviews: ["user_id", "course_id", "lesson_id"],
  learning_activity: ["user_id", "activity_date"],
  certificates: ["user_id", "course_id"],
  quiz_attempts: ["id"],
};
const DEFAULTS: Record<string, () => Row> = {
  course_progress: () => ({ completed_lesson_ids: [], last_lesson_id: null, best_score: null, completed_at: null }),
  lesson_reviews: () => ({}),
  learning_activity: () => ({ xp: 0, items: 0 }),
  certificates: () => ({ id: `cert-${Math.random()}`, issued_at: new Date().toISOString() }),
  quiz_attempts: () => ({}),
};

export type Drop = "before" | "after" | null;
export interface Req { method: string; table: string; n: number }

export const USER = "user-1";

export class FakeLearnDb {
  tables: Record<string, Row[]> = Object.fromEntries(Object.keys(UNIQUE).map((t) => [t, []]));
  /** Decide, per request, whether the connection drops. */
  drop: (req: Req) => Drop = () => null;
  /** Runs just before a request is applied: another device getting in first. */
  onRequest: (req: Req) => void = () => {};
  requests: Req[] = [];

  rows(table: string, where: Row = {}): Row[] {
    return this.tables[table].filter((r) => Object.entries(where).every(([k, v]) => r[k] === v));
  }

  lessons(courseId: string): string[] {
    return ((this.rows("course_progress", { course_id: courseId })[0]?.completed_lesson_ids as string[]) ?? []).slice().sort();
  }

  totalXp(): number {
    return this.tables.learning_activity.reduce((n, r) => n + (r.xp as number), 0);
  }

  private match(r: Row, params: URLSearchParams): boolean {
    for (const [k, raw] of params) {
      if (["select", "order", "offset", "limit", "on_conflict", "columns"].includes(k)) continue;
      const dot = raw.indexOf(".");
      const op = raw.slice(0, dot);
      const want = raw.slice(dot + 1);
      const have = r[k];
      const time = /_at$/.test(k);
      const a = time ? Date.parse(String(have)) : have;
      const b = time ? Date.parse(want) : want;
      if (op === "eq" && (time ? a !== b : String(a) !== b)) return false;
      if (op === "lte" && !(time ? (a as number) <= (b as number) : String(a) <= String(b))) return false;
    }
    return true;
  }

  private apply(method: string, table: string, params: URLSearchParams, prefer: string, body: unknown): Response {
    const json = (status: number, data: unknown) =>
      new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
    const rows = this.tables[table];
    if (method === "GET") {
      let out = rows.filter((r) => this.match(r, params));
      const order = params.get("order")?.split(".");
      if (order) out = [...out].sort((x, y) => String(x[order[0]]).localeCompare(String(y[order[0]])) * (order[1] === "desc" ? -1 : 1));
      const from = Number(params.get("offset") ?? 0);
      out = out.slice(from, from + Math.min(1000, Number(params.get("limit") ?? 1000)));
      return json(200, out.map((r) => ({ ...r })));
    }
    if (method === "PATCH") {
      const hit = rows.filter((r) => this.match(r, params));
      for (const r of hit) Object.assign(r, body);
      return prefer.includes("return=representation") ? json(200, hit) : json(204, null);
    }
    if (method === "POST") {
      for (const row of (Array.isArray(body) ? body : [body]) as Row[]) {
        const clash = rows.find((r) => UNIQUE[table].every((k) => r[k] === row[k]));
        if (!clash) rows.push({ ...DEFAULTS[table](), ...row });
        else if (prefer.includes("ignore-duplicates")) continue;
        else if (prefer.includes("merge-duplicates")) Object.assign(clash, row);
        else return json(409, { code: "23505", message: "duplicate key value violates unique constraint" });
      }
      return json(201, null);
    }
    throw new Error(`unexpected ${method}`);
  }

  fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const table = url.pathname.split("/").pop()!;
    const method = init?.method ?? "GET";
    const req = { method, table, n: this.requests.length };
    this.requests.push(req);
    await new Promise((done) => setTimeout(done, 0));
    this.onRequest(req);
    const drop = this.drop(req);
    if (drop === "before") throw new TypeError("Failed to fetch");
    const prefer = new Headers(init?.headers).get("prefer") ?? "";
    const res = this.apply(method, table, url.searchParams, prefer, init?.body ? JSON.parse(String(init.body)) : undefined);
    if (drop === "after") throw new TypeError("Failed to fetch");
    return res;
  };
}

/** Browser storage, so saves waiting on the device can be tested too. */
class MemoryStorage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, String(v)); }
  removeItem(k: string) { this.map.delete(k); }
  clear() { this.map.clear(); }
}

/** A fresh database with someone signed in to it (or nobody, with null). */
export function startFakeDb(userId: string | null = USER): FakeLearnDb {
  const db = new FakeLearnDb();
  Object.defineProperty(globalThis, "localStorage", { value: new MemoryStorage(), configurable: true, writable: true });
  // supabase-js picks its fetch up when it is first used, so hand it one that
  // always asks for the current database.
  current = db;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => current.fetch(input, init)) as typeof fetch;
  setSignedIn(userId);
  setLearnRetryTiming([0, 0], 2_000);
  return db;
}
let current: FakeLearnDb;

export function setSignedIn(userId: string | null): void {
  Object.assign(supabase.auth, {
    getSession: async () => ({ data: { session: userId ? { user: { id: userId } } : null }, error: null }),
  });
}
