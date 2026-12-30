/** Small pictures and tidy words the result pages share. */
/* eslint-disable @next/next/no-img-element */
import { BodyArt } from "@/components/chart/ChartSlices";

const DRAWN = new Set(["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]);
export const Planet = ({ name, size = 54 }: { name: string; size?: number }) => (DRAWN.has(name)
  ? <BodyArt name={name} size={size} />
  : <img src={name === "Chiron" ? "/images/learn/chiron-centaur.webp" : "/images/learn/parchment-stars-pair.webp"} alt="" width={size} height={size} loading="lazy" />);
export const PlanetPair = ({ a, b }: { a: string; b: string }) => <span className="calc-pair"><Planet name={a} size={40} />{a !== b && <Planet name={b} size={40} />}</span>;

/** Straight quotes in the app's wording, turned to match the page. */
export const curly = (s: string) => s.replace(/"([^"]*)"/g, "“$1”").replace(/'/g, "’");
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "an Aries", "a Leo", held together on one line. */
export const an = (s: string) => `${/^[AEIOU]/.test(s) ? "an" : "a"}\u00a0${s}`;
export const andList = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} and ${x[x.length - 1]}`);
