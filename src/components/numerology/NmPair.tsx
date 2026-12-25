"use client";

/**
 * Two big numbers in two circles that overlap, the way two people do on the
 * Connections page. Each half is a button that opens its number. A circle with
 * no number yet is dashed and asks for what is missing.
 */

export interface PairSide {
  /** Null while the number can't be worked out yet. */
  number: number | null;
  title: string;
  note: string;
  /** What a screen reader says for the button. */
  label: string;
  onOpen: () => void;
}

const LEFT = 112, RIGHT = 242, R = 90;
/** The middle of each circle once the shared part is left out. */
const MIDDLE = [94, 260];

export default function NmPair({ sides, line }: { sides: [PairSide, PairSide]; line: string }) {
  return (
    <section className="nm-hero" aria-label="Your two main numbers">
      <div className="relative">
        <svg viewBox="0 0 354 190" aria-hidden="true" className="block w-full h-auto">
          <circle cx={LEFT} cy="95" r={R} fill="#f0b49c" fillOpacity=".12" />
          <circle cx={RIGHT} cy="95" r={R} fill="#b9a4ee" fillOpacity=".16" />
          <path d="M177 32.8A90 90 0 0 1 177 157.2A90 90 0 0 1 177 32.8Z" fill="#f0b49c" fillOpacity=".3" />
          {[LEFT, RIGHT].map((x, i) => (
            <circle key={x} cx={x} cy="95" r={R} fill="none" stroke="#f0b49c" strokeWidth="1.4" strokeDasharray={sides[i].number == null ? "5 6" : undefined} />
          ))}
          {sides.map((s, i) => {
            const text = s.number == null ? "+" : String(s.number);
            const size = s.number == null ? 96 : text.length > 1 ? 142 : 172;
            return <text key={i} x={MIDDLE[i]} y={95 + size * (s.number == null ? 0.27 : 0.345)} textAnchor="middle" fontSize={size} fill="#f6cdb9" style={{ fontFamily: "var(--font-display)" }}>{text}</text>;
          })}
        </svg>
        {sides.map((s, i) => (
          <button key={i} onClick={s.onOpen} aria-label={s.label} className="nm-half absolute inset-y-0 w-1/2" style={i ? { right: 0 } : { left: 0 }} />
        ))}
      </div>
      <div className="flex mt-3">
        {sides.map((s, i) => (
          <button key={i} onClick={s.onOpen} tabIndex={-1} aria-hidden="true" className="flex-1 min-w-0 px-2 text-center">
            <span className="block text-[24px] leading-[1.15]" style={{ fontFamily: "var(--font-display)" }}>{s.title}</span>
            <span className="nm-soft block text-[14px] leading-[1.4]">{s.note}</span>
          </button>
        ))}
      </div>
      <p className="text-[21px] leading-[1.3] text-center px-5 pt-3.5" style={{ fontFamily: "var(--font-display)", textWrap: "balance" }}>{line}</p>
    </section>
  );
}
