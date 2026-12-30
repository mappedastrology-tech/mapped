/**
 * Reads the AI replies our own routes stream as "data: {...}" lines.
 *
 * The network cuts a stream wherever it likes, so a line can arrive in two
 * halves. The old loops parsed each piece on its own and threw the halves
 * away, which dropped words out of the middle of a reply. This keeps the
 * unfinished end until the rest of it comes.
 */
export async function* readEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<{ text?: string; error?: string }> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let held = "";
  while (true) {
    const { done, value } = await reader.read();
    held += done ? decoder.decode() : decoder.decode(value, { stream: true });
    const lines = held.split("\n");
    held = done ? "" : lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const data = line.slice(6).trim();
      if (data === "[DONE]") return;
      try { yield JSON.parse(data); } catch { /* not one of ours */ }
    }
    if (done) return;
  }
}
