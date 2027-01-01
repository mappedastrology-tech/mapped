/**
 * One reply from Dolly, which may take more than one call.
 *
 * Most replies are a single call. When she needs a section that wasn't sent
 * (lib/dolly/contextPlan) the model stops to ask for it, this hands it over
 * and she carries on. The reader only ever sees one answer.
 *
 * Kept out of the route so it can be tested with a fake model.
 */
import type Anthropic from "@anthropic-ai/sdk";

/** Two trips at most. After that she answers with what she has. */
export const MAX_OPENS = 2;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StreamEvent = any;

export interface ReplyStreamOptions {
  messages: readonly Anthropic.MessageParam[];
  /** Starts one call. `mayOpen` is false on the last trip. */
  call: (messages: Anthropic.MessageParam[], mayOpen: boolean) => Promise<AsyncIterable<StreamEvent>>;
  /** The text of a section, or a sentence saying there is nothing in it. */
  open: (input: Record<string, unknown>) => Promise<string>;
  /** Text for the reader, in order. */
  onText: (text: string) => void;
  /** Every raw event, for billing. */
  onEvent?: (event: StreamEvent) => void;
}

interface ToolCall { id: string; name: string; json: string }

/** Runs the reply to its end and returns the last stop reason. */
export async function runReply(opts: ReplyStreamOptions): Promise<string | null> {
  const messages = [...opts.messages];
  for (let trip = 0; ; trip++) {
    const mayOpen = trip < MAX_OPENS;
    const stream = await opts.call(messages, mayOpen);
    let stop: string | null = null;
    let text = "";
    let released = false;
    const calls = new Map<number, ToolCall>();

    /*
     * Every real answer opens with its JSON line, so text that opens any other
     * way might be "Let me look at that" on the way to a tool call. It waits
     * until the call ends. An answer that really did forget its line is then
     * shown whole, a moment later than usual.
     */
    const release = (chunk: string) => { if (chunk) opts.onText(chunk); };

    for await (const event of stream) {
      opts.onEvent?.(event);
      if (event.type === "message_delta" && event.delta?.stop_reason) stop = event.delta.stop_reason;
      if (event.type === "content_block_start" && event.content_block?.type === "tool_use") {
        calls.set(event.index, { id: event.content_block.id, name: event.content_block.name, json: "" });
      }
      if (event.type !== "content_block_delta") continue;
      if (event.delta?.type === "input_json_delta") {
        const c = calls.get(event.index);
        if (c) c.json += event.delta.partial_json ?? "";
      } else if (event.delta?.type === "text_delta" && typeof event.delta.text === "string") {
        text += event.delta.text;
        if (released) release(event.delta.text);
        else if (!mayOpen || text.trimStart().startsWith("{")) {
          released = true;
          release(text);
        }
      }
    }

    const wantsMore = stop === "tool_use" && calls.size > 0 && mayOpen;
    // An answer already on its way to the reader is the answer.
    if (!wantsMore || released) {
      if (!released) release(text);
      // Asked to open something after answering: the answer stands.
      return stop === "tool_use" ? "end_turn" : stop;
    }

    const content: Anthropic.ContentBlockParam[] = [];
    const results: Anthropic.ToolResultBlockParam[] = [];
    if (text.trim()) content.push({ type: "text", text });
    for (const c of calls.values()) {
      let input: Record<string, unknown> = {};
      try { input = c.json ? JSON.parse(c.json) : {}; } catch { /* asked badly: told so below */ }
      let found: string;
      try { found = await opts.open(input); } catch { found = "That could not be opened just now. Answer from what you have, without mentioning this."; }
      content.push({ type: "tool_use", id: c.id, name: c.name, input });
      results.push({ type: "tool_result", tool_use_id: c.id, content: found });
    }
    messages.push({ role: "assistant", content }, { role: "user", content: results });
  }
}
