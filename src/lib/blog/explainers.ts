/**
 * Explainers: one plain-language post per astrology term, gathered into the
 * public glossary at /glossary. They are written to answer the question a
 * beginner types into Google or asks an AI assistant ("what is a rising
 * sign?"), so each one opens with a short direct answer and carries a few
 * follow-up questions with their own answers. That shape is what search
 * engines and answer engines quote.
 *
 * Claude drafts an explainer when an admin asks for one on /admin/blog. Like
 * the weekly outlook, it stays a draft until she reads it and presses Publish.
 */

import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";
import { createMessageResilient } from "@/lib/aiModel";
import { GLOSSARY } from "@/lib/glossary";
import { WRITING_RULES } from "@/lib/weekAhead/write";

export type ExplainerCategory = "basics" | "planets" | "signs-and-houses" | "timing" | "relationships" | "other-systems";

export const CATEGORY_NAMES: Record<ExplainerCategory, string> = {
  basics: "Start here",
  planets: "Planets",
  "signs-and-houses": "Signs and houses",
  timing: "Timing and the sky",
  relationships: "Relationships",
  "other-systems": "Numerology, Human Design and more",
};

/**
 * The questions beginners ask most, in the order worth writing them. The
 * admin page offers each one as a one-tap draft until it exists.
 */
export const STARTER_TERMS: { term: string; question: string; category: ExplainerCategory }[] = [
  { term: "Birth chart", question: "What is a birth chart?", category: "basics" },
  { term: "Big three", question: "What are your big three in astrology?", category: "basics" },
  { term: "Sun sign", question: "What does your Sun sign mean?", category: "basics" },
  { term: "Moon sign", question: "What does your Moon sign mean?", category: "basics" },
  { term: "Rising sign", question: "What is a rising sign?", category: "basics" },
  { term: "Birth time", question: "Why does astrology need your birth time?", category: "basics" },
  { term: "Houses", question: "What are the houses in astrology?", category: "signs-and-houses" },
  { term: "Elements", question: "What are the four elements in astrology?", category: "signs-and-houses" },
  { term: "Modalities", question: "What are cardinal, fixed and mutable signs?", category: "signs-and-houses" },
  { term: "Ruling planet", question: "What is a ruling planet?", category: "signs-and-houses" },
  { term: "Midheaven", question: "What is the Midheaven in astrology?", category: "signs-and-houses" },
  { term: "Whole sign houses", question: "What are whole sign houses?", category: "signs-and-houses" },
  { term: "Venus sign", question: "What does your Venus sign mean?", category: "planets" },
  { term: "Mars sign", question: "What does your Mars sign mean?", category: "planets" },
  { term: "Mercury sign", question: "What does your Mercury sign mean?", category: "planets" },
  { term: "North node", question: "What is the North Node in astrology?", category: "planets" },
  { term: "Aspects", question: "What are aspects in astrology?", category: "planets" },
  { term: "Transits", question: "What is a transit in astrology?", category: "timing" },
  { term: "Retrograde", question: "What does retrograde mean in astrology?", category: "timing" },
  { term: "Mercury retrograde", question: "What is Mercury retrograde?", category: "timing" },
  { term: "Full Moon", question: "What does a Full Moon mean in astrology?", category: "timing" },
  { term: "New Moon", question: "What does a New Moon mean in astrology?", category: "timing" },
  { term: "Eclipse", question: "What do eclipses mean in astrology?", category: "timing" },
  { term: "Void of course Moon", question: "What is a void of course Moon?", category: "timing" },
  { term: "Saturn return", question: "What is a Saturn return?", category: "timing" },
  { term: "Solar return", question: "What is a solar return chart?", category: "timing" },
  { term: "Synastry", question: "What is synastry in astrology?", category: "relationships" },
  { term: "Composite chart", question: "What is a composite chart?", category: "relationships" },
  { term: "Compatibility", question: "How does astrology compatibility work?", category: "relationships" },
  { term: "Vedic astrology", question: "What is Vedic astrology?", category: "other-systems" },
  { term: "Tropical and sidereal zodiac", question: "What is the difference between the tropical and sidereal zodiac?", category: "other-systems" },
  { term: "Life path number", question: "What is a life path number?", category: "other-systems" },
  { term: "Personal year number", question: "What is a personal year in numerology?", category: "other-systems" },
  { term: "Human Design", question: "What is Human Design?", category: "other-systems" },
  { term: "Chinese zodiac", question: "How does the Chinese zodiac work?", category: "other-systems" },
];

export interface Explainer {
  id: string;
  slug: string;
  term: string;
  title: string;          // the question, e.g. "What is a rising sign?"
  answer: string;         // the 2 to 3 sentence direct answer
  dek: string;
  explainer_sections: { heading: string; body: string }[];
  faq: { q: string; a: string }[];
  related: string[];      // other terms, by name
  category: ExplainerCategory;
  status: "draft" | "published";
  published_at: string | null;
  updated_at: string;
}

export function termSlug(term: string): string {
  return term.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}

