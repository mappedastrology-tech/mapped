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
  alike: { timed: true, asks: ["Who on my Connections am I most alike?"] },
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

/** A bare page that runs the questions in order. It holds no key: that comes after the # in the address, which is never sent or logged. */
export async function GET() {
  const asks = Object.fromEntries(Object.entries(CHATS).map(([k, c]) => [k, c.asks]));
  return new Response(`<!doctype html><title>Compare</title><main><p id=sum>Ready. 0 cents</p>
${["new:alike", "new:alike "].map((p) => `<button data-p="${p}">Run ${p}</button>`).join(" ")}<div id=out></div></main><script>
const A=${JSON.stringify(asks)},key=location.hash.slice(1),out=document.getElementById("out"),sum=document.getElementById("sum");
let total=+(localStorage.cmpTotal||0);const say=(t)=>{const p=document.createElement("pre");p.style.whiteSpace="pre-wrap";p.textContent=t;out.append(p)};
const cents=(u)=>u?(u.input_tokens*2+u.output_tokens*10+u.cache_read_input_tokens*.2+u.cache_creation_input_tokens*4)/1e4:0;
async function run(version,chat,max){const answers=[];for(let turn=0;turn<(max||A[chat].length);turn++){
 if(total>93){say("STOPPED at "+total.toFixed(1)+" cents");return}
 sum.textContent="Asking "+version+" "+chat+" "+turn;const t0=Date.now();
 const r=await fetch(location.pathname,{method:"POST",headers:{"x-key":key,"content-type":"application/json"},body:JSON.stringify({version,chat,turn,answers})});
 const raw=await r.text();let txt="",end=null,err="";for(const l of raw.split("\\n")){if(!l.startsWith("data: {"))continue;const j=JSON.parse(l.slice(6));txt+=j.text||"";if(j.error)err=j.error;if("used" in j)end=j}
 if(!r.ok||err||!end){say("PROBLEM "+r.status+" "+(err||raw.slice(0,200)));return}
 const c=end.used.reduce((n,x)=>n+cents(x.usage),0);total+=c;localStorage.cmpTotal=total;const i=txt.indexOf("\\n\\n");const body=txt[0]==="{"?txt.slice(i+2):txt;answers.push(body);
 say("## "+version+" "+chat+" "+turn+" | "+c.toFixed(2)+"c | "+((Date.now()-t0)/1000).toFixed(0)+"s | "+JSON.stringify(end.used.map(x=>x.usage?[x.usage.input_tokens,x.usage.cache_read_input_tokens,x.usage.cache_creation_input_tokens,x.usage.output_tokens]:x.model))+" | opened "+end.opened.join(";")+"\\nQ: "+A[chat][turn]+"\\n"+txt)}}
for(const b of document.querySelectorAll("button"))b.onclick=async()=>{b.disabled=true;for(const p of b.dataset.p.trim().split(",")){const [v,c,m]=p.split(":");await run(v,c,+m||0)}sum.textContent="Finished "+b.dataset.p+". "+total.toFixed(1)+" cents in all"};
</script>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
