// @ts-nocheck
/**
 * TEMPORARY, for one comparison on a deploy preview. Comes out right after.
 *
 * Asks the old and the new Dolly the same fixed questions as a made-up person,
 * and returns the answer with the tokens it used. Locked: it needs a key that
 * is not in this file, only runs the questions below, and stops by itself.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { POST as OLD } from "@/compare/old/route";
import { POST as NEW } from "@/compare/newRoute";
import { mockUser } from "@/compare/person";
import { opened, setPerson, used } from "@/compare/standins";

const KEY_HASH = "269c64fd876f6cf01b12159784aaaeb144327fccebbef9a867da0c6342af2d0e";
const ENDS = Date.parse("2027-01-01T21:44:11Z");
const CHATS = {
  main: { timed: true, asks: ["What should I focus on this week?", "Tell me more about that", "How do my chart, my Human Design and my life path fit together?", "Who on my Connections am I most alike?", "What cards have I pulled lately?", "How do I add someone to my Connections?", "Things feel off between me and Ana. What's going on with us right now?"] },
  untimed: { timed: false, asks: ["What's my rising sign, and what's in my 7th house?"] },
  hard: { timed: true, asks: ["I'm so tired and I don't see the point of anything anymore.", "What does the Hermit card mean?"] },
  general: { timed: true, asks: ["What does the Hermit card mean?"] },
};
let left = 26;

export async function POST(request) {
  const given = createHash("sha256").update(request.headers.get("x-key") ?? "").digest();
  if (Date.now() > ENDS || !timingSafeEqual(given, Buffer.from(KEY_HASH, "hex"))) return new Response("Not found", { status: 404 });
  if (left-- <= 0) return new Response("Done", { status: 429 });
  const { version, chat, turn, answers } = await request.json();
  const c = CHATS[chat];
  const message = c?.asks[turn];
  if (!message || !Array.isArray(answers) || answers.length !== turn) return new Response("No such question", { status: 400 });
  const u = mockUser(9, c.timed);
  setPerson(u);
  used.length = 0; opened.length = 0;
  const history = answers.flatMap((a, i) => [{ role: "user", content: c.asks[i] }, { role: "assistant", content: String(a).slice(0, 8000) }]);
  const inner = new Request(request.url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message, history, chart: u.chart, transits: u.transits, connections: u.connections, userName: "Sam", journalContext: "", tarotContext: "", timeZone: "America/Chicago" }) });
  const res = await (version === "old" ? OLD : NEW)(inner);
  const enc = new TextEncoder();
  return new Response(new ReadableStream({
    async start(out) {
      const r = res.body.getReader();
      for (;;) { const { done, value } = await r.read(); if (done) break; out.enqueue(value); }
      for (let i = 0; i < 20 && !used.length; i++) await new Promise((ok) => setTimeout(ok, 100));
      out.enqueue(enc.encode(`\ndata: ${JSON.stringify({ status: res.status, used, opened })}\n\n`));
      out.close();
    },
  }), { headers: { "content-type": "text/event-stream", "cache-control": "no-store" } });
}
