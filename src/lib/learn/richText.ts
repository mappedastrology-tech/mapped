export type RichPart = { style: "plain" | "bold" | "italic"; text: string };

/** Splits lesson text at its **bold** and *italic* pieces. */
export function splitRich(text: string): RichPart[] {
  return text
    .split(/(\*\*[^*]+\*\*|\*[^*\s](?:[^*]*[^*\s])?\*)/g)
    .filter(Boolean)
    .map((p) => {
      if (/^\*\*[^*]+\*\*$/.test(p)) return { style: "bold", text: p.slice(2, -2) };
      if (/^\*[^*]+\*$/.test(p)) return { style: "italic", text: p.slice(1, -1) };
      return { style: "plain", text: p };
    });
}
