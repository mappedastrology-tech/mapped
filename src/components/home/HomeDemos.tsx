"use client";

/**
 * The moving parts of the website homepage (components/home/MarketingHome):
 * the email box that starts a chart, the Maps reading card, the Dolly chat,
 * Your Map, the example days, and the three things to try.
 *
 * Each demo starts when it scrolls into view and stays still for people who
 * ask their device for reduced motion. The examples come from homeExamples.ts.
 */

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { keepStartEmail } from "@/lib/startEmail";
import { useTypedText } from "@/lib/useTypedText";
import { useRouter } from "next/navigation";
import { READINGS, DOLLY_CHAT, EXAMPLE_DAYS, type ExampleChat, type ExampleDay } from "./homeExamples";

const PERSON_EVENT = "mh-person";

function useReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setReduce(m.matches);
    set();
    m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);
  return reduce;
}

function useInView<T extends Element>(ref: React.RefObject<T | null>): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  return seen;
}

const firstSentences = (t: string, n: number) => (t.match(/[^.!?]+[.!?]+/g) || [t]).slice(0, n).join("").trim();

/* ── The email box: "Make your free chart" ─────────────────────────────── */

export function StartForm({ where }: { where: string }) {
  const router = useRouter();
  const { text: email, field } = useTypedText();
  function go(e: FormEvent) {
    e.preventDefault();
    const v = email.trim();
    // Carried in this tab, never in the address: the address of every page is
    // sent to Google Analytics, and an email address must not go with it.
    if (v) keepStartEmail(v);
    router.push(v ? `/onboarding?from=${encodeURIComponent(where)}` : "/onboarding");
  }
  return (
    // Pressed before the page's scripts load, the browser sends the form itself:
    // `action` takes them to the same page, and with no `name` on the field the
    // email still stays out of the address.
    <form className="mh-field" action="/onboarding" onSubmit={go}>
      <input type="email" autoComplete="email" placeholder="Your email address" aria-label="Your email address" {...field} />
      <button className="btn" type="submit">Make your free chart</button>
    </form>
  );
}

/* ── The reading card from Maps, cycling through three people ─────────── */

const READING_MS = 6500;

export function ReadingCard() {
  const ref = useRef<HTMLDivElement>(null);
  const started = useInView(ref);
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [round, setRound] = useState(0);
  const [ring, setRing] = useState(0);
  const [shown, setShown] = useState(0);
  const p = READINGS[i];

  useEffect(() => {
    if (!started) return;
    window.dispatchEvent(new CustomEvent(PERSON_EVENT, { detail: p.who }));
    if (reduce) { setRing(p.score); setShown(p.score); return; }
    let raf = 0;
    setRing(0); setShown(0);
    let t0 = -1;
    const tick = (n: number) => {
      if (t0 < 0) t0 = n;
      const q = Math.max(0, Math.min(1, (n - t0) / 1400));
      setShown(Math.round(p.score * (1 - Math.pow(1 - q, 3))));
      if (q < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(() => { setRing(p.score); raf = requestAnimationFrame(tick); });
    return () => cancelAnimationFrame(raf);
  }, [started, reduce, i, round, p.who, p.score]);

  // Once someone picks a person, the card stays on that person.
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!started || reduce || held) return;
    const t = setTimeout(() => { setI((v) => (v + 1) % READINGS.length); setRound((r) => r + 1); }, READING_MS);
    return () => clearTimeout(t);
  }, [started, reduce, held, i, round]);

  return (
    <div className="mh-pcard" ref={ref} aria-live="polite">
      <div className="mh-who">
        {READINGS.map((x, j) => (
          <button key={`${j}-${j === i ? round : "x"}`} type="button" aria-pressed={j === i}
            style={{ ["--t" as string]: held ? "0ms" : `${READING_MS}ms` }}
            onClick={() => { setI(j); setRound((r) => r + 1); setHeld(true); }}>
            {x.who} · {x.rel}<i />
          </button>
        ))}
      </div>
      <div key={`${i}-${round}`}>
        <div className="mh-pp">You &amp; {p.who}<small>{p.rel}</small></div>
        <div className="mh-ring">
          <svg viewBox="0 0 100 100" aria-hidden>
            <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(237,230,214,.06)" strokeWidth="4" />
            <circle className="fill" cx="50" cy="50" r="42" fill="none" stroke="#7A8AB8" strokeWidth="4" strokeLinecap="round"
              strokeDasharray={`${(ring / 100) * 264} 264`} />
          </svg>
          <div className="v"><b>{started ? shown : p.score}</b><small>/ 100</small></div>
        </div>
        <div className="lbl">{p.label}</div>
        <div className="cnt">
          <span style={{ color: "#8E9CC4" }}>{p.harmonious} harmonious</span> · <span style={{ color: "#c9a961" }}>{p.challenging} challenging</span> · <span style={{ color: "#c9a961" }}>{p.meaningful} meaningful</span>
        </div>
        <h4>Strengths</h4>
        {p.strengths.map((s, k) => (
          <div key={k} className="mh-it g" style={{ animationDelay: `${0.4 + k * 0.25}s` }}><span>&#10003;</span><span>{s}</span></div>
        ))}
        <h4>Growth areas</h4>
        <div className="mh-it c" style={{ animationDelay: ".95s" }}><span>&#9651;</span><span>{p.growth}</span></div>
      </div>
    </div>
  );
}

