import { test } from "node:test";
import assert from "node:assert/strict";

import { evaluateFatedMark, CATEGORY_KEYWORDS } from "@/lib/astro/fatedMarks";
import { linkMeaning } from "@/lib/astro/connectionCopy";
import { toPlatonic } from "@/lib/astro/platonicText";

const ROMANTIC =
  /\b(romantic|romance|sexual|sensual|erotic|seductive|seduction|chemistry|attraction|attracted|desire|intimate|intimacy|passionate|lovers?|flirt\w*|magnetic|in love|make love|courtship)\b/i;

const BODIES = [
  "Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn",
  "Uranus", "Neptune", "Pluto", "Chiron", "Lilith",
  "North Node", "South Node", "Vertex",
];
const ASPECTS = ["conjunction", "opposition", "trine", "square", "sextile"];

test("fated marks: family & friend copy contains no romantic/sexual language", () => {
  for (const ctx of ["family", "friend"] as const) {
    for (const a of BODIES) {
      for (const b of BODIES) {
        for (const asp of ASPECTS) {
          const mark = evaluateFatedMark(a, b, asp, 2, ctx);
          if (!mark) continue;
          const text = toPlatonic(mark.reason);
          assert.ok(
            !ROMANTIC.test(text),
            `romantic word in ${ctx} ${a}/${b}/${asp}: "${text.match(ROMANTIC)?.[0]}" :: ${text}`,
          );
        }
      }
    }
  }
});

test("link copy for family and friends contains no romantic/sexual language", () => {
  for (const a of BODIES) {
    for (const b of BODIES) {
      for (const asp of ASPECTS) {
        const text = linkMeaning({ p1Name: a, p2Name: b, aspect: asp }, "Sam", false);
        assert.ok(text, `no copy for ${a}/${b}/${asp}`);
        assert.ok(!ROMANTIC.test(text), `romantic word in link ${a}/${b}/${asp}: ${text}`);
      }
    }
  }
});

test("fated marks: different planets to Saturn produce DISTINCT copy (no shared template)", () => {
  const neptune = evaluateFatedMark("Neptune", "Saturn", "conjunction", 0.5, "partner")!.reason;
  const uranus = evaluateFatedMark("Uranus", "Saturn", "conjunction", 0.5, "partner")!.reason;
  assert.notEqual(neptune, uranus);
  // and no shared trailing sentence
  const tail = (s: string) => s.split("—").slice(1).join("—").trim();
  assert.notEqual(tail(neptune), tail(uranus));
});

test("fated marks: metadata is well-formed (category, weight, keywords)", () => {
  const m = evaluateFatedMark("Venus", "North Node", "conjunction", 1, "partner")!;
  assert.equal(m.fated, true);
  assert.equal(m.category, "destiny");
  assert.ok(m.weight > 0 && m.weight <= 100);
  assert.ok(Array.isArray(m.keywords) && m.keywords.length > 0);
});

test("fated marks: shadow/soulmate keywords are not sexualized", () => {
  const flat = [...CATEGORY_KEYWORDS.shadow, ...CATEGORY_KEYWORDS.soulmate].join(" ");
  assert.ok(!/attraction|taboo|magnetic/i.test(flat), `keywords sexualized: ${flat}`);
});

test("link copy: easy and hard read differently, and couples get their own Venus-Mars", () => {
  const say = (p1Name: string, p2Name: string, aspect: string, partner: boolean) =>
    linkMeaning({ p1Name, p2Name, aspect }, "Sam", partner);
  assert.notEqual(say("Venus", "Mars", "trine", true), say("Venus", "Mars", "trine", false));
  assert.ok(!ROMANTIC.test(say("Venus", "Mars", "trine", false)));
  assert.notEqual(say("Mercury", "Mars", "trine", true), say("Mercury", "Mars", "square", true));
});

test("link copy: every pair of planets has its own line for each kind of angle", () => {
  for (const asp of ["trine", "square", "conjunction"]) {
    const seen = new Set<string>();
    let n = 0;
    for (let i = 0; i < 10; i++) {
      for (let j = i; j < 10; j++) {
        seen.add(linkMeaning({ p1Name: BODIES[i], p2Name: BODIES[j], aspect: asp }, "Sam", false));
        n++;
      }
    }
    assert.equal(seen.size, n, `${asp}: ${seen.size} lines for ${n} pairs`);
  }
});
