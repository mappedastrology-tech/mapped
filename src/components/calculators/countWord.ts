const WORDS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** A small count as a word, for the start of a sentence. Bigger ones stay as figures. */
export const countWord = (n: number) => WORDS[n] ?? String(n);
