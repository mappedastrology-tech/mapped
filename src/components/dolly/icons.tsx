/** The few line icons Dolly's screens share. Decoration: the button says the words. */
const PATHS = {
  back: "M15 5l-7 7 7 7",
  chats: "M4 7h16M4 12h11M4 17h13",
  pen: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  save: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  up: "M12 19V5M6 11l6-6 6 6",
  right: "M5 12h14M13 6l6 6-6 6",
  chevron: "M9 5l7 7-7 7",
  plus: "M12 5v14M5 12h14",
  check: "M5 13l5 5L20 7",
  close: "M6 6l12 12M18 6L6 18",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  trash: "M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
  dots: "M5 12h.01M12 12h.01M19 12h.01",
} as const;

export function Icon({ name, size = 20, width = 1.7 }: { name: keyof typeof PATHS; size?: number; width?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={name === "dots" ? 2.6 : width} strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** A 44px round button with a name for screen readers. */
export function IconButton({ name, label, onClick, disabled, busy, size }: {
  name: keyof typeof PATHS; label: string; onClick: () => void; disabled?: boolean; busy?: boolean; size?: number;
}) {
  return (
    <button
      type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center transition-transform active:scale-95 disabled:opacity-45"
      style={{ color: "var(--dl-ink)" }}
    >
      {busy ? (
        <span className="block rounded-full animate-spin" role="status" aria-label="Saving"
          style={{ width: 16, height: 16, border: "2px solid var(--dl-line)", borderTopColor: "var(--dl-acc)" }} />
      ) : <Icon name={name} size={size} />}
    </button>
  );
}
