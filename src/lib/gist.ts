/**
 * The first thing a reading says, and the rest of it. The library's texts run to
 * three or four short sentences, so a small tile can lead with the opening ones
 * and keep the others one tap away. Nothing is ever cut in the middle.
 */
export function splitGist(text: string, min = 60, max = 150): { gist: string; more: string } {
  const whole = text.trim();
  const sentences = whole.match(/[^.!?]+[.!?]+["'’”)\]]*\s*|[^.!?]+$/g);
  if (!sentences || sentences.length < 2) return { gist: whole, more: "" };
  let n = 1, gist = sentences[0];
  while (n < sentences.length && gist.trim().length < min && (gist + sentences[n]).trim().length <= max) gist += sentences[n++];
  const more = sentences.slice(n).join("").trim();
  // A last few words aren't worth a tap.
  return more.length < 40 ? { gist: whole, more: "" } : { gist: gist.trim(), more };
}