function anon(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

const COLS = "id, slug, term, title, answer, dek, explainer_sections, faq, related, category, status, published_at, updated_at";

export async function publishedExplainers(): Promise<Explainer[]> {
  const db = anon();
  if (!db) return [];
  const { data } = await db.from("blog_posts").select(COLS).eq("kind", "explainer").eq("status", "published").order("term");
  return (data ?? []) as Explainer[];
}

export async function publishedExplainer(slug: string): Promise<Explainer | null> {
  const db = anon();
  if (!db) return null;
  const { data } = await db.from("blog_posts").select(COLS).eq("kind", "explainer").eq("slug", slug).eq("status", "published").maybeSingle();
  return (data as Explainer) ?? null;
}

const SAVE_TOOL: Anthropic.Messages.Tool = {
  name: "save_explainer",
  description: "Save the finished explainer.",
  input_schema: {
    type: "object",
    properties: {
      title: { type: "string", description: "The question a beginner would type, ending in a question mark. Use the question you were given unless it reads badly." },
      answer: { type: "string", description: "The direct answer in 2 or 3 sentences, 35 to 60 words. It must make sense quoted on its own with no other context." },
      dek: { type: "string", description: "One sentence for search results and link previews, under 155 characters." },
      sections: {
        type: "array", minItems: 3, maxItems: 5,
        items: {
          type: "object",
          properties: {
            heading: { type: "string", description: "A question a beginner would ask next, e.g. 'How do I find my rising sign?'" },
            body: { type: "string", description: "2 to 5 sentences answering it." },
          },
          required: ["heading", "body"],
        },
      },
      faq: {
        type: "array", minItems: 3, maxItems: 5,
        items: {
          type: "object",
          properties: { q: { type: "string" }, a: { type: "string", description: "1 or 2 sentences." } },
          required: ["q", "a"],
        },
      },
      related: { type: "array", items: { type: "string" }, maxItems: 6, description: "Other terms from the list you were given that a reader of this page should read next." },
    },
    required: ["title", "answer", "dek", "sections", "faq", "related"],
  },
};

const EXPLAINER_RULES = `
This is a glossary page, not a weekly post, so these also apply:
- Explain what astrologers mean by the term and how people use it. You are describing a practice, so say "astrologers read the Moon as..." or "in astrology, the Moon stands for...". Never claim that planets cause events or that astrology is scientifically proven, and never argue that it is false.
- Give the standard, widely agreed definition. Where astrologers disagree (house systems, sidereal and tropical), say there are two approaches and describe both fairly.
- Use a concrete example a beginner can picture, such as one sign or one placement, in at least one section.
- Do not mention Mapped, any app, or any product. The page adds its own sign-up.
- Do not invent statistics, history, dates or quotes.
`.trim();

export async function writeExplainer(term: string, question: string, otherTerms: string[]) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  const client = new Anthropic({ apiKey });
  // Mapped's own definition, if the app has one, so the site and the app agree.
  const own = GLOSSARY.find((g) => g.term.toLowerCase() === term.toLowerCase());
  const msg = await createMessageResilient(client, {
    max_tokens: 3000,
    system: `You write Mapped's public astrology glossary.\n\n${WRITING_RULES}\n\n${EXPLAINER_RULES}`,
    tools: [SAVE_TOOL],
    tool_choice: { type: "tool", name: SAVE_TOOL.name },
    messages: [{
      role: "user",
      content: [
        `Write the glossary page for "${term}". The question it answers: ${question}`,
        own ? `The app already explains it like this. Stay consistent with it, in your own words and following the rules:\n${own.full}` : "",
        `Other glossary terms you may list as related: ${otherTerms.join(", ")}.`,
        "Save it with the save_explainer tool.",
      ].filter(Boolean).join("\n\n"),
    }],
  });
  const block = msg.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error("The model did not return an explainer");
  const d = block.input as { title: string; answer: string; dek: string; sections: { heading: string; body: string }[]; faq: { q: string; a: string }[]; related: string[] };
  if (!d.answer || !Array.isArray(d.sections) || d.sections.length === 0) throw new Error("The explainer came back incomplete");
  const allowed = new Set(otherTerms.map((t) => t.toLowerCase()));
  d.related = (d.related ?? []).filter((r) => allowed.has(r.toLowerCase()));
  return d;
}

/** Draft (or redraft) the explainer for a term. Never touches a published one. */
export async function draftExplainer(db: SupabaseClient, term: string, question?: string, category?: ExplainerCategory) {
  const clean = term.trim().slice(0, 80);
  if (!clean) throw new Error("Give a term to explain");
  const starter = STARTER_TERMS.find((t) => t.term.toLowerCase() === clean.toLowerCase());
  const q = (question || starter?.question || `What is ${clean} in astrology?`).trim();
  const cat = category || starter?.category || "basics";
  const slug = termSlug(clean);

  const { data: existing } = await db.from("blog_posts").select("id, status").eq("slug", slug).maybeSingle();
  if (existing?.status === "published") return { slug, created: false, reason: "already published" };

  const others = STARTER_TERMS.map((t) => t.term).filter((t) => t.toLowerCase() !== clean.toLowerCase());
  const d = await writeExplainer(clean, q, others);
  const row = {
    slug, kind: "explainer", term: clean, category: cat,
    title: d.title || q, dek: d.dek, answer: d.answer, intro: "",
    explainer_sections: d.sections, faq: d.faq, related: d.related,
    status: "draft", updated_at: new Date().toISOString(),
  };
  const res = existing
    ? await db.from("blog_posts").update(row).eq("id", existing.id)
    : await db.from("blog_posts").insert(row);
  if (res.error) throw new Error(res.error.message);
  return { slug, created: true, reason: existing ? "redrafted" : "drafted" };
}

/**
 * Published explainers whose term appears in a piece of text, for "terms in
 * this post" links on a weekly outlook. Longest terms first so "Mercury
 * retrograde" wins over "Retrograde".
 */
export function termsMentioned(text: string, explainers: Pick<Explainer, "term" | "slug">[]): Pick<Explainer, "term" | "slug">[] {
  const lower = text.toLowerCase();
  const found: Pick<Explainer, "term" | "slug">[] = [];
  for (const e of [...explainers].sort((a, b) => b.term.length - a.term.length)) {
    const t = e.term.toLowerCase().replace(/s$/, "");
    if (lower.includes(t) && !found.some((f) => f.term.toLowerCase().includes(t))) found.push(e);
  }
  return found.slice(0, 8);
}
