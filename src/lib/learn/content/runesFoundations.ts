import type { Course } from "../types";

/** FLAGSHIP #11 — Runes: the Elder Futhark, taught with respect for its Norse roots. */
export const runesFoundations: Course = {
  id: "runes-foundations",
  domain: "runes",
  title: "Runes: The Elder Futhark",
  subtitle: "A finite symbol & divination system",
  level: "foundations",
  icon: "ᚠ",
  summary:
    "Learn the 24 runes of the Elder Futhark — their history and meanings — and how to use them as a reflective tool.",
  estMinutes: 40,
  status: "published",
  passThreshold: 0.8,
  finalTestSize: 10,
  safetyNote:
    "The runes are part of a real Norse/Germanic heritage. A few have been misappropriated by hate groups — this course rejects that misuse and treats the runes with cultural respect.",

  outline: [
    { module: "Origins", lessons: ["What runes are", "The Elder Futhark & the aettir", "An alphabet in stone: the inscriptions"] },
    { module: "The Runes", lessons: ["First aett (Fehu–Wunjo)", "Second aett (Hagalaz–Sowilo)", "Third aett (Tiwaz–Othala)"] },
    { module: "Practice", lessons: ["Single & three-rune draws", "Bind runes & combining symbols", "Reading for reflection & respect"] },
  ],

  modules: [
    {
      id: "m1",
      title: "Origins",
      lessons: [
        {
          id: "l1-what-runes-are",
          title: "What runes are",
          objective: "Explain what runes are and how to hold them honestly.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Runes are the letters of old Germanic and Norse alphabets — first and foremost a writing system, carved into wood, bone, metal, and stone. Each rune is also a word and an idea, which is why they came to be used for reflection and divination as well as writing." },
            { kind: "flip", prompt: "One rune, three jobs", instructions: "Turn each card to see what Fehu could be", cards: [
              { img: "/images/learn/rune-fehu.webp", name: "A letter", label: "It makes a sound", title: "It's a letter", caption: "This is Fehu, and it makes the sound F." },
              { img: "/animals/animal.ox.webp", name: "A word", label: "It has a name", title: "It's also a word", caption: "Fehu means cattle. Every rune had a name that was a real word." },
              { img: "/rituals/tier1-cinnamon-money.webp", name: "An idea", label: "It has a meaning", title: "And it's an idea", caption: "Cattle were how people measured wealth, so Fehu came to stand for money and what you do with it." },
            ] },
            { kind: "text", text: "The word 'rune' itself carries that double life. In Old Norse and Old English it could mean a letter, but also a 'secret,' a 'whisper,' or a piece of hidden lore. A single carved mark was simultaneously a sound, a name, and a small bundle of meaning — practical and poetic at once." },
            { kind: "callout", tone: "history", title: "Real history", text: "The runes were genuinely used across Northern Europe (roughly the 2nd to the 12th centuries CE) to write, mark ownership, and inscribe memorials. Their use as a divination set of drawn stones or tiles is largely a modern revival, built on that ancient symbolism." },
            { kind: "callout", tone: "history", title: "Angular by design", text: "Runes are built almost entirely from straight lines and diagonals, with no horizontal strokes. That isn't decoration — it made them easy to cut across the grain of wood and into stone, where a horizontal line would vanish into the grain. The shapes are a record of the tools and materials that made them." },
            { kind: "callout", tone: "evidence", title: "How to hold them", text: "Like tarot, runes have no demonstrated power to predict events. They work as a reflective tool — a finite set of meaningful symbols you draw and interpret to think through a question. Take what's useful; they're a mirror, not a forecast." },
            { kind: "keyfacts", items: [
              "Runes are a real ancient alphabet, not a modern invention.",
              "The word 'rune' meant both 'letter' and 'secret / mystery.'",
              "Their angular shapes suited carving into wood and stone.",
              "Drawing runes for divination is mostly a 20th-century revival.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Runes were first and foremost…", options: [
              { id: "a", text: "Letters of an old Germanic/Norse writing system", correct: true, explanation: "Correct — a real alphabet, later also used for divination." },
              { id: "b", text: "Invented in the 20th century for fortune-telling", correct: false, explanation: "The alphabet is ancient; the divination revival is modern." },
              { id: "c", text: "An ancient Egyptian script", correct: false, explanation: "They're Germanic/Norse, not Egyptian." },
            ] },
            { id: "q2", type: "mcq", prompt: "As a divination tool, runes are best understood as…", options: [
              { id: "a", text: "Symbols to think with", correct: true, explanation: "Yes — like tarot, a mirror for thinking." },
              { id: "b", text: "A proven way to see the future", correct: false, explanation: "No demonstrated predictive power." },
              { id: "c", text: "A tool that doctors use", correct: false, explanation: "They make no medical claims." },
            ] },
            { id: "q3", type: "mcq", prompt: "Why are runes built from straight lines and diagonals with no horizontal strokes?", options: [
              { id: "a", text: "They were easier to cut into wood", correct: true, explanation: "Correct — horizontals would disappear into wood grain." },
              { id: "b", text: "They copied Egyptian hieroglyphs", correct: false, explanation: "The angular form is about carving, not Egypt." },
              { id: "c", text: "They looked nicer that way", correct: false, explanation: "It was practical, driven by tools and materials." },
            ] },
            { id: "q4", type: "true-false", prompt: "Runes were originally a writing system used across Northern Europe.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — they were a real alphabet." },
              { id: "f", text: "False", correct: false, explanation: "They genuinely were a writing system." },
            ] },
            { id: "q5", type: "true-false", prompt: "The everyday use of runes as drawn divination tiles is well documented from antiquity.", options: [
              { id: "t", text: "True", correct: false, explanation: "Drawing runes as a divination set is largely a modern revival." },
              { id: "f", text: "False", correct: true, explanation: "Correct — that practice is mostly 20th-century, built on ancient symbolism." },
            ] },
            { id: "q6", type: "recall", prompt: "Besides 'letter,' the word 'rune' also meant what (a single word for hidden knowledge)?", options: [], answer: "secret", accept: ["mystery", "a secret", "secret/mystery", "whisper"], explanation: "'Rune' meant a secret, mystery, or whisper as well as a written letter." },
          ],
        },
        {
          id: "l2-futhark-aettir",
          title: "The Elder Futhark & the aettir",
          objective: "Describe the structure of the Elder Futhark.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "The oldest and most-used rune set for study is the Elder Futhark — 24 runes. Its name comes from the sounds of its first six runes: F, U, Th, A, R, K → 'Futhark' (just as 'alphabet' comes from alpha-beta)." },
            { kind: "text", text: "The Elder Futhark was in use roughly from the 2nd to the 8th centuries CE. Around the start of the Viking Age it was gradually simplified into the 16-rune Younger Futhark, while in England it grew instead into the expanded Anglo-Saxon futhorc. The Elder Futhark is the ancestor of them all, which is why it's the standard set for learning." },
            { kind: "callout", tone: "tradition", title: "Three groups of eight", text: "The 24 runes are divided into three groups of eight, called 'aettir' (singular 'aett'). The word 'aett' means a clan, family, or group. Each aett is traditionally linked to a deity or theme, and they're a helpful way to learn the runes in manageable sets." },
            { kind: "callout", tone: "history", title: "Why 24, then 16?", text: "The drop from 24 Elder runes to 16 Younger runes is the opposite of what you'd expect — the language was gaining sounds, not losing them. Scholars think writers simply let single runes do double duty, trusting context to sort out the ambiguity. It's a reminder that these were working tools, shaped by convenience." },
            { kind: "table", headers: ["Aett", "Runes", "Traditional theme"], rows: [
              ["First (Freyr's)", "Fehu → Wunjo", "The material world, creation, daily life"],
              ["Second (Hagal's, or Heimdall's in many modern books)", "Hagalaz → Sowilo", "Disruption, trial, and the forces we endure"],
              ["Third (Tyr's)", "Tiwaz → Othala", "The self, society, and what we leave behind"],
            ] },
            { kind: "sort", prompt: "Which futhark is it?", instructions: "Tap the set each clue describes", groups: [
              { name: "Elder Futhark", items: ["24 runes", "It's the older one", "Three groups of eight"] },
              { name: "Younger Futhark", items: ["16 runes", "The Vikings used it", "One rune, several sounds"] },
            ] },
            { kind: "keyfacts", items: [
              "The Elder Futhark has 24 runes.",
              "'Futhark' = the first six runes' sounds (F-U-Th-A-R-K).",
              "The 24 split into three aettir (groups) of eight.",
              "'Aett' means clan / family / group.",
              "It was used c. 2nd–8th centuries CE, before the 16-rune Younger Futhark.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "How many runes are in the Elder Futhark?", options: [
              { id: "a", text: "24", correct: true, explanation: "Correct — three groups of eight." },
              { id: "b", text: "26", correct: false, explanation: "That's the modern English alphabet, not the Futhark." },
              { id: "c", text: "16", correct: false, explanation: "16 is the later Younger Futhark; the Elder has 24." },
            ] },
            { id: "q2", type: "mcq", prompt: "The name 'Futhark' comes from…", options: [
              { id: "a", text: "Its first six runes", correct: true, explanation: "F-U-Th-A-R-K, like 'alphabet' from alpha-beta." },
              { id: "b", text: "A Norse king's name", correct: false, explanation: "It's from the rune sounds, not a person." },
              { id: "c", text: "A word chosen at random", correct: false, explanation: "It's an acronym of the first runes." },
            ] },
            { id: "q3", type: "mcq", prompt: "An 'aett' is…", options: [
              { id: "a", text: "A group of eight runes", correct: true, explanation: "Correct — there are three aettir." },
              { id: "b", text: "One single rune by itself", correct: false, explanation: "It's a group of eight, not one." },
              { id: "c", text: "A way to lay runes out", correct: false, explanation: "It's a grouping of runes." },
            ] },
            { id: "q4", type: "mcq", prompt: "The later Younger Futhark had how many runes?", options: [
              { id: "a", text: "16", correct: true, explanation: "Correct — the Viking-Age set simplified to 16." },
              { id: "b", text: "24", correct: false, explanation: "That's the Elder Futhark." },
              { id: "c", text: "33", correct: false, explanation: "That's closer to the expanded Anglo-Saxon futhorc." },
            ] },
            { id: "q5", type: "true-false", prompt: "The Elder Futhark is the ancestor of the later Younger Futhark and the Anglo-Saxon futhorc.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — both descended from the 24-rune Elder set." },
              { id: "f", text: "False", correct: false, explanation: "It genuinely is their common ancestor." },
            ] },
            { id: "q6", type: "recall", prompt: "How many runes are in the Elder Futhark?", options: [], answer: "24", accept: ["twenty-four", "twenty four"], explanation: "24 runes — three aettir of eight." },
          ],
        },
        {
          id: "l3-inscriptions",
          title: "An alphabet in stone: the inscriptions",
          objective: "Describe how runes survive in the archaeological record as writing.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Most of what we actually know about the runes comes not from spell-books but from things people wrote. Thousands of runic inscriptions survive — on memorial stones, weapons, jewelry, combs, coins, and slips of wood — and they read like ordinary life: names, ownership marks, memorials, prayers, and the occasional joke or grumble." },
            { kind: "callout", tone: "history", title: "The Kylver Stone (~400 CE)", text: "A limestone slab found in a grave on Gotland, Sweden, carries the earliest known full row of the Elder Futhark — all 24 runes carved in order. It's our best evidence that the futhark was treated as a fixed, ordered alphabet, much as we'd recite our ABCs." },
            { kind: "callout", tone: "evidence", title: "What the record shows — and doesn't", text: "The inscriptions overwhelmingly show runes used as writing. A handful mention casting lots or invoke protection, but there is no surviving ancient 'how to read the runes' manual. The detailed divinatory meanings taught today are a modern reconstruction inspired by that fragmentary evidence, not a copied tradition." },
            { kind: "callout", tone: "history", title: "Bryggen's wooden letters", text: "Excavations at Bryggen in Bergen, Norway, turned up hundreds of medieval rune-sticks: business notes, name tags, love messages, and idle scribbles carved on wood. They shattered the romantic idea that runes were only for magic — for many people, they were simply how you wrote things down." },
            { kind: "table", headers: ["Source", "What it tells us"], rows: [
              ["Memorial stones", "Names, lineage, and who raised the stone for whom"],
              ["Weapons & tools", "Ownership ('X owns me') and maker's marks"],
              ["Jewelry & amulets", "Short charms, blessings, and protective words"],
              ["Wooden sticks (Bryggen)", "Everyday letters, trade notes, and graffiti"],
            ] },
            { kind: "list", items: [
              "Roman historian **Tacitus** (c. 98 CE) described Germanic peoples casting marked strips of wood to draw lots — possibly an early relative of rune-casting, though he doesn't say the marks were runes.",
              "Many memorial stones end with a carver naming themselves — the runic equivalent of a signature.",
              "Some inscriptions are spells or curses, but they are the exception, not the rule.",
            ] },
            { kind: "match", prompt: "What would it say?", instructions: "Tap the thing each message was carved on", pairs: [
              { cue: "A memorial stone", match: "Who raised it, and who they lost" },
              { cue: "A comb or a sword", match: "Whose it is" },
              { cue: "A pendant", match: "A short charm for luck" },
              { cue: "A stick of wood", match: "A trade note, or a love letter" },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "What does the Kylver Stone (~400 CE) famously preserve?", options: [
              { id: "a", text: "All 24 runes, carved in order", correct: true, explanation: "Correct — evidence the futhark was a fixed, ordered alphabet." },
              { id: "b", text: "A complete guide to telling the future", correct: false, explanation: "No such ancient manual survives." },
              { id: "c", text: "A map of Scandinavia", correct: false, explanation: "It's a runic row, not a map." },
            ] },
            { id: "q2", type: "mcq", prompt: "The Bryggen rune-sticks from Bergen mostly contain…", options: [
              { id: "a", text: "Everyday notes, names and messages", correct: true, explanation: "Yes — they show runes used for ordinary writing." },
              { id: "b", text: "Magical curses, and nothing but curses", correct: false, explanation: "Magic was the exception; most were mundane." },
              { id: "c", text: "Charts of the stars", correct: false, explanation: "That's a different tradition entirely." },
            ] },
            { id: "q3", type: "mcq", prompt: "What does the archaeological record mainly show runes being used for?", options: [
              { id: "a", text: "Writing names, memorials and messages", correct: true, explanation: "Correct — overwhelmingly a writing system." },
              { id: "b", text: "Keeping score in a board game for two", correct: false, explanation: "There's no evidence of that." },
              { id: "c", text: "Pulling tiles out of a divination bag", correct: false, explanation: "That practice is a modern reconstruction." },
            ] },
            { id: "q4", type: "true-false", prompt: "A complete ancient manual explaining how to read runes for divination has survived.", options: [
              { id: "t", text: "True", correct: false, explanation: "No such manual exists; modern meanings are reconstructed." },
              { id: "f", text: "False", correct: true, explanation: "Correct — the detailed divinatory system is modern." },
            ] },
            { id: "q5", type: "true-false", prompt: "The Roman writer Tacitus described Germanic peoples casting marked strips of wood as lots.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — around 98 CE, though he doesn't confirm the marks were runes." },
              { id: "f", text: "False", correct: false, explanation: "He genuinely described this practice." },
            ] },
            { id: "q6", type: "recall", prompt: "Name the Gotland limestone slab with the earliest full Elder Futhark row.", options: [], answer: "Kylver Stone", accept: ["Kylver", "the Kylver Stone", "Kylver stone"], explanation: "The Kylver Stone (~400 CE) carries all 24 runes in order." },
          ],
        },
      ],
    },
    {
      id: "m2",
      title: "The Runes",
      lessons: [
        {
          id: "l4-first-aett",
          title: "First aett (Fehu–Wunjo)",
          objective: "Recall the meanings of the first eight runes.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "The first aett — Freyr's aett, named for the Vanir god of fertility and prosperity — gathers the runes of the everyday material world: wealth, strength, craft, and community. They're the foundations of a life, which makes them a fitting place to begin." },
            { kind: "explore", prompt: "The first aett", instructions: "Tap a rune to learn it", items: [
              { glyph: "ᚠ", img: "/images/learn/rune-fehu.webp", name: "Fehu", meta: "Wealth · cattle", accent: "#c9881f", blurb: "Movable wealth and abundance — earned prosperity and its responsible flow." },
              { glyph: "ᚢ", img: "/images/learn/rune-uruz.webp", name: "Uruz", meta: "Strength · the aurochs", accent: "#6a9a4a", blurb: "Raw vitality, health and untamed power. Endurance and formative force." },
              { glyph: "ᚦ", img: "/images/learn/rune-thurisaz.webp", name: "Thurisaz", meta: "Thorn · giant", accent: "#c0392b", blurb: "A reactive force — defence, conflict and catharsis. Use with care." },
              { glyph: "ᚨ", img: "/images/learn/rune-ansuz.webp", name: "Ansuz", meta: "Odin · the mouth", accent: "#6c5ce7", blurb: "Words, wisdom and divine inspiration — communication and insight." },
              { glyph: "ᚱ", img: "/images/learn/rune-raidho.webp", name: "Raidho", meta: "Journey · the ride", accent: "#2e86c1", blurb: "Travel, rhythm and right action — the journey and its lessons." },
              { glyph: "ᚲ", img: "/images/learn/rune-kenaz.webp", name: "Kenaz", meta: "Torch · the beacon", accent: "#d35400", blurb: "Illumination, craft and knowledge — the controlled fire of creation." },
              { glyph: "ᚷ", img: "/images/learn/rune-gebo.webp", name: "Gebo", meta: "Gift · exchange", accent: "#c0398a", blurb: "Generosity, partnership and the balance of giving and receiving." },
              { glyph: "ᚹ", img: "/images/learn/rune-wunjo.webp", name: "Wunjo", meta: "Joy · harmony", accent: "#c9a227", blurb: "Joy, belonging and fulfilment — harmony among kindred spirits." },
            ] },
            { kind: "table", headers: ["Rune", "Sound", "Keyword"], rows: [
              ["Fehu (ᚠ)", "F", "Wealth, abundance, cattle"],
              ["Uruz (ᚢ)", "U", "Strength, vitality, the wild ox"],
              ["Thurisaz (ᚦ)", "Th", "A thorn or giant — conflict, defense, a catalyst"],
              ["Ansuz (ᚨ)", "A", "Communication, wisdom, a message (linked to Odin)"],
              ["Raidho (ᚱ)", "R", "A journey, movement, rhythm"],
              ["Kenaz (ᚲ)", "K", "Torch — knowledge, creativity, insight"],
              ["Gebo (ᚷ)", "G", "A gift, generosity, partnership"],
              ["Wunjo (ᚹ)", "W", "Joy, harmony, contentment"],
            ] },
            { kind: "callout", tone: "tradition", title: "Cattle as currency", text: "Fehu literally means 'cattle' — and in an early Germanic economy, livestock was wealth. It sits first in the futhark, just as 'aleph/alpha' (also an ox) sits first in the Mediterranean alphabets. It's a pleasing echo, but scholars don't treat it as evidence of a link." },
            { kind: "callout", tone: "tip", title: "A note on 'merkstave'", text: "Many modern readers give runes a reversed or 'merkstave' (shadow) meaning when they fall upside-down. It's a useful reflective device, but it's a modern convention — and some runes (like Gebo or Isa) are symmetrical and can't reverse at all. Treat reversals as optional, not a fixed rule." },
            { kind: "match", prompt: "Read the stones", instructions: "Tap the rune each meaning belongs to", pairs: [
              { cue: "Fehu", img: "/images/learn/rune-fehu.webp", match: "Wealth" },
              { cue: "Ansuz", img: "/images/learn/rune-ansuz.webp", match: "Words and wisdom" },
              { cue: "Raidho", img: "/images/learn/rune-raidho.webp", match: "A journey" },
              { cue: "Kenaz", img: "/images/learn/rune-kenaz.webp", match: "A torch, for learning and craft" },
              { cue: "Gebo", img: "/images/learn/rune-gebo.webp", match: "A gift" },
              { cue: "Wunjo", img: "/images/learn/rune-wunjo.webp", match: "Joy" },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Fehu (ᚠ) is associated with…", options: [
              { id: "a", text: "Wealth", correct: true, explanation: "Correct — its root means 'cattle,' a sign of wealth." },
              { id: "b", text: "Conflict", correct: false, explanation: "That's closer to Thurisaz." },
              { id: "c", text: "A journey", correct: false, explanation: "That's Raidho." },
            ] },
            { id: "q2", type: "mcq", prompt: "Gebo (ᚷ) means…", options: [
              { id: "a", text: "A gift", correct: true, explanation: "Yes — generosity and exchange." },
              { id: "b", text: "Joy", correct: false, explanation: "That's Wunjo." },
              { id: "c", text: "Strength", correct: false, explanation: "That's Uruz." },
            ] },
            { id: "q3", type: "mcq", prompt: "Which rune is linked to communication and messages?", options: [
              { id: "a", text: "Ansuz (ᚨ)", correct: true, explanation: "Correct — wisdom and communication, tied to Odin." },
              { id: "b", text: "Fehu (ᚠ)", correct: false, explanation: "Fehu is wealth." },
              { id: "c", text: "Wunjo (ᚹ)", correct: false, explanation: "Wunjo is joy." },
            ] },
            { id: "q4", type: "mcq", prompt: "Kenaz (ᚲ), the torch, is the rune of…", options: [
              { id: "a", text: "Knowledge and craft", correct: true, explanation: "Correct — the controlled fire of making." },
              { id: "b", text: "Harvest and patience", correct: false, explanation: "That's Jera, in the second aett." },
              { id: "c", text: "Family and heritage", correct: false, explanation: "That's Othala, in the third aett." },
            ] },
            { id: "q5", type: "true-false", prompt: "The first aett is traditionally named for the god Freyr.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — Freyr's aett, the runes of the material world." },
              { id: "f", text: "False", correct: false, explanation: "It genuinely is Freyr's aett." },
            ] },
            { id: "q6", type: "recall", prompt: "What animal does the name 'Fehu' literally mean, reflecting early wealth?", options: [], answer: "cattle", accept: ["cattle", "cow", "cows", "livestock", "ox"], explanation: "Fehu means 'cattle' — livestock was movable wealth." },
          ],
        },
        {
          id: "l5-second-aett",
          title: "Second aett (Hagalaz–Sowilo)",
          objective: "Recall the meanings of the second eight runes.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "The second aett — traditionally Hagal's aett, after its first rune, and called Heimdall's aett (for the ever-watchful guardian of the gods) in many modern books — turns to the forces that test us: hail, need, ice, and fate, balanced by harvest, protection, and the sun. If the first aett built a life, the second is about weathering it." },
            { kind: "explore", prompt: "The second aett", instructions: "Tap a rune to learn it", items: [
              { glyph: "ᚺ", img: "/images/learn/rune-hagalaz.webp", name: "Hagalaz", meta: "Hail · the storm", accent: "#5b6bb5", blurb: "Sudden trouble you didn't order. Hail wrecks the garden, and then it melts and waters it." },
              { glyph: "ᚾ", img: "/images/learn/rune-nauthiz.webp", name: "Nauthiz", meta: "Need · the lack", accent: "#8a5a3c", blurb: "What you find out about yourself when you have to go without." },
              { glyph: "ᛁ", img: "/images/learn/rune-isa.webp", name: "Isa", meta: "Ice · the pause", accent: "#2e86c1", blurb: "Nothing moves for now. Ice doesn't mean the river is gone." },
              { glyph: "ᛃ", img: "/images/learn/rune-jera.webp", name: "Jera", meta: "Harvest · the year", accent: "#6a9a4a", blurb: "Good things on their own schedule. You plant, you wait, and you get what you grew." },
              { glyph: "ᛇ", img: "/images/learn/rune-eihwaz.webp", name: "Eihwaz", meta: "Yew · endurance", accent: "#4d7a5a", blurb: "Some yew trees live for thousands of years. This one is about lasting through change." },
              { glyph: "ᛈ", img: "/images/learn/rune-perthro.webp", name: "Perthro", meta: "Dice-cup · chance", accent: "#6c5ce7", blurb: "The part you can't know yet. You shake the cup and see." },
              { glyph: "ᛉ", img: "/images/learn/rune-algiz.webp", name: "Algiz", meta: "Elk · protection", accent: "#c9881f", blurb: "Arms up, eyes open. It stands for guarding what matters." },
              { glyph: "ᛊ", img: "/images/learn/rune-sowilo.webp", name: "Sowilo", meta: "Sun · success", accent: "#c9a227", blurb: "Warmth, energy and seeing clearly. Hate groups have misused this one, and the sun was here first." },
            ] },
            { kind: "table", headers: ["Rune", "Sound", "Keyword"], rows: [
              ["Hagalaz (ᚺ)", "H", "Hail — disruption, sudden change, a clearing storm"],
              ["Nauthiz (ᚾ)", "N", "Need — constraint, resistance, hard lessons"],
              ["Isa (ᛁ)", "I", "Ice — stillness, stasis, a pause"],
              ["Jera (ᛃ)", "J/Y", "Harvest — cycles, reward for effort, right timing"],
              ["Eihwaz (ᛇ)", "Ï/EI", "Yew — endurance, transformation, the axis"],
              ["Perthro (ᛈ)", "P", "The dice-cup — fate, mystery, the unknown"],
              ["Algiz (ᛉ)", "Z", "Protection — a shield, defense, higher connection"],
              ["Sowilo (ᛊ)", "S", "The sun — success, vitality, wholeness, guidance"],
            ] },
            { kind: "callout", tone: "tradition", title: "Hail that becomes water", text: "Hagalaz is hail — a destructive storm, but one made of frozen water that melts and nourishes the ground. It captures a recurring runic idea: disruption isn't only loss. The hardest seasons can clear what was stuck and feed what grows next." },
            { kind: "callout", tone: "history", title: "Perthro and casting lots", text: "Perthro's name is uncertain, but many read it as a dice-cup or lot-box — the very tool of chance. If any rune nods to the practice of casting lots that ancient writers mention, it's this one. Modern readers treat it as the rune of fate, mystery, and 'the hidden.'" },
            { kind: "callout", tone: "evidence", title: "Meanings are reconstructed", text: "These keywords come largely from the Old English, Norwegian, and Icelandic rune poems — medieval verses that give each rune a memorable line — plus modern interpretation. They're a thoughtful reconstruction, not a single unbroken tradition, so different books will vary." },
            { kind: "list", items: [
              "**Algiz** is often drawn as an upward 'elk' or splayed hand — a rune of warding and reaching upward.",
              "**Sowilo**, the sun, is one of the runes later misused as a hate symbol; the course rejects that misuse.",
              "**Jera** has no single up/down orientation — its meaning is the turning of the year itself.",
            ] },
            { kind: "match", prompt: "What's the weather like?", instructions: "Tap the rune each one describes", pairs: [
              { cue: "Hagalaz", img: "/images/learn/rune-hagalaz.webp", match: "A storm that clears the way" },
              { cue: "Isa", img: "/images/learn/rune-isa.webp", match: "Everything has frozen, so wait" },
              { cue: "Jera", img: "/images/learn/rune-jera.webp", match: "The harvest is finally in" },
              { cue: "Algiz", img: "/images/learn/rune-algiz.webp", match: "You're protected" },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Isa (ᛁ) represents…", options: [
              { id: "a", text: "Stillness, like ice", correct: true, explanation: "Correct — stasis, waiting, patience." },
              { id: "b", text: "Success, like the sun", correct: false, explanation: "That's Sowilo." },
              { id: "c", text: "A gift", correct: false, explanation: "That's Gebo (first aett)." },
            ] },
            { id: "q2", type: "mcq", prompt: "Sowilo (ᛊ) is the rune of…", options: [
              { id: "a", text: "The sun and success", correct: true, explanation: "Yes — wholeness and guidance." },
              { id: "b", text: "Hail and disruption", correct: false, explanation: "That's Hagalaz." },
              { id: "c", text: "Need and constraint", correct: false, explanation: "That's Nauthiz." },
            ] },
            { id: "q3", type: "mcq", prompt: "Algiz (ᛉ) is most associated with…", options: [
              { id: "a", text: "Protection", correct: true, explanation: "Correct — a shield rune." },
              { id: "b", text: "A good harvest", correct: false, explanation: "That's Jera." },
              { id: "c", text: "A long journey", correct: false, explanation: "That's Raidho (first aett)." },
            ] },
            { id: "q4", type: "mcq", prompt: "Jera (ᛃ) is the rune of…", options: [
              { id: "a", text: "Harvest and patience", correct: true, explanation: "Correct — the turning of the year." },
              { id: "b", text: "Ice and keeping still", correct: false, explanation: "That's Isa." },
              { id: "c", text: "A gift between friends", correct: false, explanation: "That's Gebo." },
            ] },
            { id: "q5", type: "true-false", prompt: "Many runic meanings draw on the medieval rune poems and modern interpretation rather than a single unbroken tradition.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — they're a thoughtful reconstruction." },
              { id: "f", text: "False", correct: false, explanation: "It's genuinely a reconstruction; books vary." },
            ] },
            { id: "q6", type: "recall", prompt: "Which weather event is the rune Hagalaz named for?", options: [], answer: "hail", accept: ["hail", "hailstorm", "a hailstorm"], explanation: "Hagalaz means 'hail' — a clearing, disruptive storm." },
          ],
        },
        {
          id: "l6-third-aett",
          title: "Third aett (Tiwaz–Othala)",
          objective: "Recall the meanings of the third eight runes.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "The third aett — Tyr's aett, named for the god of justice and sacrifice — turns to the self in society: honor, partnership, humanity, and the heritage we hand on. It closes the futhark on questions of meaning and belonging." },
            { kind: "explore", prompt: "The third aett", instructions: "Tap a rune to learn it", items: [
              { glyph: "ᛏ", img: "/images/learn/rune-tiwaz.webp", name: "Tiwaz", meta: "Tyr · justice", accent: "#c0392b", blurb: "Doing the right thing when it costs you. Tyr lost a hand keeping his word." },
              { glyph: "ᛒ", img: "/images/learn/rune-berkano.webp", name: "Berkano", meta: "Birch · new life", accent: "#6a9a4a", blurb: "The birch is one of the first trees to turn green. It stands for birth, care and starting again." },
              { glyph: "ᛖ", img: "/images/learn/rune-ehwaz.webp", name: "Ehwaz", meta: "Horse · trust", accent: "#a8842c", blurb: "A horse and a rider who trust each other get further than either one could alone." },
              { glyph: "ᛗ", img: "/images/learn/rune-mannaz.webp", name: "Mannaz", meta: "People · community", accent: "#2e86c1", blurb: "You, and everyone you share your life with." },
              { glyph: "ᛚ", img: "/images/learn/rune-laguz.webp", name: "Laguz", meta: "Water · intuition", accent: "#3a7ca5", blurb: "A lake, a tide, a gut feeling. You go with it for a while." },
              { glyph: "ᛜ", img: "/images/learn/rune-ingwaz.webp", name: "Ingwaz", meta: "Seed · potential", accent: "#4d7a5a", blurb: "Something is growing where you can't see it yet." },
              { glyph: "ᛞ", img: "/images/learn/rune-dagaz.webp", name: "Dagaz", meta: "Day · breakthrough", accent: "#c9a227", blurb: "The moment it gets light, and you can see where you are." },
              { glyph: "ᛟ", img: "/images/learn/rune-othala.webp", name: "Othala", meta: "Home · heritage", accent: "#8a5a3c", blurb: "What was handed down to you, and what you'll hand on. Hate groups have misused this one, and that's worth rejecting out loud." },
            ] },
            { kind: "table", headers: ["Rune", "Sound", "Keyword"], rows: [
              ["Tiwaz (ᛏ)", "T", "Justice, honor, courage (the god Tyr)"],
              ["Berkano (ᛒ)", "B", "Birch — growth, birth, nurturing, new beginnings"],
              ["Ehwaz (ᛖ)", "E", "Horse — partnership, trust, movement together"],
              ["Mannaz (ᛗ)", "M", "Humankind — the self, community, shared humanity"],
              ["Laguz (ᛚ)", "L", "Water — intuition, flow, the unconscious"],
              ["Ingwaz (ᛜ)", "Ng", "Fertility, gestation, potential coming to fruition"],
              ["Dagaz (ᛞ)", "D", "Day — breakthrough, awakening, a turning point"],
              ["Othala (ᛟ)", "O", "Heritage, ancestry, home, what is truly yours"],
            ] },
            { kind: "callout", tone: "tradition", title: "Tyr's sacrifice", text: "Tiwaz points like an arrow upward, and is named for Tyr, who placed his hand in the wolf Fenrir's jaws so the gods could bind him — and lost it. He's the rune of justice that costs something: standing by your word even when it hurts." },
            { kind: "callout", tone: "tradition", title: "A pair of horses", text: "Ehwaz (horse) and Mannaz (humankind) sit side by side for a reason. One is partnership and trust between two beings moving as one; the other is the self within a community. Read together, they're the runes of relationship at every scale." },
            { kind: "callout", tone: "culture", title: "A respect note", text: "A few runes — notably Othala, plus Sowilo and Algiz — have been misused as symbols by hate groups. That misuse is a distortion of a heritage that belongs to everyone studying it in good faith. Learn and use the runes with respect for their Norse origins, and reject that appropriation." },
            { kind: "match", prompt: "Read the stones", instructions: "Tap the rune each meaning belongs to", pairs: [
              { cue: "Tiwaz", img: "/images/learn/rune-tiwaz.webp", match: "Justice" },
              { cue: "Berkano", img: "/images/learn/rune-berkano.webp", match: "New life" },
              { cue: "Ehwaz", img: "/images/learn/rune-ehwaz.webp", match: "Trust between two" },
              { cue: "Mannaz", img: "/images/learn/rune-mannaz.webp", match: "People and community" },
              { cue: "Laguz", img: "/images/learn/rune-laguz.webp", match: "Water and intuition" },
              { cue: "Dagaz", img: "/images/learn/rune-dagaz.webp", match: "A breakthrough" },
            ] },
            { kind: "sort", prompt: "Sort runes into their aett", instructions: "Tap the aett each rune belongs to", groups: [
              { name: "Freyr's aett", accent: "#c9881f", items: ["ᚠ Fehu", "ᚢ Uruz", "ᚦ Thurisaz"] },
              { name: "Heimdall's aett", accent: "#2e86c1", items: ["ᚺ Hagalaz", "ᚾ Nauthiz", "ᛁ Isa"] },
              { name: "Tyr's aett", accent: "#c0392b", items: ["ᛏ Tiwaz", "ᛒ Berkano", "ᛗ Mannaz"] },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Berkano (ᛒ) is associated with…", options: [
              { id: "a", text: "Birth and growth", correct: true, explanation: "Correct — the nurturing birch." },
              { id: "b", text: "Justice and honor", correct: false, explanation: "That's Tiwaz." },
              { id: "c", text: "Water and intuition", correct: false, explanation: "That's Laguz." },
            ] },
            { id: "q2", type: "mcq", prompt: "Laguz (ᛚ) represents…", options: [
              { id: "a", text: "Water and intuition", correct: true, explanation: "Yes — the unconscious and emotion." },
              { id: "b", text: "Day and a breakthrough", correct: false, explanation: "That's Dagaz." },
              { id: "c", text: "Heritage and home", correct: false, explanation: "That's Othala." },
            ] },
            { id: "q3", type: "mcq", prompt: "Tiwaz (ᛏ) is named for which god?", options: [
              { id: "a", text: "Tyr, who gave up a hand", correct: true, explanation: "Correct — the rune of honor that costs something." },
              { id: "b", text: "Odin, who gave up an eye", correct: false, explanation: "Odin is linked to Ansuz." },
              { id: "c", text: "Freyr, who gave up a sword", correct: false, explanation: "Freyr names the first aett, not Tiwaz." },
            ] },
            { id: "q4", type: "mcq", prompt: "Mannaz (ᛗ) is the rune of…", options: [
              { id: "a", text: "People and community", correct: true, explanation: "Correct — shared humanity." },
              { id: "b", text: "A horse and its rider", correct: false, explanation: "That's Ehwaz, its neighbor." },
              { id: "c", text: "Hail and sudden change", correct: false, explanation: "That's Hagalaz, in the second aett." },
            ] },
            { id: "q5", type: "true-false", prompt: "Some runes have been misappropriated by hate groups, and this course rejects that misuse.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — study the runes with respect for their origins." },
              { id: "f", text: "False", correct: false, explanation: "This is true — the course explicitly rejects that misuse." },
            ] },
            { id: "q6", type: "recall", prompt: "Which god, who sacrificed his hand to bind the wolf Fenrir, gives Tiwaz its name?", options: [], answer: "Tyr", accept: ["Tyr", "Tiw", "Tiwaz"], explanation: "Tiwaz is named for Tyr, god of justice and sacrifice." },
          ],
        },
      ],
    },
    {
      id: "m3",
      title: "Practice",
      lessons: [
        {
          id: "l7-draws",
          title: "Single & three-rune draws",
          objective: "Perform a single-rune and a three-rune draw.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "You don't need an elaborate ritual to start. With a set of runes in a bag or face-down, hold your question in mind and draw. The structure does the work — a clear question and a fixed set of positions give your reflection somewhere to land." },
            { kind: "flip", prompt: "A three-rune draw", instructions: "The question is: how do I get through this month? Turn them left to right", cards: [
              { img: "/images/learn/rune-nauthiz.webp", name: "Situation", label: "Nauthiz, need", title: "You're running low", caption: "Something is short right now. It could be money, sleep or patience." },
              { img: "/images/learn/rune-kenaz.webp", name: "Action", label: "Kenaz, the torch", title: "Look at it properly", caption: "Hold a light up to it. Work out what you're short of, and ask someone who knows." },
              { img: "/images/learn/rune-jera.webp", name: "Outcome", label: "Jera, the harvest", title: "It pays off in time", caption: "Small, steady work adds up. Read together, they say that you're low, so look closely, and give it a season." },
            ] },
            { kind: "list", items: [
              "**Single rune** — draw one for a daily focus or a direct prompt to reflect on.",
              "**Three runes** — draw three and read them as a small story: a common layout is situation / action / outcome, or past / present / future.",
              "**Five-rune cross** — a slightly larger spread: past, present, hidden influences, advice, and likely direction. Useful once the three-rune draw feels natural.",
            ] },
            { kind: "callout", tone: "tip", title: "Position shapes meaning", text: "As with tarot, the same rune reads differently by position. A rune in the 'action' spot suggests something to do; in the 'outcome' spot it hints where things may lead. Let the question and the positions guide you." },
            { kind: "callout", tone: "tip", title: "Frame it as one drawing", text: "When you pull several runes, lay them left to right and read them as a single sentence, not three unrelated fortunes. The art is in the connection between them — how 'need' (Nauthiz) flowing into 'harvest' (Jera) tells a different story than the reverse." },
            { kind: "table", headers: ["Spread", "Positions", "Good for"], rows: [
              ["One rune", "A single focus", "A daily prompt or a quick check-in"],
              ["Three runes", "Situation / action / outcome", "Thinking through a specific question"],
              ["Three runes", "Past / present / future", "Seeing a situation as a story over time"],
              ["Five-rune cross", "Past · present · hidden · advice · direction", "A fuller reflection once you're comfortable"],
            ] },
            { kind: "callout", tone: "evidence", title: "Why structure helps", text: "Fixed positions aren't magic — they're a thinking aid. By forcing 'what's the situation' and 'what could I do' into separate slots, the spread nudges you to consider angles you might have skipped. That's the honest source of a reading's usefulness." },
            { kind: "match", prompt: "How many should you draw?", instructions: "Tap the draw that suits each one", pairs: [
              { cue: "One rune", match: "A quick thought to start the day" },
              { cue: "Three runes", match: "One question, told as a small story" },
              { cue: "Five-rune cross", match: "A longer look, once three feels easy" },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "A common three-rune layout is…", options: [
              { id: "a", text: "Situation, action, outcome", correct: true, explanation: "Correct — read the three as a small story." },
              { id: "b", text: "All 24 runes laid out at once", correct: false, explanation: "That's the whole set, not a three-rune draw." },
              { id: "c", text: "Just one rune", correct: false, explanation: "That's a one-rune draw." },
            ] },
            { id: "q2", type: "mcq", prompt: "A single-rune draw is good for…", options: [
              { id: "a", text: "A small daily focus", correct: true, explanation: "Yes — simple and clear." },
              { id: "b", text: "Predicting exactly what happens", correct: false, explanation: "Runes aren't predictive." },
              { id: "c", text: "Diagnosing an illness", correct: false, explanation: "They make no medical claims." },
            ] },
            { id: "q3", type: "mcq", prompt: "Why do fixed spread positions help a reading?", options: [
              { id: "a", text: "They make you look at it from several sides", correct: true, explanation: "Correct — the structure prompts fuller reflection." },
              { id: "b", text: "They give the runes a supernatural accuracy", correct: false, explanation: "The strength is in the reflection the structure invites." },
              { id: "c", text: "They guarantee that a prediction is correct", correct: false, explanation: "Runes open questions to reflect on rather than fixing outcomes." },
            ] },
            { id: "q4", type: "mcq", prompt: "When you draw three runes, the best approach is to…", options: [
              { id: "a", text: "Read them together as one connected story", correct: true, explanation: "Correct — the meaning lives in the connection." },
              { id: "b", text: "Treat each as three separate, unrelated fortunes", correct: false, explanation: "The art is in reading them as a whole." },
              { id: "c", text: "Ignore their positions entirely", correct: false, explanation: "Position shapes meaning." },
            ] },
            { id: "q5", type: "true-false", prompt: "A rune's position in a spread can change how you read it.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — position shapes meaning, as in tarot." },
              { id: "f", text: "False", correct: false, explanation: "Position genuinely matters." },
            ] },
            { id: "q6", type: "true-false", prompt: "Fixed spread positions give runes a proven power to predict the future.", options: [
              { id: "t", text: "True", correct: false, explanation: "They're a reflective aid, not a predictive one." },
              { id: "f", text: "False", correct: true, explanation: "Correct — structure aids thinking; it doesn't predict." },
            ] },
          ],
        },
        {
          id: "l8-bind-runes",
          title: "Bind runes & combining symbols",
          objective: "Explain what a bind rune is and how it differs from a single rune.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "A bind rune is two or more runes merged into a single glyph, usually by sharing a common vertical stem. Instead of reading runes in sequence, you stack their meanings into one combined symbol — a kind of monogram of intentions." },
            { kind: "callout", tone: "history", title: "Genuinely old", text: "Bind runes are not a modern invention. They appear on real artifacts — coins, memorial stones, and personal items — where carvers combined runes to save space or to weave a name or word into a tidy mark. The famous 'gibu auja' ('I give good luck') bracteates are an early example of runes worked into a charm." },
            { kind: "callout", tone: "tradition", title: "Monograms & maker's marks", text: "Many historical bind runes were practical: a craftsperson's initials, or the runes of a name overlapped into a signature. The decorative monogram on a modern envelope is the same idea. Beauty and brevity, not necessarily magic, drove most of them." },
            { kind: "list", items: [
              "**Pick your intent** — choose two or three runes whose meanings together describe what you want to reflect on (e.g., Fehu + Wunjo for 'prosperous joy').",
              "**Find a shared stem** — overlap the runes on a common vertical line so they read as one glyph.",
              "**Keep it legible** — fewer runes make a cleaner, more meaningful bind; piling on a dozen muddies it.",
              "**Treat it as a focus, not a spell** — a bind rune is a personal emblem to think with, not a guaranteed effect.",
            ] },
            { kind: "callout", tone: "evidence", title: "Honest framing", text: "A bind rune has no demonstrated power to change events. Its value is the same as any chosen symbol: it concentrates attention and intention. Designing one is a reflective, creative act — useful for that reason, not as a cause-and-effect charm." },
            { kind: "callout", tone: "culture", title: "Design with care", text: "Because a few individual runes have been co-opted by hate groups, be thoughtful about combinations and context, especially if you wear or share a bind rune. Knowing each component and its history is part of using the runes respectfully." },
            { kind: "match", prompt: "Which two would you join?", instructions: "Tap the pair that fits each wish", pairs: [
              { cue: "Fehu and Wunjo", match: "Money that makes you happy" },
              { cue: "Raidho and Algiz", match: "A safe trip" },
              { cue: "Gebo and Ansuz", match: "Finding the right words for a friend" },
              { cue: "Ehwaz and Mannaz", match: "Trusting your team" },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "A bind rune is…", options: [
              { id: "a", text: "Two or more runes merged into one", correct: true, explanation: "Correct — a combined symbol stacking meanings." },
              { id: "b", text: "A spread of runes laid out in a circle", correct: false, explanation: "That's a layout, not a bind rune." },
              { id: "c", text: "A single rune drawn upside down", correct: false, explanation: "That's a reversed or 'merkstave' rune." },
            ] },
            { id: "q2", type: "mcq", prompt: "Bind runes in history were often used as…", options: [
              { id: "a", text: "Monograms, maker's marks and charms", correct: true, explanation: "Yes — practical and decorative as well as protective." },
              { id: "b", text: "A fashion that began in the 20th century", correct: false, explanation: "They appear on genuine ancient artifacts." },
              { id: "c", text: "A replacement for the whole futhark", correct: false, explanation: "They combine a few runes, not the whole set." },
            ] },
            { id: "q3", type: "mcq", prompt: "How is a bind rune best framed honestly?", options: [
              { id: "a", text: "As a personal emblem to focus on", correct: true, explanation: "Correct — a reflective focus, not a cause-and-effect charm." },
              { id: "b", text: "As a guaranteed way to change what happens", correct: false, explanation: "It has no demonstrated power over outcomes." },
              { id: "c", text: "As a remedy for an illness", correct: false, explanation: "Never — it makes no health claims." },
            ] },
            { id: "q4", type: "mcq", prompt: "A good design tip for a bind rune is to…", options: [
              { id: "a", text: "Keep it to two or three runes", correct: true, explanation: "Correct — fewer runes make a cleaner bind." },
              { id: "b", text: "Combine as many runes as you can fit", correct: false, explanation: "Piling on runes muddies it." },
              { id: "c", text: "Use runes you don't recognize", correct: false, explanation: "Know each component and its history." },
            ] },
            { id: "q5", type: "true-false", prompt: "Bind runes appear on genuine historical artifacts, not just modern designs.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — coins, stones, and personal items show them." },
              { id: "f", text: "False", correct: false, explanation: "They are genuinely attested in antiquity." },
            ] },
            { id: "q6", type: "recall", prompt: "What word describes two or more runes merged into one combined glyph?", options: [], answer: "bind rune", accept: ["bindrune", "bind-rune", "a bind rune"], explanation: "A bind rune merges runes into a single symbol, usually on a shared stem." },
          ],
        },
        {
          id: "l9-reflection-respect",
          title: "Reading for reflection & respect",
          objective: "Apply a reflective, respectful stance to rune reading.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "The healthiest way to read runes is as a structured prompt for reflection: the symbol gives you an angle, and you do the thinking. Frame open questions ('What can I bring to this?') rather than yes/no fortune-telling." },
            { kind: "callout", tone: "history", title: "The modern revival, named", text: "Much of today's popular rune divination traces to Ralph Blum's 1982 'The Book of Runes,' sold with a bag of tiles. It was hugely popular but freely reinterpreted the runes — even adding a 'blank rune' unknown in antiquity. Knowing this helps you treat modern meanings as a thoughtful reconstruction rather than ancient gospel." },
            { kind: "callout", tone: "culture", title: "Honor the source", text: "The runes carry a living Norse/Germanic heritage. Engage with curiosity and respect, credit where they come from, and firmly reject the hate-group misuse of certain runes. Approached this way, they're a meaningful, finite system for reflection." },
            { kind: "callout", tone: "tip", title: "Keep a rune journal", text: "Write down the question, what you drew, and what you made of it. Over time you'll see your own readings honestly — which interpretations helped, which were just hopeful — and your relationship with the symbols deepens without slipping into magical thinking." },
            { kind: "callout", tone: "evidence", title: "Keep it grounded", text: "Runes are a reflective tool — not a predictor of events, and not a substitute for medical, legal, financial, or mental-health advice." },
            { kind: "sort", prompt: "Old or modern?", instructions: "Tap how old each one really is", groups: [
              { name: "Over a thousand years old", items: ["Names carved in stone", "Joined runes on a coin"] },
              { name: "Newer than people think", items: ["The blank rune", "Upside-down meanings", "Ralph Blum's book"] },
            ] },
            { kind: "sort", prompt: "Should you ask a rune?", instructions: "Tap where each question belongs", groups: [
              { name: "Good for a rune", items: ["What can I bring to this?", "What am I not seeing?", "What would patience look like?"] },
              { name: "Ask someone else", items: ["Is this mole anything to worry about?", "Should I sign this lease?", "Will it rain on Saturday?"] },
            ] },
            { kind: "keyfacts", items: [
              "Ask open, agency-centered questions, not yes/no fortunes.",
              "Modern meanings are a reconstruction — hold them lightly.",
              "Credit the Norse/Germanic source and reject hate-group misuse.",
              "Runes never replace medical, legal, financial, or mental-health advice.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The healthiest way to read runes is…", options: [
              { id: "a", text: "As a prompt to think with", correct: true, explanation: "Correct — the symbol gives an angle; you do the thinking." },
              { id: "b", text: "As a precise look at the future", correct: false, explanation: "Runes aren't predictive." },
              { id: "c", text: "As medical guidance", correct: false, explanation: "Never — they make no medical claims." },
            ] },
            { id: "q2", type: "mcq", prompt: "Engaging with the runes respectfully includes…", options: [
              { id: "a", text: "Knowing where they come from", correct: true, explanation: "Yes — honor the heritage, reject appropriation." },
              { id: "b", text: "Wearing them as fashion with no context", correct: false, explanation: "That ignores their living heritage." },
              { id: "c", text: "Saying that they can cure an illness", correct: false, explanation: "They don't, and shouldn't be framed that way." },
            ] },
            { id: "q3", type: "mcq", prompt: "A healthier question to ask the runes is…", options: [
              { id: "a", text: "'What can I bring to this?'", correct: true, explanation: "Open questions center your agency." },
              { id: "b", text: "'Tell me my exact fate.'", correct: false, explanation: "That treats runes as prediction." },
              { id: "c", text: "'Which medicine should I take?'", correct: false, explanation: "Never — that's medical advice runes can't give." },
            ] },
            { id: "q4", type: "mcq", prompt: "Whose 1982 book drove much of the modern rune-divination revival?", options: [
              { id: "a", text: "Ralph Blum", correct: true, explanation: "Correct — it popularized rune tiles and even a 'blank rune.'" },
              { id: "b", text: "The Roman historian Tacitus", correct: false, explanation: "Tacitus wrote c. 98 CE, not in 1982." },
              { id: "c", text: "The carver of the Kylver Stone", correct: false, explanation: "That's an ancient inscription, not a modern book." },
            ] },
            { id: "q5", type: "true-false", prompt: "The 'blank rune' found in many modern sets was part of the ancient Elder Futhark.", options: [
              { id: "t", text: "True", correct: false, explanation: "The blank rune is a modern addition, unknown in antiquity." },
              { id: "f", text: "False", correct: true, explanation: "Correct — it was introduced in the 20th-century revival." },
            ] },
            { id: "q6", type: "true-false", prompt: "Runes are a substitute for professional medical or mental-health advice.", options: [
              { id: "t", text: "True", correct: false, explanation: "They are never a substitute for professional advice." },
              { id: "f", text: "False", correct: true, explanation: "Correct — keep them grounded as a reflective tool." },
            ] },
          ],
        },
      ],
    },
  ],

  finalTest: [
    { id: "f1", lessonId: "l1-what-runes-are", type: "mcq", prompt: "What were runes first used for?", options: [
      { id: "a", text: "Writing things down", correct: true, explanation: "They're the letters of old Germanic and Norse alphabets, carved into wood, metal and stone." },
      { id: "b", text: "Telling fortunes", correct: false, explanation: "Drawing runes from a bag is mostly a modern idea." },
      { id: "c", text: "Counting money", correct: false, explanation: "You may be thinking of Fehu, which means cattle and wealth." },
      { id: "d", text: "Decorating shields", correct: false, explanation: "Some weapons did carry runes, mostly to say whose they were." },
    ] },
    { id: "f2", lessonId: "l1-what-runes-are", type: "mcq", prompt: "Why don't runes have any flat, level strokes?", options: [
      { id: "a", text: "They'd get lost in the wood grain", correct: true, explanation: "Carvers cut across the grain, so uprights and slants stayed easy to read." },
      { id: "b", text: "They were copied from ancient Egypt", correct: false, explanation: "Egyptian writing is a different family altogether." },
      { id: "c", text: "They were painted with a brush", correct: false, explanation: "Most runes were cut, and the shapes show it." },
      { id: "d", text: "They were meant to be a secret", correct: false, explanation: "Thousands of everyday notes say otherwise." },
    ] },
    { id: "f3", lessonId: "l2-futhark-aettir", type: "mcq", prompt: "How many runes are in the Elder Futhark?", options: [
      { id: "a", text: "24", correct: true, explanation: "That's three groups of eight." },
      { id: "b", text: "16", correct: false, explanation: "That's the Younger Futhark, which came later." },
      { id: "c", text: "26", correct: false, explanation: "That's the English alphabet." },
      { id: "d", text: "78", correct: false, explanation: "That's a tarot deck." },
    ] },
    { id: "f4", lessonId: "l2-futhark-aettir", type: "mcq", prompt: "Where does the word futhark come from?", options: [
      { id: "a", text: "Its first six runes, in order", correct: true, explanation: "F, U, Th, A, R, K. The word alphabet works the same way, from alpha and beta." },
      { id: "b", text: "The king who ordered it", correct: false, explanation: "There's no record of a king behind it." },
      { id: "c", text: "The town where it was found", correct: false, explanation: "The oldest full row was found at Kylver, on the island of Gotland." },
      { id: "d", text: "The god who invented it", correct: false, explanation: "In the myths Odin found the runes, but the name comes from the letters." },
    ] },
    { id: "f5", lessonId: "l2-futhark-aettir", type: "mcq", prompt: "What is an aett?", options: [
      { id: "a", text: "A group of eight runes, in order", correct: true, explanation: "The word means a family or a clan, and there are three of them." },
      { id: "b", text: "A rune turned upside down", correct: false, explanation: "That's often called merkstave, and it's a modern idea." },
      { id: "c", text: "A blank tile in the bag", correct: false, explanation: "The blank one was added in the 1980s." },
      { id: "d", text: "A spell carved in stone", correct: false, explanation: "Some carvings are charms, but the word doesn't mean that." },
    ] },
    { id: "f6", lessonId: "l4-first-aett", type: "mcq", prompt: "This is Fehu. What does it stand for?", cards: [{ img: "/images/learn/rune-fehu.webp", alt: "The rune Fehu, an upright line with two slanting arms" }], options: [
      { id: "a", text: "Wealth", correct: true, explanation: "It means cattle, which is how people counted wealth back then." },
      { id: "b", text: "Ice", correct: false, explanation: "That's Isa, a single upright line." },
      { id: "c", text: "Joy", correct: false, explanation: "That's Wunjo, the last rune of the first group." },
      { id: "d", text: "A journey", correct: false, explanation: "That's Raidho." },
    ] },
    { id: "f7", lessonId: "l4-first-aett", type: "mcq", prompt: "This is Ansuz. What is it linked to?", cards: [{ img: "/images/learn/rune-ansuz.webp", alt: "The rune Ansuz, an upright line with two arms slanting down" }], options: [
      { id: "a", text: "Words and messages", correct: true, explanation: "It's Odin's rune, for wise speech and good advice." },
      { id: "b", text: "Strength and health", correct: false, explanation: "That's Uruz, the wild ox." },
      { id: "c", text: "Gifts and friendship", correct: false, explanation: "That's Gebo, which looks like an X." },
      { id: "d", text: "Protection from harm", correct: false, explanation: "That's Algiz, with its arms up." },
    ] },
    { id: "f8", lessonId: "l5-second-aett", type: "mcq", prompt: "This is Isa, one straight line. What does it suggest?", cards: [{ img: "/images/learn/rune-isa.webp", alt: "The rune Isa, one straight upright line" }], options: [
      { id: "a", text: "A pause for now", correct: true, explanation: "It means ice, so things are holding still for now." },
      { id: "b", text: "A present", correct: false, explanation: "That's Gebo, the rune of giving." },
      { id: "c", text: "A big win", correct: false, explanation: "Sowilo, the sun, is closer to that." },
      { id: "d", text: "A new start", correct: false, explanation: "That's Berkano, the birch tree." },
    ] },
    { id: "f9", lessonId: "l5-second-aett", type: "mcq", prompt: "Which rune is about the harvest, and good things that take a year?", options: [
      { id: "a", text: "Jera", correct: true, explanation: "It stands for the turning of the seasons, and for work that pays off in its own time." },
      { id: "b", text: "Hagalaz", correct: false, explanation: "That's hail, the sudden storm." },
      { id: "c", text: "Nauthiz", correct: false, explanation: "That's need, and what you learn by going without." },
      { id: "d", text: "Perthro", correct: false, explanation: "That's the dice-cup, for chance and mystery." },
    ] },
    { id: "f10", lessonId: "l6-third-aett", type: "mcq", prompt: "This is Laguz. What does it stand for?", cards: [{ img: "/images/learn/rune-laguz.webp", alt: "The rune Laguz, an upright line with one arm slanting down" }], options: [
      { id: "a", text: "Water and intuition", correct: true, explanation: "Think of a lake, and of the things you know without knowing how." },
      { id: "b", text: "Fire and craft", correct: false, explanation: "That's Kenaz, the torch." },
      { id: "c", text: "Justice and honor", correct: false, explanation: "That's Tiwaz, the arrow." },
      { id: "d", text: "Daylight and a breakthrough", correct: false, explanation: "That's Dagaz." },
    ] },
    { id: "f11", lessonId: "l6-third-aett", type: "mcq", prompt: "What does Othala stand for?", options: [
      { id: "a", text: "Home and what a family hands down", correct: true, explanation: "Hate groups have misused this one. It's worth knowing that, and worth rejecting it." },
      { id: "b", text: "The horse, and moving well together", correct: false, explanation: "That's Ehwaz." },
      { id: "c", text: "The birch tree, and new beginnings", correct: false, explanation: "That's Berkano." },
      { id: "d", text: "The dice-cup, and the luck of the draw", correct: false, explanation: "That's Perthro." },
    ] },
    { id: "f12", lessonId: "l7-draws", type: "mcq", prompt: "You draw three runes about a decision. What is a common way to read them?", options: [
      { id: "a", text: "Situation, action, outcome", correct: true, explanation: "You read them left to right, like one small story." },
      { id: "b", text: "Yes, no, maybe", correct: false, explanation: "Open questions get you further than a yes or a no." },
      { id: "c", text: "Best, second best, worst", correct: false, explanation: "Runes in a draw aren't ranked." },
      { id: "d", text: "Past life, this life, next life", correct: false, explanation: "Past, present and future is common, and it's all about this life." },
    ] },
    { id: "f13", lessonId: "l9-reflection-respect", type: "mcq", prompt: "Which question suits a rune draw best?", options: [
      { id: "a", text: "What can I bring to this?", correct: true, explanation: "It's open, so the rune gives you something to think about." },
      { id: "b", text: "Will I get the job on Friday?", correct: false, explanation: "A rune can't know that, and neither can you until Friday." },
      { id: "c", text: "Which medicine should I take?", correct: false, explanation: "That's one for a doctor or a pharmacist." },
      { id: "d", text: "Are they going to call me back?", correct: false, explanation: "Only they know." },
    ] },
    { id: "f14", lessonId: "l9-reflection-respect", type: "mcq", prompt: "Some runes have been misused by hate groups. What is a good way to handle that?", options: [
      { id: "a", text: "Know about it, and reject it", correct: true, explanation: "The runes are far older than that misuse. They belong to everyone who studies them in good faith." },
      { id: "b", text: "Pretend that it never happened", correct: false, explanation: "Other people may see the symbol that way, so it helps to know." },
      { id: "c", text: "Stop learning runes altogether", correct: false, explanation: "That would leave them to the wrong people." },
      { id: "d", text: "Wear them and say nothing about it", correct: false, explanation: "What a symbol says depends on who sees it, so context helps." },
    ] },
    { id: "f15", lessonId: "l3-inscriptions", type: "mcq", prompt: "What is carved on the Kylver Stone, from about 400 CE?", options: [
      { id: "a", text: "All 24 runes, in order", correct: true, explanation: "It's the oldest full row that anyone has found." },
      { id: "b", text: "Rules for telling fortunes", correct: false, explanation: "No ancient rulebook has turned up anywhere." },
      { id: "c", text: "A list of Viking kings", correct: false, explanation: "The Vikings came about 400 years later." },
      { id: "d", text: "One blank rune", correct: false, explanation: "That idea is from the 1980s." },
    ] },
    { id: "f16", lessonId: "l2-futhark-aettir", type: "mcq", prompt: "What happened to the runes around the start of the Viking Age?", options: [
      { id: "a", text: "They went from 24 down to 16", correct: true, explanation: "One rune started doing the work of several sounds." },
      { id: "b", text: "They went from 16 up to 24", correct: false, explanation: "It was the other way around." },
      { id: "c", text: "They were replaced by pictures", correct: false, explanation: "People kept writing with letters." },
      { id: "d", text: "They stopped being used at all", correct: false, explanation: "People carved them for centuries after that." },
    ] },
    { id: "f17", lessonId: "l8-bind-runes", type: "mcq", prompt: "What is a bind rune?", options: [
      { id: "a", text: "Two or more runes joined into one", correct: true, explanation: "They usually share one upright line, a bit like a monogram." },
      { id: "b", text: "A rune that you wear on a necklace", correct: false, explanation: "You can wear one, but the name is about how it's drawn." },
      { id: "c", text: "A rune that undoes a bad one", correct: false, explanation: "No rune works that way." },
      { id: "d", text: "Three runes pulled from a bag", correct: false, explanation: "That's a three-rune draw." },
    ] },
    { id: "f18", lessonId: "l3-inscriptions", type: "mcq", prompt: "What did people write on the wooden sticks found in Bergen?", options: [
      { id: "a", text: "Notes, name tags and love letters", correct: true, explanation: "They were as ordinary as the messages on your phone." },
      { id: "b", text: "Spells, and nothing except spells", correct: false, explanation: "A few carvings are charms. Most are daily life." },
      { id: "c", text: "The first guide to reading runes", correct: false, explanation: "Nobody has found one of those." },
      { id: "d", text: "Maps of the Norwegian coast", correct: false, explanation: "These were words, on small sticks of wood." },
    ] },
    { id: "f19", lessonId: "l4-first-aett", type: "mcq", prompt: "Who is the first group of runes named for?", options: [
      { id: "a", text: "Freyr", correct: true, explanation: "He's a god of fertility and plenty, which suits a group that starts with cattle." },
      { id: "b", text: "Tyr", correct: false, explanation: "The third group is his." },
      { id: "c", text: "Loki", correct: false, explanation: "None of the three groups is his." },
      { id: "d", text: "Thor", correct: false, explanation: "He has Thursday. The three groups have other names." },
    ] },
    { id: "f20", lessonId: "l6-third-aett", type: "mcq", prompt: "This is Tiwaz, named for the god Tyr. What did Tyr do?", cards: [{ img: "/images/learn/rune-tiwaz.webp", alt: "The rune Tiwaz, an arrow pointing up" }], options: [
      { id: "a", text: "Lost a hand so a wolf could be tied up", correct: true, explanation: "He put it in the wolf's mouth as a promise, and he knew what it might cost. The rune stands for justice." },
      { id: "b", text: "Gave up an eye for a drink of wisdom", correct: false, explanation: "That was Odin." },
      { id: "c", text: "Got a stolen hammer back from a giant", correct: false, explanation: "That was Thor." },
      { id: "d", text: "Talked the gods into a very bad bet", correct: false, explanation: "That sounds like Loki." },
    ] },
    { id: "f21", lessonId: "l9-reflection-respect", type: "mcq", prompt: "Where does a lot of today's rune reading come from?", options: [
      { id: "a", text: "A book from 1982 by Ralph Blum", correct: true, explanation: "It came with a bag of tiles, and he reworked the runes freely." },
      { id: "b", text: "A handbook written by Vikings", correct: false, explanation: "None has survived, if there ever was one." },
      { id: "c", text: "A scroll found inside a pyramid", correct: false, explanation: "Runes come from northern Europe." },
      { id: "d", text: "A Roman report from 98 CE", correct: false, explanation: "Tacitus described drawing lots, but he gave no meanings." },
    ] },
    { id: "f22", lessonId: "l9-reflection-respect", type: "mcq", prompt: "Some bags include a blank rune. How old is that idea?", options: [
      { id: "a", text: "From the 1980s", correct: true, explanation: "It came with a popular book. The old alphabet has no blank letter." },
      { id: "b", text: "Older than all of the others", correct: false, explanation: "The oldest rows have 24 carved runes and no blank." },
      { id: "c", text: "From the Viking Age", correct: false, explanation: "The Vikings used 16 runes, all of them carved." },
      { id: "d", text: "Nobody has any idea", correct: false, explanation: "This one is well known." },
    ] },
    { id: "f23", lessonId: "l5-second-aett", type: "mcq", prompt: "This is Hagalaz, which means hail. What does it stand for?", cards: [{ img: "/images/learn/rune-hagalaz.webp", alt: "The rune Hagalaz, two upright lines joined by a slanting one" }], options: [
      { id: "a", text: "A storm that clears the way", correct: true, explanation: "Hail does damage, and then it melts and waters the ground." },
      { id: "b", text: "A winter that never ends", correct: false, explanation: "Storms pass, and so does this one." },
      { id: "c", text: "A present from a friend", correct: false, explanation: "That's Gebo, the gift." },
      { id: "d", text: "A bright day in summer", correct: false, explanation: "Sowilo is the rune of the sun." },
    ] },
    { id: "f24", lessonId: "l7-draws", type: "true-false", prompt: "The same rune can say different things in different spots of a draw.", options: [
      { id: "t", text: "True", correct: true, explanation: "In the action spot it suggests something to do. In the outcome spot it hints at where things may lead." },
      { id: "f", text: "False", correct: false, explanation: "The spot changes how you read it, the same as in tarot." },
    ] },
    { id: "f25", lessonId: "l9-reflection-respect", type: "true-false", prompt: "A rune draw can stand in for advice from a doctor or a lawyer.", options: [
      { id: "t", text: "True", correct: false, explanation: "It can help you think. It can't examine you or read a contract." },
      { id: "f", text: "False", correct: true, explanation: "Use it to sort out your thoughts, and then ask the person who knows." },
    ] },
    { id: "f26", lessonId: "l3-inscriptions", type: "true-false", prompt: "An ancient guide to reading runes has survived.", options: [
      { id: "t", text: "True", correct: false, explanation: "None has been found. Today's meanings come mostly from old rune poems and modern writers." },
      { id: "f", text: "False", correct: true, explanation: "What survives is mostly everyday writing, along with a few poems about the runes." },
    ] },
    { id: "f27", lessonId: "l8-bind-runes", type: "true-false", prompt: "Carvers were joining runes together more than a thousand years ago.", options: [
      { id: "t", text: "True", correct: true, explanation: "Joined runes turn up on old coins and stones, often as a name or a maker's mark." },
      { id: "f", text: "False", correct: false, explanation: "Joined runes are on some very old coins and stones, so the idea isn't new." },
    ] },
  ],
};
