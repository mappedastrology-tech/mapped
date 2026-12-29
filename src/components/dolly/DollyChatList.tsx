"use client";

/**
 * Dolly's Chats page: folders that sort themselves, search, and month recaps.
 *
 * The page component owns the chats, saving and deleting. This draws them and
 * says what was asked for.
 */

import { useCallback, useMemo, useRef, useState } from "react";
import { useDialogKeys } from "@/lib/useDialogKeys";
import {
  FOLDER_NAME_MAX, MAIN_TOPICS, TOPIC_INFO, folderLabel, isOwnFolder, lastDayOf, monthName, ownFolder, recapMonths,
  type DollyTopic, type FolderId, type RecapMonth, type TopicMessage,
} from "@/lib/dollyTopics";
import FolderArt from "./FolderArt";
import FolderTiles from "./FolderTiles";
import { Icon, IconButton } from "./icons";

export interface ListedChat {
  id: string;
  day: string;
  title: string;
  /** The start of Dolly's last answer. */
  preview: string;
  /** "Today", "Sunday, Dec 27" */
  when: string;
  time: string;
  messageCount: number;
  folder: FolderId;
  /** The person it's about, when the reader named someone from Connections. */
  person: string | null;
  messages: TopicMessage[];
}

interface Props {
  chats: ListedChat[];
  /** The open folder, or null for all of them. */
  folder: FolderId | null;
  today: string;
  activeId: string | null;
  loading: boolean;
  failed: boolean;
  hasOlder: boolean;
  note: string | null;
  savingId: string | null;
  bottomInset: number;
  onFolder: (f: FolderId | null) => void;
  onBack: () => void;
  onNew: (f: FolderId | null) => void;
  onOpen: (id: string) => void;
  onMove: (id: string, f: FolderId) => void;
  onSave: (id: string) => void;
  onDelete: (ids: string[]) => void;
  onRecap: (month: string) => void;
  onRetry: () => void;
  onOlder: () => void;
}

const ui = "var(--font-ui)";
const serif = "var(--font-serif)";
const card: React.CSSProperties = { background: "var(--dl-card)", border: "1px solid var(--dl-edge)", borderRadius: 20 };
const quiet: React.CSSProperties = { fontFamily: ui, fontSize: 12.5, lineHeight: 1.45, color: "var(--dl-soft)" };
const pill: React.CSSProperties = { minHeight: 44, padding: "0 18px", borderRadius: 22, border: "1px solid var(--dl-edge)", background: "var(--dl-card)", color: "var(--dl-ink)", fontFamily: ui, fontSize: 13, fontWeight: 600 };

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 style={{ fontFamily: "var(--font-heading)", fontSize: 14, letterSpacing: "0.09em", textTransform: "uppercase", color: "var(--dl-acc)", margin: "18px 2px 8px" }}>{children}</h2>;
}

/** A bottom sheet with the app's own dialog manners. */
function Sheet({ title, sub, onClose, children }: { title: string; sub?: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogKeys(true, ref, onClose);
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div
        ref={ref} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 460, maxHeight: "85dvh", overflowY: "auto", margin: 12, borderRadius: 24, background: "var(--dl-card)", color: "var(--dl-ink)", border: "1px solid var(--dl-edge)", padding: "20px 20px max(16px, env(safe-area-inset-bottom))", boxShadow: "0 12px 40px rgba(0,0,0,0.4)" }}
      >
        <p style={{ fontFamily: serif, fontSize: 21, lineHeight: 1.15, margin: 0 }}>{title}</p>
        {sub && <p style={{ ...quiet, margin: "5px 0 0" }}>{sub}</p>}
        <div className="mt-2">{children}</div>
      </div>
    </div>
  );
}

function SheetRow({ icon, label, onClick, on, danger, disabled }: { icon: React.ReactNode; label: string; onClick: () => void; on?: boolean; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button" onClick={onClick} disabled={disabled} aria-current={on || undefined}
      className="w-full flex items-center gap-3 text-left disabled:opacity-45"
      style={{ minHeight: 50, borderTop: "1px solid var(--dl-line)", fontFamily: ui, fontSize: 15, fontWeight: 500, color: danger ? "var(--danger-text)" : "var(--dl-ink)" }}
    >
      <span className="shrink-0 flex justify-center" style={{ width: 36 }}>{icon}</span>
      <span className="flex-1 min-w-0 truncate">{label}</span>
      {on && <span style={{ color: "var(--dl-acc)" }}><Icon name="check" size={18} width={2.2} /></span>}
    </button>
  );
}

