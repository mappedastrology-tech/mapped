/** The pieces every chart page's guide is made of. Server-rendered. */
import Link from "next/link";
import { Fold } from "./Fold";

export function Intro({ eyebrow, title, text, get }: { eyebrow: string; title: string; text: string; get: string[] }) {
  return (
    <>
      <p className="mh-eb">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="mh-sub">{text}</p>
      <ul className="calc-get">{get.map((x) => <li key={x}>{x}</li>)}</ul>
    </>
  );
}

export function Answer({ q, a, children }: { q: string; a: string; children?: React.ReactNode }) {
  return (
    <section className="calc-panel paper" id="what">
      <p className="mh-eb">Start here if it’s new to you</p>
      <h2>{q}</h2>
      <p className="calc-answer">{a}</p>
      {children}
    </section>
  );
}

export function Table({ caption, head, rows, stack = false }: { caption: string; head: string[]; rows: React.ReactNode[][]; stack?: boolean }) {
  return (
    <div className={`calc-table${stack ? " stack" : ""}`}>
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function FreeFold({ here, account, title = "In a free account", note }: { here: string[]; account: string[]; title?: string; note?: string }) {
  return (
    <Fold id="free" tone="paper" title="What’s free on Mapped?">
      <div className="calc-two calc-free">
        <div><h3>On this page, with no account</h3><ul>{here.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <div><h3>{title}</h3><ul>{account.map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div>
      {note && <p className="calc-share">{note}</p>}
    </Fold>
  );
}

/** The numbered walk-through, in the night panel. */
export function Steps({ id = "read", title, lead, steps }: { id?: string; title: string; lead: string; steps: [title: string, text: string][] }) {
  return (
    <Fold id={id} tone="night" title={title} className="calc-read">
      <p>{lead}</p>
      <ol>{steps.map(([t, x]) => <li key={t}><div><h3>{t}</h3><p>{x}</p></div></li>)}</ol>
    </Fold>
  );
}

export function Words({ text, list }: { text: string; list: [slug: string, label: string][] }) {
  return (
    <section className="calc-panel lav" id="learn">
      <h2>Learn the words</h2>
      <p>{text}</p>
      <div className="calc-chips">{list.map(([slug, label]) => <Link key={slug} href={`/glossary/${slug}`}>{label}</Link>)}</div>
    </section>
  );
}
