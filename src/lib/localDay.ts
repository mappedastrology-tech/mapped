/**
 * The person's own calendar day, YYYY-MM-DD.
 *
 * new Date().toISOString() gives London's day, which in the US is already
 * tomorrow every evening: transits, chats and "Today" labels moved on hours
 * early.
 */
export function localDay(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
