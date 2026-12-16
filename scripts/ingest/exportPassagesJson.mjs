// Turns supabase/seed_kb_passages.sql into src/lib/dolly/bookPassages.json, the
// copy of the distilled book passages Dolly's in-app search reads.
// Run: node scripts/ingest/exportPassagesJson.mjs
// Source names stay out of the JSON: the passages are written as Mapped's own
// knowledge and Dolly never cites them.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const sql = readFileSync("supabase/seed_kb_passages.sql", "utf8");

/** Minimal tokenizer for the seed's VALUES rows: 'text', null, numbers, true/false, array['..']. */
function parseRows(src) {
  const rows = [];
  let i = src.indexOf(" values") + 7;
  while (i < src.length) {
    while (i < src.length && src[i] !== "(") { if (src[i] === ";") return rows; i++; }
    if (i >= src.length) break;
    i++; // (
    const vals = [];
    for (;;) {
      while (src[i] === " " || src[i] === "\n") i++;
      if (src[i] === "'") {
        let s = ""; i++;
        for (;;) {
          if (src[i] === "'" && src[i + 1] === "'") { s += "'"; i += 2; continue; }
          if (src[i] === "'") { i++; break; }
          s += src[i++];
        }
        vals.push(s);
      } else if (src.startsWith("array[", i)) {
        i += 6; const arr = [];
        for (;;) {
          while (src[i] === " " || src[i] === ",") i++;
          if (src[i] === "]") { i++; break; }
          let s = ""; i++;
          for (;;) {
            if (src[i] === "'" && src[i + 1] === "'") { s += "'"; i += 2; continue; }
            if (src[i] === "'") { i++; break; }
            s += src[i++];
          }
          arr.push(s);
        }
        if (src.startsWith("::text[]", i)) i += 8;
        vals.push(arr);
      } else {
        let s = "";
        while (src[i] !== "," && src[i] !== ")") s += src[i++];
        s = s.trim();
        vals.push(s === "null" ? null : s === "true" ? true : s === "false" ? false : Number(s));
      }
      while (src[i] === " ") i++;
      if (src[i] === ",") { i++; continue; }
      if (src[i] === ")") { i++; break; }
    }
    rows.push(vals);
  }
  return rows;
}

const rows = parseRows(sql);
const out = rows.map(([domain, topic, title, body, summary, keywords, entities]) => ({
  domain, topic, title, body, summary, keywords, entities,
}));
if (out.length < 500) throw new Error(`Only parsed ${out.length} passages — check the seed format.`);
mkdirSync("src/lib/dolly", { recursive: true });
writeFileSync("src/lib/dolly/bookPassages.json", JSON.stringify(out) + "\n");
console.log(`Wrote ${out.length} passages.`);
