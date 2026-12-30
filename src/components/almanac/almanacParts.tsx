/** Pieces the Almanac's Week and Month pages share. */
import type { ReactNode } from "react";
import { MOON_SIGN_CLAUSE } from "@/lib/almanacVoice";
import { moonSignOnDay, type AlmanacMoment } from "@/lib/almanacData";
import PaintedMoon from "./PaintedMoon";
import "./almanacPanels.css";
import "./almanacViews.css";

export type PanelTone = "hero" | "foryou" | "good" | "hold" | "yourday" | "week";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
export const PLANETS: Record<string, string> = {
  Sun: "/images/learn/almanac-sunday-sun.webp", Mercury: "/planets/mercury.webp", Venus: "/planets/venus.webp", Mars: "/planets/mars.webp", Jupiter: "/planets/jupiter.webp",
  Saturn: "/planets/saturn.webp", Uranus: "/planets/uranus.webp", Neptune: "/planets/neptune.webp", Pluto: "/planets/pluto.webp",
};

export function Panel({ tone, area, className = "", children, label }: { tone: PanelTone; area?: string; className?: string; children: ReactNode; label?: string }) {
  return <section data-panel={tone} aria-label={label} className={`av-panel ${className}`} data-area={area}>{children}</section>;
}

/** Decorative stars, always in the same places. */
const STARS = Array.from({ length: 26 }, (_, i) => {
  // Around the edge only: a star beside a word reads as a full stop.
  const along = (i * 61 + 7) % 97, in_ = 1 + ((i * 7) % 4);
  return { x: i % 2 ? along : i % 4 ? 100 - in_ : in_, y: i % 2 ? 1.5 + ((i * 5) % 5) : along, s: 1 + (i % 3) * 0.6, o: 0.3 + (i % 5) / 10 };
});
export function Stars() {
  return (
    <span aria-hidden="true" className="av-stars">
      {STARS.map((s, i) => <i key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, opacity: s.o }} />)}
    </span>
  );
}

export function Picture({ src, size }: { src: string; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={size} height={size} className="av-pic" style={{ width: size, height: size }} />;
}
export const SignPicture = ({ sign, size }: { sign: string; size: number }) => <Picture src={`/images/today/sign-${sign.toLowerCase()}.webp`} size={size} />;

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What the Moon does on one day: its sign, what that's like, and when it moves on. */
export function moonOnDay(date: Date, now: Date) {
  const today = date.toDateString() === now.toDateString();
  const { sign, change } = moonSignOnDay(date, today ? now : undefined);
  const time = change?.at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  // The change either brings in the sign named above, or ends it.
  const move = !change || (today && change.at < now) ? "" : change.sign === sign ? `It gets there at ${time}.` : `${change.sign} from ${time}.`;
  return { sign, line: [MOON_SIGN_CLAUSE[sign] && `${upper(MOON_SIGN_CLAUSE[sign])}.`, move].filter(Boolean).join(" ") };
}

/** The picture for a row: the Moon itself, the planet that turns, or the sign that begins. */
function MomentPicture({ m, moon }: { m: AlmanacMoment; moon?: { illumination: number; waning: boolean } }) {
  const t = m.title;
  if (m.icon === "full" || /lunar eclipse/i.test(t)) return <PaintedMoon illum={100} waning={false} size={44} />;
  if (m.icon === "new" || /solar eclipse/i.test(t)) return <PaintedMoon illum={0} waning={false} size={44} />;
  if (m.icon === "pause") return <PaintedMoon illum={moon?.illumination ?? 50} waning={moon?.waning ?? true} size={44} dim />;
  const planet = Object.keys(PLANETS).find((p) => t.startsWith(p));
  const sign = SIGNS.find((s) => t.includes(s));
  if (sign && (!planet || planet === "Sun")) return <SignPicture sign={sign} size={46} />;
  if (planet) return <Picture src={PLANETS[planet]} size={46} />;
  return <PaintedMoon illum={moon?.illumination ?? 50} waning={moon?.waning ?? false} size={44} />;
}

export function Moments({ list, moonOn }: { list: AlmanacMoment[]; moonOn?: (m: AlmanacMoment) => { illumination: number; waning: boolean } | undefined }) {
  return (
    <ul className="av-moments">
      {list.map((m) => (
        <li key={m.title + m.date}>
          <span className="av-art"><MomentPicture m={m} moon={moonOn?.(m)} /></span>
          <span className="av-what">
            <b>{m.title}</b>
            <span className="av-soft">{m.desc}</span>
          </span>
          <span className="av-when">
            <span className="av-name">{m.day}</span>
            <span className="av-soft">{m.date}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
