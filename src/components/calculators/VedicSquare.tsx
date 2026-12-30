/** The South Indian chart: the signs never move, and each planet is written in the box of its sign. */
import { SIGN_FULL } from "@/lib/knowledge";

const GRID: [sign: string, row: number, col: number][] = [
  ["Pis", 1, 1], ["Ari", 1, 2], ["Tau", 1, 3], ["Gem", 1, 4], ["Can", 2, 4], ["Leo", 3, 4], ["Vir", 4, 4], ["Lib", 4, 3], ["Sco", 4, 2], ["Sag", 4, 1], ["Cap", 3, 1], ["Aqu", 2, 1],
];

export default function VedicSquare({ bodies, rising }: { bodies: { name: string; sign: string }[]; rising: string | null }) {
  const inSign = (s: string) => bodies.filter((b) => b.sign === s).map((b) => b.name);
  const label = GRID.filter(([s]) => inSign(s).length || s === rising).map(([s]) => `${SIGN_FULL[s]}: ${[...(s === rising ? ["rising sign"] : []), ...inSign(s)].join(", ")}`).join(". ");
  return (
    <div className="calc-square" role="img" aria-label={`Vedic chart in the South Indian style. ${label}.`}>
      {GRID.map(([s, r, c]) => (
        <div key={s} style={{ gridRow: r, gridColumn: c }} className={s === rising ? "up" : undefined}>
          <span>{SIGN_FULL[s]}</span>
          {s === rising && <b>Rising</b>}
          {inSign(s).map((n) => <i key={n}>{n}</i>)}
        </div>
      ))}
      <p style={{ gridRow: "2 / span 2", gridColumn: "2 / span 2" }}>Your Vedic chart</p>
    </div>
  );
}
