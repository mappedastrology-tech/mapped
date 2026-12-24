import { supabase } from "@/lib/supabase";
import { storedUserId } from "@/lib/accountIsolation";

/**
 * How Learn talks to the database.
 *
 * supabase-js reports a failed request by RETURNING `{ error }`; it does not
 * throw. Learn's saving code wrapped its calls in try/catch and never looked at
 * `error`, so a dropped connection was indistinguishable from "this person has
 * no progress yet". It then wrote that empty progress back over the real one:
 * nine finished lessons became one. Everything here exists to keep those two
 * apart — "there is nothing" and "I could not find out" are different answers.
 */

export type LearnUser =
  | { status: "in"; id: string }
  /** Nobody is signed in on this device. */
  | { status: "out" }
  /** Someone is signed in, but the session could not be confirmed just now
   *  (an expired token with no connection to refresh it). */
  | { status: "unknown"; id: string };

export async function learnUser(): Promise<LearnUser> {
  try {
    const { data } = await supabase.auth.getSession();
    const id = data.session?.user?.id;
    if (id) return { status: "in", id };
  } catch {
    /* fall through to what the device remembers */
  }
  const stored = storedUserId();
  return stored ? { status: "unknown", id: stored } : { status: "out" };
}

interface DbError { code?: string; message?: string }
interface DbResult<T> { data: T | null; error: DbError | null }

/** Unique-key clash: another tab or device wrote the row first. */
export const DUPLICATE = "23505";

/** A refusal that will not change by asking again (bad data, no permission). */
function isFinal(error: DbError): boolean {
  return /^(22|23|42)/.test(error.code ?? "");
}

let waits = [250, 900];
let timeoutMs = 8_000;

/** Tests shorten the pauses. */
export function setLearnRetryTiming(nextWaits: number[], nextTimeoutMs: number): void {
  waits = nextWaits;
  timeoutMs = nextTimeoutMs;
}

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/**
 * Run one request, trying again after a dropped connection.
 *
 * A phone that loses signal can leave a request hanging for a minute, so each
 * try is also given a time limit. Because a request can reach the database and
 * lose only its reply, everything passed here has to be safe to run twice.
 */
export async function ask<T>(request: () => PromiseLike<DbResult<T>>): Promise<DbResult<T>> {
  let last: DbResult<T> = { data: null, error: { message: "not tried" } };
  for (let i = 0; i <= waits.length; i++) {
    if (i > 0) await pause(waits[i - 1]);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      last = await Promise.race([
        Promise.resolve(request()),
        new Promise<DbResult<T>>((done) => {
          timer = setTimeout(() => done({ data: null, error: { message: "timed out" } }), timeoutMs);
        }),
      ]);
    } catch (e) {
      last = { data: null, error: { message: e instanceof Error ? e.message : String(e) } };
    } finally {
      clearTimeout(timer);
    }
    if (!last.error || isFinal(last.error)) return last;
  }
  return last;
}

/** Do two timestamps name the same instant? The database rewrites their format. */
export function sameInstant(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  return Date.parse(a) === Date.parse(b);
}

let lastStamp = 0;

/** A timestamp no other write from this tab shares, so a write can be
 *  recognised later as our own. */
export function freshStamp(): string {
  lastStamp = Math.max(Date.now(), lastStamp + 1);
  return new Date(lastStamp).toISOString();
}

/** crypto.randomUUID is missing outside secure contexts; this isn't a secret. */
export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
}
