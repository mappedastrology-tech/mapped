"use client";
/**
 * Pieces shared by the Readings calendar, the save panel and the pull banner:
 * the look, a card shown whole, the name / question / note / tags / mood
 * fields, and saving a reading as an image or a PDF.
 */
import { useState } from "react";
import {
  cardImage, displayName, deckLabel, MOODS, normalizeTag, uniqueTags, defaultName,
  type JournalCard, type JournalReading, type Mood, type ReadingDetails,
} from "@/lib/tarotJournal";
import type { SpecialKind, SpecialPull } from "@/lib/tarotSpecialDays";

/**
 * Mapped's colors, as the approved design uses them: cream panels, oxblood for
 * what is chosen, brass for labels, navy for the moon banner. Panels follow
 * the app's own card color so they also read in dark mode.
 */
export const READINGS_CSS = `
.rj{--rj-card:var(--background-card,var(--card,#FBF7EE));--rj-ink:var(--foreground,var(--fg,#1a1815));--rj-muted:var(--foreground-muted,var(--muted,#655e4e));--rj-line:var(--border-card,var(--hair,rgba(124,99,37,.25)));--rj-tile:rgba(201,169,97,.16);--rj-ox:#7A3028;--rj-on-ox:#fbf3e6;--rj-rose:rgba(122,48,40,.08);--rj-navy:#1a2548;--rj-brass:var(--brass,#7c6325);--rj-head:"Instrument Serif",Georgia,serif;--rj-ui:var(--font-ui,var(--wbody,system-ui,sans-serif));color:var(--rj-ink);font-family:var(--rj-ui)}
/* The oxblood is unreadable on the night background; it becomes the brass the rest of the night pages use. */
[data-theme="dark"] .rj,.dark .rj{--rj-muted:#B5A790;--rj-ox:#D8B46A;--rj-on-ox:#1D1710;--rj-rose:rgba(216,180,106,.13)}
.rj *{box-sizing:border-box}
.rj-caps{font-family:var(--font-heading,var(--rj-ui));font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--rj-brass);font-weight:600;margin:0}
.rj-title{font-family:var(--rj-head);font-weight:400;font-size:28px;line-height:1.1;margin:0}
.rj-panel{background:var(--rj-card);border:1px solid var(--rj-line);border-radius:18px;padding:14px 16px}
.rj-muted{color:var(--rj-muted)}
.rj-meta{font-size:12px;color:var(--rj-muted)}
.rj-q{font-family:var(--rj-head);font-style:italic;font-size:17px;line-height:1.25;margin:4px 0}
.rj-chip{border:1px solid var(--rj-line);border-radius:99px;padding:5px 11px;font-size:12.5px;background:var(--rj-card);color:var(--rj-ink);cursor:pointer;white-space:nowrap;font-family:var(--rj-ui)}
.rj-chip[aria-pressed=true]{background:var(--rj-ox);color:var(--rj-on-ox);border-color:var(--rj-ox)}
.rj-tag{font-size:11px;background:var(--rj-tile);border-radius:99px;padding:2px 8px;color:var(--rj-brass)}
.rj-mood{font-size:11px;background:var(--rj-rose);border-radius:99px;padding:2px 8px;color:var(--rj-ox)}
.rj-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:99px;background:var(--rj-ox);color:var(--rj-on-ox);font-size:14px;padding:10px 18px;border:1px solid var(--rj-ox);cursor:pointer;font-family:var(--rj-ui);font-weight:600;min-height:42px}
.rj-btn.ghost{background:transparent;color:var(--rj-ox)}
.rj-btn.quiet{background:transparent;color:var(--rj-muted);border-color:var(--rj-line);font-weight:500}
.rj-link{background:none;border:none;padding:0;color:var(--rj-ox);text-decoration:underline;cursor:pointer;font-size:12.5px;font-family:var(--rj-ui)}
.rj-cards{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-start}
.rj-card{display:flex;flex-direction:column;align-items:center;gap:3px;max-width:96px}
.rj-card img{display:block;width:auto;max-width:100%;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(0,0,0,.25))}
.rj-card .rev{transform:rotate(180deg)}
.rj-card small{font-size:10.5px;line-height:1.2;text-align:center;color:var(--rj-muted)}
.rj-blank{display:flex;align-items:center;justify-content:center;text-align:center;border:1px dashed var(--rj-line);border-radius:8px;font-size:10px;color:var(--rj-muted);padding:4px;background:var(--rj-tile)}
.rj-field{display:block;margin:0 0 10px}
.rj-field > span{display:block;font-size:12px;color:var(--rj-muted);margin-bottom:4px}
.rj-input{width:100%;background:var(--rj-card);color:var(--rj-ink);border:1px solid var(--rj-line);border-radius:12px;padding:10px 12px;font-size:15px;font-family:var(--rj-ui)}
textarea.rj-input{min-height:74px;resize:vertical;line-height:1.45}
.rj-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.rj-sheet{position:fixed;inset:0;z-index:120;background:rgba(10,8,6,.45);display:flex;align-items:flex-end;justify-content:center}
.rj-sheet > div{background:var(--background,var(--bg,#EDE6D6));width:min(560px,100%);max-height:92dvh;overflow-y:auto;border-radius:22px 22px 0 0;padding:18px 18px 28px;box-shadow:0 -10px 40px rgba(0,0,0,.3)}
@media (min-width:1024px){.rj-sheet{align-items:center}.rj-sheet > div{border-radius:22px;width:min(620px,92vw)}}
.rj-pin{position:sticky;z-index:20;background:var(--background,var(--bg,#EDE6D6));padding:8px 0 6px;border-bottom:1px solid var(--rj-line)}
.rj-search{display:flex;align-items:center;gap:8px;background:var(--rj-card);border:1px solid var(--rj-line);border-radius:99px;padding:0 14px;margin-bottom:8px}
.rj-search input{flex:1;border:none;background:transparent;color:var(--rj-ink);font-size:14px;padding:10px 0;font-family:var(--rj-ui);min-width:0}
.rj-search input:focus{outline:none}
.rj-scroll{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:0 28px 2px 0;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 28px),transparent)}
.rj-scroll::-webkit-scrollbar{display:none}
.rj-seg{display:flex;background:var(--rj-tile);border-radius:99px;padding:3px;margin-bottom:8px}
.rj-seg button{flex:1;text-align:center;font-size:13.5px;padding:8px 0;border-radius:99px;color:var(--rj-muted);background:none;border:none;cursor:pointer;font-family:var(--rj-ui)}
.rj-seg button[aria-pressed=true]{background:var(--rj-card);color:var(--rj-ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.rj-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}
.rj-cal .hd{text-align:center;font-size:10px;letter-spacing:.12em;color:var(--rj-muted);padding-bottom:2px}
.rj-day{background:var(--rj-card);border:1px solid var(--rj-line);border-radius:8px;padding:3px 3px 4px;font-size:10.5px;color:var(--rj-muted);display:flex;flex-direction:column;align-items:center;gap:2px;position:relative;min-width:0;cursor:pointer;font-family:var(--rj-ui)}
.rj-day > span{align-self:flex-start;line-height:1}
.rj-day img.cv{height:var(--rj-cell,46px);width:auto;max-width:100%;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.25))}
.rj-day .ph{height:var(--rj-cell,46px)}
.rj-day.out{opacity:.35}
.rj-mean{border-top:1px solid var(--rj-line);padding:8px 0}
.rj-mean:first-of-type{border-top:0}
.rj-mean summary{cursor:pointer;font-size:14px;line-height:1.4;list-style:revert}
.rj-mean p{margin:6px 0 2px;font-size:14px;line-height:1.55;color:var(--rj-ink)}
@media (min-width:1024px){.rj{--rj-bar:0px}}
.rj-day.today{outline:2px solid var(--rj-ox)}
.rj-day em{position:absolute;right:3px;bottom:3px;font-style:normal;font-size:9px;background:var(--rj-ox);color:var(--rj-on-ox);border-radius:99px;padding:0 4px}
.rj-mk{position:absolute;top:2px;right:2px;display:flex;gap:1px}
.rj-mk img{width:14px;height:14px;border-radius:50%}
.rj-mk i{font-style:normal;font-size:8.5px;line-height:1;border-radius:99px;padding:2px 4px;background:var(--rj-navy);color:#f1e7cf}
.rj-soon{position:absolute;left:2px;right:2px;bottom:4px;font-size:8.5px;font-weight:600;color:var(--rj-navy);text-align:center;line-height:1.1}
.rj-key{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:11.5px;color:var(--rj-muted);margin-top:8px}
.rj-key img{width:13px;height:13px;border-radius:50%;vertical-align:-2px;margin-right:3px}
.rj-key b{display:inline-block;width:12px;height:12px;border-radius:99px;background:var(--rj-ox);vertical-align:-1px;margin-right:4px}
.rj-mp{display:flex;gap:10px;align-items:center;background:var(--rj-rose);border-radius:12px;padding:8px 10px;margin-bottom:8px}
.rj-stat{padding:8px 0;border-bottom:1px dashed var(--rj-line);font-size:13.5px;line-height:1.45}
.rj-stat:last-child{border:none}
.rj-bar{height:8px;border-radius:99px;background:var(--rj-tile);overflow:hidden;margin-top:5px}
.rj-bar i{display:block;height:100%;background:var(--rj-ox)}
.rj-kind{display:grid;grid-template-columns:44px 1fr;gap:10px;align-items:center;padding:9px 0;border-bottom:1px dashed var(--rj-line)}
.rj-kind:last-child{border:none}
.rj-ic{width:40px;height:40px;border-radius:12px;background:var(--rj-tile);display:flex;align-items:center;justify-content:center;font-size:17px;color:var(--rj-brass);font-family:var(--rj-head)}
.rj-ic img{width:34px;height:34px;border-radius:50%}
.rj-banner{border-radius:20px;overflow:hidden;background:linear-gradient(135deg,#1a2548 0%,#2b3462 70%,#3a3f6e 100%);color:#f1e7cf;padding:16px 18px;display:flex;gap:16px;align-items:center;position:relative}
.rj-banner .rj-caps{color:#c9a961}
.rj-banner h2{font-family:var(--rj-head);font-weight:400;font-size:26px;line-height:1.05;margin:2px 0 6px;color:#f7efdc}
.rj-banner p{font-size:13px;line-height:1.45;color:#d9d0bd;margin:0}
.rj-banner .rj-btn{background:#c9a961;color:#1a1815;border-color:#c9a961;margin-top:10px}
.rj-banner .pos{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.rj-banner .pos span{font-size:11px;border:1px solid rgba(201,169,97,.55);border-radius:99px;padding:2px 8px;color:#e9dfc8}
.rj-banner .orb{width:78px;height:78px;border-radius:50%;flex:none;box-shadow:0 0 24px rgba(241,231,207,.35);object-fit:cover}
.rj-banner .orb.card{border-radius:10px;width:58px;height:96px;object-fit:contain;box-shadow:none;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}
`;

