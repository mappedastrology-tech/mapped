/** Bold and italic in lessons show as bold and italic, and no lesson, quiz or test shows a stray asterisk. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_COURSES, courseLessons } from "../src/lib/learn/registry";
import { splitRich } from "../src/lib/learn/richText";

test("bold and italic are told apart", () => {
  assert.deepEqual(splitRich("**New moon** is *always* half lit"), [
    { style: "bold", text: "New moon" },
    { style: "plain", text: " is " },
    { style: "italic", text: "always" },
    { style: "plain", text: " half lit" },
  ]);
  assert.deepEqual(splitRich("*The Serpent Power*"), [{ style: "italic", text: "The Serpent Power" }]);
  assert.deepEqual(splitRich("2 * 3 * 4"), [{ style: "plain", text: "2 * 3 * 4" }]);
});

test("no asterisk is left showing anywhere in a course", () => {
  const stray: string[] = [];
  const plain = (where: string, v: unknown) => {
    if (typeof v === "string") { if (v.includes("*")) stray.push(`${where}: ${v.slice(0, 90)}`); }
    else if (Array.isArray(v)) v.forEach((x) => plain(where, x));
    else if (v && typeof v === "object") Object.values(v).forEach((x) => plain(where, x));
  };
  const rich = (where: string, s: string) => splitRich(s).forEach((p) => plain(where, p.text));
  for (const c of ALL_COURSES) {
    for (const l of courseLessons(c)) {
      const { blocks, ...rest } = l;
      plain(`${c.id} ${l.id}`, rest);
      for (const b of blocks) {
        const where = `${c.id} ${l.id} ${b.kind}`;
        if (b.kind === "text") rich(where, b.text);
        else if (b.kind === "list" || b.kind === "keyfacts") b.items.forEach((i) => rich(where, i));
        else if (b.kind === "callout") { const { text, ...others } = b; rich(where, text); plain(where, others); }
        else if (b.kind === "table") { const { rows, ...others } = b; rows.flat().forEach((r) => rich(where, r)); plain(where, others); }
        else plain(where, b);
      }
    }
    plain(`${c.id} final test`, c.finalTest);
  }
  assert.deepEqual(stray, []);
});
