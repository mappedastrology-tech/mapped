/**
 * A person's own chart is never replaced without them saying so, and never
 * lost half way through an edit.
 *
 * The save functions are run here, not only read: a small stand-in for the
 * database takes the place of lib/supabase, so the order of writes is real.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

type Row = { id: string; user_id: string; name: string };
type Fail = { insert?: boolean; delete?: boolean; select?: boolean };

/** Loads saveChart.ts's own functions around a fake `charts` table. */
function load(rows: Row[], fail: Fail = {}) {
  const log: string[] = [];
  const cleared: string[] = [];
  const err = { message: "connection lost" };
  const from = () => ({
    select: () => ({ eq: (_: string, uid: string) => ({ limit: async () => {
      if (fail.select) return { data: null, error: err };
      return { data: rows.filter((r) => r.user_id === uid), error: null };
    } }) }),
    insert: (row: Omit<Row, "id">) => ({ select: () => ({ single: async () => {
      if (fail.insert) return { data: null, error: err };
      log.push("insert");
      const id = `new-${rows.length}`;
      rows.push({ id, user_id: row.user_id, name: row.name });
      return { data: { id }, error: null };
    } }) }),
    delete: () => ({ eq: (_: string, uid: string) => {
      const run = async (keep?: string) => {
        if (fail.delete) return { error: err };
        log.push("delete");
        for (let i = rows.length - 1; i >= 0; i--) if (rows[i].user_id === uid && rows[i].id !== keep) rows.splice(i, 1);
        return { error: null };
      };
      return { neq: (_c: string, id: string) => run(id), then: (ok: (v: unknown) => void) => run().then(ok) };
    } }),
  });

  // Drop the types and imports, then hand the module its dependencies.
  const source = read("src/lib/saveChart.ts").replace(/^import .*$/gm, "").replace(/^export /gm, "");
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const make = new Function(
    "supabase", "isMissingColumnError", "saveChartSystemPreference", "chartSystemFromChart", "clearCachedChartCopies", "forgetTodaysReading",
    `${js}\nreturn { saveChart, saveChartIfNone, updateChart, hasSavedChart };`,
  );
  const api = make({ from }, () => false, async () => null, () => ({}), (u: string) => cleared.push(u), () => {});
  return { api, log, cleared, rows };
}

const chart = (name: string) => ({ name, birthDate: "1990-01-01", birthTime: "10:00", latitude: 1, longitude: 2, bigThree: {}, planets: [], houses: [], aspects: [] });

test("an edit saves the new chart before it removes the old one", async () => {
  const { api, log, rows, cleared } = load([{ id: "old", user_id: "u", name: "Mine" }, { id: "x", user_id: "someone else", name: "Theirs" }]);
  await api.updateChart("u", chart("Mine, corrected"));
  assert.deepEqual(log, ["insert", "delete"]);
  assert.deepEqual(rows.map((r) => r.name).sort(), ["Mine, corrected", "Theirs"]);
  assert.deepEqual(cleared, ["u"], "today's horoscope would still describe the old chart");
});

test("an edit that can't be saved leaves the old chart alone", async () => {
  const { api, rows } = load([{ id: "old", user_id: "u", name: "Mine" }], { insert: true });
  await assert.rejects(api.updateChart("u", chart("New")));
  assert.deepEqual(rows.map((r) => r.name), ["Mine"]);
});

test("an old chart that won't go away doesn't fail the edit", async () => {
  const { api, rows } = load([{ id: "old", user_id: "u", name: "Mine" }], { delete: true });
  await api.updateChart("u", chart("New"));
  assert.equal(rows.length, 2);
});

test("a chart made before signing in never replaces the person's own", async () => {
  const { api, rows } = load([{ id: "old", user_id: "u", name: "Mine" }]);
  assert.equal(await api.saveChartIfNone("u", chart("A friend")), null);
  assert.deepEqual(rows.map((r) => r.name), ["Mine"]);
});

test("a first chart is saved, and a failed check never guesses", async () => {
  const first = load([]);
  assert.ok(await first.api.saveChartIfNone("u", chart("Mine")));
  assert.equal(first.rows.length, 1);
  const down = load([{ id: "old", user_id: "u", name: "Mine" }], { select: true });
  await assert.rejects(down.api.saveChartIfNone("u", chart("A friend")));
  assert.equal(down.rows.length, 1);
});

test("every sign-in path keeps the person's own chart", () => {
  for (const p of ["src/app/account/page.tsx", "src/app/auth/verify/page.tsx", "src/app/chart/new/page.tsx"]) {
    const src = read(p);
    assert.match(src, /saveChartIfNone\(/, p);
    assert.doesNotMatch(src, /await saveChart\(/, `${p} can still replace a chart unasked`);
  }
});

test("a friend's name doesn't become the account's name", () => {
  assert.match(read("src/app/auth/verify/page.tsx"), /if \(saved && chartData\?\.name/);
});

test("replacing a chart takes a button that says so", () => {
  const src = read("src/app/chart/result/page.tsx");
  assert.match(src, /handleSave\(userId, true\)/);
  assert.match(src, /Use this one as my chart instead/);
  assert.match(src, /Your own chart is still saved/);
});