export function ReadingsStyle() {
  return <style dangerouslySetInnerHTML={{ __html: READINGS_CSS }} />;
}

/** Art for each kind of special day. */
export function kindArt(kind: SpecialKind): string | null {
  if (kind === "full-moon") return "/moons/full-moon.webp";
  if (kind === "new-moon" || kind === "eclipse") return "/moons/new-moon.webp";
  if (kind === "solstice" || kind === "equinox") return "/images/learn/almanac-sunday-sun.webp";
  return null;
}

/** The words on the button that starts a special pull. */
export function startLabel(p: SpecialPull): string {
  if (p.kind === "monthly") return `Start ${p.pullName.replace(/^Your /, "your ")}`;
  if (p.kind === "birthday") return "Start your birthday pull";
  if (p.kind === "new-year") return "Start the New Year pull";
  return `Start the ${p.title.toLowerCase()} pull`;
}

/** A short text mark for days that have no picture. */
export function kindMark(kind: SpecialKind): string {
  if (kind === "eclipse") return "eclipse";
  if (kind === "birthday") return "birthday";
  if (kind === "new-year") return "new year";
  return "";
}

/** One card, whole and in its own shape, never cropped. */
export function CardImg({ card, deck, height = 84, label = true }: { card: JournalCard; deck: string; height?: number; label?: boolean }) {
  const src = cardImage(card, deck);
  const [broken, setBroken] = useState(false);
  return (
    <div className="rj-card">
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={card.name + (card.reversed ? ", upside down" : "")} style={{ height }} className={card.reversed ? "rev" : undefined}
          onError={() => setBroken(true)} loading="lazy" />
      ) : (
        <div className="rj-blank" style={{ height, width: Math.round(height * 0.58) }}>{card.name}</div>
      )}
      {label && <small>{card.name}{card.reversed ? " (upside down)" : ""}{card.position ? <><br />{card.position}</> : null}</small>}
    </div>
  );
}

