/**
 * Every row a server job needs, not just the first thousand.
 *
 * Supabase answers at most 1,000 rows to one question and says nothing about
 * the rest. A job that reads "everyone" in one go works while Mapped is small
 * and then quietly stops: the horoscope sender's record of what it had already
 * sent would run past a thousand lines at about thirty people, and everyone it
 * could no longer see would get the same horoscope again every half hour.
 *
 * Throws when a read fails. A sender that can't see who has switched
 * notifications off, or who has already had today's, must send nothing.
 */
const PAGE = 1000;
const IDS = 150;

type Answer = PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>;

/** `ask` builds one page of the question; it must order by something unique. */
export async function allRows<T>(ask: (from: number, to: number) => Answer): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await ask(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return out;
  }
}

/** The same, for a list of people too long to fit in one web address. */
export async function allRowsFor<T>(ids: string[], ask: (some: string[], from: number, to: number) => Answer): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += IDS) {
    const some = ids.slice(i, i + IDS);
    out.push(...await allRows<T>((from, to) => ask(some, from, to)));
  }
  return out;
}
