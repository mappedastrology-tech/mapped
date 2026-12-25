import type { Course } from "../types";

/**
 * FLAGSHIP COURSE #3 — Tarot, taught as a reflective tool with accurate history.
 * Pairs with the 78-card quick reference (src/lib/learn/reference/tarot.ts).
 */
export const tarotFoundations: Course = {
  id: "tarot-foundations",
  domain: "tarot",
  title: "Tarot Foundations",
  subtitle: "The 78 cards and how to read them",
  level: "foundations",
  icon: "🔮",
  summary:
    "Learn the real history of tarot, the structure of the deck, what the cards mean, and how to read spreads as a tool for reflection — not fortune-telling.",
  estMinutes: 70,
  status: "published",
  passThreshold: 0.8,
  finalTestSize: 10,

  outline: [
    { module: "What Tarot Is", lessons: ["A reflective tool, not fortune-telling", "The real history of tarot", "Structure: Major & Minor Arcana"] },
    { module: "The Cards", lessons: ["The Major Arcana & the Fool's Journey", "The four suits & the elements", "The Minor Arcana, Ace to Ten", "The numerology of the pips", "The court cards in depth", "Reversals"] },
    { module: "Reading", lessons: ["Spreads: three-card & the Celtic Cross", "Reading as narrative", "Reading ethically"] },
  ],

  modules: [
    {
      id: "m1",
      title: "What Tarot Is",
      lessons: [
        {
          id: "l1-reflective-tool",
          title: "A reflective tool, not fortune-telling",
          objective: "Explain what tarot is and how to hold it honestly.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Tarot is a deck of 78 symbolic images used as a tool for reflection and storytelling. A reading lays out cards whose pictures act as prompts — mirrors that help you think through a situation from new angles." },
            { kind: "text", text: "Nothing about the cards is random in the sense that matters. The deck is a fixed, shared vocabulary of recurring human situations: beginnings, choices, grief, ambition, rest, rivalry, hope. When you draw a card, you're handed one of those situations to hold up against your own life and ask, 'where does this fit?'" },
            { kind: "callout", tone: "tradition", title: "How a reading works", text: "Tarot works as a 'projective' tool: the open-ended images invite you to bring your own thoughts and feelings to them, which is what makes it so useful for reflection. A reading is a mirror — it gives a question shape, and lets you meet your own situation from a new angle." },
            { kind: "callout", tone: "evidence", title: "Why ambiguous images work", text: "Psychologists call open-ended prompts that invite you to read meaning into them 'projective' (the inkblot test is the famous example). Ambiguity isn't a bug here — it's the mechanism. A vivid, slightly puzzling picture gives your mind room to surface the thought it was already circling." },
            { kind: "callout", tone: "tradition", title: "Why it still has value", text: "Used as structured self-inquiry, tarot can surface what you already half-know, spark insight, and help you sit with a question. That's the honest, powerful version — no claim of fortune-telling required." },
            { kind: "callout", tone: "tip", title: "The single most useful reframe", text: "Treat every card as a question, not a verdict. 'The Tower' isn't 'disaster is coming' — it's 'where in your life is something built on shaky ground?' The card that lands hardest is usually the one worth journaling about." },
            { kind: "keyfacts", items: [
              "78 cards = a shared visual vocabulary of human situations.",
              "Projective tool: you supply the meaning the image only hints at.",
              "Best held as reflection and self-inquiry — a mirror for your own life.",
              "A reading turns a question into something you can hold and explore.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Tarot is best understood as…", options: [
              { id: "a", text: "A set of pictures to think with", correct: true, explanation: "The pictures get you thinking about your own life, and that is where a reading happens." },
              { id: "b", text: "A way to read someone's mind", correct: false, explanation: "The cards can't tell you what another person is thinking." },
              { id: "c", text: "A forecast for the week ahead", correct: false, explanation: "A card is something to think about. It isn't a schedule." },
            ] },
            { id: "q2", type: "mcq", prompt: "A card feels like it was drawn just for you. What is the most useful thing to do?", options: [
              { id: "a", text: "Ask where it fits in your life", correct: true, explanation: "The card gives you the question. Writing about it for a few minutes is where it gets useful." },
              { id: "b", text: "Wait for what it shows to happen", correct: false, explanation: "A card isn't an announcement. Nothing is on its way because you drew it." },
              { id: "c", text: "Draw again until it changes", correct: false, explanation: "The card that lands hard is usually the one worth staying with." },
            ] },
            { id: "q3", type: "mcq", prompt: "Calling tarot a 'projective' tool means…", options: [
              { id: "a", text: "You bring your own meaning to the pictures", correct: true, explanation: "It works like an inkblot. The picture is open, so your own thoughts fill it in." },
              { id: "b", text: "The cards show pictures of your future", correct: false, explanation: "Projective is a word from psychology, and it is about what you see in a picture." },
              { id: "c", text: "The reader decides what every card means", correct: false, explanation: "A reader can offer ideas, and the meaning that sticks is usually yours." },
            ] },
            { id: "q4", type: "true-false", prompt: "A tarot deck contains 78 cards.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — 22 Major + 56 Minor Arcana." },
              { id: "f", text: "False", correct: false, explanation: "It is 78 cards total." },
            ] },
            { id: "q5", type: "true-false", prompt: "Tarot is best held as a reflective, symbolic tool — a mirror for thinking through your own situation.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — the images are prompts that help you reflect and find your own meaning." },
              { id: "f", text: "False", correct: false, explanation: "Reflection and self-inquiry are exactly where tarot's value lives." },
            ] },
            { id: "q6", type: "recall", prompt: "Type the word for a tool whose open-ended images invite you to read your own meaning into them.", options: [], answer: "projective", accept: ["projective tool", "projection"], explanation: "Projective tools (like the inkblot test) work because ambiguity lets you surface your own thoughts." },
          ],
        },
        {
          id: "l2-history",
          title: "The real history of tarot",
          objective: "Place tarot's origins correctly and debunk the 'ancient Egypt' myth.",
          estMinutes: 5,
          blocks: [
            { kind: "callout", tone: "history", title: "Where it actually began", text: "Tarot began as a card GAME in mid-15th-century northern Italy (called 'tarocchi'). For centuries it was played like any other card game, not used for divination." },
            { kind: "text", text: "The earliest known decks were hand-painted luxuries commissioned by noble families — the surviving Visconti-Sforza cards from Milan, around the 1450s, are the most famous. The trick-taking game spread across Italy and France under names like tarocchi and 'tarot,' and the special trump cards (today's Major Arcana) simply outranked the four ordinary suits in play." },
            { kind: "text", text: "Divinatory use is first recorded in the 1700s (a Bologna sheet of card meanings from around 1750) and was popularized in the 1780s by figures like Antoine Court de Gébelin and the cartomancer 'Etteilla.' The famous deck most people picture — the Rider–Waite–Smith — was published in 1909, illustrated by Pamela Colman Smith and conceived by A. E. Waite." },
            { kind: "callout", tone: "history", title: "Busting the Egyptian myth", text: "The popular claim that tarot is an ancient Egyptian 'Book of Thoth' is a myth, invented in the 18th century. There's no evidence linking tarot to ancient Egypt." },
            { kind: "callout", tone: "tradition", title: "Why the RWS deck took over", text: "Before 1909, most decks drew only abstract pips for the Minor Arcana — just ten cups, ten coins, and so on, like a poker deck. Smith's innovation was a unique illustrated scene on every one of the 56 Minors. (One Renaissance deck, the Sola Busca of the 1490s, had done it before, and Smith studied it, but hers was the first to reach a wide audience.) Those little pictures made the deck learnable from the images alone, which is why the Rider–Waite–Smith pattern became the worldwide standard." },
            { kind: "callout", tone: "culture", title: "Credit where it's due", text: "For decades the deck was called simply 'Rider–Waite' after its publisher and author, leaving out the artist who drew every card. Pamela Colman Smith — a working illustrator who grew up between England, New York and Jamaica — was paid a flat fee and largely forgotten. Many readers now say 'Rider–Waite–Smith' (or 'Waite–Smith') to restore her name." },
            { kind: "table", headers: ["Era", "What tarot was"], rows: [
              ["~1440s Italy", "Hand-painted decks; a noble trick-taking game (tarocchi)"],
              ["1500s–1700s", "A popular card game across Italy and France"],
              ["1700s", "First divinatory use (Bologna c. 1750; de Gébelin and Etteilla in the 1780s)"],
              ["1909", "Rider–Waite–Smith deck published, fully illustrated"],
            ] },
            { kind: "keyfacts", items: [
              "Origin: a 15th-century Italian card game, not an occult relic.",
              "Divination grafted on only in the 1700s.",
              "The 'ancient Egyptian Book of Thoth' story is an 18th-century invention.",
              "RWS (1909): the first widely used deck with a scene on every Minor card.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Tarot originally began as…", options: [
              { id: "a", text: "A card game in 15th-century Italy", correct: true, explanation: "It was called tarocchi, and people played it to win." },
              { id: "b", text: "A sacred book in ancient Egypt", correct: false, explanation: "That story was made up in the 1700s." },
              { id: "c", text: "A fortune-telling set in medieval France", correct: false, explanation: "Telling fortunes with tarot came about three hundred years after the game." },
            ] },
            { id: "q2", type: "mcq", prompt: "The Rider–Waite–Smith deck was published in…", options: [
              { id: "a", text: "1909", correct: true, explanation: "Yes — illustrated by Pamela Colman Smith." },
              { id: "b", text: "1450", correct: false, explanation: "That's roughly when the game began, not the RWS deck." },
              { id: "c", text: "2001", correct: false, explanation: "Much earlier — 1909." },
            ] },
            { id: "q3", type: "mcq", prompt: "What was Pamela Colman Smith's key innovation in 1909?", options: [
              { id: "a", text: "A picture scene on all the Minor cards", correct: true, explanation: "You can guess at a card from its picture, which is why so many people learn on this deck." },
              { id: "b", text: "A fifth suit to go with the other four", correct: false, explanation: "The deck has always had four suits." },
              { id: "c", text: "The habit of reading cards upside down", correct: false, explanation: "People were already doing that in the 1700s." },
            ] },
            { id: "q4", type: "true-false", prompt: "Tarot was used for divination from its very beginning.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — divination use only began in the 1700s, about three centuries after the game." },
              { id: "f", text: "False", correct: true, explanation: "Correct — it was a card game first for centuries." },
            ] },
            { id: "q5", type: "true-false", prompt: "There is solid evidence that tarot originated in ancient Egypt.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — the Egyptian origin is a debunked myth." },
              { id: "f", text: "False", correct: true, explanation: "Correct — the cards trace to 15th-century Italy." },
            ] },
            { id: "q6", type: "recall", prompt: "Type the artist's surname now restored to the deck's name 'Rider–Waite–___'.", options: [], answer: "Smith", accept: ["colman smith", "pamela colman smith"], explanation: "Pamela Colman Smith illustrated all 78 cards and is increasingly credited by name." },
          ],
        },
        {
          id: "l3-structure",
          title: "Structure: Major & Minor Arcana",
          objective: "Describe how the 78 cards are divided.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "The deck splits into two parts, called 'arcana' (from the Latin 'arcanum,' meaning 'secret' or 'mystery')." },
            { kind: "table", headers: ["Part", "Cards", "Covers"], rows: [
              ["Major Arcana", "22", "Big life themes & archetypes (The Fool → The World)"],
              ["Minor Arcana", "56", "Everyday matters, in four suits"],
            ] },
            { kind: "text", text: "The 56 Minor Arcana break into four suits of 14 cards each: Ace through Ten (the 'pips'), plus four court cards (Page, Knight, Queen, King). The Major Arcana are the 'headline' cards — when several appear, the reading is about something significant and longer-term rather than a passing daily matter." },
            { kind: "text", text: "A handy way to feel the difference: the Minors are the weather (changeable, specific, day-to-day), and the Majors are the climate (the deeper currents and turning points a life moves through). Most readings mix both." },
            { kind: "callout", tone: "tip", title: "Majors vs. Minors at a glance", text: "Lots of Majors in a spread? The question is touching something big — identity, a turning point, a long arc. Mostly Minors? It's probably a concrete, near-term situation you have real handles on." },
            { kind: "callout", tone: "history", title: "Why '22' and '56'?", text: "The numbers are a relic of the original game, not numerology. A standard 15th-century pack had four suits of fourteen cards (56), plus a fifth group of twenty-one special trumps and an unnumbered 'Fool' — twenty-two in all. Divination later layered meaning onto a structure that gameplay had already fixed." },
            { kind: "keyfacts", items: [
              "78 cards total = 22 Major + 56 Minor.",
              "Minor Arcana = 4 suits × 14 cards (10 pips + 4 courts).",
              "Major Arcana = 22 archetypal life themes (The Fool 0 → The World 21).",
              "'Arcana' means secrets or mysteries.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "How many Major Arcana cards are there?", options: [
              { id: "a", text: "22", correct: true, explanation: "Correct — The Fool (0) through The World (21)." },
              { id: "b", text: "56", correct: false, explanation: "That's the Minor Arcana count." },
              { id: "c", text: "78", correct: false, explanation: "That's the whole deck." },
            ] },
            { id: "q2", type: "mcq", prompt: "The Minor Arcana are organized into…", options: [
              { id: "a", text: "Four suits of 14 cards", correct: true, explanation: "Each suit has Ace through Ten and four court cards." },
              { id: "b", text: "Two suits of 28 cards", correct: false, explanation: "There are four suits: Wands, Cups, Swords and Pentacles." },
              { id: "c", text: "Seven suits of 8 cards", correct: false, explanation: "That does add up to 56, but there are only four suits." },
            ] },
            { id: "q3", type: "mcq", prompt: "Several Major Arcana cards turn up in one reading. What does that usually mean?", options: [
              { id: "a", text: "Something big is going on", correct: true, explanation: "The Majors are about the big chapters, so a lot of them means the question matters." },
              { id: "b", text: "The cards weren't shuffled well", correct: false, explanation: "The Majors turn up together by chance all the time, and readers take it as a sign to slow down." },
              { id: "c", text: "It's about small, everyday things", correct: false, explanation: "Everyday things belong to the Minor Arcana." },
            ] },
            { id: "q4", type: "mcq", prompt: "Within one suit, the 14 cards are made up of…", options: [
              { id: "a", text: "Ace to Ten, plus four court cards", correct: true, explanation: "Ten number cards and four court cards make 14." },
              { id: "b", text: "Ace to Twelve, plus two court cards", correct: false, explanation: "The number cards stop at Ten, and there are four court cards." },
              { id: "c", text: "Fourteen number cards and no courts", correct: false, explanation: "Every suit has a Page, a Knight, a Queen and a King." },
            ] },
            { id: "q5", type: "true-false", prompt: "'Arcana' roughly means 'secrets' or 'mysteries.'", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — from the Latin 'arcanum.'" },
              { id: "f", text: "False", correct: false, explanation: "It does mean secrets/mysteries." },
            ] },
            { id: "q6", type: "recall", prompt: "Type the total number of cards in a full tarot deck.", options: [], answer: "78", accept: ["seventy-eight", "seventy eight"], explanation: "78 = 22 Major Arcana + 56 Minor Arcana." },
          ],
        },
      ],
    },
    {
      id: "m2",
      title: "The Cards",
      lessons: [
        {
          id: "l4-major-arcana",
          title: "The Major Arcana & the Fool's Journey",
          objective: "Explain the Fool's Journey as a way to remember the Major Arcana.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "A classic way to learn the 22 Major Arcana is the 'Fool's Journey': read them in order as the story of The Fool (card 0) traveling through life's lessons to The World (card 21)." },
            { kind: "text", text: "The Fool is numbered zero, which is the whole point — he is the open, unwritten traveler, and every other Major is a teacher or trial he meets along the way. Read in sequence, the 22 cards trace a complete arc of growth: setting out, learning the rules, meeting love and loss, surrendering, being remade, and finally arriving whole." },
            { kind: "list", ordered: true, items: [
              "**The start (0–7):** The Fool sets out and meets foundational figures — the Magician, High Priestess, Empress, Emperor, Hierophant, Lovers, Chariot.",
              "**The middle (8–14):** inner lessons — Strength, the Hermit, the Wheel, Justice, the Hanged Man, Death, Temperance.",
              "**The climb (15–21):** big forces and resolution — the Devil, the Tower, the Star, the Moon, the Sun, Judgement, the World.",
            ] },
            { kind: "flip", prompt: "Turn six of the Majors", instructions: "Tap a card to turn it", back: "/images/tarot/backside.webp", cards: [
              { img: "/images/tarot/major-0.webp", name: "The Fool · 0", caption: "Somebody has packed a small bag and set off without much of a plan. The Fool is about new beginnings." },
              { img: "/images/tarot/major-1.webp", name: "The Magician · I", caption: "Everything you need is already on the table. The Magician is about using what you have." },
              { img: "/images/tarot/major-2.webp", name: "The High Priestess · II", caption: "The moon is out, and a blue cloth is hiding part of the view. The High Priestess is about what you know before you can explain it." },
              { img: "/images/tarot/major-6.webp", name: "The Lovers · VI", caption: "There are two glasses here, and each holds something different. The Lovers is about choosing, in love and out of it." },
              { img: "/images/tarot/major-13.webp", name: "Death · XIII", caption: "The flowers have dropped their petals and the hourglass has run. Death is about something ending so the next thing can start." },
              { img: "/images/tarot/major-17.webp", name: "The Star · XVII", caption: "One bright star is still up. The Star is about hope coming back after a hard stretch." },
            ] },
            { kind: "match", prompt: "Match each card to its meaning", instructions: "Tap the card each meaning belongs to", pairs: [
              { cue: "The Fool", img: "/images/tarot/major-0.webp", match: "New beginnings, a leap of faith, innocence" },
              { cue: "The Magician", img: "/images/tarot/major-1.webp", match: "Will, skill, manifestation" },
              { cue: "The High Priestess", img: "/images/tarot/major-2.webp", match: "Intuition, mystery, the unconscious" },
              { cue: "The Lovers", img: "/images/tarot/major-6.webp", match: "Union, choice, alignment of values" },
              { cue: "The Star", img: "/images/tarot/major-17.webp", match: "Hope, renewal, serene faith" },
              { cue: "Death", img: "/images/tarot/major-13.webp", match: "Transformation — an ending that makes room" },
            ] },
            { kind: "callout", tone: "tip", title: "Death rarely means death", text: "The Death card almost always means transformation — an ending that makes room for something new — not literal death. The Tower means sudden upheaval. Dramatic images, symbolic meanings." },
            { kind: "callout", tone: "tradition", title: "Three of the most-misread Majors", text: "The Devil isn't evil arriving — it's bondage you can choose to step out of (addiction, a toxic dynamic, a story you tell yourself). The Hanged Man isn't punishment — it's a deliberate pause and a change of perspective. The Moon isn't doom — it's uncertainty, illusion, and the murk you have to feel your way through." },
            { kind: "callout", tone: "history", title: "The numbering wasn't always fixed", text: "Early decks didn't number the trumps consistently, and Justice and Strength swapped positions (8 and 11) between older patterns and the Rider–Waite–Smith. So the exact order of the 'journey' is a useful teaching story laid over the modern numbering, not an ancient fixed scripture." },
            { kind: "keyfacts", items: [
              "22 Majors run from The Fool (0) to The World (21).",
              "The Fool is the traveler; the rest are lessons he meets.",
              "Death = transformation; the Tower = sudden upheaval.",
              "The 'journey' is a memory aid, not an ancient doctrine.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The 'Fool's Journey' is…", options: [
              { id: "a", text: "The Major Arcana read as one story", correct: true, explanation: "The Fool sets out at 0 and arrives at the World, card 21." },
              { id: "b", text: "A card game played with the Majors", correct: false, explanation: "Tarot did start as a game, but this is a way to remember the cards." },
              { id: "c", text: "A spread for questions about travel", correct: false, explanation: "It is about the order of the Majors, and nobody has to pack." },
            ] },
            { id: "q2", type: "mcq", prompt: "Which card sits at the END of the Fool's Journey?", options: [
              { id: "a", text: "The World (21)", correct: true, explanation: "Correct — completion and fulfillment." },
              { id: "b", text: "The Fool (0)", correct: false, explanation: "The Fool begins the journey." },
              { id: "c", text: "The Tower (16)", correct: false, explanation: "The Tower is near the climb, not the end." },
            ] },
            { id: "q3", type: "mcq", prompt: "The Devil card is most fairly read as…", cards: [{ img: "/images/tarot/major-15.webp", alt: "The Devil, a bunch of dark grapes beside a broken chain" }], options: [
              { id: "a", text: "A trap you can walk out of", correct: true, explanation: "It points at a habit or a tie that has a hold on you, and the chain is looser than it looks." },
              { id: "b", text: "Someone evil coming into your life", correct: false, explanation: "Nobody is on their way. The card is about what has a hold on you." },
              { id: "c", text: "A warning that you'll be punished", correct: false, explanation: "It has nothing to do with punishment. It asks what you feel stuck in." },
            ] },
            { id: "q4", type: "true-false", prompt: "The Death card usually signals transformation rather than literal death.", cards: [{ img: "/images/tarot/major-13.webp", alt: "Death, a skull among roses with an hourglass" }], options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — it means an ending that enables renewal." },
              { id: "f", text: "False", correct: false, explanation: "It's symbolic — transformation, not literal death." },
            ] },
            { id: "q5", type: "true-false", prompt: "The Fool is numbered zero.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — zero, the open traveler who begins the arc." },
              { id: "f", text: "False", correct: false, explanation: "The Fool is card 0." },
            ] },
          ],
        },
        {
          id: "l5-suits-elements",
          title: "The four suits & the elements",
          objective: "Match each Minor Arcana suit to its element and theme.",
          estMinutes: 5,
          blocks: [
            { kind: "flip", prompt: "Meet the four suits", instructions: "Tap each Ace to turn it over", back: "/images/tarot/backside.webp", cards: [
              { img: "/images/tarot/wands-1.webp", name: "Wands", label: "Fire", title: "Wands are what you want to do", caption: "This stick has caught fire at the top. Wands show up for ideas, plans, and the day you clean out the whole garage because of one drawer." },
              { img: "/images/tarot/cups-1.webp", name: "Cups", label: "Water", title: "Cups are your feelings", caption: "This cup is so full that it spills over the side. Cups show up for love, friends, family and good cries." },
              { img: "/images/tarot/swords-1.webp", name: "Swords", label: "Air", title: "Swords are your thoughts", caption: "This is one sharp blade and nothing else. Swords show up for hard choices, arguments, and the thing you should have said an hour ago." },
              { img: "/images/tarot/pentacles-1.webp", name: "Pentacles", label: "Earth", title: "Pentacles are what you can touch", caption: "This is a coin with a star on it, and a seedling coming up beside it. Pentacles show up for money, work, your home and your body." },
            ] },
            { kind: "text", text: "Each of the four Minor suits maps to an element and a broad theme. This is the backbone of reading the Minors — learn these four pairings and you can make a reasonable read of any Minor card on sight." },
            { kind: "table", headers: ["Suit", "Element", "Theme"], rows: [
              ["Wands", "Fire", "Energy, passion, action, will"],
              ["Cups", "Water", "Emotion, relationships, intuition"],
              ["Swords", "Air", "Thought, truth, conflict, communication"],
              ["Pentacles", "Earth", "Money, work, body, the material world"],
            ] },
            { kind: "sort", prompt: "Match each theme to its suit", instructions: "Tap the card that carries each word", groups: [
              { name: "Wands (Fire)", img: "/images/tarot/wands-1.webp", accent: "#c9881f", items: ["Passion", "Creativity", "Drive"] },
              { name: "Cups (Water)", img: "/images/tarot/cups-1.webp", accent: "#5b6bb5", items: ["Love", "Emotion", "Intuition"] },
              { name: "Swords (Air)", img: "/images/tarot/swords-1.webp", accent: "#9AA6C8", items: ["Intellect", "Conflict", "Truth"] },
              { name: "Pentacles (Earth)", img: "/images/tarot/pentacles-1.webp", accent: "#6a9a4a", items: ["Money", "Work", "Body"] },
            ] },
            { kind: "callout", tone: "tip", title: "A quick gut-read", text: "See a lot of Cups? It's an emotional matter. Lots of Pentacles? Think work or money. Swords? Mental conflict or decisions. Wands? Drive and creativity." },
            { kind: "callout", tone: "history", title: "Where the suits come from", text: "Tarot's four suits descend from early Italian playing cards: Wands began as Batons or staves, Cups as chalices, Swords as blades, and Pentacles as Coins. Today's French-suited deck (hearts, diamonds, clubs, spades) split off from the same family — which is why a tarot deck feels like a richer cousin of an ordinary playing-card pack." },
            { kind: "callout", tone: "evidence", title: "The elements aren't physics", text: "The fire/water/air/earth scheme is a symbolic system inherited from classical and medieval thought, not a description of matter. Its usefulness is purely as a memory and association framework — a tidy way to sort 'feeling' from 'thinking' from 'doing' from 'having.'" },
            { kind: "keyfacts", items: [
              "Wands = Fire = drive, passion, creativity, action.",
              "Cups = Water = emotion, love, relationships, intuition.",
              "Swords = Air = thought, truth, conflict, communication.",
              "Pentacles = Earth = money, work, body, the material world.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Cups correspond to which element and theme?", cards: [{ img: "/images/tarot/cups-1.webp", alt: "Ace of Cups" }], options: [
              { id: "a", text: "Water, for love and feelings", correct: true, explanation: "Cups hold water, and water is feelings." },
              { id: "b", text: "Fire, for passion and ideas", correct: false, explanation: "That is Wands, the sticks with a flame on top." },
              { id: "c", text: "Earth, for money and work", correct: false, explanation: "That is Pentacles, the coins with a star on them." },
            ] },
            { id: "q2", type: "mcq", prompt: "Which suit deals with thought, truth, and conflict?", options: [
              { id: "a", text: "Swords (Air)", correct: true, explanation: "Yes — Swords are the mental/conflict suit." },
              { id: "b", text: "Pentacles (Earth)", correct: false, explanation: "Pentacles are material/work." },
              { id: "c", text: "Cups (Water)", correct: false, explanation: "Cups are emotional." },
            ] },
            { id: "q3", type: "mcq", prompt: "A spread full of Pentacles most likely concerns…", cards: [{ img: "/images/tarot/pentacles-3.webp", alt: "Three of Pentacles" }, { img: "/images/tarot/pentacles-10.webp", alt: "Ten of Pentacles" }, { img: "/images/tarot/pentacles-13.webp", alt: "Queen of Pentacles" }], options: [
              { id: "a", text: "Work, money or your body", correct: true, explanation: "Pentacles are coins, so they're about the things you can touch." },
              { id: "b", text: "Love, family or friendship", correct: false, explanation: "That would be a spread full of Cups." },
              { id: "c", text: "An argument or a hard choice", correct: false, explanation: "That would be a spread full of Swords." },
            ] },
            { id: "q4", type: "mcq", prompt: "Wands are associated with which element?", options: [
              { id: "a", text: "Fire", correct: true, explanation: "Yes — Wands carry drive, passion, and action." },
              { id: "b", text: "Water", correct: false, explanation: "Water is Cups." },
              { id: "c", text: "Earth", correct: false, explanation: "Earth is Pentacles." },
            ] },
            { id: "q5", type: "true-false", prompt: "The four elements behind the suits are a literal scientific account of matter.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — they're a symbolic association framework, not physics." },
              { id: "f", text: "False", correct: true, explanation: "Correct — the elements are a memory and meaning system." },
            ] },
            { id: "q6", type: "recall", prompt: "Type the suit (and modern element) of the material/money suit: 'Pentacles, the suit of ___.'", options: [], answer: "earth", accept: ["earth element", "money", "coins", "coin", "work", "wealth", "the material world", "material world", "the body"], explanation: "Pentacles = Earth = money, work, the body, the material world." },
          ],
        },
        {
          id: "l6-minor-pips",
          title: "The Minor Arcana, Ace to Ten",
          objective: "Read the number cards as a progression from beginning to completion.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Within each suit, the numbered cards (the 'pips', Ace through Ten) tell a small progression — combine the number's stage with the suit's theme." },
            { kind: "table", headers: ["Number", "Stage"], rows: [
              ["Ace", "Seed / pure potential"],
              ["Two", "Choice or balance"],
              ["Three", "Growth, first results"],
              ["Four", "Stability, a pause"],
              ["Five", "Conflict, loss, challenge"],
              ["Six", "Recovery, harmony"],
              ["Seven", "Assessment, perseverance"],
              ["Eight", "Movement, mastery in progress"],
              ["Nine", "Near-completion, intensity"],
              ["Ten", "Completion, the full cycle (its highs or burdens)"],
            ] },
            { kind: "flip", prompt: "Watch one suit tell its story", instructions: "Turn the Cups over in order", back: "/images/tarot/backside.webp", cards: [
              { img: "/images/tarot/cups-1.webp", name: "Ace of Cups", caption: "One cup is spilling over, because a new feeling has just begun." },
              { img: "/images/tarot/cups-2.webp", name: "Two of Cups", caption: "Two cups stand side by side, the way two people do when they meet in the middle." },
              { img: "/images/tarot/cups-5.webp", name: "Five of Cups", caption: "Three cups have tipped over. Two are still standing, which is easy to miss when you're sad." },
              { img: "/images/tarot/cups-6.webp", name: "Six of Cups", caption: "Flowers float in every cup. This one is about kindness, and old memories that feel good again." },
              { img: "/images/tarot/cups-8.webp", name: "Eight of Cups", caption: "One cup has gone off on its own. It is time to leave something behind." },
              { img: "/images/tarot/cups-10.webp", name: "Ten of Cups", caption: "Ten cups in a glowing ring. The feeling has come all the way home." },
            ] },
            { kind: "callout", tone: "tip", title: "Mix and match", text: "Example: the Ten of Cups = completion (10) + emotion (Cups) = emotional fulfillment and harmony. The Five of Swords = conflict (5) + mind (Swords) = a fight, often won at a cost." },
            { kind: "text", text: "Because the number supplies the 'stage' and the suit supplies the 'subject,' you can reconstruct any of the 40 pip cards from two facts you already know. Practice with a few: Three of Pentacles = early results (3) + work (Pentacles) = collaboration and skilled progress on a job. Nine of Swords = near-completion intensity (9) + mind (Swords) = anxiety, the 3 a.m. spiral." },
            { kind: "match", prompt: "Put the number and the suit together", instructions: "Tap the card that says each one", pairs: [
              { cue: "Ace of Wands", img: "/images/tarot/wands-1.webp", match: "The first spark of something you want to do" },
              { cue: "Three of Pentacles", img: "/images/tarot/pentacles-3.webp", match: "Work that is starting to show results" },
              { cue: "Five of Swords", img: "/images/tarot/swords-5.webp", match: "An argument where even the winner loses" },
              { cue: "Six of Swords", img: "/images/tarot/swords-6.webp", match: "A calmer mind after a hard time" },
              { cue: "Nine of Swords", img: "/images/tarot/swords-9.webp", match: "The worry that wakes you up at 3 a.m." },
              { cue: "Ten of Cups", img: "/images/tarot/cups-10.webp", match: "A heart that is completely full" },
            ] },
            { kind: "callout", tone: "tradition", title: "The fives are the low point — on purpose", text: "Across all four suits the Five is the friction card: the Five of Cups grieves, the Five of Swords fights dirty, the Five of Pentacles is left out in the cold, the Five of Wands squabbles. It's the midpoint stumble of the suit's story — and, helpfully, the place the cards most often point to something worth examining." },
            { kind: "keyfacts", items: [
              "Pip meaning = number's stage + suit's theme.",
              "Aces = beginnings; Tens = completion of the cycle.",
              "Fives are the friction/loss point in every suit.",
              "40 pip cards (Ace–Ten × four suits) are all reconstructable this way.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "An Ace generally represents…", options: [
              { id: "a", text: "A beginning, like a seed", correct: true, explanation: "An Ace is where the suit's story starts." },
              { id: "b", text: "The end of a long story", correct: false, explanation: "That is the Ten." },
              { id: "c", text: "A fight that gets messy", correct: false, explanation: "That is closer to a Five." },
            ] },
            { id: "q2", type: "mcq", prompt: "How would you read the Ten of Cups?", cards: [{ img: "/images/tarot/cups-10.webp", alt: "Ten of Cups, ten full cups in a glowing ring" }], options: [
              { id: "a", text: "A heart that feels full", correct: true, explanation: "Ten is the end of the story, and Cups are feelings, so the feelings came out well." },
              { id: "b", text: "An argument about money", correct: false, explanation: "Money is Pentacles, and arguments belong to the Fives." },
              { id: "c", text: "A brand new idea at work", correct: false, explanation: "New things belong to the Aces." },
            ] },
            { id: "q3", type: "mcq", prompt: "Fives across the suits tend to bring…", options: [
              { id: "a", text: "Trouble of some kind", correct: true, explanation: "Every suit hits a bump at Five." },
              { id: "b", text: "Peace after a hard time", correct: false, explanation: "That is the Six, which comes right after." },
              { id: "c", text: "The end of the story", correct: false, explanation: "That is the Ten." },
            ] },
            { id: "q4", type: "mcq", prompt: "You draw the Three of Pentacles. What does the number plus the suit give you?", cards: [{ img: "/images/tarot/pentacles-3.webp", alt: "Three of Pentacles" }], options: [
              { id: "a", text: "Early results at work", correct: true, explanation: "Three is the first results, and Pentacles are work and money." },
              { id: "b", text: "The end of a love story", correct: false, explanation: "Love is Cups, and endings are Tens." },
              { id: "c", text: "The first spark of an idea", correct: false, explanation: "The first spark is an Ace, and ideas like that are usually Wands." },
            ] },
            { id: "q5", type: "true-false", prompt: "A pip card's meaning can be reconstructed by combining its number's stage with its suit's theme.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — that's the core technique for the 40 pips." },
              { id: "f", text: "False", correct: false, explanation: "Number + suit is exactly how to read the pips." },
            ] },
          ],
        },
        {
          id: "l7-pip-numerology",
          title: "The numerology of the pips",
          objective: "Use number patterns across the suits to read any pip card with more nuance.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "If the last lesson gave you 'number + suit,' this one sharpens the 'number' half. Each number carries a feeling that holds true no matter which suit it lands in — a rhythm running underneath all four suits at once." },
            { kind: "callout", tone: "tradition", title: "The shape of a suit's story", text: "Read down a single suit, Ace to Ten, and you get a tidy narrative: a spark (Ace), a choice (Two), first growth (Three), a stable plateau (Four), a crisis (Five), a recovery (Six), a test of faith (Seven), acceleration (Eight), the final push (Nine), and the full result (Ten). Every suit tells that same story in its own voice." },
            { kind: "table", headers: ["Number", "Core feeling", "Across the suits"], rows: [
              ["Ace", "Pure potential", "The gift or spark of the element"],
              ["Two", "Duality, choice", "Partnership, balance, a decision point"],
              ["Three", "First fruits", "Growth, creativity, early results"],
              ["Four", "Structure", "Stability, rest, sometimes stagnation"],
              ["Five", "Disruption", "Conflict, loss, the necessary stumble"],
              ["Six", "Equilibrium", "Recovery, harmony, giving and receiving"],
              ["Seven", "Reassessment", "Patience, illusion, lone effort"],
              ["Eight", "Momentum", "Movement, repetition, mastery building"],
              ["Nine", "Culmination", "Intensity, near-completion, the last stretch"],
              ["Ten", "Completion", "The full cycle, for better or for heavier"],
            ] },
            { kind: "callout", tone: "tip", title: "Read a row, not just a card", text: "If three of your cards are 'Fours' across different suits, the reading is whispering about structure and stasis everywhere at once — a stronger signal than any single Four. Repeated numbers in a spread are one of the easiest patterns to spot and one of the most telling." },
            { kind: "callout", tone: "evidence", title: "An aid, not arithmetic", text: "This numerology is a mnemonic scaffold — a consistent way to organize meanings so you're not memorizing 40 unrelated cards. It isn't a claim that numbers carry inherent cosmic force. Treat it as a reading aid that happens to be elegant, and you'll keep your framing honest." },
            { kind: "keyfacts", items: [
              "Each number has a 'core feeling' that holds across all four suits.",
              "Ace→Ten reads as one repeating story: spark to result.",
              "Repeated numbers in a spread amplify that number's theme.",
              "It's a memory scaffold, not a claim of mystical number-power.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Across every suit, the Two tends to carry the theme of…", options: [
              { id: "a", text: "A pair, a balance or a choice", correct: true, explanation: "Two of anything means there's another side to think about." },
              { id: "b", text: "The end of the whole story", correct: false, explanation: "That is the Ten." },
              { id: "c", text: "A spark before anything else", correct: false, explanation: "That is the Ace." },
            ] },
            { id: "q2", type: "mcq", prompt: "What are the number meanings good for?", options: [
              { id: "a", text: "Remembering the cards more easily", correct: true, explanation: "Ten number meanings and four suits get you through forty cards." },
              { id: "b", text: "Proving that numbers have powers", correct: false, explanation: "They are a way to remember the cards. They don't prove anything." },
              { id: "c", text: "Picking your lottery numbers well", correct: false, explanation: "Sadly, no. They only help you read the cards." },
            ] },
            { id: "q3", type: "mcq", prompt: "You draw three Fives from different suits. What does that suggest?", cards: [{ img: "/images/tarot/cups-5.webp", alt: "Five of Cups" }, { img: "/images/tarot/swords-5.webp", alt: "Five of Swords" }, { img: "/images/tarot/wands-5.webp", alt: "Five of Wands" }], options: [
              { id: "a", text: "Friction in more than one place", correct: true, explanation: "Each Five is a bump, so three of them say the bumps are spread around." },
              { id: "b", text: "The cards weren't shuffled right", correct: false, explanation: "Repeated numbers happen, and they're one of the easiest patterns to read." },
              { id: "c", text: "Good luck coming from every side", correct: false, explanation: "Fives are the hard spot in each suit, so this one is a bit less cheerful." },
            ] },
            { id: "q4", type: "true-false", prompt: "Reading a single suit from Ace to Ten gives a 'spark to full result' story.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — each suit tells that arc in its own voice." },
              { id: "f", text: "False", correct: false, explanation: "The Ace→Ten arc is exactly that progression." },
            ] },
            { id: "q5", type: "true-false", prompt: "Pip numerology proves that numbers carry inherent magical power.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — it's a memory aid, not a claim of number-magic." },
              { id: "f", text: "False", correct: true, explanation: "Correct — keep it framed as an honest reading scaffold." },
            ] },
            { id: "q6", type: "recall", prompt: "Type the number whose 'core feeling' across the suits is disruption, conflict, or the necessary stumble.", options: [], answer: "five", accept: ["5", "the five", "fives"], explanation: "Fives are the friction point in every suit — grief, fighting, exclusion, squabbling." },
          ],
        },
        {
          id: "l8-court-cards",
          title: "The court cards in depth",
          objective: "Recall the four court ranks and read them as people, energies, or stages.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Each suit has four court cards — Page, Knight, Queen, King — for sixteen in all. They're the cards beginners find hardest, because they can mean three different things at once: a person, an energy you're being asked to embody, or a stage of maturity in that suit's theme." },
            { kind: "table", headers: ["Court", "Maturity / role", "Often represents"], rows: [
              ["Page", "The student", "A beginner, a message, curiosity, potential"],
              ["Knight", "The doer", "Action, pursuit, energy taken to an extreme"],
              ["Queen", "Inner mastery", "Nurturing, embodying the suit from within"],
              ["King", "Outer mastery", "Authority, leadership, the suit expressed outward"],
            ] },
            { kind: "flip", prompt: "Meet the court of Cups", instructions: "Tap a card to see who lives in the cup", back: "/images/tarot/backside.webp", cards: [
              { img: "/images/tarot/cups-11.webp", name: "Page of Cups", caption: "A little fish peeks over the edge. The Page is a beginner who is curious about every feeling." },
              { img: "/images/tarot/cups-12.webp", name: "Knight of Cups", caption: "A horse leaps right out of the water. The Knight follows their heart, and does it quickly." },
              { img: "/images/tarot/cups-13.webp", name: "Queen of Cups", caption: "A swan floats and doesn't make a fuss. The Queen knows her feelings from the inside." },
              { img: "/images/tarot/cups-14.webp", name: "King of Cups", caption: "A lion sits up to his neck in water and stays calm. The King leads without splashing." },
            ] },
            { kind: "callout", tone: "tip", title: "Person or energy?", text: "A court card might be a literal person in your life, or it might be an energy you're being invited to embody. Let the surrounding cards and your question guide which." },
            { kind: "callout", tone: "tradition", title: "Court + suit = personality", text: "Blend the rank with the suit and a character appears. The Queen of Cups is emotionally wise and deeply caring; the Knight of Swords charges in with sharp ideas and zero patience; the King of Pentacles is the steady, prosperous provider; the Page of Wands is the eager spark of a new creative idea. Sixteen little personalities, all built from two facts." },
            { kind: "match", prompt: "Who is this?", instructions: "Tap the card each person sounds like", pairs: [
              { cue: "Page of Wands", img: "/images/tarot/wands-11.webp", match: "The new kid with a brilliant idea and no plan yet" },
              { cue: "Knight of Cups", img: "/images/tarot/cups-12.webp", match: "The romantic who has already written you a song" },
              { cue: "Knight of Swords", img: "/images/tarot/swords-12.webp", match: "The one who jumps into every debate at full speed" },
              { cue: "Queen of Swords", img: "/images/tarot/swords-13.webp", match: "The friend who tells you the truth, kindly and once" },
              { cue: "King of Cups", img: "/images/tarot/cups-14.webp", match: "The calm one everybody calls when they're upset" },
              { cue: "King of Pentacles", img: "/images/tarot/pentacles-14.webp", match: "The steady one whose bills are paid early" },
            ] },
            { kind: "callout", tone: "history", title: "Why 'Page' and 'Knight'?", text: "The court ranks echo a medieval household: the page (a young attendant in training), the knight (the mounted man of action), and the king and queen at the head. Some decks rename them — Princess/Prince, or Daughter/Son/Mother/Father — but the four-step ladder of maturity is the same." },
            { kind: "callout", tone: "evidence", title: "Not literal fortune-telling about people", text: "A court card 'being' someone in your life is an interpretive choice, not a fact the card delivers. Held honestly, it's a prompt — 'who in my life is acting like this? am I?' — rather than a claim to identify a stranger or predict their behavior." },
            { kind: "keyfacts", items: [
              "16 court cards = 4 ranks × 4 suits.",
              "Pages = students/messages; Knights = action; Queens = inner mastery; Kings = outer mastery.",
              "A court can be a person, an energy to embody, or a stage of growth.",
              "Court + suit = a recognizable little personality.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "A Page most often represents…", options: [
              { id: "a", text: "A beginner or a message", correct: true, explanation: "Pages are new at it, and they often bring news." },
              { id: "b", text: "The person who is in charge", correct: false, explanation: "That is the King." },
              { id: "c", text: "The end of a long project", correct: false, explanation: "Endings belong to the Tens." },
            ] },
            { id: "q2", type: "mcq", prompt: "Which court rank typically signals outward authority and leadership?", options: [
              { id: "a", text: "The King", correct: true, explanation: "Correct — mastery expressed outward." },
              { id: "b", text: "The Page", correct: false, explanation: "The Page is the beginner." },
              { id: "c", text: "The Knight", correct: false, explanation: "The Knight is action/pursuit." },
            ] },
            { id: "q3", type: "mcq", prompt: "The Knight is best summarized as…", options: [
              { id: "a", text: "Someone who charges ahead", correct: true, explanation: "A Knight wants the thing now and goes after it." },
              { id: "b", text: "Someone who is just starting", correct: false, explanation: "That is the Page." },
              { id: "c", text: "Someone who takes care of others", correct: false, explanation: "That is closer to the Queen." },
            ] },
            { id: "q4", type: "mcq", prompt: "How would you read the Queen of Cups?", cards: [{ img: "/images/tarot/cups-13.webp", alt: "Queen of Cups, a swan floating in a cup" }], options: [
              { id: "a", text: "Wise and kind about feelings", correct: true, explanation: "A Queen has mastered her suit on the inside, and Cups are feelings." },
              { id: "b", text: "Quick to argue and very sharp", correct: false, explanation: "That is closer to the Knight of Swords." },
              { id: "c", text: "Careful with money and plans", correct: false, explanation: "Money belongs to Pentacles." },
            ] },
            { id: "q5", type: "true-false", prompt: "A court card can represent an energy within you rather than another person.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — it may be a person or a facet of yourself." },
              { id: "f", text: "False", correct: false, explanation: "It can absolutely represent your own energy." },
            ] },
            { id: "q6", type: "recall", prompt: "Type the court rank that represents a beginner, a student, or an incoming message.", options: [], answer: "page", accept: ["the page", "pages", "princess"], explanation: "Pages are the youthful students of their suit — curiosity, potential, and news." },
          ],
        },
        {
          id: "l9-reversals",
          title: "Reversals",
          objective: "Explain what a reversed card means and that using reversals is optional.",
          estMinutes: 4,
          blocks: [
            { kind: "text", text: "When a card comes out upside-down, that's a 'reversal.' Reversed cards are usually read as a blocked, weakened, internalized, or shadow version of the upright meaning." },
            { kind: "text", text: "There's no single rule everyone follows. Common ways to read a reversal include: the upright energy is blocked or delayed; it's turned inward rather than expressed outward; it's present but in excess or deficiency; or it's an invitation to look at the card's shadow side. Pick one approach and stay consistent, at least within a reading." },
            { kind: "table", headers: ["Reversal style", "How you'd read it"], rows: [
              ["Blocked / delayed", "The upright meaning is stuck or not yet flowing"],
              ["Internalized", "The energy is private, inward, not yet acted on"],
              ["Excess / deficiency", "Too much or too little of the upright quality"],
              ["Shadow side", "The card's harder or hidden face is showing"],
            ] },
            { kind: "flip", prompt: "Four cards, upside down", instructions: "Tap each card, and notice which way up it lands", back: "/images/tarot/backside.webp", cards: [
              { img: "/images/tarot/cups-1.webp", name: "Ace of Cups, reversed", caption: "This one is blocked. There is a feeling here, and nobody has said it out loud yet.", reversed: true },
              { img: "/images/tarot/swords-2.webp", name: "Two of Swords, reversed", caption: "This one has turned inward. You're making a decision quietly, on your own.", reversed: true },
              { img: "/images/tarot/major-9.webp", name: "The Hermit, reversed", caption: "This one is too much of a good thing. Time alone helped, and it has gone on a while.", reversed: true },
              { img: "/images/tarot/major-17.webp", name: "The Star, reversed", caption: "This is the card's shadow side. Hope is still there, and it's hard to see tonight.", reversed: true },
            ] },
            { kind: "sort", prompt: "Which way up is it?", instructions: "Tap the way the card was facing", groups: [
              { name: "Upright", accent: "#c9881f", items: ["Ace of Cups: a new feeling pours out", "The Hermit: a good rest on your own", "The Star: hope comes easily"] },
              { name: "Reversed", accent: "#5b6bb5", items: ["Ace of Cups: a feeling stays bottled up", "The Hermit: alone for too long", "The Star: hope is hard to find"] },
            ] },
            { kind: "callout", tone: "tradition", title: "Optional, not mandatory", text: "Plenty of skilled readers don't use reversals at all — they read every card upright and let nuance come from position and surrounding cards. It's a personal choice; pick the approach that helps you reflect." },
            { kind: "callout", tone: "tip", title: "A gentler default for beginners", text: "If reversals overwhelm you, read all cards upright at first and treat an upside-down card simply as a nudge toward the 'quieter' or 'less resolved' end of that card's meaning. You can add fuller reversal systems later, once the 78 uprights feel familiar." },
            { kind: "keyfacts", items: [
              "A reversal = a card drawn upside-down.",
              "Common readings: blocked, internalized, excessive/deficient, or shadow.",
              "Using reversals at all is entirely optional.",
              "Consistency within a reading matters more than which system you pick.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "A reversed card is usually read as…", options: [
              { id: "a", text: "A blocked or quieter version", correct: true, explanation: "The meaning is still there. It is stuck, or it is turned inward." },
              { id: "b", text: "The exact opposite, every time", correct: false, explanation: "It is usually softer than that. An upside-down Sun is a cloudy day, and the sun is still up there." },
              { id: "c", text: "A sign to start the reading over", correct: false, explanation: "Nothing went wrong. The card just came out that way up." },
            ] },
            { id: "q2", type: "mcq", prompt: "Besides reversals, nuance in a reading also comes from…", options: [
              { id: "a", text: "The card's spot and its neighbors", correct: true, explanation: "The same card reads differently next to different cards." },
              { id: "b", text: "How quickly you turned it over", correct: false, explanation: "Take as long as you like. Speed doesn't change the card." },
              { id: "c", text: "Which hand you used to pick it up", correct: false, explanation: "Either hand works." },
            ] },
            { id: "q3", type: "mcq", prompt: "What is a good way to start with reversals?", options: [
              { id: "a", text: "Read every card upright for now", correct: true, explanation: "Learn the 78 upright meanings first. The upside-down ones can wait." },
              { id: "b", text: "Put the upside-down cards back", correct: false, explanation: "You can turn a card the right way up and still use it." },
              { id: "c", text: "Stop when one turns up reversed", correct: false, explanation: "A reversed card is no reason to stop. Plenty of readers just turn it around." },
            ] },
            { id: "q4", type: "true-false", prompt: "Every reader must use reversals.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — using reversals is optional." },
              { id: "f", text: "False", correct: true, explanation: "Correct — many readers read all cards upright." },
            ] },
            { id: "q5", type: "true-false", prompt: "There is exactly one correct, universal way to interpret a reversed card.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — blocked, internalized, excess, and shadow are all valid styles." },
              { id: "f", text: "False", correct: true, explanation: "Correct — pick a style and stay consistent." },
            ] },
          ],
        },
      ],
    },
    {
      id: "m3",
      title: "Reading",
      lessons: [
        {
          id: "l10-spreads",
          title: "Spreads: three-card & the Celtic Cross",
          objective: "Name common spreads and what each position contributes.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "A 'spread' is a layout where each position has a fixed meaning before any card lands in it. The spread is the grammar of a reading; the cards are the words. Start simple and add positions only as you grow comfortable." },
            { kind: "list", items: [
              "**One card** — a focus, a theme for the day, or a direct prompt to reflect on.",
              "**Three cards** — a flexible classic: past / present / future, or situation / action / outcome, or mind / body / spirit.",
              "**Celtic Cross** — a ten-card spread covering the heart of the matter, challenges, past, future, hopes, and outcome. Powerful, but best once you know the cards.",
            ] },
            { kind: "flip", prompt: "Try a three-card reading", instructions: "Turn them from left to right: past, present, future", back: "/images/tarot/backside.webp", cards: [
              { img: "/images/tarot/cups-5.webp", name: "Past: Five of Cups", caption: "Something didn't work out, and it hurt. Two cups are still standing." },
              { img: "/images/tarot/major-9.webp", name: "Present: The Hermit", caption: "There is a lantern and a pile of books. You're taking quiet time to work out what you want." },
              { img: "/images/tarot/wands-1.webp", name: "Future: Ace of Wands", caption: "This stick has just caught fire. A new idea could be worth following." },
            ] },
            { kind: "text", text: "Now read all three together. Something ended, you've been quiet since, and a new idea is starting to catch. The last card shows where things are leaning today. What you do about it is still up to you." },
            { kind: "sort", prompt: "Pick a spread for the question", instructions: "Tap the spread that fits each question", groups: [
              { name: "One card", accent: "#c9881f", items: ["What should I keep in mind today?", "What is the theme of my week?"] },
              { name: "Three cards", accent: "#5b6bb5", items: ["What led here, where am I, and what's next?", "What's going on, what can I do, and where does it go?"] },
              { name: "Celtic Cross", accent: "#6a9a4a", items: ["What is under this big, tangled year?", "I want to look at my hopes, my fears and everyone involved"] },
            ] },
            { kind: "callout", tone: "tip", title: "Position gives meaning", text: "The same card reads differently by position. The Tower in a 'challenge' spot reads differently than in an 'outcome' spot. Always read the card through the lens of the slot it landed in." },
            { kind: "text", text: "The classic ten-position Celtic Cross is the most-taught large spread. You don't need to memorize it today — just recognize that each slot frames the next card you turn over. Books number the first six positions in slightly different orders; this is the order Mapped's Celtic Cross reading uses." },
            { kind: "table", headers: ["#", "Position", "What it frames"], rows: [
              ["1", "The heart of the matter", "The core of the situation"],
              ["2", "The crossing", "The immediate challenge or tension"],
              ["3", "The foundation", "The root beneath the situation"],
              ["4", "The recent past", "What's passing out of the situation"],
              ["5", "The crown", "Goals, ideals, the best that could come of it"],
              ["6", "The near future", "What's approaching next"],
              ["7–10", "Self, environment, hopes/fears, outcome", "The reader, outside forces, inner pulls, and where it tends"],
            ] },
            { kind: "callout", tone: "tradition", title: "Design your own", text: "Spreads aren't sacred templates — readers invent them all the time. A 'decision' spread might be option A / option B / what you're not seeing. The only rule is to name each position's meaning before you deal, so the cards have a frame to speak through." },
            { kind: "keyfacts", items: [
              "A spread assigns a fixed meaning to each position before dealing.",
              "Three-card spreads are the flexible workhorse (past/present/future, etc.).",
              "The Celtic Cross is a 10-card spread for deeper questions.",
              "You can design your own spread — just define the positions first.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "A common three-card spread is…", options: [
              { id: "a", text: "Past, present and future", correct: true, explanation: "Three spots, one card in each, and you read them from left to right." },
              { id: "b", text: "King, Queen and Knight", correct: false, explanation: "Those are court cards. They can land in any spot." },
              { id: "c", text: "Sun, Moon and rising sign", correct: false, explanation: "Those are from an astrology chart." },
            ] },
            { id: "q2", type: "mcq", prompt: "The Celtic Cross uses how many cards?", options: [
              { id: "a", text: "Ten", correct: true, explanation: "Correct — it's a ten-card spread." },
              { id: "b", text: "Three", correct: false, explanation: "Three is the small classic spread." },
              { id: "c", text: "Twenty-two", correct: false, explanation: "That's the count of the Major Arcana, not the spread." },
            ] },
            { id: "q3", type: "mcq", prompt: "You're making up your own spread. What comes first?", options: [
              { id: "a", text: "Decide what each spot means", correct: true, explanation: "Name the spots before you deal, so the cards have a question to answer." },
              { id: "b", text: "Take out all the Minor Arcana", correct: false, explanation: "You can use the whole deck. Most people do." },
              { id: "c", text: "Lay out ten cards to be safe", correct: false, explanation: "Any number works. One card is a spread too." },
            ] },
            { id: "q4", type: "true-false", prompt: "A card's meaning can shift depending on its position in the spread.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — position is part of the meaning." },
              { id: "f", text: "False", correct: false, explanation: "Position genuinely changes the reading." },
            ] },
            { id: "q5", type: "true-false", prompt: "Spreads are fixed, sacred templates that readers may never modify.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — readers design custom spreads all the time." },
              { id: "f", text: "False", correct: true, explanation: "Correct — just name each position's meaning first." },
            ] },
          ],
        },
        {
          id: "l11-narrative",
          title: "Reading as narrative",
          objective: "Weave several cards into a single coherent story rather than reading them in isolation.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "A beginner reads each card as a separate fortune-cookie line. A skilled reader reads the cards as a story — letting them talk to each other so a single narrative emerges. This is where tarot's reflective power really lives." },
            { kind: "callout", tone: "tradition", title: "The cards are sentences, not headlines", text: "Imagine three cards as the beginning, middle, and end of a paragraph. The first sets the scene, the second introduces a turn, the third resolves it. Your job isn't to decode three separate omens — it's to tell the one story that connects them." },
            { kind: "list", ordered: true, items: [
              "**Take in the whole spread first.** Before naming any single card, notice the overall mood, the dominant suit, and any repeated numbers or recurring images.",
              "**Find the through-line.** Ask what question or tension links the cards. Often one card is clearly the 'subject' and the others comment on it.",
              "**Read in sequence.** Let each card pick up where the last left off, like clauses in a sentence: 'because of this… which leads to… and so…'.",
              "**Connect it back to you.** Translate the finished story into a reflective question about your actual situation.",
            ] },
            { kind: "callout", tone: "tip", title: "Let images literally point", text: "Notice where the figures look and which way they face. A character gazing back toward an earlier card is dwelling on the past; one turned toward the next card is moving forward. Smith's illustrations are full of these little directional cues you can read like body language." },
            { kind: "callout", tone: "evidence", title: "Why narrative helps you, honestly", text: "Building a story out of the cards is an act of meaning-making by you, the reader — that's the feature, not a flaw. Coherent narratives are how humans understand their own lives, so weaving the cards into one can genuinely clarify thinking, even with no claim that the cards 'know' anything." },
            { kind: "keyfacts", items: [
              "Read the whole spread as one story, not separate omens.",
              "Find the through-line that links the cards before decoding details.",
              "Directional cues (where figures face) connect card to card.",
              "The meaning-making is yours — that's exactly why it clarifies thinking.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Reading 'as narrative' means…", options: [
              { id: "a", text: "Telling one story with all the cards", correct: true, explanation: "Each card picks up where the last one stopped." },
              { id: "b", text: "Reading each card as its own message", correct: false, explanation: "That is how most people start, and the story comes with practice." },
              { id: "c", text: "Making up the story before you deal", correct: false, explanation: "The cards come first. The story grows out of what turned up." },
            ] },
            { id: "q2", type: "mcq", prompt: "A good first step before decoding individual cards is to…", options: [
              { id: "a", text: "Look at the whole spread at once", correct: true, explanation: "Notice the mood, which suit shows up most and any repeated numbers." },
              { id: "b", text: "Say what is going to happen next", correct: false, explanation: "The cards give you something to think about. They can't promise what comes next." },
              { id: "c", text: "Put back any card you don't like", correct: false, explanation: "The card you don't like often has the most to say." },
            ] },
            { id: "q3", type: "mcq", prompt: "Why does turning the cards into a story help?", options: [
              { id: "a", text: "Stories help people make sense of things", correct: true, explanation: "You do the connecting, and that is why it clears your head." },
              { id: "b", text: "The cards know more than they're saying", correct: false, explanation: "The cards are paper. The connecting is all you." },
              { id: "c", text: "The rules of tarot say you have to do it", correct: false, explanation: "There's no rule book. It is a skill people pick up because it works." },
            ] },
            { id: "q4", type: "true-false", prompt: "The direction a figure faces can be used to connect one card to another in a spread.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — directional cues read like body language." },
              { id: "f", text: "False", correct: false, explanation: "Where figures look is a real, useful cue." },
            ] },
            { id: "q5", type: "true-false", prompt: "Narrative reading claims the cards themselves possess knowledge of events.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — the story is the reader's meaning-making." },
              { id: "f", text: "False", correct: true, explanation: "Correct — the clarity comes from you, not the cards." },
            ] },
          ],
        },
        {
          id: "l12-ethics",
          title: "Reading ethically",
          objective: "Apply an ethical, reflective stance to a reading.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "How you frame a reading matters, and it matters even more when you read for someone else. The healthiest stance treats the cards as a prompt for reflection and keeps the querent's agency front and center at all times." },
            { kind: "callout", tone: "safety", title: "Lines a responsible reader doesn't cross", text: "Don't diagnose illness, predict death, or give legal or financial directives. If someone is in crisis, point them to real support, not a card. Tarot is for reflection — never a substitute for medical, legal, mental-health, or financial advice." },
            { kind: "callout", tone: "tip", title: "Frame for agency", text: "Instead of 'will X happen to me,' try 'what can I bring to X?' Open questions turn the cards into a mirror for choices you can actually make." },
            { kind: "callout", tone: "safety", title: "Reading for other people", text: "When you read for someone, you hold real influence over how they feel. Don't read for a third party who isn't present ('what is my ex really thinking?'), don't deliver doom, and get consent before reading on sensitive topics. Offer interpretations as 'one way to see this,' not as verdicts about their life." },
            { kind: "callout", tone: "culture", title: "Respect, not appropriation", text: "Tarot draws on many traditions and is read in many cultures. Be honest about what you do and don't know, avoid dressing reflection up as ancient secret wisdom you can't source, and don't claim authority or lineage you haven't actually earned." },
            { kind: "list", items: [
              "**Consent first** — ask before reading for or about someone.",
              "**Agency always** — frame outcomes as choices, never as fixed fate.",
              "**Stay in your lane** — refer out for medical, legal, financial, or mental-health concerns.",
              "**No fear-selling** — never use a scary card to create dependence or upsell more readings.",
            ] },
            { kind: "keyfacts", items: [
              "Center the querent's agency; frame outcomes as choices.",
              "Never diagnose illness, predict death, or give legal/financial directives.",
              "Get consent; don't read on absent third parties or deliver doom.",
              "Refer people in crisis to real, professional support.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "A responsible reader avoids…", options: [
              { id: "a", text: "Telling someone they're ill", correct: true, explanation: "That question belongs to a doctor, whatever card came up." },
              { id: "b", text: "Asking open questions", correct: false, explanation: "Open questions are one of the best parts of a reading." },
              { id: "c", text: "Looking at where each card fell", correct: false, explanation: "That is just reading the spread." },
            ] },
            { id: "q2", type: "mcq", prompt: "A healthier way to frame a question is…", options: [
              { id: "a", text: "'What can I bring to this?'", correct: true, explanation: "It asks about the part you can do something about." },
              { id: "b", text: "'What is going to happen to me?'", correct: false, explanation: "That asks the cards for a promise, and they can't make one." },
              { id: "c", text: "'Which medicine should I take?'", correct: false, explanation: "That one is for a doctor or a pharmacist." },
            ] },
            { id: "q3", type: "mcq", prompt: "When reading for another person, an ethical reader…", options: [
              { id: "a", text: "Asks first, and offers ideas gently", correct: true, explanation: "It is their life, so they get to decide what fits." },
              { id: "b", text: "Reads about people who aren't there", correct: false, explanation: "Someone who isn't in the room hasn't said yes to a reading." },
              { id: "c", text: "Uses a scary card to sell another one", correct: false, explanation: "Frightening people into paying is the thing to stay away from." },
            ] },
            { id: "q4", type: "true-false", prompt: "Tarot is an appropriate substitute for professional medical or legal advice.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — it's for reflection, never a substitute for professional advice." },
              { id: "f", text: "False", correct: true, explanation: "Correct — keep tarot to reflection." },
            ] },
            { id: "q5", type: "true-false", prompt: "It's fine to read about an absent third party and tell the querent what that person 'really' thinks.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — avoid reading on absent people; respect their privacy and your limits." },
              { id: "f", text: "False", correct: true, explanation: "Correct — keep readings consenting and agency-centered." },
            ] },
            { id: "q6", type: "recall", prompt: "Type the one word for the permission you should get before reading for or about someone.", options: [], answer: "consent", accept: ["permission"], explanation: "Get consent first — never read for or about someone without it." },
          ],
        },
      ],
    },
  ],

  finalTest: [
    { id: "f1", type: "mcq", prompt: "Tarot is best understood as…", lessonId: "l1-reflective-tool", options: [
      { id: "a", text: "A set of pictures to think with", correct: true, explanation: "The pictures bring up your own thoughts, and that is what a reading works with." },
      { id: "b", text: "A proven way to see the future", correct: false, explanation: "Nobody has shown that cards can tell the future." },
      { id: "c", text: "A test of someone's character", correct: false, explanation: "A card shows a situation. It doesn't grade anyone." },
      { id: "d", text: "A part of modern astronomy", correct: false, explanation: "Astronomy is the science of stars and planets, and it doesn't use cards." },
    ] },
    { id: "f2", type: "mcq", prompt: "A full tarot deck has how many cards?", lessonId: "l3-structure", options: [
      { id: "a", text: "78", correct: true, explanation: "There are 22 Major Arcana and 56 Minor Arcana, and together they make 78." },
      { id: "b", text: "52", correct: false, explanation: "That is an ordinary deck of playing cards without the jokers." },
      { id: "c", text: "22", correct: false, explanation: "That is only the Major Arcana." },
      { id: "d", text: "100", correct: false, explanation: "That is a nice round number, but it's 22 too many." },
    ] },
    { id: "f3", type: "mcq", prompt: "Tarot originally began as…", lessonId: "l2-history", options: [
      { id: "a", text: "A card game in Italy", correct: true, explanation: "It was called tarocchi, and it was played for about three hundred years before anyone told fortunes with it." },
      { id: "b", text: "A sacred book in Egypt", correct: false, explanation: "That story was made up in France in the 1700s." },
      { id: "c", text: "A doctor's chart in England", correct: false, explanation: "Tarot has never had anything to do with medicine." },
      { id: "d", text: "A parlor trick in the 1900s", correct: false, explanation: "The game is from the 1400s. The most famous deck is the part from the 1900s." },
    ] },
    { id: "f4", type: "mcq", prompt: "How many Major Arcana are there?", lessonId: "l3-structure", options: [
      { id: "a", text: "22", correct: true, explanation: "They run from the Fool at 0 to the World at 21, which makes 22." },
      { id: "b", text: "56", correct: false, explanation: "That is how many Minor Arcana cards there are." },
      { id: "c", text: "14", correct: false, explanation: "That is how many cards are in one suit." },
      { id: "d", text: "4", correct: false, explanation: "That is how many suits there are." },
    ] },
    { id: "f5", type: "mcq", prompt: "The Minor Arcana consist of…", lessonId: "l3-structure", options: [
      { id: "a", text: "Four suits of 14 cards", correct: true, explanation: "Wands, Cups, Swords and Pentacles have 14 cards each, which makes 56." },
      { id: "b", text: "Two suits of 28 cards", correct: false, explanation: "There are four suits." },
      { id: "c", text: "One suit of 56 cards", correct: false, explanation: "The 56 cards are split between four suits." },
      { id: "d", text: "Seven suits of 8 cards", correct: false, explanation: "It adds up to 56, but tarot only has four suits." },
    ] },
    { id: "f6", type: "mcq", prompt: "Cups correspond to…", lessonId: "l5-suits-elements", options: [
      { id: "a", text: "Water and feelings", correct: true, explanation: "A cup holds water, and water stands for feelings." },
      { id: "b", text: "Fire and passion", correct: false, explanation: "That is Wands." },
      { id: "c", text: "Earth, money and work", correct: false, explanation: "That is Pentacles." },
      { id: "d", text: "Air and thinking", correct: false, explanation: "That is Swords." },
    ] },
    { id: "f7", type: "mcq", prompt: "Swords correspond to…", lessonId: "l5-suits-elements", options: [
      { id: "a", text: "Air and thinking", correct: true, explanation: "A sword is sharp, and so is a clear thought." },
      { id: "b", text: "Water and feelings", correct: false, explanation: "That is Cups." },
      { id: "c", text: "Earth and the body", correct: false, explanation: "That is Pentacles." },
      { id: "d", text: "Fire and passion", correct: false, explanation: "That is Wands." },
    ] },
    { id: "f8", type: "mcq", prompt: "Wands correspond to…", lessonId: "l5-suits-elements", options: [
      { id: "a", text: "Fire and passion", correct: true, explanation: "A wand is a stick that can catch fire, so it stands for drive and ideas." },
      { id: "b", text: "Water and feelings", correct: false, explanation: "That is Cups." },
      { id: "c", text: "Earth and money", correct: false, explanation: "That is Pentacles." },
      { id: "d", text: "Air and conflict", correct: false, explanation: "That is Swords." },
    ] },
    { id: "f9", type: "mcq", prompt: "The Death card most often means…", lessonId: "l4-major-arcana", options: [
      { id: "a", text: "One thing ends and another begins", correct: true, explanation: "It is about an ending that makes room, like finishing school or leaving a job." },
      { id: "b", text: "Someone in your life is going to die", correct: false, explanation: "The card is a symbol for change, and it can't predict a death." },
      { id: "c", text: "You're about to lose a lot of money", correct: false, explanation: "Money troubles belong to the Pentacles, usually the Five." },
      { id: "d", text: "You should cancel your plans for today", correct: false, explanation: "No card asks you to do that. This one is about change." },
    ] },
    { id: "f10", type: "mcq", prompt: "The Devil card is best read as…", lessonId: "l4-major-arcana", options: [
      { id: "a", text: "A trap you can walk out of", correct: true, explanation: "It points at a habit or a tie that has a hold on you, and you can loosen it." },
      { id: "b", text: "Someone evil coming to find you", correct: false, explanation: "Nobody is coming. The card is about what you feel stuck in." },
      { id: "c", text: "A lot of money on its way", correct: false, explanation: "Money belongs to the Pentacles." },
      { id: "d", text: "A punishment that you earned", correct: false, explanation: "The card isn't a judge. It asks what has a hold on you." },
    ] },
    { id: "f11", type: "mcq", prompt: "An Ace in a suit represents…", lessonId: "l6-minor-pips", options: [
      { id: "a", text: "A seed, or a beginning", correct: true, explanation: "An Ace is the first card of the suit, so it is where the story starts." },
      { id: "b", text: "The end of the story", correct: false, explanation: "That is the Ten." },
      { id: "c", text: "A fight or a loss", correct: false, explanation: "That is the Five." },
      { id: "d", text: "Someone who is in charge", correct: false, explanation: "That is a King, one of the court cards." },
    ] },
    { id: "f12", type: "mcq", prompt: "Across the suits, the Fives tend to bring…", lessonId: "l7-pip-numerology", options: [
      { id: "a", text: "Trouble or loss", correct: true, explanation: "The Five is the bump in the middle of every suit's story." },
      { id: "b", text: "Peace and harmony", correct: false, explanation: "That is the Six, right after the trouble." },
      { id: "c", text: "A fresh beginning", correct: false, explanation: "That is the Ace." },
      { id: "d", text: "A finished story", correct: false, explanation: "That is the Ten." },
    ] },
    { id: "f13", type: "mcq", prompt: "How do you read a pip card like the Ten of Cups?", lessonId: "l6-minor-pips", options: [
      { id: "a", text: "Put the number and the suit together", correct: true, explanation: "Ten is the end of the story and Cups are feelings, so you get a full heart." },
      { id: "b", text: "Read all four Tens in the same way", correct: false, explanation: "The suit changes the subject. A Ten of Swords is a much worse day." },
      { id: "c", text: "Go by the suit and skip the number", correct: false, explanation: "The suit gives you the subject. You still need to know how far along the story is." },
      { id: "d", text: "Go by the number and skip the suit", correct: false, explanation: "The number tells you how far along you are. You still need to know what it's about." },
    ] },
    { id: "f14", type: "mcq", prompt: "The number meanings, Ace to Ten, are best described as…", lessonId: "l7-pip-numerology", options: [
      { id: "a", text: "A handy way to remember the cards", correct: true, explanation: "Ten numbers and four suits cover forty cards, so there's less to learn by heart." },
      { id: "b", text: "Proof that numbers have real powers", correct: false, explanation: "They help you remember. They don't prove anything about numbers." },
      { id: "c", text: "A method for picking lottery numbers", correct: false, explanation: "If it worked, tarot readers would have nicer cars." },
      { id: "d", text: "A secret code from ancient Egypt", correct: false, explanation: "Tarot has no known tie to ancient Egypt." },
    ] },
    { id: "f15", type: "mcq", prompt: "How many court cards are in a full deck?", lessonId: "l8-court-cards", options: [
      { id: "a", text: "16", correct: true, explanation: "A Page, Knight, Queen and King in each of four suits makes 16." },
      { id: "b", text: "4", correct: false, explanation: "That is how many there are in one suit." },
      { id: "c", text: "22", correct: false, explanation: "That is how many Major Arcana cards there are." },
      { id: "d", text: "40", correct: false, explanation: "That is how many number cards there are, Ace to Ten in four suits." },
    ] },
    { id: "f16", type: "mcq", prompt: "A Page most often represents…", lessonId: "l8-court-cards", options: [
      { id: "a", text: "A beginner or a message", correct: true, explanation: "A Page is the student of the suit, and often brings news." },
      { id: "b", text: "Someone who is in charge", correct: false, explanation: "That is the King." },
      { id: "c", text: "The end of a long story", correct: false, explanation: "That is a Ten." },
      { id: "d", text: "A card drawn upside down", correct: false, explanation: "That is called a reversal, and any card can do it." },
    ] },
    { id: "f17", type: "mcq", prompt: "Which court card signals outward authority?", lessonId: "l8-court-cards", options: [
      { id: "a", text: "The King", correct: true, explanation: "The King has mastered his suit and leads other people with it." },
      { id: "b", text: "The Page", correct: false, explanation: "The Page is the beginner." },
      { id: "c", text: "The Knight", correct: false, explanation: "The Knight is the one charging ahead." },
      { id: "d", text: "The Ace", correct: false, explanation: "The Ace is a number card, and it stands for a beginning." },
    ] },
    { id: "f18", type: "mcq", prompt: "A reversed card usually reads as…", lessonId: "l9-reversals", options: [
      { id: "a", text: "A blocked or quieter version", correct: true, explanation: "The meaning is still there. It is stuck, or it is turned inward." },
      { id: "b", text: "A mistake in the printing", correct: false, explanation: "The card just came out of the deck that way up." },
      { id: "c", text: "The exact opposite, every time", correct: false, explanation: "It is usually softer than a full opposite." },
      { id: "d", text: "A card with no meaning at all", correct: false, explanation: "It still means something. You can also turn it upright and read it as usual." },
    ] },
    { id: "f19", type: "mcq", prompt: "The Celtic Cross spread uses…", lessonId: "l10-spreads", options: [
      { id: "a", text: "Ten cards", correct: true, explanation: "It has ten spots, from the heart of the matter to where things are heading." },
      { id: "b", text: "Three cards", correct: false, explanation: "Three cards is the smaller classic, often past, present and future." },
      { id: "c", text: "One card", correct: false, explanation: "One card is a quick draw for the day." },
      { id: "d", text: "Seventy-eight cards", correct: false, explanation: "That is the whole deck, and you'd need a bigger table." },
    ] },
    { id: "f20", type: "mcq", prompt: "Reading 'as narrative' means…", lessonId: "l11-narrative", options: [
      { id: "a", text: "Telling one story with all the cards", correct: true, explanation: "Each card picks up where the last one stopped." },
      { id: "b", text: "Reading every card as its own message", correct: false, explanation: "That is how most people start. A story links them together." },
      { id: "c", text: "Using only the Major Arcana cards", correct: false, explanation: "You can tell a story with any cards that turn up." },
      { id: "d", text: "Working out the dates things happen", correct: false, explanation: "The cards can't give you dates." },
    ] },
    { id: "f21", type: "mcq", prompt: "The Rider–Waite–Smith deck dates from…", lessonId: "l2-history", options: [
      { id: "a", text: "1909", correct: true, explanation: "The publisher was William Rider, and Pamela Colman Smith drew the pictures." },
      { id: "b", text: "Ancient Egypt", correct: false, explanation: "Tarot has no known tie to ancient Egypt." },
      { id: "c", text: "1450", correct: false, explanation: "That is about when the oldest surviving decks were painted in Italy." },
      { id: "d", text: "1990", correct: false, explanation: "It is much older than that. Your great-grandparents could have owned one." },
    ] },
    { id: "f22", type: "mcq", prompt: "Pamela Colman Smith's key contribution to the 1909 deck was…", lessonId: "l2-history", options: [
      { id: "a", text: "A scene on every Minor card", correct: true, explanation: "Most decks before hers only showed the right number of cups or coins." },
      { id: "b", text: "A fifth suit for the deck", correct: false, explanation: "The deck still has four suits." },
      { id: "c", text: "The card game called tarocchi", correct: false, explanation: "The game was already more than four hundred years old." },
      { id: "d", text: "The link from tarot to Egypt", correct: false, explanation: "That was a French writer's idea in the 1700s, and it was wrong." },
    ] },
    { id: "f23", type: "mcq", prompt: "A responsible reader will NOT…", lessonId: "l12-ethics", options: [
      { id: "a", text: "Tell someone they are ill", correct: true, explanation: "That is for a doctor. No card can see it." },
      { id: "b", text: "Ask open questions", correct: false, explanation: "Good readers do this all the time." },
      { id: "c", text: "Look at where each card fell", correct: false, explanation: "That is part of reading any spread." },
      { id: "d", text: "Leave the choices to you", correct: false, explanation: "A good reader does this. It's your life." },
    ] },
    { id: "f24", type: "mcq", prompt: "Before reading for or about another person, you should…", lessonId: "l12-ethics", options: [
      { id: "a", text: "Ask if it's okay with them", correct: true, explanation: "A reading is personal, so they should get to say yes first." },
      { id: "b", text: "Read the scariest card first", correct: false, explanation: "Nobody thinks clearly when they're frightened." },
      { id: "c", text: "Keep it a secret from them", correct: false, explanation: "They should know, and they should have agreed to it." },
      { id: "d", text: "Promise them an exact date", correct: false, explanation: "The cards can't give anyone a date." },
    ] },
    { id: "f25", type: "true-false", prompt: "Using reversals is mandatory for all readers.", lessonId: "l9-reversals", options: [
      { id: "t", text: "True", correct: false, explanation: "Plenty of good readers turn every card upright and leave it there." },
      { id: "f", text: "False", correct: true, explanation: "It's your choice. You can add reversals later, or never." },
    ] },
    { id: "f26", type: "true-false", prompt: "A card's position in a spread can change its meaning.", lessonId: "l10-spreads", options: [
      { id: "t", text: "True", correct: true, explanation: "The Tower in the past is something you lived through. In the future spot it is a nudge to check the foundations." },
      { id: "f", text: "False", correct: false, explanation: "The spot asks the question and the card answers it, so the same card can say different things." },
    ] },
    { id: "f27", type: "true-false", prompt: "Tarot has a scientifically demonstrated ability to predict future events.", lessonId: "l1-reflective-tool", options: [
      { id: "t", text: "True", correct: false, explanation: "Nobody has shown that cards can tell the future." },
      { id: "f", text: "False", correct: true, explanation: "Tarot is for thinking things through. It has never been shown to predict anything." },
    ] },
    { id: "f28", type: "true-false", prompt: "The Fool is numbered zero in the Major Arcana.", lessonId: "l4-major-arcana", options: [
      { id: "t", text: "True", correct: true, explanation: "The Fool is at zero because he hasn't started yet." },
      { id: "f", text: "False", correct: false, explanation: "The Fool is card 0, and the Magician is card 1." },
    ] },
  ],
};
