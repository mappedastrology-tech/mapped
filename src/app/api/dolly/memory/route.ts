import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { FALLBACK_MODEL, THINKING_OFF } from "@/lib/aiModel";
import { getAuthedContext } from "@/lib/apiAuth";

import { withCors, corsPreflight } from "@/lib/cors";
import { withoutCrisisTurns } from "@/lib/crisis";
export const runtime = "nodejs";

/**
 * POST /api/dolly/memory
 *
 * Folds the latest conversation turns into a small, evolving per-user memory
 * summary (stored in the dolly_memory table), so Dolly remembers what's going
 * on in someone's life across sessions. Called fire-and-forget by the client
 * after each assistant reply. Uses the cheap/fast model.
 */

interface Turn {
  role: "user" | "assistant";
  content: string;
}

async function handlePOST(request: NextRequest) {
  const ctx = await getAuthedContext(request);
  if (!ctx) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  const { userId, supabase } = ctx;

  let recent: Turn[] = [];
  try {
    const body = (await request.json()) as { recentMessages?: Turn[] };
    recent = Array.isArray(body.recentMessages) ? body.recentMessages.slice(-8) : [];
    // Crisis messages never reach the memory, on any tier.
    recent = withoutCrisisTurns(recent.filter((t) => t && typeof t.content === "string"));
  } catch {
    return new Response(JSON.stringify({ error: "Bad request" }), { status: 400 });
  }
  // Only the user's own words matter for life-context; skip if nothing to learn.
  const userText = recent.filter((t) => t.role === "user").map((t) => t.content).join("\n").trim();
  if (!userText) return new Response(JSON.stringify({ ok: true, skipped: true }), { status: 200 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return new Response(JSON.stringify({ error: "AI unavailable" }), { status: 503 });

  // Load the existing summary.
  let existing = "";
  try {
    const { data } = await supabase.from("dolly_memory").select("summary").eq("user_id", userId).maybeSingle();
    existing = (data?.summary as string) || "";
  } catch { /* table may not exist yet */ }

  const transcript = recent.map((t) => `${t.role === "user" ? "User" : "Dolly"}: ${t.content}`).join("\n");

  const prompt = `You maintain a compact memory of a person for their astrology guide, Dolly. Update the memory with anything durable and personal from the latest exchange — their situation, relationships (names/roles), work, ongoing struggles, goals, and preferences. Keep ONLY lasting facts and themes; drop small talk, one-off astrology questions, and anything ephemeral. Never record anything about suicide, self-harm, wanting to die, abuse or feeling unsafe at home, eating or not eating, or any other crisis, and remove any such line already in the existing memory. Write it as a tight bulleted list, at most ~12 short bullets, newest context folded in. If nothing new and durable came up, return the existing memory unchanged.

EXISTING MEMORY:
${existing || "(none yet)"}

LATEST EXCHANGE:
${transcript}

Return ONLY the updated memory (bullets), no preamble.`;

  // Another background call — this one updates what Dolly remembers. Over
  // budget it simply doesn't run; the memory keeps its previous contents.
  const { checkAiBudget, recordAiUsage } = await import("@/lib/ai/budget");
  const { guardAiConsent } = await import("@/lib/ai/consent");
  // Consent before the request leaves us (Guideline 5.1.2(i)). Separate
  // from the budget check above: that one says "not right now", this one
  // says "not until you have said yes".
  const consentRefusal = await guardAiConsent(userId);
  if (consentRefusal) return consentRefusal;
  const verdict = await checkAiBudget(userId);
  if (!verdict.allowed) return new Response(JSON.stringify({ ok: true, skipped: true }), { status: 200 });

  try {
    const client = new Anthropic({ apiKey });
    const msg = await client.messages.create({
      thinking: THINKING_OFF,
      model: FALLBACK_MODEL,
      max_tokens: 500,
      messages: [{ role: "user", content: prompt }],
    });
    await recordAiUsage({ userId, route: "dolly-memory", model: msg.model || FALLBACK_MODEL, usage: msg.usage });
    const summary = msg.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim()
      .slice(0, 4000);
    if (summary) {
      await supabase
        .from("dolly_memory")
        .upsert({ user_id: userId, summary, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err) {
    console.error("[dolly/memory] failed:", err instanceof Error ? err.message : String(err));
    return new Response(JSON.stringify({ error: "Failed" }), { status: 500 });
  }
}

export const POST = withCors(handlePOST);
export const OPTIONS = corsPreflight;
