/**
 * The placement library speaks to its reader ("your home", "people trust you").
 * On someone else's page the same text has to be about them. "Your" is always
 * "their", but "you" is "they" or "them" depending on its job in the sentence.
 */
const STARTS = new Set(["that", "what", "when", "whenever", "if", "how", "because", "where", "wherever", "which", "who", "whom", "why", "so", "but", "while", "than", "until", "unless", "as", "though", "although", "before", "after", "once", "since", "whether", "whatever", "do", "did", "are", "were", "have", "had", "can", "could", "will", "would", "should", "may", "might", "must", "or", "and", "then", "yet", "nor", "everything", "something", "anything", "nothing", "all", "only", "thing", "things", "way", "time", "moment", "someone", "people", "person", "place", "places", "ones", "one", "even", "here", "sometimes", "often", "usually", "naturally", "perhaps", "maybe", "now", "sure", "think", "means", "suggests"]);
const VERBS = new Set(["are", "were", "have", "had", "can", "could", "will", "would", "should", "may", "might", "must", "do", "did", "need", "want", "feel", "tend", "know", "think", "love", "like", "see", "find", "give", "make", "take", "bring", "carry", "learn", "get", "become", "try", "never", "always", "often", "rarely", "also", "don't", "can't", "aren't", "won't", "didn't", "haven't", "cannot", "genuinely", "truly", "actually", "naturally", "came", "care", "believe", "crave", "enjoy", "seek", "attract", "notice", "say", "tell", "speak", "work", "hold", "keep", "show", "trust", "build", "express", "approach", "experience", "process", "really", "still", "simply", "prefer", "thrive", "struggle", "value", "create", "choose", "deserve", "express", "use", "start", "let", "might", "sense", "understand", "live", "look", "move", "communicate", "were", "was"]);
const CAUSES = new Set(["help", "helps", "helping", "helped", "make", "makes", "making", "made", "let", "lets", "letting", "leave", "leaves", "leaving", "keep", "keeps", "keeping", "give", "gives", "giving", "teaches", "want", "wants", "watch", "watches", "drives", "pushes"]);
const PURE = new Set(["with", "for", "of", "around", "toward", "towards", "from", "against", "about"]);
const BEFORE_OBJECT = new Set(["for", "to", "with", "of", "from", "about", "at", "in", "on", "by", "around", "behind", "between", "against", "into", "through", "toward", "towards", "near", "beside", "over", "without", "within", "like", "upon", "after", "before", "help", "helps", "gives", "give", "makes", "make", "made", "teaches", "asks", "tells", "keeps", "keep", "drives", "lets", "let", "pushes", "leaves", "leave", "wants", "sees", "see", "saw", "brings", "trust", "love", "loves", "know", "find", "finds"]);

/** Advice in the library is given to its reader ("Trust your timing"). Here it becomes what helps them. */
export function helpsThem(text: string): string {
  return aboutPerson(text).replace(/(^|[.!?]\s+)(Trust|Ease|Learn|Let|Notice|Give|Take|Try|Use|Allow|Practice|Find|Stop|Start|Make|Embrace|Honor|Channel|Write|Move|Talk|Ask|Set|Choose|Share|Speak|Build|Work|Pay|Look|Listen|Remember|Accept|Explore|Express|Focus|Question|Get|Keep|Don't)\b/g,
    (_, lead: string, verb: string) => `${lead}${verb === "Don't" ? "It helps them not to" : `It helps them to ${verb.charAt(0).toLowerCase()}${verb.slice(1)}`}`);
}

export function aboutPerson(text: string): string {
  const swap = (whole: string, you: string, at: number, all: string): string => {
    const before = all.slice(0, at), after = all.slice(at + whole.length);
    const prev = before.match(/([A-Za-z']+)\s+$/)?.[1]?.toLowerCase();
    const next = after.match(/^\s+([A-Za-z']+)/)?.[1]?.toLowerCase();
    const cap = you[0] === "Y";
    if (cap) return "They";
    if (!prev) return "they"; // after a comma, a dash or a quote mark
    if (!next) return STARTS.has(prev) && /^['’]/.test(after) ? "they" : "them"; // "…trust you."
    if ((prev === "before" || prev === "after") && /^[a-z]+$/.test(next) && !/^(?:and|or|but|to|in|on|at|with|as|is|that|who|because|when|if|from|into|for|a|an|the|than)$/.test(next)) return "they"; // "before you act"
    if (CAUSES.has(prev) || PURE.has(prev)) return "them"; // "helps you understand"
    if (VERBS.has(next)) return "they";
    if (/ing$/.test(next) || (/ly$/.test(next) && !STARTS.has(prev) && /^\s+[A-Za-z]+(?:$|[^\sA-Za-z]|\s+(?:and|or|but|not|to|in|for|with|than|through|rather)\b)/.test(after))) return "them";
    if (BEFORE_OBJECT.has(prev)) return "them";
    return STARTS.has(prev) ? "they" : /(?:s|ed|n't)$/.test(next) || /^(without|about|and|or|but|to|in|on|at|with|as|because|when|if|from|into|a|an|the|more|most|for|than|even|through|toward|feel|not|exactly|back|up|down|out|away|well|better|how|what|where|that|is|by)$/.test(next) ? "them" : "they";
  };
  return text
    .replace(/\byourself\b/g, "themselves").replace(/\bYourself\b/g, "Themselves").replace(/\byourselves\b/g, "themselves")
    .replace(/\byours\b/g, "theirs").replace(/\byour\b/g, "their").replace(/\bYour\b/g, "Their").replace(/\bYours\b/g, "Theirs")
    .replace(/\byou(?=['’](?:re|ve|ll|d)\b)/g, "they").replace(/\bYou(?=['’](?:re|ve|ll|d)\b)/g, "They")
    .replace(/\b([Yy])ou\b/g, (m, _c, at: number, all: string) => swap(m, m, at, all));
}
