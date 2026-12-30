/**
 * Parts of a chart page that open when someone taps their heading. The words
 * are in the page either way, so search engines and AI assistants read them.
 */
export function Fold({ id, tone, title, children, className = "" }: { id: string; tone: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <details className={`calc-panel calc-fold ${tone} ${className}`} id={id}>
      <summary><h2>{title}</h2></summary>
      <div className="calc-fold-in">{children}</div>
    </details>
  );
}

export function Questions({ list }: { list: { q: string; a: string }[] }) {
  return (
    <section className="calc-panel paper" id="questions">
      <h2>Common questions</h2>
      <div className="calc-qs">
        {list.map((x) => <details key={x.q}><summary><h3>{x.q}</h3></summary><p>{x.a}</p></details>)}
      </div>
    </section>
  );
}
