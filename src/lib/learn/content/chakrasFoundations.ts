import type { Course } from "../types";

/** FLAGSHIP #5 — Chakras, taught faithfully with true origins, evidence, and cultural respect. */
export const chakrasFoundations: Course = {
  id: "chakras-foundations",
  domain: "chakras",
  title: "Chakras: Origins & Practice",
  subtitle: "The subtle body, faithfully taught",
  level: "foundations",
  icon: "🌀",
  summary:
    "Explore the chakra system from its true tantric origins through the modern Western version, learn the seven centers, and hold it all with honest evidence and cultural respect.",
  estMinutes: 62,
  status: "published",
  passThreshold: 0.8,
  finalTestSize: 10,

  outline: [
    { module: "Real Origins", lessons: ["The subtle body: nadis, prana, kundalini", "Six centers, not seven", "How the Western rainbow was built", "From tantra to the modern model"] },
    { module: "The Seven Chakras", lessons: ["Root, Sacral & Solar Plexus", "Heart, Throat, Third Eye & Crown", "Colors, elements & correspondences", "Balancing practices: breath, sound & movement"] },
    { module: "Context", lessons: ["What the evidence says", "Respect & cultural appropriation"] },
  ],

  modules: [
    {
      id: "m1",
      title: "Real Origins",
      lessons: [
        {
          id: "l1-subtle-body",
          title: "The subtle body: nadis, prana, kundalini",
          objective: "Describe the subtle-body model the chakras belong to.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "The chakra system is part of a larger 'subtle body' model from Indian yogic and tantric traditions — a map of energy, not anatomy. The Sanskrit word *sūkṣma śarīra* ('subtle body') names a layer of the self that classical texts placed between gross physical flesh and the formless spirit." },
            { kind: "list", items: [
              "**Prana** — the life-force or breath-energy said to animate the body; cognate ideas appear as *qi* in China and *pneuma* in Greece.",
              "**Nadis** — channels through which prana flows (texts describe 72,000; three are principal: *ida*, *pingala*, and the central *sushumna*).",
              "**Kundalini** — an energy pictured as a serpent 'coiled' three-and-a-half times at the base of the spine, which practices aim to awaken and raise.",
              "**Chakras** — 'wheels' or centers strung along the sushumna where the channels meet and prana is said to concentrate.",
            ] },
            { kind: "table", headers: ["Principal nadi", "Side / quality", "Associated with"], rows: [
              ["Ida", "Left, cooling, lunar", "Calm, receptivity, the parasympathetic mood"],
              ["Pingala", "Right, heating, solar", "Drive, activity, the sympathetic mood"],
              ["Sushumna", "Central channel", "The path kundalini rises through when ida and pingala balance"],
            ] },
            { kind: "callout", tone: "tradition", title: "A map of experience", text: "Treat the subtle body as a contemplative, experiential map — a way of working with breath, attention, and sensation — rather than a claim about physical organs. Practitioners report *feeling* energy move; the model gives that felt experience a vocabulary." },
            { kind: "callout", tone: "history", title: "Why 'wheel'?", text: "*Cakra* literally means 'wheel' or 'disk' in Sanskrit. Classical texts describe each center as a lotus with a set number of petals, often spinning — imagery of motion and unfolding, not a mechanical part." },
            { kind: "match", prompt: "Find your way around the map", instructions: "Tap the name each one belongs to", pairs: [
              { cue: "Prana", match: "The breath of life that moves through you" },
              { cue: "Ida", match: "The left channel, cool like the Moon" },
              { cue: "Pingala", match: "The right channel, warm like the Sun" },
              { cue: "Sushumna", match: "The channel up the middle" },
              { cue: "Kundalini", match: "The serpent asleep at the base of the spine" },
            ] },
            { kind: "keyfacts", items: [
              "Subtle body = *sūkṣma śarīra*, a layer between flesh and spirit.",
              "Three principal nadis: ida (left), pingala (right), sushumna (central).",
              "Kundalini is the serpent-energy practices aim to raise up the sushumna.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "In the subtle-body model, 'nadis' are…", options: [
              { id: "a", text: "Channels that life energy flows through", correct: true, explanation: "Correct — energy channels." },
              { id: "b", text: "The blood vessels in your body", correct: false, explanation: "They're an energetic map, not anatomy." },
              { id: "c", text: "The seven colors of the centers", correct: false, explanation: "Colors are a later Western addition." },
              { id: "d", text: "The glands that make hormones", correct: false, explanation: "Glands are a later metaphor, not the nadis." },
            ] },
            { id: "q2", type: "mcq", prompt: "'Kundalini' is pictured as…", options: [
              { id: "a", text: "A serpent coiled at the base of the spine", correct: true, explanation: "Yes — practices aim to raise it up the sushumna." },
              { id: "b", text: "A warm meal eaten before a long meditation", correct: false, explanation: "No — it's an energy concept." },
              { id: "c", text: "A psychologist who studied the chakras", correct: false, explanation: "It's a tantric concept." },
            ] },
            { id: "q3", type: "mcq", prompt: "The central channel that kundalini is said to rise through is the…", options: [
              { id: "a", text: "Sushumna", correct: true, explanation: "Correct — the central nadi, between ida and pingala." },
              { id: "b", text: "Ida, on the left", correct: false, explanation: "Ida is the left, lunar channel." },
              { id: "c", text: "Pingala, on the right", correct: false, explanation: "Pingala is the right, solar channel." },
            ] },
            { id: "q4", type: "recall", prompt: "What Sanskrit word, meaning 'wheel' or 'disk,' gives us the English word 'chakra'?", options: [], answer: "cakra", accept: ["chakra", "cakra", "chakara"], explanation: "*Cakra* means wheel — each center is pictured as a spinning lotus." },
            { id: "q5", type: "true-false", prompt: "The subtle body is best understood as a contemplative map rather than a claim about physical organs.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — it gives felt experience a vocabulary." },
              { id: "f", text: "False", correct: false, explanation: "It is a map of experience, not anatomy." },
            ] },
          ],
        },
        {
          id: "l2-six-centers",
          title: "Six centers, not seven",
          objective: "Recognize that classical sources varied and the key text described six centers.",
          estMinutes: 5,
          blocks: [
            { kind: "callout", tone: "history", title: "A surprising fact", text: "The single most influential classical source, the Ṣaṭ-cakra-nirūpaṇa (1577), literally means 'Description of the SIX Centers.' Many tantric systems used different numbers of chakras entirely — four, five, six, even twenty-one." },
            { kind: "text", text: "In other words, there was never one fixed 'seven chakra' canon in classical India. The neat seven-chakra model most people know today is a later standardization, not the original tradition." },
            { kind: "text", text: "The number reflects each lineage's purpose. A system built around a particular meditation might map five centers; another, tracking the rise of kundalini through finer and finer stages, might map far more. The chakras were tools of practice, shaped to fit the practice." },
            { kind: "table", headers: ["Source / tradition", "Number of centers"], rows: [
              ["Some early tantric texts", "Four or five"],
              ["Ṣaṭ-cakra-nirūpaṇa (1577)", "Six (plus the crown as a seventh 'beyond')"],
              ["Various Buddhist tantras", "Four or five"],
              ["Some later/folk systems", "Up to twenty-one or more"],
            ] },
            { kind: "callout", tone: "tradition", title: "The seventh as 'beyond'", text: "Even in the six-center text, the crown (Sahasrara) sits *above* the counted six — a 'thousand-petalled' goal beyond the body's centers. The modern habit of counting it as a flat 'seventh chakra' flattens that distinction." },
            { kind: "keyfacts", items: [
              "Ṣaṭ-cakra-nirūpaṇa = 'Description of the Six Centers' (1577).",
              "Classical counts ranged from four to twenty-one-plus.",
              "The crown was traditionally framed as 'beyond,' not simply chakra number seven.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The influential 1577 text describes how many centers?", options: [
              { id: "a", text: "Six", correct: true, explanation: "Correct — 'Ṣaṭ' means six." },
              { id: "b", text: "Seven", correct: false, explanation: "The seven-chakra model is a later standard." },
              { id: "c", text: "Twelve", correct: false, explanation: "No — the key text describes six." },
              { id: "d", text: "Three", correct: false, explanation: "No — the key text describes six." },
            ] },
            { id: "q2", type: "true-false", prompt: "Classical Indian systems all agreed on exactly seven chakras.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — different texts used different numbers." },
              { id: "f", text: "False", correct: true, explanation: "Correct — the count varied widely." },
            ] },
            { id: "q3", type: "mcq", prompt: "The familiar 'seven chakra' model is best described as…", options: [
              { id: "a", text: "A later version that became standard", correct: true, explanation: "Right — it's a modern fixing of a varied tradition." },
              { id: "b", text: "The only version that was ever used in India", correct: false, explanation: "Many systems existed." },
              { id: "c", text: "Something the ancient Egyptians invented", correct: false, explanation: "It's Indian in origin, later standardized." },
            ] },
            { id: "q4", type: "mcq", prompt: "In the six-center text, the crown (Sahasrara) was framed as…", options: [
              { id: "a", text: "A goal beyond the counted centers", correct: true, explanation: "Correct — the thousand-petalled beyond." },
              { id: "b", text: "The lowest and heaviest of the centers", correct: false, explanation: "It sits above, not below." },
              { id: "c", text: "Another name for the Root chakra", correct: false, explanation: "No — they are opposite poles." },
            ] },
            { id: "q5", type: "recall", prompt: "What number does the Sanskrit prefix 'ṣaṭ' (as in Ṣaṭ-cakra-nirūpaṇa) mean?", options: [], answer: "six", accept: ["6", "six"], explanation: "'Ṣaṭ' = six; the title means 'Description of the Six Centers.'" },
          ],
        },
        {
          id: "l3-western-rainbow",
          title: "How the Western rainbow was built",
          objective: "Explain where the seven rainbow colors and gland associations came from.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "The version with seven centers in rainbow order (red root → violet crown) is a modern synthesis, assembled between the late 1800s and the mid-1900s as Indian texts met Western occultism and early psychology." },
            { kind: "list", items: [
              "**Sir John Woodroffe** ('Arthur Avalon') translated the key Sanskrit text in *The Serpent Power* (1919), bringing it to English readers with the original symbolism largely intact.",
              "**The Theosophical Society** linked the chakras to the nerve plexuses as early as the 1880s, and **Charles Leadbeater's** *The Chakras* (1927), with its clairvoyant color plates, became the classic Western chakra book.",
              "**Other Western writers of the 1920s–1950s** finished the picture: Cajzoran Ali tied each chakra to an endocrine gland in 1928, and Western color therapists gradually attached the colors of the rainbow, one per center, in spectrum order.",
              "**Carl Jung** lectured on kundalini yoga (1932), reframing the chakras as stages of psychological development — a reading that shaped how the West sees them as 'inner growth.'",
            ] },
            { kind: "callout", tone: "history", title: "Not in the originals", text: "The rainbow colors and gland associations were added by Western writers in the 20th century; even Leadbeater's 1927 book didn't use the neat red-to-violet order. They aren't found in the original Sanskrit texts. Classical sources gave each lotus its own traditional color (the root, for instance, is often described as crimson or yellow, not a fixed 'red'). So when you see the familiar color chart, you're looking at the modern Western version." },
            { kind: "callout", tone: "tip", title: "Two layers, kept distinct", text: "It helps to hold two layers at once: the *classical* tantric system (deities, mantras, petal-counts) and the *modern Western* synthesis (rainbow colors, glands, psychology). Both are worth knowing — just don't mistake the second for the first." },
            { kind: "table", headers: ["Figure", "Year", "Contribution"], rows: [
              ["Woodroffe / 'Avalon'", "1919", "First major English translation (*The Serpent Power*)"],
              ["Charles Leadbeater", "1927", "*The Chakras*, the classic Theosophical chakra book"],
              ["Cajzoran Ali & other Western writers", "1928–1950s", "Linked chakras to glands; rainbow color order settled in"],
              ["Carl Jung", "1932", "Psychological reading of kundalini"],
            ] },
            { kind: "sort", prompt: "Which layer is it from?", instructions: "Tap where each part of the chart came from", groups: [
              { name: "Old Sanskrit texts", items: ["Lotus petals", "Seed sounds", "The Sanskrit names"] },
              { name: "Added in the West", items: ["Rainbow order", "Links to glands", "Stages of personal growth"] },
            ] },
            { kind: "keyfacts", items: [
              "Rainbow order (red → violet) is a 20th-century Western addition, settled in between the 1920s and 1950s.",
              "Woodroffe (1919) translated; Leadbeater (1927) popularized the Theosophical version; Jung (1932) psychologized; later writers added glands and the rainbow.",
              "Classical lotuses had their own colors, not the modern rainbow.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The standard rainbow colors of the chakras came from…", options: [
              { id: "a", text: "Western writers in the 1920s to 1950s", correct: true, explanation: "Correct — a 20th-century Western addition that settled in over a few decades." },
              { id: "b", text: "Tantric texts written over a thousand years ago", correct: false, explanation: "The colors aren't in the originals." },
              { id: "c", text: "Pythagoras, who loved numbers", correct: false, explanation: "Unrelated." },
              { id: "d", text: "Sir John Woodroffe, in his translation", correct: false, explanation: "Woodroffe translated the text; the rainbow colors came later, from other Western writers." },
            ] },
            { id: "q2", type: "true-false", prompt: "The rainbow colors and gland links appear in the original Sanskrit texts.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — they're modern Western additions." },
              { id: "f", text: "False", correct: true, explanation: "Correct — they were 20th-century Western additions." },
            ] },
            { id: "q3", type: "mcq", prompt: "Who brought the key chakra text to English readers in 1919?", options: [
              { id: "a", text: "Sir John Woodroffe, a judge", correct: true, explanation: "Yes — in *The Serpent Power*." },
              { id: "b", text: "Anodea Judith, a teacher", correct: false, explanation: "She's a later (1980s+) figure." },
              { id: "c", text: "Carl Jung, a psychologist", correct: false, explanation: "Jung lectured on it in 1932 but didn't translate it." },
            ] },
            { id: "q4", type: "mcq", prompt: "Carl Jung's main contribution to the Western chakra picture was…", options: [
              { id: "a", text: "Reading them as stages of inner growth", correct: true, explanation: "Correct — his 1932 lectures shaped the 'inner growth' framing." },
              { id: "b", text: "Translating the oldest Sanskrit text into English", correct: false, explanation: "That was Woodroffe." },
              { id: "c", text: "Inventing the order of the rainbow colors", correct: false, explanation: "No — the rainbow order came from other Western writers in the 1920s–1950s." },
            ] },
            { id: "q5", type: "true-false", prompt: "It's accurate to keep the classical tantric system and the modern Western synthesis as distinct layers.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — both are worth knowing; don't mistake one for the other." },
              { id: "f", text: "False", correct: false, explanation: "They are genuinely different layers." },
            ] },
          ],
        },
        {
          id: "l9-tantra-to-modern",
          title: "From tantra to the modern model",
          objective: "Trace the chakra system's journey from medieval tantra to today's wellness culture.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "Chakras didn't travel in a straight line from ancient India to the yoga studio. The journey runs through medieval tantra, colonial-era translation, Western occultism, mid-century psychology, and finally the New Age and wellness movements — each stage reshaping the model." },
            { kind: "callout", tone: "history", title: "Origins in tantra", text: "Chakra ideas crystallized in the tantric and haṭha-yoga texts of roughly the 8th–16th centuries CE — practical manuals for working with breath, posture, and visualization to raise kundalini. They were esoteric, transmitted from guru to initiated student, not public knowledge." },
            { kind: "list", ordered: true, items: [
              "**Medieval tantra (c. 8th–16th c.)** — chakra systems develop within haṭha-yoga lineages; counts and colors vary by school.",
              "**Colonial translation (late 1800s–1919)** — Western scholars and theosophists encounter the texts; Woodroffe publishes *The Serpent Power*.",
              "**Theosophy & occultism (1920s–1950s)** — Leadbeater's *The Chakras* (1927) popularizes the Theosophical version; other writers add gland links and, gradually, the rainbow colors.",
              "**Psychology (1930s+)** — Jung and successors read the chakras as a map of the psyche.",
              "**New Age & wellness (1970s–today)** — chakras merge with crystals, color therapy, and self-help; Anodea Judith's *Wheels of Life* (1987) popularizes the modern synthesis.",
            ] },
            { kind: "callout", tone: "culture", title: "What gets lost in transit", text: "Each Westward step tended to drop the deities, seed-mantras, and initiatory context and keep the parts that fit Western tastes — colors, psychology, self-improvement. That's why the studio version can feel so different from the tantric source." },
            { kind: "callout", tone: "evidence", title: "Why the lineage matters", text: "Knowing this history is the honest antidote to two errors: pretending the rainbow model is 'ancient,' and dismissing the whole thing as 'made up in the 1970s.' Both are wrong. It's a genuinely old contemplative tradition that was repeatedly reinterpreted." },
            { kind: "match", prompt: "Put the story in order", instructions: "Tap the year each thing happened", pairs: [
              { cue: "1577", match: "A Sanskrit text describes six centers" },
              { cue: "1919", match: "The Serpent Power brings it into English" },
              { cue: "1927", match: "Leadbeater publishes The Chakras" },
              { cue: "1932", match: "Jung lectures on it as inner growth" },
              { cue: "1987", match: "Wheels of Life makes it popular" },
            ] },
            { kind: "keyfacts", items: [
              "Chakra systems crystallized in haṭha-yoga/tantra c. 8th–16th c. CE.",
              "The modern synthesis was built in stages: 1919 → 1927 → 1932 → 1987.",
              "Anodea Judith's *Wheels of Life* (1987) cemented the popular Western model.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Chakra systems mainly crystallized in which kind of texts?", options: [
              { id: "a", text: "Medieval manuals of tantra and haṭha yoga", correct: true, explanation: "Correct — roughly the 8th–16th centuries CE." },
              { id: "b", text: "Greek philosophy from the ancient world", correct: false, explanation: "No — they are Indian." },
              { id: "c", text: "American self-help books of the 1800s", correct: false, explanation: "That's only the latest layer." },
            ] },
            { id: "q2", type: "mcq", prompt: "Which book (1987) helped cement the popular modern Western chakra model?", options: [
              { id: "a", text: "*Wheels of Life*", correct: true, explanation: "Correct — a key New Age popularizer." },
              { id: "b", text: "Woodroffe's *The Serpent Power*", correct: false, explanation: "That's the 1919 translation." },
              { id: "c", text: "Leadbeater's *The Chakras*", correct: false, explanation: "That's the 1927 Theosophical text." },
            ] },
            { id: "q3", type: "true-false", prompt: "It's accurate to say chakras were simply 'invented in the 1970s.'", options: [
              { id: "t", text: "True", correct: false, explanation: "No — the tradition is genuinely old, just repeatedly reinterpreted." },
              { id: "f", text: "False", correct: true, explanation: "Correct — old tradition, modern synthesis." },
            ] },
            { id: "q4", type: "mcq", prompt: "What tended to get dropped as the system moved West?", options: [
              { id: "a", text: "The deities, the mantras and the teachers", correct: true, explanation: "Correct — the parts that didn't fit Western tastes." },
              { id: "b", text: "The rainbow colors on every chart", correct: false, explanation: "Those were *added* in the West." },
              { id: "c", text: "The links to modern psychology", correct: false, explanation: "Those were also added in the West." },
            ] },
            { id: "q5", type: "recall", prompt: "In one word, what kind of yoga produced many of the medieval texts that crystallized the chakra system (___-yoga)?", options: [], answer: "hatha", accept: ["hatha", "haṭha", "hatha yoga", "haṭha yoga"], explanation: "Haṭha-yoga manuals worked with breath, posture, and kundalini." },
          ],
        },
      ],
    },
    {
      id: "m2",
      title: "The Seven Chakras",
      lessons: [
        {
          id: "l4-lower-chakras",
          title: "Root, Sacral & Solar Plexus",
          objective: "Recall the lower three chakras and their themes.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "The lower three centers (in the Western system) deal with foundation, feeling, and personal power — the chakras most tied to the body and to our place in the material world." },
            { kind: "flip", prompt: "Meet the lower three", instructions: "Tap each lotus to turn it over", cards: [
              { img: "/images/learn/chakra-root.webp", name: "Root", label: "Base of the spine", title: "The Root is about feeling safe", caption: "It is steady when the rent is paid and there is food in the fridge. In Sanskrit it is Muladhara, which means root support." },
              { img: "/images/learn/chakra-sacral.webp", name: "Sacral", label: "Lower belly", title: "The Sacral is about feeling and making", caption: "This is pleasure, moods, and the urge to repaint the bathroom at ten at night. In Sanskrit it is Svadhisthana." },
              { img: "/images/learn/chakra-solar-plexus.webp", name: "Solar Plexus", label: "Around the navel", title: "The Solar Plexus is about your own power", caption: "This is the fire in your belly, the part that can say no and mean it. In Sanskrit it is Manipura, the city of jewels." },
            ] },
            { kind: "table", headers: ["Chakra", "Sanskrit", "Location", "Color", "Element", "Theme"], rows: [
              ["Root", "Muladhara", "Base of spine", "Red", "Earth", "Safety, grounding, survival"],
              ["Sacral", "Svadhisthana", "Lower abdomen", "Orange", "Water", "Emotion, creativity, sexuality"],
              ["Solar Plexus", "Manipura", "Navel", "Yellow", "Fire", "Will, confidence, power"],
            ] },
            { kind: "callout", tone: "tradition", title: "Ascending elements", text: "The lower centers follow the classical element ladder — earth (densest), water, then fire — mirroring a movement from solid ground up toward energy and transformation." },
            { kind: "list", items: [
              "**Root** — when themes here feel 'settled,' people describe feeling safe, present, and resourced; the focus is on the body and basic needs.",
              "**Sacral** — the seat of pleasure, desire, and creative flow; associated with the felt life of emotion.",
              "**Solar Plexus** — the 'fire in the belly': agency, boundaries, and self-esteem.",
            ] },
            { kind: "callout", tone: "evidence", title: "How to read these themes", text: "Treat the themes as a reflective vocabulary, not a diagnosis. 'My root feels shaky' is a useful way to name 'I feel unsafe and ungrounded' — it's a prompt for self-reflection, not a measurable condition." },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The Root chakra (Muladhara) is associated with…", options: [
              { id: "a", text: "Feeling safe", correct: true, explanation: "Correct — the foundation center." },
              { id: "b", text: "Communication", correct: false, explanation: "That's the Throat chakra." },
              { id: "c", text: "Intuition", correct: false, explanation: "That's the Third Eye." },
              { id: "d", text: "Compassion", correct: false, explanation: "That's the Heart." },
            ] },
            { id: "q2", type: "mcq", prompt: "Which chakra is linked to creativity and emotion?", options: [
              { id: "a", text: "Sacral", correct: true, explanation: "Yes — the Sacral chakra." },
              { id: "b", text: "Root (red)", correct: false, explanation: "Root is grounding/survival." },
              { id: "c", text: "Crown (violet)", correct: false, explanation: "Crown is spiritual connection." },
            ] },
            { id: "q3", type: "mcq", prompt: "The Solar Plexus chakra governs…", options: [
              { id: "a", text: "Willpower and confidence", correct: true, explanation: "Correct — Manipura, the power center." },
              { id: "b", text: "Love and caring for others", correct: false, explanation: "That's the Heart chakra." },
              { id: "c", text: "Basic safety and survival", correct: false, explanation: "That's the Root." },
            ] },
            { id: "q4", type: "mcq", prompt: "The element traditionally paired with the Sacral chakra is…", options: [
              { id: "a", text: "Water", correct: true, explanation: "Correct — water, fitting its themes of flow and emotion." },
              { id: "b", text: "Earth", correct: false, explanation: "Earth belongs to the Root." },
              { id: "c", text: "Fire", correct: false, explanation: "Fire belongs to the Solar Plexus." },
            ] },
            { id: "q5", type: "recall", prompt: "What is the Sanskrit name of the Root chakra?", options: [], answer: "Muladhara", accept: ["muladhara", "mooladhara", "mūlādhāra"], explanation: "Muladhara — 'root-support,' at the base of the spine." },
            { id: "q6", type: "true-false", prompt: "The chakra 'themes' are best used as a reflective vocabulary, not a medical diagnosis.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — they prompt self-reflection, not diagnosis." },
              { id: "f", text: "False", correct: false, explanation: "They are a reflective tool, not a clinical measure." },
            ] },
          ],
        },
        {
          id: "l5-upper-chakras",
          title: "Heart, Throat, Third Eye & Crown",
          objective: "Recall the upper four chakras and their themes.",
          estMinutes: 6,
          blocks: [
            { kind: "flip", prompt: "Meet the upper four", instructions: "Tap each lotus to turn it over", cards: [
              { img: "/images/learn/chakra-heart.webp", name: "Heart", label: "Center of the chest", title: "The Heart is about love", caption: "It sits in the middle and joins the lower three to the upper three. In Sanskrit it is Anahata." },
              { img: "/images/learn/chakra-throat.webp", name: "Throat", label: "Throat", title: "The Throat is about telling the truth", caption: "Think of the text you typed and deleted four times. In Sanskrit it is Vishuddha." },
              { img: "/images/learn/chakra-third-eye.webp", name: "Third Eye", label: "Between the eyebrows", title: "The Third Eye is about insight", caption: "This is the part of you that knew before you had any proof. In Sanskrit it is Ajna." },
              { img: "/images/learn/chakra-crown.webp", name: "Crown", label: "Top of the head", title: "The Crown is about something bigger", caption: "It is drawn with a thousand petals, for the feeling of being part of everything. In Sanskrit it is Sahasrara." },
            ] },
            { kind: "text", text: "The upper four centers move from connection and expression toward insight and spirit — the chakras most tied to relationship, mind, and the transpersonal." },
            { kind: "table", headers: ["Chakra", "Sanskrit", "Location", "Color", "Theme"], rows: [
              ["Heart", "Anahata", "Center of chest", "Green", "Love, compassion"],
              ["Throat", "Vishuddha", "Throat", "Blue", "Communication, truth"],
              ["Third Eye", "Ajna", "Brow", "Indigo", "Intuition, insight"],
              ["Crown", "Sahasrara", "Top of head", "Violet / white", "Spiritual connection"],
            ] },
            { kind: "callout", tone: "tip", title: "The bridge", text: "The Heart chakra sits between the lower (earthly) and upper (spiritual) centers — often described as where the two meet, turning self-concern into care for others." },
            { kind: "callout", tone: "tradition", title: "Beyond the elements", text: "Where the lower chakras map to earth, water, and fire, the upper centers move past dense matter: the Heart is paired with air, the Throat with ether/sound, and the Ajna and Sahasrara with mind and pure consciousness — increasingly subtle 'elements.'" },
            { kind: "list", items: [
              "**Heart (Anahata)** — *anahata* means 'unstruck' (a sound made without two things striking), an image of inner stillness.",
              "**Throat (Vishuddha)** — 'especially pure'; the center of authentic voice.",
              "**Third Eye (Ajna)** — 'command' or 'perceiving'; insight and the inner witness.",
              "**Crown (Sahasrara)** — the 'thousand-petalled' lotus; union and pure awareness.",
            ] },
            { kind: "sort", prompt: "Lower or upper?", instructions: "Tap where each center sits", groups: [
              { name: "Lower three", items: ["Root", "Sacral", "Solar Plexus"] },
              { name: "Upper four", items: ["Heart", "Throat", "Third Eye", "Crown"] },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The Heart chakra (Anahata) is associated with…", options: [
              { id: "a", text: "Love, kindness and compassion", correct: true, explanation: "Correct — green, center of the chest." },
              { id: "b", text: "Safety and basic survival", correct: false, explanation: "That's the Root." },
              { id: "c", text: "Willpower and confidence", correct: false, explanation: "That's the Solar Plexus." },
            ] },
            { id: "q2", type: "mcq", prompt: "Communication and truth belong to which chakra?", options: [
              { id: "a", text: "Throat, where your voice comes from", correct: true, explanation: "Yes — the blue throat center." },
              { id: "b", text: "Crown, at the top of the head", correct: false, explanation: "Crown is spiritual connection." },
              { id: "c", text: "Sacral, in the lower belly", correct: false, explanation: "Sacral is creativity/emotion." },
            ] },
            { id: "q3", type: "mcq", prompt: "The Crown chakra (Sahasrara) sits…", options: [
              { id: "a", text: "At the top of the head", correct: true, explanation: "Correct — violet/white, spiritual connection." },
              { id: "b", text: "At the navel", correct: false, explanation: "That's the Solar Plexus." },
              { id: "c", text: "At the base of the spine", correct: false, explanation: "That's the Root." },
            ] },
            { id: "q4", type: "mcq", prompt: "The Third Eye is traditionally named…", options: [
              { id: "a", text: "Ajna", correct: true, explanation: "Correct — 'command/perceiving,' at the brow." },
              { id: "b", text: "Vishuddha", correct: false, explanation: "Vishuddha is the Throat." },
              { id: "c", text: "Anahata", correct: false, explanation: "Anahata is the Heart." },
            ] },
            { id: "q5", type: "true-false", prompt: "The Heart chakra is often described as the bridge between the lower and upper centers.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — where earthly and spiritual meet." },
              { id: "f", text: "False", correct: false, explanation: "It is the classic 'bridge' center." },
            ] },
          ],
        },
        {
          id: "l10-correspondences",
          title: "Colors, elements & correspondences",
          objective: "Lay out the standard seven-chakra correspondences and know which are classical vs. modern.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "Modern chakra charts pack each center with a stack of correspondences: a color, an element, a seed sound, a number of lotus petals, and a body region. Some of these are genuinely classical; others (notably the rainbow colors and gland links) are the Western additions you met earlier. Here is the standard, accepted seven." },
            { kind: "table", headers: ["Chakra", "Color", "Element", "Bija (seed) mantra", "Petals"], rows: [
              ["Root (Muladhara)", "Red", "Earth", "LAM", "4"],
              ["Sacral (Svadhisthana)", "Orange", "Water", "VAM", "6"],
              ["Solar Plexus (Manipura)", "Yellow", "Fire", "RAM", "10"],
              ["Heart (Anahata)", "Green", "Air", "YAM", "12"],
              ["Throat (Vishuddha)", "Blue", "Ether / sound", "HAM", "16"],
              ["Third Eye (Ajna)", "Indigo", "Mind / light", "OM", "2"],
              ["Crown (Sahasrara)", "Violet / white", "Consciousness", "OM / silence", "1,000"],
            ] },
            { kind: "callout", tone: "tradition", title: "Classical vs. modern", text: "The Sanskrit names, the bija mantras, the petal-counts, and the lower elements (earth/water/fire/air/ether) are genuinely classical. The neat rainbow color order is the modern Western layer. Mixing them is fine — just know which is which." },
            { kind: "callout", tone: "tip", title: "Why these correspondences are useful", text: "A correspondence is a memory hook and a focus aid, not a measured fact. Picturing a warm red glow at the base of the spine while chanting LAM gives attention something concrete to rest on — that's the practical point of the chart." },
            { kind: "match", prompt: "Which center goes with this sound?", instructions: "Tap the lotus each seed sound belongs to", pairs: [
              { cue: "Root", img: "/images/learn/chakra-root.webp", match: "LAM, the sound of earth" },
              { cue: "Sacral", img: "/images/learn/chakra-sacral.webp", match: "VAM, the sound of water" },
              { cue: "Solar Plexus", img: "/images/learn/chakra-solar-plexus.webp", match: "RAM, the sound of fire" },
              { cue: "Heart", img: "/images/learn/chakra-heart.webp", match: "YAM, the sound of air" },
              { cue: "Throat", img: "/images/learn/chakra-throat.webp", match: "HAM, the sound of open space" },
              { cue: "Third Eye", img: "/images/learn/chakra-third-eye.webp", match: "OM, felt between the eyebrows" },
              { cue: "Crown", img: "/images/learn/chakra-crown.webp", match: "Silence, once the sound fades" },
            ] },
            { kind: "keyfacts", items: [
              "Lower-to-upper elements: earth, water, fire, air, ether, mind, consciousness.",
              "Bija mantras: LAM, VAM, RAM, YAM, HAM, OM, OM/silence.",
              "Petal counts rise toward the crown's 'thousand-petalled' lotus.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The bija (seed) mantra traditionally paired with the Root chakra is…", options: [
              { id: "a", text: "LAM", correct: true, explanation: "Correct — LAM for the earth-element root." },
              { id: "b", text: "HAM", correct: false, explanation: "HAM belongs to the Throat." },
              { id: "c", text: "YAM", correct: false, explanation: "YAM belongs to the Heart." },
              { id: "d", text: "VAM", correct: false, explanation: "VAM belongs to the Sacral." },
            ] },
            { id: "q2", type: "mcq", prompt: "Which element is paired with the Heart chakra?", options: [
              { id: "a", text: "Air", correct: true, explanation: "Correct — the Heart's element is air." },
              { id: "b", text: "Fire", correct: false, explanation: "Fire is the Solar Plexus." },
              { id: "c", text: "Water", correct: false, explanation: "Water is the Sacral." },
            ] },
            { id: "q3", type: "mcq", prompt: "Which correspondence is the modern Western layer rather than classical?", options: [
              { id: "a", text: "The rainbow color order", correct: true, explanation: "Correct — the rainbow is the modern Western addition." },
              { id: "b", text: "The bija mantras, or seed sounds", correct: false, explanation: "Seed mantras are classical." },
              { id: "c", text: "The number of petals on each one", correct: false, explanation: "Petal counts are classical." },
            ] },
            { id: "q4", type: "true-false", prompt: "A correspondence (like a color or seed sound) is best treated as a focus aid, not a measured physical fact.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — it's a memory hook and attention anchor." },
              { id: "f", text: "False", correct: false, explanation: "These are focusing aids, not measurements." },
            ] },
            { id: "q5", type: "recall", prompt: "Which chakra is the 'thousand-petalled' lotus?", options: [], answer: "Crown", accept: ["crown", "sahasrara", "crown chakra"], explanation: "Sahasrara, the Crown — *sahasra* means 'thousand.'" },
          ],
        },
        {
          id: "l6-balancing",
          title: "Balancing practices: breath, sound & movement",
          objective: "Name the practices used to 'balance' chakras and their real benefits.",
          estMinutes: 6,
          blocks: [
            { kind: "explore", prompt: "The seven chakras", instructions: "Tap a center to learn it", items: [
              { glyph: "🔴", img: "/images/learn/chakra-root.webp", name: "Root", meta: "Muladhara · base of spine", accent: "#c0392b", blurb: "Safety, grounding and the body. Governs our sense of security." },
              { glyph: "🟠", img: "/images/learn/chakra-sacral.webp", name: "Sacral", meta: "Svadhisthana · lower belly", accent: "#d35400", blurb: "Pleasure, creativity and emotion — the flow of feeling and desire." },
              { glyph: "🟡", img: "/images/learn/chakra-solar-plexus.webp", name: "Solar Plexus", meta: "Manipura · upper belly", accent: "#c9a227", blurb: "Will, confidence and personal power. The seat of self-esteem." },
              { glyph: "🟢", img: "/images/learn/chakra-heart.webp", name: "Heart", meta: "Anahata · center of chest", accent: "#6a9a4a", blurb: "Love and compassion — the bridge between lower and upper centers." },
              { glyph: "🔵", img: "/images/learn/chakra-throat.webp", name: "Throat", meta: "Vishuddha · throat", accent: "#2e86c1", blurb: "Voice, truth and expression — speaking and being heard." },
              { glyph: "🟣", img: "/images/learn/chakra-third-eye.webp", name: "Third Eye", meta: "Ajna · brow", accent: "#6c5ce7", blurb: "Insight, intuition and imagination. Seeing clearly within." },
              { glyph: "⚪", img: "/images/learn/chakra-crown.webp", name: "Crown", meta: "Sahasrara · top of head", accent: "#9AA6C8", blurb: "Connection to the whole — meaning, awareness and the transpersonal." },
            ] },
            { kind: "text", text: "Traditional practices to work with the chakras fall into a few families: breath, sound, movement, and focused attention. None of them require believing in a literal spinning wheel to be worth doing." },
            { kind: "table", headers: ["Family", "Example practice", "What you actually do"], rows: [
              ["Breath", "Pranayama (e.g. nadi shodhana, alternate-nostril)", "Slow, regulated breathing that settles the nervous system"],
              ["Sound", "Bija mantras (LAM, VAM, OM…)", "Chant a seed syllable while attending to the matching center"],
              ["Movement", "Yoga asana, gentle spinal movement", "Postures linked to each center to release tension"],
              ["Attention", "Visualization & meditation", "Rest attention on a color/location with focused, relaxed awareness"],
            ] },
            { kind: "callout", tone: "evidence", title: "The real benefit", text: "Frame these honestly: slow breathwork, focused attention, gentle movement, and relaxation have genuine, measurable effects on stress and mood — independent of whether a literal 'wheel' is being unblocked. That's the substance behind the practice, and it's nothing to apologize for." },
            { kind: "callout", tone: "tip", title: "A simple sequence to try", text: "Sit comfortably. Take ten slow breaths, exhaling a little longer than you inhale. Then rest attention at the base of the spine and silently sound 'LAM' on each exhale for a minute. Notice how you feel. You're practicing focused attention and breath regulation — the genuinely useful core." },
            { kind: "callout", tone: "safety", title: "Go gently", text: "Intense or forceful breathwork (rapid 'breath of fire,' long breath-holds) can cause dizziness, tingling, or anxiety. Keep it gentle, stop if you feel lightheaded, and don't practice forceful pranayama if you're pregnant or have a heart or seizure condition without professional guidance. Intense kundalini-style practices can also stir up panic or feelings of unreality; if you live with psychosis, bipolar disorder, or trauma, work with an experienced teacher and your clinician rather than alone." },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "A 'bija mantra' is…", options: [
              { id: "a", text: "A seed sound, like LAM", correct: true, explanation: "Correct — seed syllables for each center." },
              { id: "b", text: "A special mat for doing yoga", correct: false, explanation: "No — it's a sound/mantra." },
              { id: "c", text: "A crystal placed on the body", correct: false, explanation: "Unrelated." },
              { id: "d", text: "A posture for deep breathing", correct: false, explanation: "No — it's a chanted seed syllable." },
            ] },
            { id: "q2", type: "mcq", prompt: "The measurable benefit of chakra practices comes mainly from…", options: [
              { id: "a", text: "Breathing, moving and paying attention", correct: true, explanation: "Yes — well-studied effects on stress and mood." },
              { id: "b", text: "Watching videos that explain each chakra", correct: false, explanation: "The benefit comes from doing the practice, not from passive viewing." },
              { id: "c", text: "Taking a medicine alongside it", correct: false, explanation: "These are contemplative practices, not drugs." },
            ] },
            { id: "q3", type: "true-false", prompt: "Pranayama means breath control.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — regulated breathing." },
              { id: "f", text: "False", correct: false, explanation: "It does mean breath control." },
            ] },
            { id: "q4", type: "mcq", prompt: "Why should forceful breathwork be approached cautiously?", options: [
              { id: "a", text: "It can make you dizzy, tingly or anxious", correct: true, explanation: "Correct — go gently and stop if lightheaded." },
              { id: "b", text: "It can block a chakra for the rest of your life", correct: false, explanation: "That's not the concern; the concern is real physical effects." },
              { id: "c", text: "It is against the law in some places", correct: false, explanation: "No — it's simply a physical-safety caution." },
            ] },
            { id: "q5", type: "recall", prompt: "What is the general term for yogic breath-control practices?", options: [], answer: "pranayama", accept: ["pranayama", "prāṇāyāma", "prana yama"], explanation: "Pranayama — regulated, intentional breathing." },
          ],
        },
      ],
    },
    {
      id: "m3",
      title: "Context",
      lessons: [
        {
          id: "l7-evidence",
          title: "The chakras as an inner map",
          objective: "Understand the chakra system as a contemplative map of the inner life.",
          estMinutes: 5,
          blocks: [
            { kind: "callout", tone: "tradition", title: "A map of the inner life", text: "The chakra system is a contemplative map of the subtle body — a centuries-old way of charting the inner life from root to crown. Each center names a layer of human experience: security, feeling, will, love, voice, insight, and transcendence. Held this way, it's a remarkably rich framework for bringing attention to where you are within yourself." },
            { kind: "text", text: "Since the late 1800s, Western writers have mapped the chakra centers onto the body's nerve plexuses and glands. That's a modern overlay, not something anatomy has found: no one has located a chakra in the body. What the mapping does reflect is that each center sits at a place you can actually feel (the belly, the chest, the throat), which is part of why working with them can feel so embodied. The system's real gift is as a focusing map: a guide for directing breath, attention, and emotion through the layers of the self." },
            { kind: "callout", tone: "tip", title: "Why the practices feel good", text: "The practices built around the chakras — slow breathing, meditation, gentle yoga — have a well-documented effect on calming the nervous system and improving mood and focus. So a chakra practice gives you both: a meaningful symbolic map and an embodied set of techniques that genuinely steady the body and mind." },
            { kind: "table", headers: ["Center", "Layer of experience it maps"], rows: [
              ["Root", "Safety, grounding, the body"],
              ["Heart", "Love, compassion, connection"],
              ["Throat", "Voice, expression, truth"],
              ["Crown", "Insight, meaning, transcendence"],
            ] },
            { kind: "callout", tone: "safety", title: "No medical claims", text: "Working with a chakra is a contemplative practice, not a treatment. Never use it in place of medical or mental-health care. Note too that intense kundalini/breathwork can occasionally cause anxiety or dizziness — go gently." },
            { kind: "match", prompt: "Where would you put your attention?", instructions: "Tap the center that fits each feeling", pairs: [
              { cue: "Root", img: "/images/learn/chakra-root.webp", match: "I can't relax until I know the bills are paid" },
              { cue: "Solar Plexus", img: "/images/learn/chakra-solar-plexus.webp", match: "I said yes again when I meant no" },
              { cue: "Heart", img: "/images/learn/chakra-heart.webp", match: "I miss my friend and we aren't speaking" },
              { cue: "Throat", img: "/images/learn/chakra-throat.webp", match: "I have been swallowing what I need to say" },
              { cue: "Crown", img: "/images/learn/chakra-crown.webp", match: "I want my days to mean something" },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The chakra system is best understood as…", options: [
              { id: "a", text: "A map for exploring your inner life", correct: true, explanation: "Correct — it charts layers of human experience from root to crown." },
              { id: "b", text: "A set of organs that doctors have confirmed", correct: false, explanation: "It's a symbolic map of experience, not a list of organs." },
              { id: "c", text: "A medical test for finding illness", correct: false, explanation: "It makes no medical claims." },
              { id: "d", text: "A modern plan for getting fit", correct: false, explanation: "It's an ancient contemplative framework." },
            ] },
            { id: "q2", type: "mcq", prompt: "Western books often map each chakra onto a nerve plexus or gland. That mapping is best described as…", options: [
              { id: "a", text: "A modern layer added over places you can feel", correct: true, explanation: "Right — no one has located a chakra in the body; the map works by directing attention to real, feelable places." },
              { id: "b", text: "Scientific proof that each chakra is really a gland", correct: false, explanation: "No — it's a Western overlay, not an identity." },
              { id: "c", text: "A detail that comes from the original Sanskrit texts", correct: false, explanation: "Gland and plexus links were added in the West." },
            ] },
            { id: "q3", type: "true-false", prompt: "Chakra work is a contemplative practice, not a replacement for medical care.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — never substitute it for medical or mental-health care." },
              { id: "f", text: "False", correct: false, explanation: "It's a reflective practice — keep medical care separate." },
            ] },
            { id: "q4", type: "mcq", prompt: "Alongside the symbolic map, chakra practices offer…", options: [
              { id: "a", text: "Breathing that calms your nervous system", correct: true, explanation: "Correct — well-documented effects on stress and focus." },
              { id: "b", text: "A cure for illnesses that medicine can't treat", correct: false, explanation: "Never a medical claim." },
              { id: "c", text: "A good substitute for seeing a therapist", correct: false, explanation: "Contemplative practice complements care; it doesn't replace it." },
            ] },
            { id: "q5", type: "true-false", prompt: "The chakra system charts layers of inner experience, from grounding at the root to insight at the crown.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — that ascent through the layers of the self is the heart of the map." },
              { id: "f", text: "False", correct: false, explanation: "Mapping experience from root to crown is exactly what the system does." },
            ] },
          ],
        },
        {
          id: "l8-respect",
          title: "Respect & cultural appropriation",
          objective: "Engage with the chakra system respectfully.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Chakras are a living sacred tradition rooted in Hindu and Buddhist tantra, historically passed from teacher to student through initiation. The popular Western form often strips away the deities, mantras, and context and sells it as generic 'self-care.'" },
            { kind: "callout", tone: "culture", title: "How to engage respectfully", text: "Credit the Indian/tantric origins explicitly, keep the classical tradition distinct from the Theosophical/Western synthesis, use the Sanskrit terms accurately, and avoid treating sacred symbols as mere aesthetic props." },
            { kind: "list", items: [
              "**Name the source.** Say 'this comes from Indian tantric tradition,' not 'ancient wisdom' in the abstract.",
              "**Separate the layers.** Be clear when you're using the modern rainbow/psychology version versus the classical system.",
              "**Use terms with care.** Sanskrit names (Muladhara, Anahata…) carry meaning; learn them rather than flattening everything to colors.",
              "**Avoid sacred-as-decoration.** Deity images and yantras are objects of devotion for living communities, not just pretty patterns.",
            ] },
            { kind: "callout", tone: "tip", title: "Appreciation vs. appropriation", text: "The line isn't 'only insiders may engage.' It's about *how*: appreciation credits sources, learns context, and stays humble; appropriation extracts the marketable parts, erases the origin, and profits while the source community is ignored." },
            { kind: "callout", tone: "evidence", title: "Honesty is part of respect", text: "Being clear that chakras aren't verified physical structures isn't disrespectful — it's accurate. You can hold deep respect for a contemplative tradition *and* be honest about what science can and can't show. The two go together." },
            { kind: "sort", prompt: "Credit it or cash in on it?", instructions: "Tap where each one belongs", groups: [
              { name: "Respectful", items: ["Saying it comes from India", "Learning the Sanskrit names", "Telling people the rainbow is new"] },
              { name: "Not so much", items: ["Selling it as a cure", "A deity on a doormat"] },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The chakra system is rooted in…", options: [
              { id: "a", text: "Hindu and Buddhist tantra", correct: true, explanation: "Correct — credit these origins." },
              { id: "b", text: "Greek philosophy", correct: false, explanation: "No — it's from Indian traditions." },
              { id: "c", text: "Norse mythology", correct: false, explanation: "Unrelated." },
              { id: "d", text: "Modern American self-help", correct: false, explanation: "That's only the latest layer." },
            ] },
            { id: "q2", type: "mcq", prompt: "Respectful engagement includes…", options: [
              { id: "a", text: "Naming where it comes from", correct: true, explanation: "Yes — accuracy and credit." },
              { id: "b", text: "Wearing sacred symbols as a costume", correct: false, explanation: "That's the appropriation to avoid." },
              { id: "c", text: "Telling people that it cures disease", correct: false, explanation: "Never make medical claims." },
            ] },
            { id: "q3", type: "true-false", prompt: "The chakra system is a living sacred tradition, not just a wellness trend.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — engage with respect." },
              { id: "f", text: "False", correct: false, explanation: "It is a living sacred tradition." },
            ] },
            { id: "q4", type: "mcq", prompt: "The clearest difference between appreciation and appropriation is…", options: [
              { id: "a", text: "Whether you credit the source and stay humble", correct: true, explanation: "Correct — it's about *how* you engage." },
              { id: "b", text: "Whether you were born in the right country", correct: false, explanation: "It's about conduct, not birthplace." },
              { id: "c", text: "Whether you use the modern color charts", correct: false, explanation: "Color charts aren't the deciding factor." },
            ] },
            { id: "q5", type: "true-false", prompt: "Being honest that chakras aren't verified physical structures is incompatible with respecting the tradition.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — honesty and respect go together." },
              { id: "f", text: "False", correct: true, explanation: "Correct — you can respect the tradition and be accurate about the science." },
            ] },
          ],
        },
      ],
    },
  ],

  finalTest: [
    { id: "f1", lessonId: "l1-subtle-body", type: "mcq", prompt: "Where does the chakra system come from?", options: [
      { id: "a", text: "Yoga and tantra in India", correct: true, explanation: "The word chakra is Sanskrit for wheel, and the first maps are in Indian texts." },
      { id: "b", text: "Temples in ancient Egypt", correct: false, explanation: "Egypt had its own ideas about the soul, but chakras weren't among them." },
      { id: "c", text: "Philosophers in ancient Greece", correct: false, explanation: "The Greeks wrote about breath as a life force, which is similar, but the chakras are Indian." },
      { id: "d", text: "New Age shops in California", correct: false, explanation: "They helped make it popular in the 1970s. The tradition is many centuries older." },
    ] },
    { id: "f2", lessonId: "l1-subtle-body", type: "mcq", prompt: "In this system, what are nadis?", options: [
      { id: "a", text: "Channels that carry life energy", correct: true, explanation: "Prana, the breath of life, is said to flow through them." },
      { id: "b", text: "Petals drawn around each center", correct: false, explanation: "Each center does have petals, but nadis are the paths between the centers." },
      { id: "c", text: "Sounds chanted for each center", correct: false, explanation: "Those are bija mantras, or seed sounds." },
      { id: "d", text: "Teachers who pass on the practice", correct: false, explanation: "A teacher is a guru. Nadis are part of the map." },
    ] },
    { id: "f3", lessonId: "l2-six-centers", type: "mcq", prompt: "The most influential old text on chakras, from 1577, describes how many centers?", options: [
      { id: "a", text: "Six", correct: true, explanation: "Six is in the title. The crown sits above them as something beyond the count." },
      { id: "b", text: "Seven", correct: false, explanation: "Seven is the modern habit of counting the crown as one more center." },
      { id: "c", text: "Twelve", correct: false, explanation: "Twelve is the number of petals on the Heart center." },
      { id: "d", text: "Three", correct: false, explanation: "Three is the number of main channels, which are ida, pingala and sushumna." },
    ] },
    { id: "f4", lessonId: "l3-western-rainbow", type: "mcq", prompt: "Who gave the chakras their rainbow colors?", options: [
      { id: "a", text: "Western writers, from the 1920s to the 1950s", correct: true, explanation: "The red to violet order settled in over those decades." },
      { id: "b", text: "Yoga masters, more than a thousand years ago", correct: false, explanation: "The old texts do name colors, but they aren't in rainbow order." },
      { id: "c", text: "The scribe who wrote the 1577 Sanskrit text", correct: false, explanation: "That text gives each center its own color, and together they don't make a rainbow." },
      { id: "d", text: "Scientists who photographed the body's energy", correct: false, explanation: "Nobody has photographed a chakra. The colors are a teaching tool." },
    ] },
    { id: "f5", lessonId: "l4-lower-chakras", type: "mcq", prompt: "This is the Root chakra. What is it about?", cards: [{ img: "/images/learn/chakra-root.webp", alt: "A red lotus with four petals and a square in the middle" }], options: [
      { id: "a", text: "Safety and feeling grounded", correct: true, explanation: "It sits at the base of the spine and covers your basic needs." },
      { id: "b", text: "Speaking up and being heard", correct: false, explanation: "That is the Throat." },
      { id: "c", text: "Trusting your own intuition", correct: false, explanation: "That is the Third Eye." },
      { id: "d", text: "Giving and receiving love", correct: false, explanation: "That is the Heart." },
    ] },
    { id: "f6", lessonId: "l4-lower-chakras", type: "mcq", prompt: "This is the Sacral chakra. What is it about?", cards: [{ img: "/images/learn/chakra-sacral.webp", alt: "An orange lotus with six petals and a crescent moon in the middle" }], options: [
      { id: "a", text: "Creativity and emotion", correct: true, explanation: "It sits in the lower belly and covers pleasure, feeling and making things." },
      { id: "b", text: "Willpower and confidence", correct: false, explanation: "That is the next one up, the Solar Plexus." },
      { id: "c", text: "Connection to something bigger", correct: false, explanation: "That is the Crown." },
      { id: "d", text: "Safety and basic needs", correct: false, explanation: "That is the one below it, the Root." },
    ] },
    { id: "f7", lessonId: "l4-lower-chakras", type: "mcq", prompt: "This is the Solar Plexus chakra. What is it about?", cards: [{ img: "/images/learn/chakra-solar-plexus.webp", alt: "A yellow lotus with ten petals and a downward triangle in the middle" }], options: [
      { id: "a", text: "Confidence and personal power", correct: true, explanation: "Think of the fire in your belly. It covers will and self-respect." },
      { id: "b", text: "Compassion for other people", correct: false, explanation: "That is the Heart, one step up." },
      { id: "c", text: "Honest words and a clear voice", correct: false, explanation: "That is the Throat." },
      { id: "d", text: "Insight and seeing the big picture", correct: false, explanation: "That is the Third Eye." },
    ] },
    { id: "f8", lessonId: "l5-upper-chakras", type: "mcq", prompt: "This is the Heart chakra. Where does it sit in the set?", cards: [{ img: "/images/learn/chakra-heart.webp", alt: "A green lotus with twelve petals and a six-pointed star in the middle" }], options: [
      { id: "a", text: "In the middle, joining lower and upper", correct: true, explanation: "Three centers sit below it and three above, so it is often called the bridge." },
      { id: "b", text: "At the bottom, closest to the ground", correct: false, explanation: "That is the Root." },
      { id: "c", text: "At the top, just above the head", correct: false, explanation: "That is the Crown." },
      { id: "d", text: "Off to one side, near the left arm", correct: false, explanation: "All of the centers sit along the spine. This one is at the center of the chest." },
    ] },
    { id: "f9", lessonId: "l5-upper-chakras", type: "mcq", prompt: "You keep swallowing something you need to say. Which chakra would a teacher point to?", options: [
      { id: "a", text: "Throat", correct: true, explanation: "Vishuddha is the center for your voice and for telling the truth." },
      { id: "b", text: "Root", correct: false, explanation: "The Root is about feeling safe. That might be the reason, but the voice belongs to the Throat." },
      { id: "c", text: "Sacral", correct: false, explanation: "The Sacral is about feelings and creativity." },
      { id: "d", text: "Crown", correct: false, explanation: "The Crown is about meaning and connection." },
    ] },
    { id: "f10", lessonId: "l5-upper-chakras", type: "mcq", prompt: "Where is the Crown chakra?", cards: [{ img: "/images/learn/chakra-crown.webp", alt: "A violet lotus with a great many petals" }], options: [
      { id: "a", text: "At the top of the head", correct: true, explanation: "Its name, Sahasrara, means a thousand, for its thousand petals." },
      { id: "b", text: "Between the eyebrows", correct: false, explanation: "That is the Third Eye." },
      { id: "c", text: "At the base of the skull", correct: false, explanation: "None of the seven sits there." },
      { id: "d", text: "At the center of the chest", correct: false, explanation: "That is the Heart." },
    ] },
    { id: "f11", lessonId: "l10-correspondences", type: "mcq", prompt: "What is a bija mantra?", options: [
      { id: "a", text: "A seed sound you chant or think", correct: true, explanation: "Each center has one, like LAM for the Root." },
      { id: "b", text: "A stone you place on the body", correct: false, explanation: "Stones on chakras are a modern addition. A mantra is a sound." },
      { id: "c", text: "A pose that opens one center", correct: false, explanation: "A pose is called an asana." },
      { id: "d", text: "A color you picture in your mind", correct: false, explanation: "Picturing a color is a real practice, but the word mantra always means sound." },
    ] },
    { id: "f12", lessonId: "l7-evidence", type: "mcq", prompt: "What is the most honest way to describe the chakras?", options: [
      { id: "a", text: "A map for exploring your inner life", correct: true, explanation: "It is a guide for attention, made by people who studied how experience feels." },
      { id: "b", text: "A set of organs that doctors can see", correct: false, explanation: "No scan or surgery has ever found one." },
      { id: "c", text: "A test that shows what illness you have", correct: false, explanation: "A chakra can't diagnose anything. A doctor can." },
      { id: "d", text: "A fitness plan invented in the 1990s", correct: false, explanation: "The map is centuries old and started as spiritual practice." },
    ] },
    { id: "f13", lessonId: "l6-balancing", type: "mcq", prompt: "Why can a chakra practice leave you feeling better?", options: [
      { id: "a", text: "Slow breathing and focus calm the body", correct: true, explanation: "That part is well studied, and it works whatever you believe about energy." },
      { id: "b", text: "Each wheel gets pushed back into place", correct: false, explanation: "Nobody has found a physical wheel to push. The breathing does the work." },
      { id: "c", text: "The colors send healing light into the skin", correct: false, explanation: "Picturing a color helps you focus. It doesn't send out light." },
      { id: "d", text: "Chanting removes toxins from the blood", correct: false, explanation: "Your liver and kidneys do that job. Chanting slows your breath." },
    ] },
    { id: "f14", lessonId: "l2-six-centers", type: "true-false", prompt: "Every old Indian text agreed that there are exactly seven chakras.", options: [
      { id: "t", text: "True", correct: false, explanation: "The texts range from four centers to more than twenty." },
      { id: "f", text: "False", correct: true, explanation: "The count changed with the teacher and the practice. Seven became standard much later." },
    ] },
    { id: "f15", lessonId: "l7-evidence", type: "true-false", prompt: "Balancing your chakras can take the place of medical care.", options: [
      { id: "t", text: "True", correct: false, explanation: "It is a practice for attention and calm. It can't treat an illness." },
      { id: "f", text: "False", correct: true, explanation: "Enjoy it alongside care from a doctor or therapist, never in place of it." },
    ] },
    { id: "f16", lessonId: "l8-respect", type: "true-false", prompt: "Chakras belong to a living sacred tradition.", options: [
      { id: "t", text: "True", correct: true, explanation: "Hindu and Buddhist communities still practice it, so it helps to name where it comes from." },
      { id: "f", text: "False", correct: false, explanation: "It is easy to miss in a gift shop, but this is still a sacred practice for many people." },
    ] },
    { id: "f17", lessonId: "l1-subtle-body", type: "mcq", prompt: "What is the name of the central channel along the spine?", options: [
      { id: "a", text: "Sushumna", correct: true, explanation: "Kundalini energy is said to rise through it when the two side channels are balanced." },
      { id: "b", text: "Ida", correct: false, explanation: "Ida is the cooling channel on the left, linked with the Moon." },
      { id: "c", text: "Pingala", correct: false, explanation: "Pingala is the warming channel on the right, linked with the Sun." },
      { id: "d", text: "Anahata", correct: false, explanation: "Anahata is the Sanskrit name of the Heart chakra." },
    ] },
    { id: "f18", lessonId: "l3-western-rainbow", type: "mcq", prompt: "Who first brought the key chakra text to English readers, in 1919?", options: [
      { id: "a", text: "Sir John Woodroffe", correct: true, explanation: "He published The Serpent Power under the pen name Arthur Avalon." },
      { id: "b", text: "Charles Leadbeater", correct: false, explanation: "His book The Chakras came later, in 1927." },
      { id: "c", text: "Anodea Judith", correct: false, explanation: "Her book Wheels of Life came out in 1987." },
      { id: "d", text: "Carl Jung", correct: false, explanation: "He gave lectures on the subject in 1932, using the English translation." },
    ] },
    { id: "f19", lessonId: "l3-western-rainbow", type: "mcq", prompt: "What did the psychologist Carl Jung add?", options: [
      { id: "a", text: "He read the chakras as stages of growing up inside", correct: true, explanation: "That is why people now talk about them as personal growth." },
      { id: "b", text: "He translated the first Sanskrit chakra text into English", correct: false, explanation: "That was Sir John Woodroffe." },
      { id: "c", text: "He matched each chakra to one color of the rainbow", correct: false, explanation: "Color therapists did that, over several decades." },
      { id: "d", text: "He proved that each chakra is a gland in the body", correct: false, explanation: "Nobody has proved that. Linking them to glands was another writer's idea, in 1928." },
    ] },
    { id: "f20", lessonId: "l10-correspondences", type: "mcq", prompt: "Which element goes with the Root chakra?", options: [
      { id: "a", text: "Earth", correct: true, explanation: "It is the lowest and most solid center, so it gets the most solid element." },
      { id: "b", text: "Water", correct: false, explanation: "Water belongs to the Sacral, one step up." },
      { id: "c", text: "Fire", correct: false, explanation: "Fire belongs to the Solar Plexus." },
      { id: "d", text: "Air", correct: false, explanation: "Air belongs to the Heart." },
    ] },
    { id: "f21", lessonId: "l10-correspondences", type: "mcq", prompt: "Which element goes with the Heart chakra?", options: [
      { id: "a", text: "Air", correct: true, explanation: "The elements get lighter as you climb, and the Heart sits above fire." },
      { id: "b", text: "Earth", correct: false, explanation: "Earth belongs to the Root." },
      { id: "c", text: "Fire", correct: false, explanation: "Fire belongs to the Solar Plexus, just below it." },
      { id: "d", text: "Water", correct: false, explanation: "Water belongs to the Sacral." },
    ] },
    { id: "f22", lessonId: "l5-upper-chakras", type: "mcq", prompt: "What is the Sanskrit name of the Heart chakra?", options: [
      { id: "a", text: "Anahata", correct: true, explanation: "It means unstruck, like a sound that nothing had to hit." },
      { id: "b", text: "Muladhara", correct: false, explanation: "That is the Root." },
      { id: "c", text: "Vishuddha", correct: false, explanation: "That is the Throat, and it means especially pure." },
      { id: "d", text: "Sahasrara", correct: false, explanation: "That is the Crown, with its thousand petals." },
    ] },
    { id: "f23", lessonId: "l9-tantra-to-modern", type: "mcq", prompt: "Which 1987 book made the modern version popular?", options: [
      { id: "a", text: "Wheels of Life", correct: true, explanation: "Anodea Judith blended the chakras with psychology, and many teachers still use it." },
      { id: "b", text: "The Serpent Power", correct: false, explanation: "That is Woodroffe's translation, from 1919." },
      { id: "c", text: "The Chakras", correct: false, explanation: "That is Charles Leadbeater's book, from 1927." },
      { id: "d", text: "The Six Centers", correct: false, explanation: "That is what the title of the old Sanskrit text means, and it dates from 1577." },
    ] },
    { id: "f24", lessonId: "l10-correspondences", type: "mcq", prompt: "Which seed sound goes with the Root chakra?", options: [
      { id: "a", text: "LAM", correct: true, explanation: "Teachers have you sound it with your attention at the base of the spine." },
      { id: "b", text: "YAM", correct: false, explanation: "YAM is for the Heart." },
      { id: "c", text: "HAM", correct: false, explanation: "HAM is for the Throat." },
      { id: "d", text: "VAM", correct: false, explanation: "VAM is for the Sacral." },
    ] },
    { id: "f25", lessonId: "l3-western-rainbow", type: "true-false", prompt: "The rainbow order, red at the bottom and violet at the top, comes from the original Sanskrit texts.", options: [
      { id: "t", text: "True", correct: false, explanation: "The old texts give each center a color, but not in rainbow order." },
      { id: "f", text: "False", correct: true, explanation: "It is a Western idea from the 20th century. It is handy for remembering the order." },
    ] },
    { id: "f26", lessonId: "l6-balancing", type: "true-false", prompt: "Slow breathing and meditation really can lower stress.", options: [
      { id: "t", text: "True", correct: true, explanation: "This has been studied a lot. A longer breath out helps the body settle." },
      { id: "f", text: "False", correct: false, explanation: "The effect on stress is one of the better supported parts of the whole practice." },
    ] },
    { id: "f27", lessonId: "l9-tantra-to-modern", type: "mcq", prompt: "Where did the chakra systems first take shape in writing?", options: [
      { id: "a", text: "Medieval tantra and yoga manuals", correct: true, explanation: "They date from about the 8th to the 16th century, and teachers shared them with students." },
      { id: "b", text: "Medical textbooks from Victorian England", correct: false, explanation: "Western writers linked chakras to nerves in the 1880s, long after the first texts." },
      { id: "c", text: "Poems and sagas from the Viking age", correct: false, explanation: "The Norse had runes. Chakras come from India." },
      { id: "d", text: "Letters between Greek philosophers", correct: false, explanation: "Greek thinkers wrote about the soul, but they didn't map these centers." },
    ] },
    { id: "f28", lessonId: "l6-balancing", type: "mcq", prompt: "Why go easy on fast or forceful breathing exercises?", options: [
      { id: "a", text: "They can make you dizzy or anxious", correct: true, explanation: "Stop if you feel lightheaded. Ask a doctor first if you are pregnant or have a heart or seizure condition." },
      { id: "b", text: "They can damage a chakra for good", correct: false, explanation: "There is no physical chakra to damage. The risk is to how your body feels." },
      { id: "c", text: "They only work if a teacher is watching", correct: false, explanation: "A good teacher helps with strong practices, but gentle breathing is fine alone." },
      { id: "d", text: "They use up energy you need for sleep", correct: false, explanation: "Breathing exercises don't drain a supply of energy." },
    ] },
  ],
};
