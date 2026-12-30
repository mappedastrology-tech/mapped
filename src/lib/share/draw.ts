/**
 * Puts a title on a plate and returns the finished picture, 1200 by 630. A
 * JPEG, because a picture this size as a PNG is over a megabyte and some
 * messaging apps then show no picture at all.
 *
 * The fonts are Instrument Serif and its italic (SIL Open Font License),
 * saved as .ttf under names of their own so the drawing library can tell the
 * two apart.
 */
import { join } from "node:path";
import sharp, { type OutputInfo } from "sharp";
import { plateFile, type Plate } from "@/lib/share/plates";

const DIR = join(process.cwd(), "assets/share");
const LOOK = {
  paper: { ink: "#1a2548", accent: "#98472a", left: 122, width: 640, middle: 272 },
  sky: { ink: "#f3ecdc", accent: "#e3c47e", left: 76, width: 640, middle: 288 },
} as const;
const SIZES = [104, 96, 88, 80, 72, 64, 56, 48];
const MOST_LINES = 4;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Splits a title around the words to set in italics: the subject when the title names it, otherwise the last word. */
export function splitTitle(title: string, subject?: string): [string, string, string] {
  const t = title.trim().replace(/\s+/g, " ");
  // "Transits" is "a transit" in its title.
  const names = subject ? [subject.trim(), subject.trim().replace(/s$/, "")].map((n) => n.toLowerCase()) : [];
  const name = names.find((n) => n && t.toLowerCase().includes(n));
  const start = name ? t.toLowerCase().indexOf(name) : t.lastIndexOf(" ") + 1;
  let end = name ? start + name.length : t.length;
  // Take the rest of the word and its punctuation too: "sign" in "signs?".
  while (end < t.length && t[end] !== " ") end++;
  return [t.slice(0, start), t.slice(start, end), t.slice(end)];
}

let fonts: Promise<unknown> | null = null;
const loadItalic = () => (fonts ??= sharp({ text: { text: "x", font: "Mapped Share Italic", fontfile: join(DIR, "serif-italic.ttf"), dpi: 72 } }).png().toBuffer());

export async function drawShare(plate: Plate, title: string, subject?: string): Promise<Buffer> {
  await loadItalic();
  const look = LOOK[plate.style];
  const [a, b, c] = splitTitle(title.length > 140 ? `${title.slice(0, 137).replace(/\s+\S*$/, "")}…` : title, subject);
  const markup = `<span foreground="${look.ink}" letter_spacing="-1600">${esc(a)}<span foreground="${look.accent}" font_family="Mapped Share Italic">${esc(b)}</span>${esc(c)}</span>`;
  let text: { data: Buffer; info: OutputInfo } | null = null;
  for (const size of SIZES) {
    text = await sharp({
      text: { text: markup, font: `Mapped Share ${size}`, fontfile: join(DIR, "serif.ttf"), dpi: 72, width: look.width, rgba: true, spacing: -Math.round(size * 0.3), wrap: "word" },
    }).png().toBuffer({ resolveWithObject: true });
    if (text.info.width <= look.width && text.info.height <= size * 1.02 * MOST_LINES && text.info.height <= 324) break;
  }
  const { data, info } = text!;
  return sharp(join(DIR, "plates", plateFile(plate)))
    .composite([{ input: data, left: look.left, top: Math.max(84, Math.round(look.middle - info.height / 2)) }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
}
