import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync("src/app/globals.css", "utf8");

function hue(hex: string) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!d) return { h: 0, s: 0, v: mx };
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return { h, s: d / mx, v: mx };
}

test("theme surfaces, borders and accents are ink, sepia and night blue, not purple", () => {
  for (const tok of ["--border-card", "--modal-overlay", "--lib-surface", "--lib-card", "--pf-card", "--acct-accent", "--acct-fill", "--hero-plum", "--bubble-you", "--btn-ink"]) {
    const re = new RegExp(`${tok}:\\s*(#[0-9a-fA-F]{6}|rgba\\((\\d+),\\s*(\\d+),\\s*(\\d+))`, "g");
    for (const m of css.matchAll(re)) {
      const hex = m[1].startsWith("#") ? m[1].slice(1) : [m[2], m[3], m[4]].map((n) => Number(n).toString(16).padStart(2, "0")).join("");
      const { h, s, v } = hue(hex);
      assert.ok(!(s > 0.18 && v > 0.06 && h >= 255 && h <= 340), `${tok} is purple: ${m[0]}`);
    }
  }
});

test("forest green is gone from the theme's forest and sage tokens", () => {
  for (const tok of ["--forest", "--forest-dark", "--forest-light", "--sage", "--sage-light", "--go", "--insight-harmony", "--sage-strong", "--sage-bright"]) {
    const re = new RegExp(`${tok}:\\s*#([0-9a-fA-F]{6})`, "g");
    for (const m of css.matchAll(re)) {
      const { h, s } = hue(m[1]);
      assert.ok(!(s > 0.18 && h >= 75 && h <= 170), `${tok} is still green: #${m[1]}`);
    }
  }
});

test("the dark purple-blacks are gone from screens", () => {
  const banned = /#(0b0712|15101c|1a1420|2a2030|3a2233|17111f|1a1528|14101c|c9a9d4|7a4570|5e2d52)\b/i;
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  for (const p of walk("src").filter((p) => /\.(tsx|ts|css)$/.test(p) && !p.includes("/admin/"))) {
    const s = readFileSync(p, "utf8");
    const lines = s.split("\n").filter((l) => banned.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l));
    assert.equal(lines.length, 0, `${p}: ${lines[0]?.trim().slice(0, 120)}`);
  }
});

test("lessons keep green for a right answer, on their own token", () => {
  assert.match(css, /--correct: #[0-9a-fA-F]{6};/);
  for (const f of ["src/components/learn/LessonChrome.tsx", "src/components/learn/blocks/SortBlock.tsx"]) {
    assert.match(readFileSync(f, "utf8"), /var\(--correct\)/, f);
  }
});
