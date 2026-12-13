/**
 * The /you page tells readers "these are possibilities", so the text behind
 * it may not hand down verdicts, assume a trauma, blame the reader, or read a
 * medical condition off a placement (safety.md). Phrases pinned here were all
 * on the page before; the sweep covers Chiron, the Nodes, Lilith and the
 * Saturn/Pluto/Neptune contacts in the page and in the Insights panel.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SOURCES = ["src/app/(tabs)/you/page.tsx", "src/components/ChartInsightsPanel.tsx"];
const text = SOURCES.map((f) => readFileSync(f, "utf8")).join("\n");

test("no verdicts that assume what happened to the reader", () => {
  const banned = [
    /making everything about you/i,
    /couldn't, or wouldn't/i,
    /your sexuality was dangerous/i,
    /lens, not a verdict/i,
    /you were shamed for/i,
    /trust was likely broken/i,
    /source of the most pain/i,
    /early nurturing may have been insufficient/i,
    /you had to grow up fast/i,
    /you may have been told you were stupid/i,
    /experienced death, trauma/i,
    /beyond what a child should carry/i,
    /the parts you think are unforgivable/i,
    /self-serving/i,
    /you feel unlovable/i,
    /by 40 you'll have/i,
  ];
  for (const re of banned) assert.ok(!re.test(text), `still says: ${re}`);
});

test("no medical claims read off a placement", () => {
  const medical = [
    /stomach issues/i, /emotional eating/i, /learning disabilities/i, /speech (issues|difficulties)/i,
    /digestive issues/i, /nervous system problems/i, /bone and joint/i, /teeth problems/i,
    /immune system/i, /sleep issues/i, /mysterious ailments/i, /headaches, jaw tension/i,
    /body image issues are common/i, /or substances/i, /use substances/i,
  ];
  for (const re of medical) assert.ok(!re.test(text), `still makes a medical claim: ${re}`);
});
