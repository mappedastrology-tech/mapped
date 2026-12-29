import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { FALLBACK_MODEL, THINKING_OFF } from "@/lib/aiModel";
import { getAuthedContext } from "@/lib/apiAuth";
import { dollyBody } from "@/lib/dollyReply";
import { readTitleReply } from "@/lib/dollyTopics";

import { withCors, corsPreflight } from "@/lib/cors";
export const runtime = "nodejs";

/**
 * POST /api/dolly/summarize
 * Returns a short (3–6 word) title summarizing what a Dolly chat is about, so
 * the history list is scannable. Uses the cheap/fast model; the client caches
 * the result so this is called at most once per conversation.
 *
 * The same reply names the folder the chat belongs in, so sorting the chats
 * costs a few words on a call that was being made anyway.
 */
interface Turn { role: "user" | "assistant"; content: string }

async function handlePOST(request: NextRequest) {
  const ctx = await getAuthedContext(request);
  if (!ctx) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

  let msgs: Turn[] = [];
  try {
    const body = (await request.json()) as { messages?: Turn[] };
    msgs = Array.isArray(body.messages) ? body.messages.slice(0, 12) : [];
  } catch {
    return new Response(JSON.stringify({ error: "Bad request" }), { status: 400 });
  }

  // Strip Dolly's leading meta line here too, not only on the client. Replies
  // are stored with it, so anything summarising a raw conversation would be
  // titling a row of JSON — and a title is the one thing the user reads before
  // deciding whether to open the chat.
  const text = msgs
    .filter((t) => t?.content)
    .map((t) => `${t.role === "user" ? "User" : "Dolly"}: ${t.role === "assistant" ? dollyBody(t.content) : t.content}`)
    .join("\n")
    .trim();
  if (!text) return new Response(JSON.stringify({ summary: "" }), { status: 200 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return new Response(JSON.stringify({ summary: "" }), { status: 200 });

  // This is a background call that titles a chat the user already had, so an
  // over-budget account gets an empty title rather than an error — the client
  // falls back to a generic label, and nothing on screen looks broken.
  const { checkAiBudget, recordAiUsage } = await import("@/lib/ai/budget");
  const { guardAiConsent } = await import("@/lib/ai/consent");
  // Consent before the request leaves us (Guideline 5.1.2(i)). Separate
  // from the budget check above: that one says "not right now", this one
  // says "not until you have said yes".
  const consentRefusal = await guardAiConsent(ctx.userId);
  if (consentRefusal) return consentRefusal;
  const verdict = await checkAiBudget(ctx.userId);
  if (!verdict.allowed) return new Response(JSON.stringify({ summary: "" }), { status: 200 });

  const prompt = `File this chat from an astrology app. Reply with ONE line in exactly this form:
folder | title

folder is one word:
- tarot: tarot or oracle cards they pulled or asked about
- connections: another person in their life, or a relationship
- chart: themselves, their birth chart, numerology, human design or their own patterns
- sky: today, the moon, transits, retrogrades or what is coming up
- other: anything else
Choose by what they came to talk about, not by what the answer mentions in passing.

title is 3 to 6 words on their topic or question. Natural capitalization, no quotes, no punctuation at the end.

${text}

Return ONLY that one line.`;

  try {
    const client = new Anthropic({ apiKey });
    const resp = await client.messages.create({
      thinking: THINKING_OFF,
      model: FALLBACK_MODEL,
      max_tokens: 32,
      messages: [{ role: "user", content: prompt }],
    });
    await recordAiUsage({ userId: ctx.userId, route: "dolly-summarize", model: resp.model || FALLBACK_MODEL, usage: resp.usage });
    const { summary, topic } = readTitleReply(
      resp.content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join(" "),
    );
    return new Response(JSON.stringify({ summary, topic }), { status: 200 });
  } catch {
    return new Response(JSON.stringify({ summary: "" }), { status: 200 });
  }
}

export const POST = withCors(handlePOST);
export const OPTIONS = corsPreflight;