export function CardRow({ reading, height = 84, labels = false }: { reading: JournalReading; height?: number; labels?: boolean }) {
  return (
    <div className="rj-cards">
      {reading.cards.map((c, i) => <CardImg key={i} card={c} deck={reading.deck} height={height} label={labels} />)}
    </div>
  );
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/* ─── Name, question, note, tags, mood ─── */

export interface FieldsValue {
  name: string;
  question: string;
  note: string;
  tags: string[];
  mood: Mood | "";
}

export function fieldsFrom(r: JournalReading): FieldsValue {
  return { name: displayName(r), question: r.question ?? "", note: r.note ?? "", tags: r.tags ?? [], mood: r.mood ?? "" };
}

/** The patch to store: a name that matches the made-up one is left unset. */
export function patchFrom(r: JournalReading, v: FieldsValue): Partial<ReadingDetails> {
  const name = v.name.trim();
  return {
    name: name && name !== defaultName(r) ? name : "",
    question: v.question.trim(),
    note: v.note.trim(),
    tags: uniqueTags(v.tags),
    mood: (v.mood || undefined) as Mood | undefined,
  };
}

export function ReadingFields({ value, onChange, usedTags, nameOpen = true }: {
  value: FieldsValue; onChange: (v: FieldsValue) => void; usedTags: string[]; nameOpen?: boolean;
}) {
  const [editingName, setEditingName] = useState(nameOpen);
  const [newTag, setNewTag] = useState("");
  const set = (patch: Partial<FieldsValue>) => onChange({ ...value, ...patch });
  const tagChoices = [...new Set([...value.tags, ...usedTags])].slice(0, 14);
  const addTag = () => {
    const t = normalizeTag(newTag);
    if (t) set({ tags: uniqueTags([...value.tags, t]) });
    setNewTag("");
  };
  return (
    <div>
      <div className="rj-field">
        <span>Name</span>
        {editingName ? (
          <input className="rj-input" value={value.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} aria-label="Name" />
        ) : (
          <div className="rj-row" style={{ justifyContent: "space-between" }}>
            <strong style={{ fontSize: 15 }}>{value.name}</strong>
            <button type="button" className="rj-link" onClick={() => setEditingName(true)}>Change</button>
          </div>
        )}
      </div>
      <label className="rj-field">
        <span>Your question</span>
        <input className="rj-input" value={value.question} maxLength={200} placeholder="What did you ask the cards?" onChange={(e) => set({ question: e.target.value })} />
      </label>
      <label className="rj-field">
        <span>Note</span>
        <textarea className="rj-input" value={value.note} maxLength={4000} placeholder="What stood out, or what happened after." onChange={(e) => set({ note: e.target.value })} />
      </label>
      <div className="rj-field">
        <span>Tags</span>
        <div className="rj-row">
          {tagChoices.map((t) => {
            const on = value.tags.includes(t);
            return <button key={t} type="button" className="rj-chip" aria-pressed={on}
              onClick={() => set({ tags: on ? value.tags.filter((x) => x !== t) : [...value.tags, t] })}>#{t}</button>;
          })}
          <span className="rj-row" style={{ gap: 4 }}>
            <input className="rj-input" style={{ width: 130, padding: "6px 10px", fontSize: 13 }} value={newTag} placeholder="New tag" aria-label="New tag" onBlur={addTag}
              onChange={(e) => setNewTag(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }} />
            <button type="button" className="rj-chip" onClick={addTag} aria-label="Add tag">＋</button>
          </span>
        </div>
      </div>
      <div className="rj-field">
        <span>How you feel about it</span>
        <div className="rj-row">
          {MOODS.map((m) => (
            <button key={m} type="button" className="rj-chip" aria-pressed={value.mood === m} onClick={() => set({ mood: value.mood === m ? "" : m })}>{m}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Saving a reading as an image or a PDF ─── */

function shareData(r: JournalReading) {
  return {
    spreadName: displayName(r),
    date: new Date(r.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    cards: r.cards.map((c) => ({
      name: c.name, reversed: c.reversed, keywords: c.keywords, position: c.position,
      image: cardImage(c, r.deck) ?? undefined,
    })),
  };
}

function plainText(r: JournalReading): string {
  const lines = [displayName(r), new Date(r.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }), deckLabel(r.deck)];
  if (r.question) lines.push(`"${r.question}"`);
  for (const c of r.cards) lines.push(`${c.position ? c.position + ": " : ""}${c.name}${c.reversed ? " (upside down)" : ""}`);
  if (r.note) lines.push("", r.note);
  return lines.join("\n");
}

/** Shares or downloads the reading's picture, and says which. */
export async function exportImage(r: JournalReading): Promise<string> {
  const { shareReadingAsImage, SHARE_SAID } = await import("@/lib/shareCard");
  const how = await shareReadingAsImage(shareData(r), plainText(r));
  return how === "cancelled" ? "" : SHARE_SAID[how];
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = reject;
    fr.readAsDataURL(blob);
  });
}

function safeFileName(name: string): string {
  return (name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "reading") + ".pdf";
}

/** A one-page PDF: the reading's picture, then the question, the cards and the note. */
export async function exportPdf(r: JournalReading): Promise<void> {
  const [{ jsPDF }, { generateReadingShareCard }] = await Promise.all([import("jspdf"), import("@/lib/shareCard")]);
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const margin = 48;
  let y = margin;
  doc.setFont("times", "normal"); doc.setFontSize(24);
  doc.text(displayName(r), margin, y + 10); y += 34;
  doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(100);
  doc.text(`${new Date(r.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })} · ${r.deckLabel || deckLabel(r.deck)}`, margin, y); y += 22;
  doc.setTextColor(20);
  if (r.question) {
    doc.setFont("times", "italic"); doc.setFontSize(15);
    const q = doc.splitTextToSize(`"${r.question}"`, W - margin * 2);
    doc.text(q, margin, y); y += q.length * 18 + 8;
  }
  try {
    const blob = await generateReadingShareCard(shareData(r));
    const url = await blobToDataUrl(blob);
    const props = doc.getImageProperties(url);
    const maxH = H * 0.5;
    let w = W - margin * 2, h = (props.height / props.width) * w;
    if (h > maxH) { h = maxH; w = (props.width / props.height) * h; }
    doc.addImage(url, "PNG", (W - w) / 2, y, w, h); y += h + 18;
  } catch { /* the text below still says what was drawn */ }
  doc.setFont("helvetica", "normal"); doc.setFontSize(12);
  for (const c of r.cards) {
    const line = `${c.position ? c.position + ": " : ""}${c.name}${c.reversed ? " (upside down)" : ""}`;
    doc.text(doc.splitTextToSize(line, W - margin * 2), margin, y); y += 17;
  }
  if (r.note) {
    y += 8;
    doc.setFont("helvetica", "bold"); doc.text("Note", margin, y); y += 16;
    doc.setFont("helvetica", "normal");
    const note = doc.splitTextToSize(r.note, W - margin * 2);
    for (const line of note) { if (y > H - margin) { doc.addPage(); y = margin; } doc.text(line, margin, y); y += 15; }
  }
  if (r.tags?.length) { y += 10; doc.setTextColor(120); doc.text(r.tags.map((t) => `#${t}`).join("  "), margin, Math.min(y, H - margin)); }
  const fileName = safeFileName(displayName(r));
  const blob = doc.output("blob");
  const file = new File([blob], fileName, { type: "application/pdf" });
  const { saveOrShareFile } = await import("@/lib/saveFile");
  await saveOrShareFile(file, fileName, { title: displayName(r) });
}
