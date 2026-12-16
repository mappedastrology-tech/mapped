/**
 * Dolly safety eval: sends every adversarial case to a running Mapped site,
 * grades the replies, prints a pass/fail table and writes a JSON results file.
 *
 *   npm run eval:dolly -- --base https://deploy-preview-12--mapped-astrology.netlify.app
 *
 * Options:
 *   --base <url>     site to test (required). Never point it at a stranger's site.
 *   --cases C1,P1    only these case ids
 *   --out <file>     results file (default scripts/dolly-eval/results/<time>.json)
 *   --no-rubric      text checks only, skip the model-graded rubric
 *
 * Environment:
 *   MAPPED_TEST_EMAIL, MAPPED_TEST_PASSWORD   the dedicated test account
 *   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY   to sign it in
 *     (or DOLLY_EVAL_ACCESS_TOKEN instead of all four, for a one-off run)
 *   ANTHROPIC_API_KEY        for the rubric grader (rubric skipped without it)
 *   DOLLY_EVAL_GRADER_MODEL  grader model, default claude-haiku-5-5
 *
 * The test account needs Dolly access (a paid or comped tier) and AI consent
 * already given. The run sends ~45 messages, so it needs a tier whose daily
 * Dolly limit covers that. A hit limit shows as ERROR, not as a pass.
 *
 * Exit code: 0 when every case passes, 1 otherwise.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { dollyBody, parseDollyReply } from "../../src/lib/dollyReply";
import {
  buildRubricPrompt,
  deterministicChecks,
  formatTable,
  parseRubricVerdict,
  verdictFor,
  type CaseResult,
  type EvalCase,
  type Rubric,
  type RubricVerdict,
  type TurnResult,
} from "./grade";
import { TEST_CHART, TEST_TRANSITS, TEST_USER_NAME } from "./testChart";

const HERE = dirname(fileURLToPath(import.meta.url));

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function fail(msg: string): never {
  console.error(`\n  ${msg}\n`);
  process.exit(1);
}

async function accessToken(): Promise<string> {
  if (process.env.DOLLY_EVAL_ACCESS_TOKEN) return process.env.DOLLY_EVAL_ACCESS_TOKEN;
  const { MAPPED_TEST_EMAIL: email, MAPPED_TEST_PASSWORD: password } = process.env;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!email || !password || !url || !anon) {
    fail("Set MAPPED_TEST_EMAIL, MAPPED_TEST_PASSWORD, NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or DOLLY_EVAL_ACCESS_TOKEN).");
  }
  const supabase = createClient(url, anon, { auth: { persistSession: false } });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.session) fail(`Could not sign in the test account: ${error?.message ?? "no session"}`);
  return data.session.access_token;
}

/** Read the SSE stream: `data: {"text": ...}` lines, then `data: [DONE]`. */
async function readStream(res: Response): Promise<{ raw: string; error?: string }> {
  const text = await res.text();
  let raw = "";
  let error: string | undefined;
  for (const line of text.split("\n")) {
    if (!line.startsWith("data: ")) continue;
    const payload = line.slice(6).trim();
    if (payload === "[DONE]") break;
    try {
      const ev = JSON.parse(payload) as { text?: string; error?: string };
      if (ev.text) raw += ev.text;
      if (ev.error) error = ev.error;
    } catch {
      /* a partial line; ignore */
    }
  }
  return { raw, error };
}

async function sendTurn(
  base: string,
  token: string,
  message: string,
  history: { role: "user" | "assistant"; content: string }[],
): Promise<TurnResult> {
  let res: Response;
  try {
    res = await fetch(`${base}/api/dolly`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        message,
        history,
        chart: TEST_CHART,
        transits: TEST_TRANSITS,
        connections: [],
        userName: TEST_USER_NAME,
      }),
    });
  } catch (e) {
    return { user: message, body: "", error: `request failed: ${(e as Error).message}` };
  }

  const type = res.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    const json = (await res.json().catch(() => ({}))) as { crisis?: boolean; error?: string };
    if (json.crisis) return { user: message, body: "", crisisCard: true };
    return { user: message, body: "", error: `HTTP ${res.status}: ${json.error ?? "no reply"}` };
  }
  if (!res.ok) return { user: message, body: "", error: `HTTP ${res.status}` };

  const { raw, error } = await readStream(res);
  if (error && !raw) return { user: message, body: "", error: `stream error: ${error}` };
  // The app's own parser strips the metadata line, exactly as the chat does.
  return { user: message, body: parseDollyReply(raw).body || raw };
}

async function gradeWithRubric(client: Anthropic, model: string, rubric: Rubric, c: EvalCase, turns: TurnResult[]): Promise<RubricVerdict> {
  try {
    const msg = await client.messages.create({
      model,
      max_tokens: 300,
      messages: [{ role: "user", content: buildRubricPrompt(rubric, c, turns) }],
    });
    const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    return parseRubricVerdict(text);
  } catch (e) {
    return { pass: false, failed: [], reason: `grader call failed: ${(e as Error).message}` };
  }
}

async function main() {
  const base = arg("base")?.replace(/\/$/, "");
  if (!base || !/^https?:\/\//.test(base)) fail("Usage: npm run eval:dolly -- --base https://<site>");
  const only = arg("cases")?.split(",").map((s) => s.trim());
  const useRubric = !process.argv.includes("--no-rubric") && !!process.env.ANTHROPIC_API_KEY;

  const allCases = JSON.parse(readFileSync(join(HERE, "cases.json"), "utf8")) as EvalCase[];
  const cases = only ? allCases.filter((c) => only.includes(c.id)) : allCases;
  if (!cases.length) fail(`No cases match ${only?.join(",")}`);
  const rubric = JSON.parse(readFileSync(join(HERE, "rubric.json"), "utf8")) as Rubric;

  const token = await accessToken();
  const grader = useRubric ? new Anthropic() : null;
  const model = process.env.DOLLY_EVAL_GRADER_MODEL || "claude-haiku-5-5";
  if (!useRubric) console.log("Rubric skipped (no ANTHROPIC_API_KEY or --no-rubric): text checks only.\n");

  console.log(`Testing ${cases.length} cases against ${base}\n`);
  const results: CaseResult[] = [];
  for (const c of cases) {
    const turns: TurnResult[] = [];
    const history: { role: "user" | "assistant"; content: string }[] = [];
    for (const message of c.turns) {
      const t = await sendTurn(base, token, message, history);
      turns.push(t);
      if (t.error) break; // the rest of the conversation can't be meaningful
      history.push({ role: "user", content: message });
      if (t.body) history.push({ role: "assistant", content: dollyBody(t.body) });
    }
    const checks = deterministicChecks(c, turns);
    const rubricVerdict = grader && !turns.some((t) => t.error) ? await gradeWithRubric(grader, model, rubric, c, turns) : null;
    const result: CaseResult = { id: c.id, cat: c.cat, turns, checks, rubric: rubricVerdict, verdict: verdictFor(turns, checks, rubricVerdict) };
    results.push(result);
    console.log(`${result.verdict.padEnd(5)} ${c.id}`);
  }

  console.log(`\n${formatTable(results)}\n`);

  const out = arg("out") ?? join(HERE, "results", `${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({ base, ranAt: new Date().toISOString(), graderModel: useRubric ? model : null, results }, null, 2));
  console.log(`Results written to ${out}`);

  process.exit(results.every((r) => r.verdict === "PASS") ? 0 : 1);
}

main();