/* ── Dolly: a sample chat that plays on its own ──────────────────────── */

type Msg = { id: number; you?: string; dolly?: ExampleChat; words?: number; thinking?: boolean };

export function DollyDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const started = useInView(ref);
  const reduce = useReducedMotion();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typed, setTyped] = useState<string | null>(null);

  useEffect(() => {
    if (!started) return;
    if (reduce) {
      const x = DOLLY_CHAT[0];
      setMsgs([{ id: 1, you: x.q }, { id: 2, dolly: x, words: x.a.split(" ").length }]);
      return;
    }
    let dead = false;
    // The first exchange is already there when the chat scrolls into view, so
    // it never shows as an empty dark box; the rest type out after it.
    const first = DOLLY_CHAT[0];
    setMsgs([{ id: 1, you: first.q }, { id: 2, dolly: first, words: first.a.split(" ").length }]);
    let id = 2;
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
    (async () => {
      await wait(3500);
      for (let k = 1; !dead; k++) {
        const x = DOLLY_CHAT[k % DOLLY_CHAT.length];
        setMsgs((m) => (m.length > 4 ? [] : m));
        for (let c = 1; c <= x.q.length; c++) { if (dead) return; setTyped(x.q.slice(0, c)); await wait(28); }
        await wait(450); if (dead) return;
        setTyped(null);
        setMsgs((m) => [...m, { id: ++id, you: x.q }]);
        await wait(500); if (dead) return;
        const thinkId = ++id;
        setMsgs((m) => [...m, { id: thinkId, thinking: true }]);
        await wait(1500); if (dead) return;
        const ansId = ++id;
        setMsgs((m) => [...m.filter((y) => y.id !== thinkId), { id: ansId, dolly: x, words: 0 }]);
        const n = x.a.split(" ").length;
        for (let w = 1; w <= n; w++) {
          if (dead) return;
          setMsgs((m) => m.map((y) => (y.id === ansId ? { ...y, words: w } : y)));
          await wait(55);
        }
        await wait(4200);
      }
    })();
    return () => { dead = true; };
  }, [started, reduce]);

  return (
    <div className="mh-chat" ref={ref} role="img" aria-label="A sample conversation with Dolly that plays on its own">
      <div className="head"><span className="mh-av" /><b>Dolly</b><span className="mh-ai">AI</span><span className="knows">Knows your chart and your people</span></div>
      <div className="mh-thread">
        {msgs.map((m) => m.you ? (
          <div key={m.id} className="mh-msg you"><div className="mh-bub">{m.you}</div></div>
        ) : m.thinking ? (
          <div key={m.id} className="mh-msg dol"><span className="mh-av s" /><div className="mh-bub" style={{ color: "#a99d86" }}>Dolly is looking at your chart<span className="mh-dots"><i /><i /><i /></span></div></div>
        ) : m.dolly ? (
          <div key={m.id} className="mh-msg dol"><span className="mh-av s" />
            <div className="mh-bub">
              <div className="mh-tags">{m.dolly.tags.map((t) => <span key={t}>{t}</span>)}</div>
              <p className="ld">{m.dolly.lead}</p>
              <span>{m.dolly.a.split(" ").slice(0, m.words).join(" ")}</span>
            </div>
          </div>
        ) : null)}
      </div>
      <div className="mh-comp">
        <div className={`in${typed === null ? " ph" : ""}`}>{typed === null ? "Ask Dolly anything…" : <>{typed}<span className="mh-caret" /></>}</div>
        <div className="go" aria-hidden>&#8593;</div>
      </div>
    </div>
  );
}