export default function DollyChatList(p: Props) {
  const [query, setQuery] = useState("");
  const [picking, setPicking] = useState<Set<string> | null>(null);
  const [menu, setMenu] = useState<ListedChat | null>(null);
  const [moving, setMoving] = useState<ListedChat | null>(null);
  const [newName, setNewName] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const x of p.chats) c[x.folder] = (c[x.folder] ?? 0) + 1;
    return c;
  }, [p.chats]);
  const own = useMemo(() => Object.keys(counts).filter(isOwnFolder).sort((a, b) => a.localeCompare(b)) as FolderId[], [counts]);

  const months = useMemo(() => {
    const all = recapMonths(p.chats, p.today);
    // Only part of the oldest month may be loaded, so it waits for the rest.
    const oldest = p.chats.at(-1)?.day.slice(0, 7);
    return p.hasOlder ? all.filter((m) => m.month !== oldest || m.chatId) : all;
  }, [p.chats, p.today, p.hasOlder]);

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => {
    const inFolder = p.folder ? p.chats.filter((c) => c.folder === p.folder) : p.chats;
    if (!q) return inFolder;
    return inFolder.filter((c) =>
      c.title.toLowerCase().includes(q) || c.preview.toLowerCase().includes(q) || c.person?.toLowerCase().includes(q)
      || c.messages.some((m) => m.role === "user" && m.content.toLowerCase().includes(q)));
  }, [p.chats, p.folder, q]);

  const closeMenu = useCallback(() => setMenu(null), []);
  const closeMove = useCallback(() => { setMoving(null); setNewName(null); }, []);
  const open = (f: FolderId | null) => { setQuery(""); setPicking(null); p.onFolder(f); };
  const move = (f: FolderId | null) => { if (moving && f) p.onMove(moving.id, f); closeMove(); };

  const title = p.folder ? folderLabel(p.folder) : "Chats";
  const inRecaps = p.folder === "recaps";
  const nextRecap = months[0]?.early ? months[0] : null;

  /** Days on the main list, months inside a folder, where there are fewer. */
  const groups: { label: string; chats: ListedChat[] }[] = [];
  for (const c of shown) {
    const label = p.folder ? monthName(c.day.slice(0, 7), c.day.slice(0, 4) !== p.today.slice(0, 4)) : c.when;
    const g = groups.at(-1);
    if (g?.label === label) g.chats.push(c); else groups.push({ label, chats: [c] });
  }

  const row = (c: ListedChat, i: number) => {
    const picked = picking?.has(c.id);
    const sub = [p.folder ? c.when : folderLabel(c.folder), c.person, p.folder ? `${c.messageCount} ${c.messageCount === 1 ? "message" : "messages"}` : c.time].filter(Boolean).join(", ");
    return (
      <li key={c.id} className="flex items-center" style={{ borderTop: i ? "1px solid var(--dl-line)" : undefined }}>
        <button
          type="button"
          onClick={() => {
            if (!picking) { p.onOpen(c.id); return; }
            const n = new Set(picking);
            if (picked) n.delete(c.id); else n.add(c.id);
            setPicking(n);
          }}
          {...(picking ? { role: "checkbox" as const, "aria-checked": !!picked } : {})}
          className="flex-1 min-w-0 text-left flex items-center gap-3"
          style={{ minHeight: 62, padding: "9px 0" }}
        >
          <span className="shrink-0 flex justify-center" style={{ width: 38 }}>
            {picking ? (
              <span className="flex items-center justify-center rounded-full" style={{ width: 24, height: 24, border: `1.5px solid ${picked ? "var(--dl-send)" : "var(--dl-soft)"}`, background: picked ? "var(--dl-send)" : "transparent", color: "var(--dl-send-ink)" }}>
                {picked && <Icon name="check" size={13} width={3} />}
              </span>
            ) : <FolderArt folder={c.folder} size={36} />}
          </span>
          <span className="flex-1 min-w-0">
            <span className="block truncate" style={{ fontFamily: serif, fontSize: 17, lineHeight: 1.2, color: "var(--dl-ink)" }}>
              {c.title}
            </span>
            {c.preview && <span className="block truncate" style={{ ...quiet, marginTop: 1 }}>{c.preview}</span>}
            <span className="block truncate" style={{ ...quiet, fontSize: 11.5, color: "var(--dl-acc)", marginTop: 1 }}>
              {sub}{c.id === p.activeId ? ", open now" : ""}
            </span>
          </span>
        </button>
        {!picking && (
          <span className="-mr-2" style={{ color: "var(--dl-soft)" }}>
            <IconButton name="dots" label={`Move, save or delete: ${c.title}`} onClick={() => setMenu(c)} busy={p.savingId === c.id} />
          </span>
        )}
      </li>
    );
  };

  const recapRow = (m: RecapMonth, i: number) => {
    const name = monthName(m.month, m.month.slice(0, 4) !== p.today.slice(0, 4));
    const waits = m.early && !m.chatId;
    const said = m.chatId ? `Your ${name} with Dolly`
      : waits ? `${name} is ready on the ${lastDayOf(m.month)}${lastDayOf(m.month) === 31 ? "st" : "th"}`
      : `Make your ${name} recap`;
    return (
      <li key={m.month} style={{ borderTop: i ? "1px solid var(--dl-line)" : undefined }}>
        <button
          type="button" disabled={waits}
          onClick={() => (m.chatId ? p.onOpen(m.chatId) : p.onRecap(m.month))}
          className="w-full text-left flex items-center gap-3" style={{ minHeight: 62, padding: "9px 0" }}
        >
          <span className="shrink-0 flex justify-center" style={{ width: 38, opacity: waits ? 0.6 : 1 }}><FolderArt folder="recaps" size={34} /></span>
          <span className="flex-1 min-w-0">
            <span className="block" style={{ fontFamily: serif, fontSize: 17, lineHeight: 1.2, color: "var(--dl-ink)" }}>{said}</span>
            <span className="block" style={{ ...quiet, marginTop: 1 }}>{m.chats} {m.chats === 1 ? "chat" : "chats"}{m.chatId || waits ? "" : ". Dolly writes it when you tap."}</span>
          </span>
          {!waits && <span style={{ color: "var(--dl-soft)" }}><Icon name="chevron" size={16} /></span>}
        </button>
      </li>
    );
  };

  const folderRow = (f: FolderId, sub: string, i: number) => (
    <li key={f} style={{ borderTop: i ? "1px solid var(--dl-line)" : undefined }}>
      <button type="button" onClick={() => open(f)} className="w-full text-left flex items-center gap-3" style={{ minHeight: 58, padding: "8px 0" }}>
        <span className="shrink-0 flex justify-center" style={{ width: 38 }}><FolderArt folder={f} size={34} /></span>
        <span className="flex-1 min-w-0">
          <span className="block truncate" style={{ fontFamily: serif, fontSize: 17, lineHeight: 1.2, color: "var(--dl-ink)" }}>{folderLabel(f)}</span>
          <span className="block" style={{ ...quiet, marginTop: 1 }}>{sub}</span>
        </span>
        <span style={{ color: "var(--dl-soft)" }}><Icon name="chevron" size={16} /></span>
      </button>
    </li>
  );
  /** Nothing loaded and nothing to go on: say no numbers at all. */
  const known = p.chats.length > 0 || (!p.loading && !p.failed);
  const chatsIn = (f: string) => !known ? "" : `${counts[f] ?? 0} ${counts[f] === 1 ? "chat" : "chats"}`;

  return (
    <>
      <div className="relative z-10 shrink-0 flex items-center gap-1 px-2" style={{ height: 52 }}>
        <IconButton name="back" label={p.folder ? "Back to all chats" : "Back to Dolly"} onClick={() => (p.folder ? open(null) : p.onBack())} />
        <h1 className="flex-1 min-w-0 truncate text-center" style={{ fontFamily: "var(--font-heading)", fontSize: 20, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--dl-ink)", margin: 0 }}>{title}</h1>
        {picking && picking.size > 0 && (
          <button type="button" onClick={() => { p.onDelete([...picking]); setPicking(null); }} className="shrink-0" style={{ minHeight: 44, padding: "0 13px", borderRadius: 22, background: "var(--oxblood-light)", color: "#fff", fontFamily: ui, fontSize: 13, fontWeight: 600 }}>
            Delete ({picking.size})
          </button>
        )}
        {picking ? (
          <button type="button" onClick={() => setPicking(null)} className="shrink-0 min-w-[44px] min-h-[44px] px-2" style={{ fontFamily: ui, fontSize: 13, fontWeight: 600, color: "var(--dl-acc)" }}>Cancel</button>
        ) : <IconButton name="pen" label="New chat" onClick={() => p.onNew(inRecaps ? null : p.folder)} />}
      </div>

      {p.note && <div role="status" className="relative z-10 px-5 py-2 text-center shrink-0" style={{ ...quiet, color: "var(--dl-ink)" }}>{p.note}</div>}

      <div className="dl-noscroll relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain px-4" style={{ paddingBottom: Math.max(28, p.bottomInset) }}>
        <div className="mx-auto w-full" style={{ maxWidth: 720 }}>
          {p.folder && (
            <div className="flex items-center gap-4 px-1.5 pt-1 pb-3">
              <FolderArt folder={p.folder} size={p.folder === "tarot" ? 96 : 76} style={p.folder === "tarot" ? { transform: "rotate(-5deg)" } : undefined} />
              <p style={{ ...quiet, fontSize: 14, margin: 0 }}>
                {isOwnFolder(p.folder) ? "A folder you made. Move any chat here from its menu." : TOPIC_INFO[p.folder as DollyTopic].about}
              </p>
            </div>
          )}

          {(p.chats.length > 0 && !inRecaps) && (
            <label className="flex items-center gap-2.5" style={{ ...card, borderRadius: 23, height: 46, padding: "0 16px", color: "var(--dl-soft)" }}>
              <Icon name="search" size={18} />
              <span className="sr-only">Search {p.folder ? `${title} chats` : "chats"}</span>
              <input
                type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search chats"
                className="dl-dock-text flex-1 min-w-0 bg-transparent outline-none" style={{ fontFamily: ui, fontSize: 16, color: "var(--dl-ink)" }}
              />
            </label>
          )}

          {p.failed && !p.loading && (
            <div role="alert" className="flex flex-col items-center gap-3 px-6 py-5 text-center">
              <p style={{ ...quiet, fontSize: 14, color: "var(--dl-ink)", margin: 0 }}>
                {p.chats.length ? "Your saved chats did not load, so some may be missing here." : "Your saved chats did not load. They are still saved."}
              </p>
              <button type="button" onClick={p.onRetry} style={pill}>Try again</button>
            </div>
          )}

          {!p.folder && !q && (
            <>
              <div className="mt-3"><FolderTiles large counts={known ? counts : undefined} onOpen={open} /></div>
              <ul className="mt-2.5" style={{ ...card, padding: "2px 16px" }}>
                {folderRow("recaps", nextRecap && !nextRecap.chatId
                  ? `${monthName(nextRecap.month)} is ready on the ${lastDayOf(nextRecap.month)}${lastDayOf(nextRecap.month) === 31 ? "st" : "th"}`
                  : counts.recaps ? chatsIn("recaps") : "A look back at each month", 0)}
                {folderRow("other", chatsIn("other"), 1)}
                {own.map((f, i) => folderRow(f, chatsIn(f), i + 2))}
              </ul>
            </>
          )}

          {p.loading ? (
            <div className="flex items-center justify-center py-14">
              <div className="w-5 h-5 border-2 rounded-full animate-spin" style={{ borderColor: "var(--dl-line)", borderTopColor: "var(--dl-acc)" }} role="status" aria-label="Loading" />
            </div>
          ) : inRecaps ? (
            months.length ? <ul style={{ ...card, padding: "2px 16px" }}>{months.map(recapRow)}</ul>
              : !p.failed && <p className="text-center py-8" style={{ ...quiet, fontSize: 14 }}>Talk to Dolly this month, and your first recap can be made on its last day.</p>
          ) : shown.length === 0 ? (
            !p.failed && (
              <p className="text-center py-8 px-6" style={{ ...quiet, fontSize: 14 }}>
                {q ? "No chats match that." : p.folder ? "Nothing here yet." : "No chats yet. Everything you talk about with Dolly is saved and sorted here."}
              </p>
            )
          ) : (
            <>
              {groups.map((g, i) => (
                <section key={`${g.label}-${i}`}>
                  <div className="flex items-end justify-between">
                    <Heading>{g.label.replace(/,/g, "")}</Heading>
                    {i === 0 && !picking && (
                      <button type="button" onClick={() => setPicking(new Set())} className="min-h-[44px] px-1 -mb-1" style={{ fontFamily: ui, fontSize: 12.5, fontWeight: 600, color: "var(--dl-acc)" }}>Select</button>
                    )}
                  </div>
                  <ul style={{ ...card, padding: "2px 16px" }}>{g.chats.map(row)}</ul>
                </section>
              ))}
            </>
          )}

          {p.hasOlder && !p.loading && !q && (
            <div className="flex justify-center py-5"><button type="button" onClick={p.onOlder} style={pill}>Show older chats</button></div>
          )}
          {/* Clears the floating "report a bug" tab. */}
          {!p.folder && <div className="h-20" aria-hidden="true" />}
        </div>
      </div>

      {p.folder && !inRecaps && (
        <div className="relative z-10 shrink-0 px-4 pt-2" style={{ paddingBottom: "max(0.9rem, env(safe-area-inset-bottom))" }}>
          <button
            type="button" onClick={() => p.onNew(p.folder)}
            className="mx-auto w-full flex items-center justify-between transition-transform active:scale-[0.99]"
            style={{ maxWidth: 720, ...card, borderRadius: 27, minHeight: 54, padding: "0 6px 0 20px", fontFamily: ui, fontSize: 16, color: "var(--dl-soft)" }}
          >
            {isOwnFolder(p.folder) ? "Start a chat here" : TOPIC_INFO[p.folder as DollyTopic].start}
            <span className="flex items-center justify-center rounded-full" style={{ width: 42, height: 42, background: "var(--dl-send)", color: "var(--dl-send-ink)" }}><Icon name="up" size={18} width={2} /></span>
          </button>
        </div>
      )}

      {menu && (
        <Sheet title={menu.title} sub={`${menu.when}, ${menu.time}`} onClose={closeMenu}>
          {menu.folder !== "recaps" && <SheetRow icon={<Icon name="folder" />} label="Move to another folder" onClick={() => { setMoving(menu); setMenu(null); }} />}
          <SheetRow icon={<Icon name="save" />} label="Save as PDF" disabled={p.savingId !== null} onClick={() => { p.onSave(menu.id); setMenu(null); }} />
          <SheetRow icon={<Icon name="trash" />} label="Delete" danger onClick={() => { p.onDelete([menu.id]); setMenu(null); }} />
          <button type="button" onClick={closeMenu} className="w-full mt-2" style={pill}>Close</button>
        </Sheet>
      )}

      {moving && (
        <Sheet title={moving.title} sub="Move it if Dolly put it in the wrong place." onClose={closeMove}>
          {([...MAIN_TOPICS, "other", ...own] as FolderId[]).map((f) => (
            <SheetRow key={f} icon={<FolderArt folder={f} size={30} />} label={folderLabel(f)} on={moving.folder === f} onClick={() => move(f)} />
          ))}
          {newName === null ? (
            <SheetRow icon={<Icon name="plus" />} label="Make a new folder" onClick={() => setNewName("")} />
          ) : (
            <form className="flex items-center gap-2 pt-3" style={{ borderTop: "1px solid var(--dl-line)" }} onSubmit={(e) => { e.preventDefault(); move(ownFolder(newName)); }}>
              <input
                autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={FOLDER_NAME_MAX} aria-label="Folder name" placeholder="Folder name"
                className="dl-dock-text flex-1 min-w-0 bg-transparent outline-none" style={{ ...pill, fontSize: 16, fontWeight: 400 }}
              />
              <button type="submit" disabled={!newName.trim()} className="disabled:opacity-45" style={{ ...pill, background: "var(--dl-send)", color: "var(--dl-send-ink)", border: "none" }}>Make it</button>
            </form>
          )}
          <button type="button" onClick={closeMove} className="w-full mt-3" style={pill}>Close</button>
        </Sheet>
      )}
    </>
  );
}
