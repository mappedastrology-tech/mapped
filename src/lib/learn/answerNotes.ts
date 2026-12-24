/**
 * The words under an answer.
 *
 * Every option in the quizzes has its own note, and the note on the right one
 * is written as a reply to getting it right: "Correct — the chart reflects…",
 * "Yes — …". Shown to someone who picked something else, it read "Not quite /
 * Correct —". This takes the congratulation off so the explanation can stand
 * on its own.
 */
const PRAISE = /^(?:that['’]s )?(?:correct|yes|right|exactly|true|precisely)(?:[\s,]+(?:correct|right|exactly))?\s*[—–\-,.:;!]+\s*/i;

export function plainNote(note: string | undefined): string {
  // A few notes are nothing but the congratulation.
  if (!note || /^correct(?: on [^.]*)?[.!]?$/i.test(note.trim())) return "";
  const rest = note.replace(PRAISE, "");
  if (rest === note || !rest) return note;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}