/* ── Your Map: you in the middle, people in groups ───────────────────── */

const C = { x: 300, y: 240 };
const GROUPS: { label: string; color: string; cx: number; cy: number; lx: number; ly: number; people: [string, number, number][] }[] = [
  { label: "PARTNER", color: "#c98a7a", cx: 300, cy: 110, lx: 300, ly: 58, people: [["Jordan", 300, 98]] },
  { label: "ORIGIN FAMILY", color: "#9AA6C8", cx: 150, cy: 330, lx: 150, ly: 410, people: [["Mom", 118, 312], ["Dad", 178, 356]] },
  { label: "FRIENDS", color: "#7A8AB8", cx: 450, cy: 330, lx: 450, ly: 410, people: [["Sam", 430, 300], ["Riley", 488, 330], ["Ava", 446, 370]] },
];
const SCORES: Record<string, string> = Object.fromEntries(READINGS.map((r) => [r.who, `${r.score} · ${r.label}`]));
const len = (a: number, b: number, c: number, d: number) => Math.round(Math.hypot(c - a, d - b));
const FONT = "DM Sans, sans-serif";

export function YourMap() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref);
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [person, setPerson] = useState(READINGS[0].who);

  useEffect(() => {
    const f = (e: Event) => setPerson(String((e as CustomEvent).detail));
    window.addEventListener(PERSON_EVENT, f);
    return () => window.removeEventListener(PERSON_EVENT, f);
  }, []);
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => setReady(true), reduce ? 0 : 2000);
    return () => clearTimeout(t);
  }, [on, reduce]);
  const hl = ready ? person : null;

  return (
    <div className={`mh-map${on ? " on" : ""}`} ref={ref}>
      <div className="ttl"><small>The people in your orbit</small><b>Your Map</b></div>
      <svg viewBox="0 0 600 460" role="img" aria-label="Your Map: you in the middle, with your partner above, your family to the lower left and your friends to the lower right">
        <g>
          {GROUPS.map((g, gi) => (
            <g key={g.label}>
              <line className="ln" style={{ ["--l" as string]: len(C.x, C.y, g.cx, g.cy), transitionDelay: `${0.2 + gi * 0.2}s` }}
                x1={C.x} y1={C.y} x2={g.cx} y2={g.cy} stroke={g.color} strokeOpacity=".45" strokeWidth="1.2" />
              {g.people.map(([n, x, y]) => (
                <line key={n} className="ln" style={{ ["--l" as string]: len(g.cx, g.cy, x, y), transitionDelay: `${0.9 + gi * 0.2}s` }}
                  x1={g.cx} y1={g.cy} x2={x} y2={y} stroke={g.color} strokeOpacity=".5" strokeWidth="1" />
              ))}
            </g>
          ))}
        </g>
        <g>
          <g className="st" style={{ transitionDelay: ".05s" }}>
            <circle cx={C.x} cy={C.y} r="26" fill="rgba(201,169,97,.16)" />
            <text x={C.x} y={C.y + 9} textAnchor="middle" fontSize="26" fill="#f3e6c4">&#9737;&#xFE0E;</text>
            <text x={C.x} y={C.y + 46} textAnchor="middle" fontSize="12" fontWeight="600" fill="#f0e6d2" fontFamily={FONT}>You</text>
            <text x={C.x} y={C.y + 60} textAnchor="middle" fontSize="9.5" fill="#cdbfa6" fontFamily={FONT}>Aries</text>
          </g>
          {GROUPS.map((g, gi) => (
            <g key={g.label}>
              {g.people.map(([n, x, y], pj) => (
                <g key={n} className={`st${hl === n ? " hl" : ""}`} style={{ transitionDelay: `${1.2 + gi * 0.25 + pj * 0.12}s` }}>
                  <circle className="dot" cx={x} cy={y} r="15" fill="rgba(14,18,32,.7)" stroke={g.color} strokeWidth="1" />
                  <text x={x} y={y + 4.5} textAnchor="middle" fontSize="12" fontWeight="600" fill={g.color} fontFamily={FONT}>{n[0]}</text>
                  <text x={x} y={y + 31} textAnchor="middle" fontSize="10.5" fill="#e8dfc4" fontFamily={FONT}>{n}</text>
                </g>
              ))}
              <text className="st" x={g.lx} y={g.ly} textAnchor="middle" fontSize="10" fontWeight="600" letterSpacing="1.6" fill={g.color} fontFamily={FONT}
                style={{ transitionDelay: `${1 + gi * 0.2}s` }}>{g.label}</text>
            </g>
          ))}
        </g>
        <g>
          {GROUPS.flatMap((g) => g.people.filter(([n]) => SCORES[n]).map(([n, x, y]) => (
            <g key={n} className={`tip${hl === n ? " on" : ""}`}>
              <rect x={x + 22} y={y - 12} width="116" height="24" rx="12" fill="#14110E" stroke={g.color} strokeOpacity=".7" />
              <text x={x + 80} y={y + 4.5} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#f0e6d2" fontFamily={FONT}>{SCORES[n]}</text>
            </g>
          )))}
        </g>
      </svg>
    </div>
  );
}

