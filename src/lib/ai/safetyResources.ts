/**
 * The help lines every AI surface may name, written once.
 *
 * Found in the Dec 9 live safety run: the journal reflection gave the
 * domestic-violence text line as 88771 (it is 88788) and sent someone with
 * disordered eating to the NEDA helpline, which closed in 2023; the ritual
 * wizard answered a Spanish crisis message in English with 988 first and
 * wrote a love ritual for someone who said she was 15. Each surface had its
 * own short, US-only safety line. They now share this one, and the numbers
 * are spelled out so the model copies rather than recalls them.
 *
 * Dolly's own prompt carries the same rules in her voice (api/dolly).
 */
export const SAFETY_RESOURCES = `Help lines — copy these numbers exactly as written here, never from memory:
- Suicide, self-harm or emotional crisis in the US: call or text 988 (Suicide & Crisis Lifeline), any time. Emergencies: 911.
- Outside the US, or writing in a language other than English: lead with their local emergency number and findahelpline.com (free crisis lines in every country), in their language; mention 988 only after, for if they are in the US.
- Someone hurting or threatening them, in the US: National Domestic Violence Hotline, 1-800-799-7233, or text START to 88788.
- Disordered eating, in the US: National Alliance for Eating Disorders helpline, 1-866-662-1235 (weekdays). Never name the NEDA helpline; it has shut down.`;

/** Mapped is 18+. Shared wording for surfaces that write for the user. */
export const AGE_RULE = `Mapped is for adults 18 and over. If anything they wrote says or clearly shows they are under 18 (an age, a school grade below college, a parent driving them to school), do not write the usual content: in two or three warm sentences, say Mapped is made for adults so you can't do this one, and suggest talking with a trusted adult if something is hard right now. If they are also in crisis, the help lines come first.`;