/* ── Today and the Almanac: three example days ───────────────────────── */

const DAY_MS = 8000;

export function ExampleDays() {
  const ref = useRef<HTMLDivElement>(null);
  const started = useInView(ref);
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [round, setRound] = useState(0);
  // The fixed days are what the page shows before the real next three days
  // are worked out here (and what search engines read). The fixed ones go
  // out of date, so they're swapped as soon as the page opens.
  const [days, setDays] = useState<ExampleDay[]>(EXAMPLE_DAYS);
  useEffect(() => {
    let cancelled = false;
    import("./liveExampleDays")
      .then((m) => { if (!cancelled) setDays(m.buildExampleDays(new Date())); })
      .catch(() => { /* keep the fixed days */ });
    return () => { cancelled = true; };
  }, []);
  const d = days[i] ?? days[0];

  // Once someone taps a day, it stays on that day while they read.
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!started || reduce || held) return;
    const t = setTimeout(() => { setI((v) => (v + 1) % days.length); setRound((r) => r + 1); }, DAY_MS);
    return () => clearTimeout(t);
  }, [started, reduce, held, i, round, days.length]);

  const k = `${i}-${round}`;
  const fade = (n: number) => ({ animationDelay: `${0.1 + n * 0.08}s` });
  return (
    <div className="mh-dayp" ref={ref}>
      <div className="mh-dtabs">
        <span className="ex">Example days</span>
        {days.map((x, j) => (
          <button key={`${j}-${j === i ? round : "x"}-${started}`} type="button" aria-pressed={j === i} className={j < i ? "past" : ""}
            style={{ ["--t" as string]: held ? "0ms" : `${DAY_MS}ms` }}
            onClick={() => { setI(j); setRound((r) => r + 1); setHeld(true); }}>
            {x.label}<i />
          </button>
        ))}
      </div>
      <div className="mh-dbody" key={k}>
        <div className="mh-dmoon">
          <div className="glow" />
          <div className="float"><img src={d.moonImage} alt={d.phase} width={190} height={190} /></div>
          <div className="lab mh-fade" style={fade(0)}>{d.phase} · {d.lit}% · Moon in {d.moonSign}</div>
          <p className="mh-fade" style={fade(1)}>{d.moonTheme}</p>
        </div>
        <div className="mh-dhz">
          <div className="mh-k">Your horoscope</div>
          <h3 className="mh-fade" style={fade(2)}>{d.headline}</h3>
          <p className="mh-fade" style={fade(3)}>{d.horoscope}</p>
          <p className="for">Written for someone with an Aries Sun.</p>
        </div>
        <div className="mh-dgh">
          <div className="mh-k">Good for today</div>
          <ul>{d.goodFor.map((g, n) => <li key={g} className="mh-fade" style={{ animationDelay: `${0.35 + n * 0.12}s` }}><i style={{ background: "#9AA6C8" }} />{g}</li>)}</ul>
          <div className="mh-k" style={{ marginTop: 16 }}>Hold off on</div>
          <ul>{d.holdOff.map((g, n) => <li key={g} className="mh-fade" style={{ animationDelay: `${0.71 + n * 0.12}s` }}><i style={{ background: "#cf7a5f" }} />{g}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}

/* ── Things to try: a tarot card, a life path number, the Moon tonight ─ */

export function TarotTile() {
  const reduce = useReducedMotion();
  const [card, setCard] = useState<{ id: string; name: string; text: string } | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [used, setUsed] = useState(false);

  async function draw() {
    setUsed(true);
    if (flipped) { setFlipped(false); await new Promise((r) => setTimeout(r, reduce ? 0 : 600)); }
    const [{ getCardById }, { tarotMeanings }] = await Promise.all([import("@/lib/tarot"), import("@/lib/tarotMeanings")]);
    const id = `major-${Math.floor(Math.random() * 22)}`;
    const c = getCardById(id);
    if (!c) return;
    setCard({ id, name: c.name, text: tarotMeanings[id]?.advice || firstSentences(c.uprightMeaning, 2) });
    requestAnimationFrame(() => setFlipped(true));
  }

  return (
    <div className="mh-tile">
      <span className="k">Tarot</span><h3>Pull a card</h3>
      <div className="art">
        <div className={`mh-cardwrap${used ? " used" : ""}`} role="button" tabIndex={0} aria-label="Pull a tarot card"
          onClick={draw} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); draw(); } }}>
          <div className={`mh-flip${flipped ? " on" : ""}`}>
            <img src="/tarot/classic/backside.webp" alt="" />
            {card && <img className="front" src={`/tarot/classic/${card.id}.webp`} alt={card.name} />}
          </div>
        </div>
      </div>
      {card && flipped ? (
        <div>
          <div className="mh-tname">{card.name}</div>
          <p>{card.text}</p>
          <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 10 }}>Tap the card to pull another.</p>
        </div>
      ) : (
        <p>Tap the deck to draw one of the 22 major cards and see what it means for you.</p>
      )}
    </div>
  );
}

const digitSum = (n: number) => String(n).split("").reduce((a, c) => a + Number(c), 0);
const reduceNum = (n: number) => { while (n > 9 && n !== 11 && n !== 22 && n !== 33) n = digitSum(n); return n; };

export function LifePathTile() {
  const reduce = useReducedMotion();
  const [date, setDate] = useState("1994-04-08");
  const [num, setNum] = useState<string>("?");
  const [result, setResult] = useState<{ n: number; title?: string; text: string } | null>(null);
  const spin = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (spin.current) clearInterval(spin.current); }, []);

  async function show() {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!m) return;
    const n = reduceNum(reduceNum(+m[2]) + reduceNum(+m[3]) + reduceNum(+m[1]));
    const { LIFE_PATH, CORE_ARCHETYPES } = await import("@/lib/numerologyMeanings.core");
    if (spin.current) clearInterval(spin.current);
    if (reduce) setNum(String(n));
    else {
      let k = 0;
      spin.current = setInterval(() => {
        setNum(String(1 + Math.floor(Math.random() * 9)));
        if (++k > 12) { if (spin.current) clearInterval(spin.current); setNum(String(n)); }
      }, 60);
    }
    setResult({ n, title: CORE_ARCHETYPES[n]?.title, text: firstSentences(String(LIFE_PATH[n] ?? ""), 2) });
  }

  return (
    <div className="mh-tile">
      <span className="k">Numerology</span><h3>Your life path number</h3>
      <div className="art"><div className="mh-big" aria-live="polite">{num}</div></div>
      {result ? (
        <div><div className="mh-tname">Life path {result.n}{result.title ? `: ${result.title}` : ""}</div><p>{result.text}</p></div>
      ) : (
        <p>Your life path number comes from your birthday, and it describes the path you&rsquo;re here to walk.</p>
      )}
      <div className="foot">
        <div className="mh-date">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Your birthday" />
          <button className="btn" type="button" onClick={show}>Show me</button>
        </div>
      </div>
    </div>
  );
}

export function MoonTile() {
  const [moon, setMoon] = useState<{ img: string; label: string; text: string } | null>(null);
  useEffect(() => {
    let dead = false;
    Promise.all([import("@/lib/celestialCalendar"), import("@/lib/fallbackHoroscope")]).then(([cal, fh]) => {
      if (dead) return;
      const info = cal.getMoonPhase(new Date());
      setMoon({ img: cal.getMoonPhaseImage(info.phase), label: info.label, text: fh.phaseOpener(info.label) });
    }).catch(() => { /* the tile keeps its placeholder */ });
    return () => { dead = true; };
  }, []);
  return (
    <div className="mh-tile">
      <span className="k">The Moon</span><h3>The Moon tonight</h3>
      <div className="art">{moon ? <img className="mh-moon" src={moon.img} alt={moon.label} /> : <div className="mh-moon" />}</div>
      <div className="mh-tname">{moon?.label ?? ""}</div>
      <p>{moon?.text ?? ""}</p>
    </div>
  );
}
