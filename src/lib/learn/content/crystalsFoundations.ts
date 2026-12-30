import type { Course } from "../types";

/**
 * FLAGSHIP COURSE #2 — Crystals, taught evidence-forward.
 * Real geology + history + tradition, with the science clearly separated and a
 * prominent safety module on toxic minerals. Facts verified against the research
 * blueprint (docs/learning-library-research.md).
 */
export const crystalsFoundations: Course = {
  id: "crystals-foundations",
  domain: "crystals",
  title: "Crystals: Tradition & Truth",
  subtitle: "The geology, the lore, and the safety",
  level: "foundations",
  icon: "💎",
  summary:
    "Learn what crystals actually are (real geology), the traditions and history around them, what the evidence does and doesn't support, and how to handle them safely.",
  estMinutes: 60,
  status: "published",
  passThreshold: 0.8,
  finalTestSize: 10,
  safetyNote:
    "Some minerals are genuinely toxic — never make 'gem water' or elixirs from cinnabar, galena, malachite, and others. This course covers exactly which, and why.",

  outline: [
    { module: "What a Crystal Actually Is", lessons: ["Mineral, rock, or crystal?", "The seven crystal systems", "The Mohs hardness scale", "How crystals form"] },
    { module: "History & a Field Guide", lessons: ["Ancient ornament vs modern healing", "Birthstones, decoded", "The quartz family", "Beyond quartz", "Why crystals glow: color & fluorescence"] },
    { module: "Practice, Safety & Evidence", lessons: ["Cleansing & charging", "Buying wisely", "Real, synthetic, or fake?", "Toxic crystals & elixir safety", "What the evidence says"] },
  ],

  modules: [
    {
      id: "m1",
      title: "What a Crystal Actually Is",
      lessons: [
        {
          id: "l1-mineral-rock-crystal",
          title: "Mineral, rock, or crystal?",
          objective: "Distinguish a mineral, a rock, and a crystal.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Before any lore, it helps to know what these objects actually are. The three words get used loosely, but they mean different things — and once the distinction clicks, a lot of confusing 'crystal shop' language suddenly makes sense." },
            { kind: "list", items: [
              "A **mineral** is a naturally occurring, inorganic solid with a definite chemical composition and an ordered internal atomic structure (a 'crystal lattice').",
              "A **crystal** is a solid whose atoms are arranged in that repeating, ordered lattice — which is what gives many of them their flat faces and geometric shapes.",
              "A **rock** is an aggregate — a mixture of one or more minerals stuck together (granite, for example, is mostly quartz, feldspar, and mica).",
            ] },
            { kind: "text", text: "Geologists use five tests to decide whether something even counts as a mineral. A diamond passes all five; a sugar crystal, a pearl, and a piece of glass each fail at least one. The strict checklist is what keeps the term meaningful." },
            { kind: "keyfacts", items: [
              "Naturally occurring — not made in a factory (lab-grown gems are 'synthetic').",
              "Inorganic — not produced by a living process (so pearl and amber are technically not minerals).",
              "Solid — not a liquid or gas at normal conditions.",
              "Definite chemical composition — expressible as a formula (quartz = SiO₂).",
              "Ordered internal structure — atoms in a repeating lattice.",
            ] },
            { kind: "callout", tone: "history", title: "Why 'healing crystal' is mostly quartz", text: "Most popular 'healing crystals' — clear quartz, amethyst, citrine, rose quartz — are varieties of one mineral, quartz. It's common, hard (Mohs 7), and durable, so it survives being tumbled and sold. The market is shaped as much by what survives handling as by any tradition." },
            { kind: "callout", tone: "tip", title: "A quick gut-check", text: "If a stone is a smooth swirl of several colors with no flat faces (like lapis lazuli or many 'jaspers'), it's usually a rock — a blend of minerals — rather than a single crystal. Sharp, repeating faces are the signature of a single mineral that had room to grow." },
            { kind: "table", headers: ["Object", "Mineral?", "Why"], rows: [
              ["Quartz point", "Yes", "Natural, inorganic, SiO₂, ordered lattice"],
              ["Granite", "No — it's a rock", "A mixture of several minerals"],
              ["Pearl", "No", "Made by a living oyster (organic)"],
              ["Amber", "No", "Fossilized tree resin (organic)"],
              ["Obsidian", "No", "Volcanic glass — no ordered lattice"],
            ] },
            { kind: "sort", prompt: "What are you holding?", instructions: "Tap where each one belongs", groups: [
              { name: "Mineral", items: ["Quartz", "Diamond", "Pyrite"] },
              { name: "Rock", items: ["Granite", "Lapis lazuli"] },
              { name: "Neither", items: ["Pearl", "Amber"] },
            ] },
            { kind: "keyfacts", items: [
              "Mineral = natural, inorganic, defined chemistry, ordered lattice.",
              "Crystal = a solid with that ordered, repeating atomic structure.",
              "Rock = a mixture of minerals.",
              "Organic gems (pearl, amber, jet, coral) are prized but not minerals.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "What makes a solid a 'crystal' in the geological sense?", options: [
              { id: "a", text: "Its atoms sit in an orderly, repeating pattern", correct: true, explanation: "Exactly — the ordered internal structure is the defining feature." },
              { id: "b", text: "It has a shiny surface and a strong, bright color", correct: false, explanation: "Appearance doesn't define a crystal; internal structure does." },
              { id: "c", text: "It was slowly built up by a living creature", correct: false, explanation: "Minerals are inorganic by definition." },
            ] },
            { id: "q2", type: "mcq", prompt: "A rock is best described as…", options: [
              { id: "a", text: "A mix of one or more minerals", correct: true, explanation: "Right — e.g., granite is a mix of quartz, feldspar, and mica." },
              { id: "b", text: "One single, pure element", correct: false, explanation: "That would be a native element, not a rock." },
              { id: "c", text: "Any crystal that is large enough", correct: false, explanation: "Size doesn't make something a rock; being a mineral mixture does." },
            ] },
            { id: "q3", type: "true-false", prompt: "Clear quartz, amethyst, and citrine are all varieties of the same mineral.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — they're all quartz (silicon dioxide)." },
              { id: "f", text: "False", correct: false, explanation: "They are in fact all quartz; the color differences come from impurities." },
            ] },
            { id: "q4", type: "mcq", prompt: "Why is a pearl NOT classified as a mineral?", options: [
              { id: "a", text: "A living creature makes it", correct: true, explanation: "Right — minerals must be inorganic; pearls are made by oysters." },
              { id: "b", text: "It is far too small to count", correct: false, explanation: "Size is irrelevant to the definition." },
              { id: "c", text: "It dissolves when it gets wet", correct: false, explanation: "The disqualifier is its organic origin, not solubility." },
            ] },
            { id: "q5", type: "recall", prompt: "Type the one-word term for a solid mixture of one or more minerals (e.g., granite).", options: [], answer: "rock", accept: ["a rock"], explanation: "A rock is an aggregate of minerals — granite mixes quartz, feldspar, and mica." },
          ],
        },
        {
          id: "l2-crystal-systems",
          title: "The seven crystal systems",
          objective: "Recall that crystals are classified into seven systems by lattice symmetry.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Crystals are grouped by the symmetry of their internal lattice into seven 'crystal systems.' You don't need to memorize all the geometry — just know the classification exists and is based on structure, not color or value." },
            { kind: "text", text: "Each system is defined by the imaginary 'unit cell' — the smallest repeating box of atoms — and the lengths and angles of its three axes. Cubic crystals have three equal axes meeting at right angles, which is why pyrite can grow as perfect little cubes. Other systems stretch or skew that box, producing needles, prisms, plates, or tablets." },
            { kind: "table", headers: ["System", "Axes (informal)", "Example mineral"], rows: [
              ["Cubic (isometric)", "3 equal, all 90°", "Pyrite, halite, diamond, garnet"],
              ["Tetragonal", "2 equal + 1 different, all 90°", "Zircon"],
              ["Orthorhombic", "3 different, all 90°", "Topaz, olivine"],
              ["Hexagonal", "6-fold symmetry axis", "Beryl (emerald, aquamarine)"],
              ["Trigonal", "3-fold symmetry axis", "Quartz, calcite, corundum"],
              ["Monoclinic", "One oblique angle", "Gypsum (selenite), malachite"],
              ["Triclinic", "All angles oblique", "Turquoise, plagioclase feldspar (labradorite), kyanite"],
            ] },
            { kind: "callout", tone: "tradition", title: "Where 'sacred geometry' meets real geometry", text: "Crystal shapes really are geometric — but for an ordinary physical reason (how atoms pack), not a mystical one. The honest version is genuinely beautiful: the outward shape is a direct echo of the atomic order inside. A quartz point's six-sided prism isn't a coincidence; it's the trigonal lattice showing through at human scale." },
            { kind: "callout", tone: "history", title: "Steno's law (1669)", text: "Nicolas Steno noticed that the angles between matching faces of a quartz crystal are constant from one specimen to the next, no matter the crystal's size or where it formed. This 'law of constancy of interfacial angles' was an early clue that an invisible internal order governs the outer shape — long before atoms could be seen." },
            { kind: "callout", tone: "evidence", title: "Habit vs. system", text: "A mineral's 'habit' is the shape an individual crystal actually grew into (blocky, fibrous, bladed), which depends on growth conditions. Its 'system' is the underlying symmetry class, which never changes. Two pyrite specimens can show different habits (cubes vs. pyritohedrons) while both belong to the cubic system." },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Crystals are classified into seven systems based on…", options: [
              { id: "a", text: "The symmetry of the pattern inside", correct: true, explanation: "Yes — the systems are defined by lattice symmetry." },
              { id: "b", text: "The color you see from the outside", correct: false, explanation: "Color comes from impurities, not the system." },
              { id: "c", text: "The price they sell for in a shop", correct: false, explanation: "Value is a market factor, not a classification basis." },
            ] },
            { id: "q2", type: "mcq", prompt: "Which crystal system does quartz belong to?", options: [
              { id: "a", text: "Trigonal", correct: true, explanation: "Correct — quartz is trigonal." },
              { id: "b", text: "Cubic", correct: false, explanation: "Pyrite and halite are cubic; quartz is trigonal." },
              { id: "c", text: "Hexagonal", correct: false, explanation: "Beryl is hexagonal; quartz is trigonal (closely related but distinct)." },
            ] },
            { id: "q3", type: "true-false", prompt: "A crystal's geometric shape reflects the ordered arrangement of its atoms.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — the outer form echoes the internal lattice." },
              { id: "f", text: "False", correct: false, explanation: "It is true — outer shape mirrors atomic order." },
            ] },
            { id: "q4", type: "mcq", prompt: "Pyrite often grows as near-perfect cubes. Which system does that point to?", options: [
              { id: "a", text: "Cubic", correct: true, explanation: "Right — three equal axes at right angles allow cubic forms." },
              { id: "b", text: "Triclinic", correct: false, explanation: "Triclinic axes are all oblique — no perfect cubes." },
              { id: "c", text: "Hexagonal", correct: false, explanation: "Hexagonal has a six-fold axis, not cubic symmetry." },
            ] },
            { id: "q5", type: "mcq", prompt: "What did Steno's 'law of constancy of interfacial angles' establish?", options: [
              { id: "a", text: "Matching faces always meet at the same angle", correct: true, explanation: "Correct — an early clue that internal order governs outer shape." },
              { id: "b", text: "All crystals of one mineral grow to the same size", correct: false, explanation: "It's about angles, not size." },
              { id: "c", text: "Crystals get harder as they get older", correct: false, explanation: "Hardness isn't what Steno measured." },
            ] },
          ],
        },
        {
          id: "l3-mohs-hardness",
          title: "The Mohs hardness scale",
          objective: "Use the Mohs scale to reason about how to care for a stone.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "The Mohs scale (introduced by Friedrich Mohs in 1812) ranks mineral hardness from 1 (talc, softest) to 10 (diamond, hardest), based on which mineral can scratch which. Hardness here means resistance to scratching specifically — not whether a stone can shatter." },
            { kind: "callout", tone: "tip", title: "It's relative, not linear", text: "The scale is ordinal: diamond (10) is far more than ten times harder than talc (1). The jump from corundum (9) to diamond (10) is the biggest of all. The scale tells you the order of hardness, not exact ratios." },
            { kind: "table", headers: ["Mineral", "Mohs", "Everyday reference"], rows: [
              ["Talc", "1", "Crumbles under a fingernail"],
              ["Gypsum (selenite)", "2", "A fingernail (~2.5) scratches it"],
              ["Calcite", "3", "A copper coin (~3.5) scratches it"],
              ["Fluorite", "4", "A steel knife scratches it"],
              ["Apatite", "5", "About knife-blade hardness"],
              ["Orthoclase feldspar", "6", "A steel file scratches it"],
              ["Quartz (amethyst, etc.)", "7", "Scratches window glass"],
              ["Topaz", "8", "Scratches quartz"],
              ["Corundum (ruby, sapphire)", "9", "Second only to diamond"],
              ["Diamond", "10", "Scratches everything else"],
            ] },
            { kind: "callout", tone: "tip", title: "The 'glass and steel' field test", text: "Two handy reference points: a steel knife or nail is about 5.5, and ordinary glass is about 5.5–6. If a stone scratches glass, it's roughly 6 or harder — a quick way to flag a soft fake sold as a hard gem." },
            { kind: "callout", tone: "safety", title: "Hardness ≠ toughness", text: "Diamond is the hardest natural material but can still chip or cleave along its planes if struck the wrong way. 'Toughness' (resistance to breaking) is a different property from 'hardness' (resistance to scratching). Jade is only ~6–7 but is extraordinarily tough." },
            { kind: "text", text: "Why it matters in practice: a soft stone like selenite (2) scratches easily and even dissolves in water, while quartz (7) is tough enough to tumble and handle daily. The classic rule of thumb is that anything below ~5–6 is vulnerable to everyday dust (which contains quartz), so soft display pieces get cloudy over time. Hardness is your first guide to safe care." },
            { kind: "sort", prompt: "Which ones scratch glass?", instructions: "Glass is about 5.5. Tap where each stone belongs", groups: [
              { name: "Softer than glass", items: ["Talc", "Selenite", "Calcite", "Fluorite"] },
              { name: "Harder than glass", items: ["Amethyst", "Topaz", "Sapphire", "Diamond"] },
            ] },
            { kind: "keyfacts", items: [
              "1 = talc (softest); 10 = diamond (hardest).",
              "Quartz = 7; the dust in your home is largely quartz, so softer stones abrade.",
              "Hardness resists scratching; toughness resists breaking — they're different.",
              "Fingernail ≈ 2.5, copper coin ≈ 3.5, steel knife ≈ 5.5, glass ≈ 5.5–6.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "On the Mohs scale, which is the SOFTEST?", options: [
              { id: "a", text: "Talc (1)", correct: true, explanation: "Right — talc defines 1, the soft end." },
              { id: "b", text: "Quartz (7)", correct: false, explanation: "Quartz is fairly hard at 7." },
              { id: "c", text: "Diamond (10)", correct: false, explanation: "Diamond is the hardest at 10." },
            ] },
            { id: "q2", type: "true-false", prompt: "The Mohs scale is linear, so a 10 is exactly ten times harder than a 1.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — it's ordinal/relative, not linear." },
              { id: "f", text: "False", correct: true, explanation: "Correct — it ranks order of hardness, not exact ratios." },
            ] },
            { id: "q3", type: "mcq", prompt: "Why is selenite (Mohs 2) risky to soak in water?", options: [
              { id: "a", text: "It is soft, and water slowly dissolves it", correct: true, explanation: "Correct — selenite is gypsum and dissolves." },
              { id: "b", text: "It turns radioactive once it has been wet", correct: false, explanation: "Hardness has nothing to do with radioactivity." },
              { id: "c", text: "It is so hard that water can't clean it", correct: false, explanation: "The opposite — it's very soft." },
            ] },
            { id: "q4", type: "mcq", prompt: "A stone scratches a glass plate but is itself scratched by a topaz (8). Its hardness is roughly…", options: [
              { id: "a", text: "Between 6 and 8", correct: true, explanation: "Right — harder than glass (~6) but softer than topaz (8)." },
              { id: "b", text: "Below 2, like talc", correct: false, explanation: "Anything below 2 couldn't scratch glass." },
              { id: "c", text: "Exactly 10, like diamond", correct: false, explanation: "A 10 would scratch topaz, not be scratched by it." },
            ] },
            { id: "q5", type: "true-false", prompt: "'Hardness' and 'toughness' mean the same thing for a gemstone.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — hardness resists scratching; toughness resists breaking. Diamond is hard but can still chip." },
              { id: "f", text: "False", correct: true, explanation: "Correct — they're distinct properties." },
            ] },
            { id: "q6", type: "recall", prompt: "Name the mineral that defines Mohs hardness 10 (the hardest).", options: [], answer: "diamond", accept: ["a diamond"], explanation: "Diamond sits at 10 and scratches every other natural mineral." },
          ],
        },
        {
          id: "l4-how-crystals-form",
          title: "How crystals form",
          objective: "Name the main ways crystals form in nature.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Crystals grow whenever atoms have time and conditions to settle into an ordered lattice. The main routes mirror the rock cycle:" },
            { kind: "list", items: [
              "**Igneous / magmatic** — minerals crystallize as molten rock cools (slow cooling underground makes bigger crystals).",
              "**Hydrothermal** — minerals precipitate out of hot, mineral-rich water moving through cracks (how many quartz veins and geodes form).",
              "**Sedimentary** — minerals form from evaporating water or settling sediment (e.g., gypsum/selenite, halite).",
              "**Metamorphic** — heat and pressure recrystallize existing minerals into new ones (e.g., garnet).",
            ] },
            { kind: "text", text: "One principle ties it all together: the slower atoms are allowed to assemble, the larger and more perfect the crystals. Lava that chills in seconds makes glassy obsidian with no crystals at all; magma that cools over thousands of years deep underground can grow crystals you can hold in your hand. The giant selenite beams of Mexico's Cueva de los Cristales — some over 10 meters long — grew because mineral-rich water sat at a near-constant temperature for hundreds of thousands of years." },
            { kind: "callout", tone: "history", title: "The biggest crystals on Earth", text: "Discovered in 2000 in the Naica mine, Mexico, the Cave of the Crystals holds gypsum (selenite) crystals among the largest ever found. They formed underwater in mineral-saturated, geothermally heated water held within a razor-thin temperature window for an immense span of time — a vivid demonstration that size tracks patience, not magic." },
            { kind: "callout", tone: "evidence", title: "Why quartz is everywhere", text: "Quartz is both hard (Mohs 7) and chemically stable, so it survives weathering and transport that destroy softer minerals. That durability — not any special 'energy' — is why quartz grains dominate so many beaches, rivers, and crystal shops." },
            { kind: "match", prompt: "What grows here?", instructions: "Tap the place each thing comes from", pairs: [
              { cue: "Melted rock, cooling slowly", match: "Big crystals you could hold in your hand" },
              { cue: "Lava, cooling in seconds", match: "Obsidian, which is glass" },
              { cue: "Hot water in a crack", match: "Quartz veins and geodes" },
              { cue: "A salty lake drying up", match: "Halite, the salt on your table" },
              { cue: "Rock under heat and pressure", match: "Garnet" },
            ] },
            { kind: "keyfacts", items: [
              "Slow growth → larger, more well-formed crystals; fast cooling → tiny crystals or glass.",
              "Geodes form when mineral-rich fluids line a cavity and crystallize inward.",
              "Many gem pockets ('vugs') are hydrothermal — deposited by hot circulating water.",
              "Quartz's abundance is about durability and survival, not recent formation.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Quartz veins and geodes most often form by which process?", options: [
              { id: "a", text: "Hot, mineral-rich water leaves them behind", correct: true, explanation: "Correct — circulating hot fluids deposit quartz in cracks and cavities." },
              { id: "b", text: "Living things build them up, layer by layer", correct: false, explanation: "Minerals are inorganic; they don't grow biologically." },
              { id: "c", text: "Pure water freezes solid inside the rock", correct: false, explanation: "Ice melts again. It doesn't turn into quartz." },
            ] },
            { id: "q2", type: "mcq", prompt: "Slow cooling of magma deep underground tends to produce…", options: [
              { id: "a", text: "Larger crystals", correct: true, explanation: "More time to grow means bigger crystals." },
              { id: "b", text: "No crystals at all", correct: false, explanation: "Slow cooling actually favors crystal growth." },
              { id: "c", text: "Only volcanic glass", correct: false, explanation: "Glass (like obsidian) forms from fast cooling, not slow." },
            ] },
            { id: "q3", type: "mcq", prompt: "Quartz is so common in nature mainly because it is…", options: [
              { id: "a", text: "Hard and stable, so it lasts for ages", correct: true, explanation: "Right — durability is the real reason." },
              { id: "b", text: "Drawn to the Earth's energy field", correct: false, explanation: "There's no such mechanism; durability explains it." },
              { id: "c", text: "Newly formed almost everywhere", correct: false, explanation: "Its abundance is about survival, not recent formation." },
            ] },
            { id: "q4", type: "mcq", prompt: "The enormous selenite crystals of Mexico's Naica cave grew so large because…", options: [
              { id: "a", text: "The water stayed warm and steady for ages", correct: true, explanation: "Right — stable conditions over immense time let crystals grow huge." },
              { id: "b", text: "Lava cooled around them in only a few minutes", correct: false, explanation: "Fast cooling makes tiny crystals or glass, not giants." },
              { id: "c", text: "Miners carved them out of a bigger block", correct: false, explanation: "They formed naturally underwater." },
            ] },
            { id: "q5", type: "true-false", prompt: "Lava that cools in seconds tends to form large, well-shaped crystals.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — very fast cooling gives tiny crystals or glass like obsidian." },
              { id: "f", text: "False", correct: true, explanation: "Correct — large crystals need slow, patient growth." },
            ] },
          ],
        },
      ],
    },
    {
      id: "m2",
      title: "History & a Field Guide",
      lessons: [
        {
          id: "l5-history",
          title: "Ancient ornament vs modern healing",
          objective: "Separate the documented history of crystals from the modern healing movement.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Humans have prized stones for millennia — but it's worth separating what's historically documented from what's recent. Doing so respects the genuine history and keeps us honest about the modern claims." },
            { kind: "callout", tone: "history", title: "What's actually old", text: "Ancient Egyptians, Greeks, Chinese, and Sumerians used stones like lapis lazuli, turquoise, and carnelian as ornaments, amulets, and status symbols. Egyptian eye paint was usually ground from green malachite or dark galena, rather than the lapis of popular stories; Romans wore carnelian signet rings. That's well-documented archaeology." },
            { kind: "text", text: "The lore did carry medical and protective claims in the past, too. Medieval European 'lapidaries' (books cataloguing stones and their supposed powers) advised amethyst against drunkenness — the Greek 'amethystos' literally means 'not intoxicated' — and bloodstone to staunch bleeding. These were sincere beliefs, but they were pre-scientific folk medicine, not evidence of efficacy." },
            { kind: "callout", tone: "history", title: "What's actually recent", text: "Crystal *healing* as practiced today — placing stones to channel 'energy,' align 'chakras,' and treat ailments — is largely a 20th-century New Age phenomenon that gathered momentum in the 1970s–80s. It borrows vocabulary from older traditions but is not an unbroken ancient medical lineage." },
            { kind: "callout", tone: "culture", title: "Borrowed vocabulary", text: "Words like 'chakra' come from Indian yogic and tantric traditions, where they have specific spiritual meanings unrelated to placing gemstones on the body. The modern crystal-healing blend repackages such terms; it's worth knowing their actual origins rather than assuming one seamless 'ancient wisdom.'" },
            { kind: "text", text: "Birthstones feel ancient too, but the familiar 12-month list was **standardized by U.S. jewelers (the National Association of Jewelers) in 1912** — a marketing initiative. It loosely echoes the 12 stones on Aaron's breastplate in the Bible, but the modern list bears little resemblance to it. (The next lesson digs into how that list has been edited ever since.)" },
            { kind: "sort", prompt: "Old story or new idea?", instructions: "Tap how old each one really is", groups: [
              { name: "Very old", items: ["Wearing carnelian as a charm", "Amethyst to stay sober", "Green malachite eye paint"] },
              { name: "Fairly new", items: ["The 12-month birthstone list", "Stones laid on the chakras"] },
            ] },
            { kind: "keyfacts", items: [
              "Documented: stones as ornament, amulet, status symbol, and cosmetic across many ancient cultures.",
              "Documented: pre-scientific folk-medicine claims in medieval lapidaries.",
              "Recent: today's energy/chakra crystal-healing system (mostly post-1970s New Age).",
              "'Amethyst' = Greek for 'not intoxicated' — an old belief, not a proven effect.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The modern 12-month birthstone list was standardized when, and by whom?", options: [
              { id: "a", text: "1912, by a U.S. jewelers' association", correct: true, explanation: "Correct — it was a 1912 marketing standard." },
              { id: "b", text: "In ancient Egypt, by the temple priests", correct: false, explanation: "The modern list is a 20th-century creation." },
              { id: "c", text: "In the 1600s, by European royal families", correct: false, explanation: "No — it dates to 1912." },
            ] },
            { id: "q2", type: "true-false", prompt: "Crystal healing as practiced today is an unbroken ancient medical tradition.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — modern crystal healing is largely a 20th-century New Age development." },
              { id: "f", text: "False", correct: true, explanation: "Correct — ancient peoples used stones ornamentally; today's healing practice is recent." },
            ] },
            { id: "q3", type: "mcq", prompt: "Which IS well-documented about ancient use of stones?", options: [
              { id: "a", text: "People wore them as charms and as jewelry", correct: true, explanation: "Yes — that's supported by archaeology." },
              { id: "b", text: "Doctors used them to cure diseases reliably", correct: false, explanation: "There's no evidence stones cured disease." },
              { id: "c", text: "Builders used them to power early machines", correct: false, explanation: "That's not historical." },
            ] },
            { id: "q4", type: "mcq", prompt: "Why did ancient Greeks associate amethyst with sobriety?", options: [
              { id: "a", text: "Its name means 'not drunk' in the Greek language", correct: true, explanation: "Right — 'amethystos' is Greek for 'not intoxicated.'" },
              { id: "b", text: "Because trials proved it cured hangovers", correct: false, explanation: "It was belief, not tested efficacy." },
              { id: "c", text: "Because it was used to brew their wine", correct: false, explanation: "The link was protective folklore, not winemaking." },
            ] },
            { id: "q5", type: "recall", prompt: "Medieval books that catalogued stones and their supposed powers were called ____ (one word).", options: [], answer: "lapidaries", accept: ["lapidary", "a lapidary"], explanation: "Lapidaries were pre-scientific reference books on gemstones and their attributed virtues." },
          ],
        },
        {
          id: "l12-birthstones",
          title: "Birthstones, decoded",
          objective: "Explain how the modern birthstone list was assembled and edited over time.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Birthstones feel timeless, but the version most people know is a modern, lightly-edited marketing list. Understanding its history makes you a far better-informed buyer." },
            { kind: "callout", tone: "history", title: "A list that keeps changing", text: "The 1912 list from the (U.S.) National Association of Jewelers favored transparent, sellable gems. It has been revised several times since: in 1952 the Jewelry Industry Council added alexandrite (June), citrine (November) and pink tourmaline (October), and swapped some stones around. Tanzanite was added to December in 2002, and spinel to August in 2016 — both at the urging of trade associations." },
            { kind: "table", headers: ["Month", "Common modern birthstone", "Mineral / note"], rows: [
              ["January", "Garnet", "Silicate group, often deep red"],
              ["February", "Amethyst", "Purple quartz (SiO₂)"],
              ["March", "Aquamarine", "Blue beryl"],
              ["April", "Diamond", "Pure carbon, Mohs 10"],
              ["May", "Emerald", "Green beryl (fairly brittle)"],
              ["June", "Pearl / alexandrite / moonstone", "Pearl is organic, not a mineral"],
              ["July", "Ruby", "Red corundum (Mohs 9)"],
              ["August", "Peridot / spinel", "Spinel added 2016"],
              ["September", "Sapphire", "Corundum — any color but red"],
              ["October", "Opal / tourmaline", "Opal is hydrated silica"],
              ["November", "Topaz / citrine", "Citrine added 1952"],
              ["December", "Turquoise / tanzanite / zircon", "Tanzanite added 2002"],
            ] },
            { kind: "callout", tone: "tradition", title: "Older systems exist too", text: "Before the modern list there were 'traditional' birthstones and various zodiac-stone and 'apostle stone' systems, which differ from the jewelers' list and from each other. Some traditions even assigned stones to the day of the week or the planetary hour. There has never been one universal, ancient list — pick the system that's meaningful to you." },
            { kind: "callout", tone: "evidence", title: "Why this is useful to know", text: "Because the list is a sales tool, a 'birthstone' isn't a statement about geology or any property of the stone — ruby and sapphire are the same mineral (corundum), and several months offer multiple options precisely so jewelers always have something to sell. Treat birthstones as personal symbolism, not science." },
            { kind: "match", prompt: "Whose stone is it?", instructions: "Tap the month each stone belongs to", pairs: [
              { cue: "January", match: "Garnet, usually a deep red" },
              { cue: "February", match: "Amethyst, a purple quartz" },
              { cue: "April", match: "Diamond, which is pure carbon" },
              { cue: "May", match: "Emerald, a green beryl" },
              { cue: "July", match: "Ruby, a red corundum" },
              { cue: "September", match: "Sapphire, corundum in any color but red" },
            ] },
            { kind: "keyfacts", items: [
              "Modern list: 1912 jewelers' standard, revised 1952, 2002, 2016 and more.",
              "Several months have multiple options — partly a marketing decision.",
              "Ruby and sapphire are both corundum; the 'birthstone' label isn't about chemistry.",
              "Pearl (June) and opal (October) aren't even minerals in the strict sense.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Tanzanite became a December birthstone in which year?", options: [
              { id: "a", text: "2002", correct: true, explanation: "Correct — added by a trade association in 2002." },
              { id: "b", text: "1912", correct: false, explanation: "The original list was 1912, but tanzanite wasn't on it." },
              { id: "c", text: "Ancient times", correct: false, explanation: "Tanzanite was only discovered in 1967." },
            ] },
            { id: "q2", type: "true-false", prompt: "There has always been one single, universal, ancient list of birthstones.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — multiple systems exist and the modern list is a 20th-century marketing standard." },
              { id: "f", text: "False", correct: true, explanation: "Correct — traditional, zodiac, and modern lists differ." },
            ] },
            { id: "q3", type: "mcq", prompt: "Why do several months list multiple birthstones?", options: [
              { id: "a", text: "So that jewelers have something to sell at every price", correct: true, explanation: "Right — it's partly a marketing/availability decision." },
              { id: "b", text: "Because each stone was proven to heal something", correct: false, explanation: "There's no proven effect; it's symbolism and commerce." },
              { id: "c", text: "Because some months are longer than others", correct: false, explanation: "Month length has nothing to do with it." },
            ] },
            { id: "q4", type: "mcq", prompt: "July's ruby and September's sapphire are both varieties of which single mineral?", options: [
              { id: "a", text: "Corundum", correct: true, explanation: "Correct — ruby is red corundum; sapphire is corundum in other colors." },
              { id: "b", text: "Clear quartz", correct: false, explanation: "Both are corundum (aluminum oxide), not quartz." },
              { id: "c", text: "Green beryl", correct: false, explanation: "Beryl gives emerald and aquamarine, not ruby/sapphire." },
            ] },
            { id: "q5", type: "true-false", prompt: "Because June's pearl is made by an oyster, it isn't a mineral in the strict sense.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — pearl is organic, so it's a gem but not a mineral." },
              { id: "f", text: "False", correct: false, explanation: "It is true — organic origin disqualifies it as a mineral." },
            ] },
          ],
        },
        {
          id: "l6-quartz-family",
          title: "The quartz family",
          objective: "Explain why several popular 'crystals' are all quartz, and what gives them color.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "Here's one of the most useful facts in the whole hobby: several of the most popular stones are the exact same mineral — quartz, silicon dioxide (SiO₂). Their different colors come from trace impurities or natural radiation, not different 'energies.'" },
            { kind: "flip", prompt: "One mineral, three outfits", instructions: "Tap each card to turn it over", cards: [
              { img: "/rituals/tier2-intention-programming.webp", name: "Clear", label: "Nothing added", title: "Clear quartz", caption: "This is quartz with nothing in it to give it a color." },
              { img: "/rituals/tier2-amethyst-sleep.webp", name: "Amethyst", label: "Iron", title: "Amethyst", caption: "A little iron and a lot of time near natural radiation turned this quartz purple. The eye mask is optional." },
              { img: "/rituals/tier2-heart-opening.webp", name: "Rose", label: "Trace minerals", title: "Rose quartz", caption: "Tiny pink minerals inside give this one its color. It is quartz too, all the way through." },
            ] },
            { kind: "text", text: "Quartz actually splits into two structural families. **Macrocrystalline** quartz has crystals big enough to see (clear quartz, amethyst, citrine, smoky, rose). **Cryptocrystalline** quartz — also called chalcedony — is made of microscopic fibers too small to see, which is what agate, carnelian, onyx, jasper, and chrysoprase all are. Same chemistry, different crystal size." },
            { kind: "table", headers: ["Stone", "What it is", "Color from"], rows: [
              ["Clear quartz", "SiO₂", "Nothing — pure"],
              ["Amethyst", "SiO₂", "Iron + natural irradiation (violet)"],
              ["Citrine", "SiO₂", "Iron (yellow) — often heat-treated"],
              ["Rose quartz", "SiO₂", "Trace minerals (pink)"],
              ["Smoky quartz", "SiO₂", "Natural irradiation (brown/grey)"],
              ["Agate / carnelian", "SiO₂ (chalcedony)", "Iron and trace elements (banded/orange)"],
            ] },
            { kind: "callout", tone: "evidence", title: "Most 'citrine' is cooked amethyst", text: "Natural citrine is fairly rare. The vast majority of 'citrine' sold (often cited around 95%) is amethyst that's been heat-treated to turn yellow-orange. That's not a scam if disclosed — but it's worth knowing what you're buying. A tell: heated citrine often shows a strong orange-red 'Madeira' tone and a whitish base, while natural citrine tends toward a softer pale yellow." },
            { kind: "callout", tone: "history", title: "Amethyst lost its crown", text: "Amethyst was once as costly as ruby or emerald — until vast deposits were found in Brazil and Uruguay in the 1800s. The flood of supply turned it from an elite gem into an affordable favorite. A reminder that a stone's price reflects supply and fashion, not any inherent power." },
            { kind: "callout", tone: "tip", title: "Heat and the amethyst–citrine link", text: "Both amethyst and citrine owe their color to iron in the lattice; gentle heating shifts the iron's state, changing violet to yellow-orange. Heat an amethyst too far at home and you can ruin it or turn it colorless — another reason daily sun exposure fades these stones." },
            { kind: "keyfacts", items: [
              "Macrocrystalline quartz = visible crystals (amethyst, citrine, smoky, rose, clear).",
              "Cryptocrystalline quartz (chalcedony) = microscopic fibers (agate, carnelian, onyx, jasper).",
              "All are SiO₂; color comes from trace impurities, iron state, or natural irradiation.",
              "Most 'citrine' on the market is heat-treated amethyst.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Amethyst, citrine, and rose quartz differ in color because…", options: [
              { id: "a", text: "Tiny impurities tint the same mineral", correct: true, explanation: "Correct — they're all SiO₂; color comes from impurities/irradiation." },
              { id: "b", text: "They are three completely different minerals", correct: false, explanation: "They're all quartz." },
              { id: "c", text: "They vibrate at three different frequencies", correct: false, explanation: "Color is a chemistry/physics fact, not 'frequency.'" },
            ] },
            { id: "q2", type: "mcq", prompt: "Most 'citrine' on the market is actually…", options: [
              { id: "a", text: "Heat-treated amethyst", correct: true, explanation: "Right — natural citrine is rare; most is heated amethyst." },
              { id: "b", text: "Dyed glass", correct: false, explanation: "Some fakes are glass, but citrine is usually heated amethyst." },
              { id: "c", text: "A different element entirely", correct: false, explanation: "It's still quartz, just heated." },
            ] },
            { id: "q3", type: "true-false", prompt: "Different-colored quartz varieties have fundamentally different chemical compositions.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — they're all silicon dioxide; only trace impurities differ." },
              { id: "f", text: "False", correct: true, explanation: "Correct — same SiO₂ base, different trace coloring." },
            ] },
            { id: "q4", type: "mcq", prompt: "Agate, carnelian, and jasper are forms of which kind of quartz?", options: [
              { id: "a", text: "Quartz with crystals too tiny to see", correct: true, explanation: "Right — they're chalcedony, with crystals too small to see." },
              { id: "b", text: "Quartz with big points that you can see", correct: false, explanation: "Those forms are micro-crystalline, not large-crystal." },
              { id: "c", text: "They aren't a kind of quartz at all", correct: false, explanation: "They are all SiO₂ chalcedony." },
            ] },
            { id: "q5", type: "mcq", prompt: "Why did amethyst go from rare and costly to affordable in the 1800s?", options: [
              { id: "a", text: "Huge deposits turned up in South America", correct: true, explanation: "Right — a supply surge dropped its price." },
              { id: "b", text: "People decided that it had lost its power", correct: false, explanation: "Price tracked supply, not belief." },
              { id: "c", text: "Governments made it illegal to wear the stone", correct: false, explanation: "No prohibition was involved." },
            ] },
            { id: "q6", type: "recall", prompt: "Give the chemical formula for quartz.", options: [], answer: "SiO2", accept: ["SiO₂", "silicon dioxide", "sio2"], explanation: "Quartz is silicon dioxide, SiO₂ — the base for every quartz variety." },
          ],
        },
        {
          id: "l7-beyond-quartz",
          title: "Beyond quartz",
          objective: "Identify a few popular non-quartz stones and a couple of common myths about them.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "Plenty of popular pieces aren't quartz — and a few aren't even crystals. Knowing what they really are protects both your collection and (sometimes) your health." },
            { kind: "keyfacts", items: [
              "**Obsidian is volcanic glass** — it cooled too fast for atoms to form a lattice, so it's amorphous (no crystal structure). Technically it isn't a crystal at all.",
              "**Selenite is gypsum** (calcium sulfate), Mohs 2, and **dissolves in water** — so the popular 'rinse your selenite' advice will slowly ruin it.",
              "**Pyrite ('fool's gold')** can react with moisture and air over years, sometimes crumbling or giving off a sulfur smell — keep it dry.",
            ] },
            { kind: "table", headers: ["Stone", "What it really is"], rows: [
              ["Obsidian", "Volcanic glass — amorphous, not crystalline"],
              ["Selenite", "Gypsum (CaSO₄·2H₂O) — soft, water-soluble"],
              ["Lapis lazuli", "A rock (lazurite + pyrite + calcite)"],
              ["Malachite", "Copper carbonate — toxic in raw/dust form"],
              ["Pyrite", "Iron sulfide (FeS₂) — 'fool's gold'"],
              ["Labradorite", "A feldspar — its flash is 'labradorescence'"],
            ] },
            { kind: "callout", tone: "tip", title: "The play of color is physics, not magic", text: "Labradorite's blue-green 'flash' and opal's fire come from light interacting with internal layers and microstructures (interference and diffraction), the same physics that colors a soap bubble. It's a real, repeatable optical effect — and arguably more interesting than any mystical story." },
            { kind: "callout", tone: "history", title: "Lapis: the blue of kings", text: "For centuries the world's finest lapis lazuli came from a single region in Afghanistan. Ground into the pigment 'ultramarine,' it was once more expensive than gold and reserved for the robes of the Virgin Mary in Renaissance paintings — a striking example of a stone's value coming from rarity and labor, not metaphysics." },
            { kind: "callout", tone: "safety", title: "Preview: not all stones are water-safe", text: "Malachite, pyrite, and several others are toxic or water-reactive. The safety lesson later in this course covers exactly which stones to keep away from water and skin." },
            { kind: "text", text: "Shops and books also give each stone a reputation. Amethyst and lepidolite are known for calm, and rose quartz and rhodonite for love. Black tourmaline and obsidian are the protective ones, and citrine and pyrite are said to bring abundance. This is lore, and it is a nice way to choose a stone." },
            { kind: "sort", prompt: "What is each stone known for?", instructions: "This is lore, not medicine. Tap where each one belongs", groups: [
              { name: "Calm", items: ["Amethyst", "Lepidolite"] },
              { name: "Love", items: ["Rose quartz", "Rhodonite"] },
              { name: "Protection", items: ["Black tourmaline", "Obsidian"] },
              { name: "Abundance", items: ["Citrine", "Pyrite"] },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Why is obsidian technically not a crystal?", options: [
              { id: "a", text: "It cooled too fast for its atoms to form a pattern", correct: true, explanation: "Correct — it's amorphous, lacking crystal structure." },
              { id: "b", text: "It is a kind of plastic, made in a factory", correct: false, explanation: "It's natural volcanic glass, not plastic." },
              { id: "c", text: "It is much too dark to be a crystal", correct: false, explanation: "Color is irrelevant; structure is the issue." },
            ] },
            { id: "q2", type: "mcq", prompt: "What's the problem with rinsing selenite under water?", options: [
              { id: "a", text: "Water slowly dissolves the surface", correct: true, explanation: "Right — selenite degrades in water." },
              { id: "b", text: "It can explode when it gets wet", correct: false, explanation: "It doesn't explode; it dissolves." },
              { id: "c", text: "Nothing, it is perfectly fine to rinse", correct: false, explanation: "It's not fine; water damages selenite." },
            ] },
            { id: "q3", type: "true-false", prompt: "Lapis lazuli is a single pure mineral.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — lapis is a rock made of several minerals (lazurite, pyrite, calcite)." },
              { id: "f", text: "False", correct: true, explanation: "Correct — it's a rock, not a single mineral." },
            ] },
            { id: "q4", type: "mcq", prompt: "Labradorite's colorful 'flash' (labradorescence) is caused by…", options: [
              { id: "a", text: "Light bouncing between its thin layers", correct: true, explanation: "Right — it's an optical interference effect, like a soap bubble." },
              { id: "b", text: "An electric charge stored inside the stone", correct: false, explanation: "There's no stored charge; it's an optical effect." },
              { id: "c", text: "Heat that it picks up from your hand", correct: false, explanation: "Holding it doesn't cause the flash; light does." },
            ] },
            { id: "q5", type: "mcq", prompt: "Lapis lazuli was historically ground to make which prized pigment?", options: [
              { id: "a", text: "Ultramarine", correct: true, explanation: "Correct — once more costly than gold." },
              { id: "b", text: "Vermilion red", correct: false, explanation: "Vermilion came from cinnabar, a toxic mercury mineral." },
              { id: "c", text: "Verdigris green", correct: false, explanation: "Verdigris is a copper compound, not lapis." },
            ] },
          ],
        },
        {
          id: "l13-color-fluorescence",
          title: "Why crystals glow: color & fluorescence",
          objective: "Explain at a basic level what gives crystals color and why some fluoresce under UV light.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "Two of the most-asked questions about crystals — 'why is it that color?' and 'why does it glow under a blacklight?' — have clean, satisfying scientific answers. No vibrations required." },
            { kind: "heading", text: "Where color comes from" },
            { kind: "text", text: "A crystal's color is mostly about how its electrons absorb and reflect light. The color you see is the light that ISN'T absorbed. The usual sources are:" },
            { kind: "list", items: [
              "**Trace transition metals** — tiny amounts of iron, chromium, copper, manganese, etc. The same chromium that turns corundum into red ruby turns beryl into green emerald.",
              "**Structural defects & irradiation** — natural radiation knocks the lattice slightly out of order, creating 'color centers' (this gives amethyst its violet and smoky quartz its brown).",
              "**Optical effects** — not pigment at all, but light interacting with internal layers or microstructures (opal's fire, labradorite's flash). This is called 'structural color.'",
            ] },
            { kind: "callout", tone: "evidence", title: "Same element, different color", text: "Color depends on which atoms are present AND how they sit in the lattice. Iron gives one quartz violet (amethyst) and another yellow (citrine) depending on its oxidation state and surroundings. That's why 'this stone is blue, so it's for the throat' style reasoning doesn't hold up — color is chemistry and structure, not a fixed property." },
            { kind: "heading", text: "Why some crystals fluoresce" },
            { kind: "text", text: "Fluorescence is when a mineral absorbs invisible ultraviolet (UV) light and re-emits it as visible light — so it appears to glow. The mechanism is well understood: UV photons kick electrons in certain trace atoms ('activators') up to a higher energy level; when those electrons drop back down, they release the energy as visible light." },
            { kind: "table", headers: ["Term", "Meaning"], rows: [
              ["Activator", "A trace element (e.g. manganese) that enables the glow"],
              ["Quencher", "An element (often iron) that suppresses fluorescence"],
              ["Shortwave UV", "Higher-energy UV; often gives the strongest glow"],
              ["Longwave UV", "Lower-energy UV (typical 'blacklight')"],
              ["Phosphorescence", "Glow that lingers after the UV is switched off"],
            ] },
            { kind: "callout", tone: "tip", title: "Why not every stone glows", text: "The word 'fluorescence' actually comes from fluorite, a classic glowing mineral. But fluorescence depends on having the right activator and not too much of a quencher like iron — so two specimens of the same mineral can behave completely differently. A non-glowing crystal isn't fake; it just lacks the right trace recipe." },
            { kind: "callout", tone: "safety", title: "UV lamps need respect", text: "Mineral collectors sometimes use shortwave UV lamps, which emit UV-C. Looking directly at the lamp or shining it on skin can cause eye and skin damage (think 'welder's flash' and sunburn). If you ever explore fluorescence, use eye protection and never point the lamp at people." },
            { kind: "match", prompt: "What gave it that color?", instructions: "Tap the cause behind each stone", pairs: [
              { cue: "A little chromium", match: "Ruby's red" },
              { cue: "Iron and natural radiation", match: "Amethyst's purple" },
              { cue: "Thin layers that bend light", match: "The blue flash in labradorite" },
              { cue: "Nothing at all", match: "Clear quartz" },
            ] },
            { kind: "keyfacts", items: [
              "Color = which wavelengths a crystal absorbs vs. reflects (often due to trace metals).",
              "The same element can give different colors depending on its state and the lattice.",
              "Fluorescence = absorbing UV and re-emitting visible light via 'activator' atoms.",
              "Iron often 'quenches' (suppresses) the glow, so not all specimens fluoresce.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Fluorescence in a mineral is best described as…", options: [
              { id: "a", text: "Turning UV light into light you can see", correct: true, explanation: "Correct — that's exactly the mechanism." },
              { id: "b", text: "Storing up sunlight and using it as electricity", correct: false, explanation: "No electricity is stored; it's light re-emission." },
              { id: "c", text: "Making heat deep inside the crystal", correct: false, explanation: "Fluorescence is about light, not heat." },
            ] },
            { id: "q2", type: "mcq", prompt: "The same chromium impurity makes one mineral red (ruby) and another green (emerald). This shows color depends on…", options: [
              { id: "a", text: "The element and the mineral it sits in", correct: true, explanation: "Right — element plus structural context determines color." },
              { id: "b", text: "How much the stone would sell for in a shop", correct: false, explanation: "Price is unrelated to the physics of color." },
              { id: "c", text: "The phase of the Moon when it formed", correct: false, explanation: "Color is fixed chemistry/structure, not lunar." },
            ] },
            { id: "q3", type: "true-false", prompt: "Every specimen of a fluorescent mineral species will glow equally under UV.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — it depends on activators and quenchers like iron, which vary by specimen." },
              { id: "f", text: "False", correct: true, explanation: "Correct — trace chemistry varies, so glow varies too." },
            ] },
            { id: "q4", type: "mcq", prompt: "A trace element that ENABLES a mineral to fluoresce is called a(n)…", options: [
              { id: "a", text: "Activator", correct: true, explanation: "Correct — activators absorb UV and enable the glow." },
              { id: "b", text: "Quencher", correct: false, explanation: "A quencher suppresses the glow." },
              { id: "c", text: "Insulator", correct: false, explanation: "Not a fluorescence term." },
            ] },
            { id: "q5", type: "true-false", prompt: "Shortwave UV lamps can harm eyes and skin and should be used with care.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — shortwave UV-C can cause eye and skin damage; use protection." },
              { id: "f", text: "False", correct: false, explanation: "It is true — treat UV lamps as a real hazard." },
            ] },
            { id: "q6", type: "recall", prompt: "Which classic glowing mineral gave 'fluorescence' its name?", options: [], answer: "fluorite", accept: ["fluorspar", "calcium fluoride"], explanation: "The phenomenon is named after fluorite, a mineral famous for glowing under UV." },
          ],
        },
      ],
    },
    {
      id: "m3",
      title: "Practice, Safety & Perspective",
      lessons: [
        {
          id: "l8-cleansing-charging",
          title: "Cleansing & charging",
          objective: "Describe the traditional practices and the real care science behind them.",
          estMinutes: 5,
          blocks: [
            { kind: "flip", prompt: "Five ways to cleanse a stone", instructions: "Turn each one to see what it does to the stone itself", cards: [
              { img: "/rituals/tier0-cold-water-cleanse.webp", name: "Water", label: "Check the stone first", title: "Water washes off dust", caption: "It is fine for quick rinses of hard stones like quartz. It wears away selenite, and it pulls metal out of malachite." },
              { img: "/rituals/tier1-sunset-reflection.webp", name: "Sunlight", label: "Fades color", title: "Sunlight can bleach a stone", caption: "Amethyst, rose quartz, citrine and fluorite can all go pale on a sunny windowsill. A clear ball can even start a fire." },
              { img: "/rituals/tier1-salt-bath.webp", name: "Salt", label: "Scratches", title: "Salt is rough", caption: "The grains scratch soft stones and get stuck in the cracks." },
              { img: "/rituals/tier2-incense-cleanse.webp", name: "Smoke", label: "Safe for every stone", title: "Smoke leaves the stone alone", caption: "Incense or garden herbs work well. Open a window for yourself." },
              { img: "/moons/full-moon.webp", name: "Moonlight", label: "Safe for every stone", title: "Moonlight can't hurt anything", caption: "Leave any stone out under the Moon, even a delicate one. Bring it in if it might rain." },
            ] },
            { kind: "callout", tone: "tradition", title: "The tradition", text: "Practitioners distinguish 'cleansing' (clearing stagnant energy) from 'charging' (replenishing or 'programming' it with an intention). Common methods include running water, smoke, sound, moonlight or sunlight, salt, burying in earth, and resting a stone on a quartz cluster or selenite slab." },
            { kind: "callout", tone: "tip", title: "Ritual meets care", text: "Cleansing and charging are acts of intention and ritual — ways to reset a stone's role in your practice and renew your focus. The one practical note is physical: some methods will damage certain stones, so a little geology protects your collection." },
            { kind: "table", headers: ["Method", "Tradition says", "Geology says"], rows: [
              ["Running water", "Washes away energy", "Dissolves selenite/halite; unsafe on toxic stones"],
              ["Sunlight", "Recharges the stone", "Fades amethyst, rose quartz, citrine, fluorite"],
              ["Salt / salt water", "Absorbs negativity", "Scratches soft stones; corrodes some"],
              ["Moonlight", "Gentle recharge", "Harmless to the stone (a safe ritual choice)"],
              ["Sound / smoke", "Clears the field", "Harmless to the stone"],
            ] },
            { kind: "callout", tone: "safety", title: "Keep crystal balls out of the sun", text: "A clear sphere or a polished quartz ball can focus sunlight like a magnifying glass and start a fire. Fire services have traced house fires to crystal balls on windowsills. Cover it or keep it away from windows, and charge it by moonlight instead." },
            { kind: "keyfacts", items: [
              "**Water** dissolves or damages soft/soluble stones (selenite, halite) — and is unsafe on toxic ones.",
              "**Sunlight** fades amethyst, rose quartz, citrine, and fluorite over time.",
              "**Salt** can scratch softer stones and lodge in cracks.",
              "Honest cleaning = hygiene: a soft cloth, or brief lukewarm water only for hard, non-toxic stones like quartz.",
            ] },
            { kind: "callout", tone: "tip", title: "A safe default ritual", text: "If you want a cleansing routine that can't harm your stones, moonlight, sound (a bell or bowl), or simply holding the stone and setting an intention work for any specimen — including soft, soluble, or toxic ones. Save water and salt for hard, non-toxic stones only." },
            { kind: "callout", tone: "culture", title: "On 'smudging'", text: "Burning white sage to cleanse is drawn from Indigenous North American ceremony and raises over-harvesting and appropriation concerns. If smoke appeals to you, consider incense, garden herbs, or sound instead, and source any sacred materials respectfully." },
            { kind: "sort", prompt: "Will this hurt a soft stone?", instructions: "Think of selenite, then tap where each one belongs", groups: [
              { name: "Safe for any stone", items: ["Moonlight", "A bell or bowl", "Incense smoke"] },
              { name: "Can do damage", items: ["A bowl of water", "A bed of salt", "A sunny windowsill"] },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Which stones are prone to FADING in sunlight?", options: [
              { id: "a", text: "Amethyst, rose quartz and citrine", correct: true, explanation: "Correct — their color is light-sensitive." },
              { id: "b", text: "None, because stones never fade", correct: false, explanation: "Some do. Sunlight slowly bleaches their color." },
              { id: "c", text: "Only stones that are black", correct: false, explanation: "Color isn't the predictor; specific minerals fade." },
            ] },
            { id: "q2", type: "true-false", prompt: "Cleansing and charging are best understood as acts of intention and ritual that renew your focus on a stone.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — they're rituals of intention and reset, which is exactly how the tradition uses them." },
              { id: "f", text: "False", correct: false, explanation: "They are rituals of intention and focus — that's the heart of the practice." },
            ] },
            { id: "q3", type: "mcq", prompt: "The safest universal way to physically clean a hard, non-toxic stone like quartz is…", options: [
              { id: "a", text: "A soft cloth or brief lukewarm water", correct: true, explanation: "Gentle and safe for hard, non-toxic stones." },
              { id: "b", text: "Soaking any stone in salt water for days", correct: false, explanation: "Salt and long soaks can damage many stones." },
              { id: "c", text: "Leaving every stone in direct sun for a week", correct: false, explanation: "Sun fades several popular stones." },
            ] },
            { id: "q4", type: "mcq", prompt: "You want a cleansing ritual that's safe even for selenite or a toxic mineral. Best choice?", options: [
              { id: "a", text: "Moonlight or a sound bath", correct: true, explanation: "Right — these can't physically harm any stone." },
              { id: "b", text: "A long soak in salty water", correct: false, explanation: "Water and salt can dissolve or damage these stones." },
              { id: "c", text: "A week in the midday sun", correct: false, explanation: "Sun fades many stones and won't help." },
            ] },
            { id: "q5", type: "true-false", prompt: "Burning white sage to 'cleanse' is free of cultural and sustainability concerns.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — it raises over-harvesting and appropriation concerns; source respectfully or use alternatives." },
              { id: "f", text: "False", correct: true, explanation: "Correct — be mindful; consider incense or sound instead." },
            ] },
          ],
        },
        {
          id: "l9-buying-wisely",
          title: "Buying wisely",
          objective: "Spot common fakes, treatments, and misleading names.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "The crystal market is full of treated stones, man-made glass, and creative naming. None of this is necessarily bad — treated stones are fine if disclosed — but you deserve to know what you're buying." },
            { kind: "table", headers: ["Sold as", "Often actually is"], rows: [
              ["'Citrine'", "Heat-treated amethyst"],
              ["'Opalite'", "Man-made glass (not opal)"],
              ["'Goldstone'", "Glass with copper flecks"],
              ["'Cherry / blue quartz'", "Often dyed glass"],
              ["'Turquoise' (cheap)", "Dyed howlite or magnesite"],
              ["'Alexandrite' (cheap)", "Color-change synthetic corundum"],
            ] },
            { kind: "callout", tone: "tip", title: "Red flags at the table", text: "Be skeptical of: a 'crystal' with tiny air bubbles inside (a glass tell), unnaturally uniform candy colors, a rainbow 'aura' coating (that's a thin metal vapor layer applied in a lab), suspiciously cheap 'rare' stones, and names ending in '-ite' you've never heard of. None automatically mean fraud — but they mean ask questions." },
            { kind: "table", headers: ["Honest term", "What it signals"], rows: [
              ["Natural", "Mined, untreated (beyond cutting/polishing)"],
              ["Treated / enhanced", "Heated, irradiated, dyed, or coated"],
              ["Synthetic / lab-grown", "Real mineral, grown in a lab"],
              ["Simulant / imitation", "Looks like it but is a different material (often glass)"],
              ["Reconstituted", "Crushed stone bonded with resin"],
            ] },
            { kind: "callout", tone: "tip", title: "How to shop honestly", text: "Ask whether a stone is natural, treated, or synthetic, and whether the color is dyed. Reputable sellers disclose treatments without hesitation. A wet cotton swab can lift dye from a poorly-dyed stone; a hot point (done by an expert) can reveal plastic by smell. When in doubt, buy from sellers who name a locality and welcome questions." },
            { kind: "match", prompt: "What is it really?", instructions: "Tap the label that hides each one", pairs: [
              { cue: "'Opalite'", match: "Glass made in a factory" },
              { cue: "'Goldstone'", match: "Glass with flecks of copper" },
              { cue: "Bright, cheap 'turquoise'", match: "White howlite that was dyed blue" },
              { cue: "Most 'citrine'", match: "Amethyst that was heated" },
              { cue: "'Aura quartz'", match: "Quartz with a thin coat of metal" },
            ] },
            { kind: "keyfacts", items: [
              "Treated/enhanced stones are normal and fine — as long as it's disclosed.",
              "'Simulant' or 'imitation' means a different material made to look like the gem.",
              "Air bubbles, perfect uniform color, and metallic 'aura' coatings often indicate glass or lab treatment.",
              "A locality (where it was mined) is a sign of a knowledgeable, honest seller.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "'Opalite' sold in shops is usually…", options: [
              { id: "a", text: "Man-made glass", correct: true, explanation: "Correct — opalite is manufactured glass, not opal." },
              { id: "b", text: "A rare natural opal", correct: false, explanation: "It's typically glass, despite the name." },
              { id: "c", text: "A type of quartz", correct: false, explanation: "It's glass, not quartz." },
            ] },
            { id: "q2", type: "mcq", prompt: "Cheap 'turquoise' is frequently…", options: [
              { id: "a", text: "Dyed howlite or magnesite", correct: true, explanation: "Right — common substitutes dyed to look like turquoise." },
              { id: "b", text: "Always genuine high-grade turquoise", correct: false, explanation: "Cheap turquoise is often dyed substitute material." },
              { id: "c", text: "Pure gold", correct: false, explanation: "No — it's usually dyed stone." },
            ] },
            { id: "q3", type: "true-false", prompt: "A treated or heated stone is fine to buy as long as the treatment is disclosed.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — disclosure is the key; treatments are normal." },
              { id: "f", text: "False", correct: false, explanation: "Treated stones are acceptable when disclosed." },
            ] },
            { id: "q4", type: "mcq", prompt: "Tiny round air bubbles trapped inside a clear 'crystal' most likely mean it's…", options: [
              { id: "a", text: "Glass (a simulant)", correct: true, explanation: "Right — trapped spherical bubbles are a classic glass tell." },
              { id: "b", text: "An especially pure natural crystal", correct: false, explanation: "Natural crystals don't trap round air bubbles this way." },
              { id: "c", text: "Proof it's a diamond", correct: false, explanation: "Bubbles suggest glass, not diamond." },
            ] },
            { id: "q5", type: "mcq", prompt: "A rainbow 'aura quartz' coating is produced by…", options: [
              { id: "a", text: "A thin layer of metal added in a lab", correct: true, explanation: "Right — it's a lab surface treatment, not natural color." },
              { id: "b", text: "Centuries of pressure deep under the ground", correct: false, explanation: "Aura coatings are man-made surface layers." },
              { id: "c", text: "The natural energy field around the stone", correct: false, explanation: "It's a deposited metal film, fully explainable." },
            ] },
          ],
        },
        {
          id: "l14-real-synthetic-fake",
          title: "Real, synthetic, or fake?",
          objective: "Distinguish natural, synthetic, and imitation stones — and why the difference matters.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Three words get blurred together at the market table: natural, synthetic, and imitation. They mean very different things, and the difference decides both the price and whether the label on the bin is honest." },
            { kind: "table", headers: ["Category", "What it is", "Example"], rows: [
              ["Natural", "Mined from the Earth; may be cut or polished", "A dug amethyst point"],
              ["Synthetic (lab-grown)", "The SAME mineral, grown in a lab — same chemistry & structure", "Lab-grown ruby or quartz"],
              ["Imitation (simulant)", "A DIFFERENT material made to look like the gem", "Glass or cubic zirconia sold as 'diamond'"],
              ["Treated/enhanced", "Natural stone altered (heat, dye, irradiation, coating)", "Heat-treated citrine"],
            ] },
            { kind: "callout", tone: "evidence", title: "The key distinction", text: "A SYNTHETIC stone is the real thing — same chemical formula, same crystal structure, same hardness — just grown by people instead of geology. An IMITATION only looks similar; it's a different material (often glass or cubic zirconia) with different properties. 'Lab-grown ruby' is genuine corundum; 'ruby glass' is not ruby at all." },
            { kind: "text", text: "This matters because honest sellers price each category differently and disclose which it is. A lab-grown emerald is a legitimate, often beautiful product; selling it as 'natural' is fraud. Likewise, cubic zirconia is a fine stone in its own right — the problem is only when it's passed off as diamond." },
            { kind: "callout", tone: "tip", title: "Clues, not proof", text: "Some hints a stone might be glass or synthetic: it feels warm quickly (real crystals tend to feel cool and conduct heat away), it's flawlessly clean with no natural inclusions, it has visible mold seams or trapped bubbles, or the color is impossibly even. Definitive ID often needs a jeweler's tools — these clues just tell you when to ask." },
            { kind: "callout", tone: "safety", title: "Why honesty also protects you", text: "Knowing real-vs-imitation isn't just about money. Some genuine minerals are toxic (next lesson), and a few 'natural' specimens are quietly dyed or stabilized with resins. If a seller won't say what something is or how it was treated, that's a reason to walk away — especially before putting anything near water you'll drink or against your skin." },
            { kind: "sort", prompt: "Mined, grown or pretending?", instructions: "Tap what each stone is", groups: [
              { name: "Mined", items: ["Amethyst dug in Brazil", "Quartz from a cave"] },
              { name: "Lab-grown", items: ["A ruby grown by people", "Quartz made for watches"] },
              { name: "Imitation", items: ["Red glass cut like a ruby", "Cubic zirconia in a 'diamond' ring"] },
            ] },
            { kind: "keyfacts", items: [
              "Synthetic = same mineral, lab-grown (genuine; just not mined).",
              "Imitation/simulant = different material that mimics the look (e.g., glass, cubic zirconia).",
              "Treated = natural stone modified; fine if disclosed.",
              "Selling synthetic or imitation as 'natural' is the actual fraud — not the existence of lab stones.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "A lab-grown ruby is best described as…", options: [
              { id: "a", text: "The same mineral as a ruby from a mine", correct: true, explanation: "Correct — synthetic means the real mineral, lab-grown." },
              { id: "b", text: "A piece of red glass cut like a ruby", correct: false, explanation: "That would be an imitation, not a synthetic." },
              { id: "c", text: "A fake made from different chemistry", correct: false, explanation: "Synthetics share the natural stone's chemistry and structure." },
            ] },
            { id: "q2", type: "mcq", prompt: "Cubic zirconia sold honestly as itself is…", options: [
              { id: "a", text: "A perfectly good stone", correct: true, explanation: "Right — it's a fine simulant; fraud is only in misrepresentation." },
              { id: "b", text: "A scam, no matter who sells it", correct: false, explanation: "Disclosed, it's a perfectly honest product." },
              { id: "c", text: "The same chemistry as a diamond", correct: false, explanation: "It's a different material — a diamond simulant." },
            ] },
            { id: "q3", type: "true-false", prompt: "A 'simulant' (imitation) shares the same chemical composition as the gem it mimics.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — a simulant is a different material that only looks similar." },
              { id: "f", text: "False", correct: true, explanation: "Correct — only synthetics share the natural stone's composition." },
            ] },
            { id: "q4", type: "mcq", prompt: "Which is most likely a clue that a clear stone is glass rather than natural crystal?", options: [
              { id: "a", text: "It warms up fast and has round bubbles", correct: true, explanation: "Right — glass conducts heat poorly and can trap bubbles." },
              { id: "b", text: "It feels cool and has tiny natural marks inside", correct: false, explanation: "That pattern actually suggests a natural crystal." },
              { id: "c", text: "It is hard enough to scratch a steel knife", correct: false, explanation: "Hardness alone doesn't flag glass." },
            ] },
            { id: "q5", type: "recall", prompt: "What single word describes a lab-grown stone that has the SAME chemistry and structure as its natural counterpart?", options: [], answer: "synthetic", accept: ["lab-grown", "lab grown", "lab-created", "synthetic gemstone"], explanation: "Synthetic (lab-grown) stones are the genuine mineral, just not mined — unlike imitations." },
          ],
        },
        {
          id: "l10-toxic-crystals",
          title: "Toxic crystals & elixir safety",
          objective: "Identify toxic minerals and the safe way to make crystal-infused water.",
          estMinutes: 6,
          blocks: [
            { kind: "callout", tone: "safety", title: "This one matters", text: "Some popular minerals are genuinely poisonous. Never grind, lick, inhale dust from, or soak them in water you'll drink. 'Gem elixirs' made the naive way can cause heavy-metal poisoning, which can be serious and cumulative." },
            { kind: "table", headers: ["Mineral", "Toxic element", "Hazard"], rows: [
              ["Cinnabar", "Mercury", "Mercury poisoning"],
              ["Galena", "Lead", "Lead poisoning"],
              ["Realgar / orpiment", "Arsenic", "Arsenic poisoning"],
              ["Stibnite", "Antimony", "Antimony toxicity"],
              ["Malachite (raw or polished)", "Copper", "Toxic dust; leaches copper into water"],
              ["Chrysocolla / azurite", "Copper", "Copper toxicity (dust/soluble)"],
              ["Pyrite / marcasite", "Iron sulfide (can carry arsenic)", "Breaks down in water into acid and metals"],
              ["Torbernite / autunite", "Uranium", "Radioactive + toxic"],
              ["Vanadinite / wulfenite", "Lead / vanadium", "Lead & vanadium toxicity"],
            ] },
            { kind: "callout", tone: "safety", title: "The danger isn't only swallowing it", text: "Hazards come three ways: ingestion (elixirs, hand-to-mouth), inhalation (dust from cutting, sanding, or tumbling raw toxic stones), and prolonged skin contact with soluble copper or arsenic minerals. Radioactive uranium minerals (torbernite, autunite) should be stored away from where people sit and never kept in a bedroom; cutting them is especially hazardous." },
            { kind: "list", items: [
              "**Never dry-grind, sand, or tumble** a toxic mineral without proper dust control — the powder is the worst form.",
              "**Wash hands** after handling raw specimens, and don't eat or touch your face mid-handling.",
              "**Keep toxic and radioactive specimens away from children and pets**, ideally labeled and in a separate case.",
              "**When unsure, treat an unknown stone as not water-safe and not skin-safe** until you've identified it.",
            ] },
            { kind: "callout", tone: "tip", title: "How to make crystal water safely", text: "Use the indirect method: seal the stone in a closed glass container (or test tube) and place that inside the water, so the stone never touches what you drink. Or stick to inert clear quartz. The indirect method also protects soft or porous stones (and the water) regardless of toxicity." },
            { kind: "sort", prompt: "Would you rinse it?", instructions: "Tap where each stone belongs", groups: [
              { name: "Fine for a quick rinse", items: ["Clear quartz", "Amethyst", "Smoky quartz"] },
              { name: "Keep it dry and out of drinks", items: ["Cinnabar", "Galena", "Malachite", "Pyrite"] },
            ] },
            { kind: "keyfacts", items: [
              "Mercury (cinnabar), lead (galena), arsenic (realgar/orpiment), antimony (stibnite) = never for elixirs.",
              "Copper minerals (malachite, azurite, chrysocolla, turquoise) are toxic as dust and leach copper into water, polished or not.",
              "Uranium minerals (torbernite, autunite) are radioactive AND toxic.",
              "Indirect method = stone sealed in a separate container, never touching your drink.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Which mineral should NEVER be soaked in water you intend to drink?", options: [
              { id: "a", text: "Cinnabar", correct: true, explanation: "Correct — cinnabar is mercury sulfide and highly toxic." },
              { id: "b", text: "Clear quartz", correct: false, explanation: "Inert quartz is the safe choice." },
              { id: "c", text: "Plain glass", correct: false, explanation: "Glass is inert; the danger is toxic minerals." },
            ] },
            { id: "q2", type: "mcq", prompt: "The safe way to make 'crystal water' is…", options: [
              { id: "a", text: "Seal the stone in its own container", correct: true, explanation: "Right — the stone never contacts the water you drink." },
              { id: "b", text: "Drop any raw stone straight into your glass", correct: false, explanation: "Unsafe for toxic, soluble, or porous stones." },
              { id: "c", text: "Grind the stone up and stir in the powder", correct: false, explanation: "Never ingest mineral dust." },
            ] },
            { id: "q3", type: "true-false", prompt: "Galena is safe to handle freely and soak in drinking water.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — galena is lead sulfide; treat it with care and never soak it for drinking." },
              { id: "f", text: "False", correct: true, explanation: "Correct — galena contains lead and is a poisoning risk." },
            ] },
            { id: "q4", type: "mcq", prompt: "Torbernite and autunite carry an extra hazard beyond chemical toxicity. What is it?", options: [
              { id: "a", text: "They are radioactive", correct: true, explanation: "Correct — store away from living/sleeping areas and never cut casually." },
              { id: "b", text: "They are strongly magnetic", correct: false, explanation: "Magnetism isn't the hazard; radioactivity is." },
              { id: "c", text: "They glow, which is harmless", correct: false, explanation: "The issue is genuine radioactivity, not a harmless glow." },
            ] },
            { id: "q5", type: "mcq", prompt: "Aside from drinking it, a major way toxic minerals harm people is…", options: [
              { id: "a", text: "Breathing in the dust when they are cut or sanded", correct: true, explanation: "Right — powder is the most dangerous form; control dust." },
              { id: "b", text: "Looking at them for too long in normal light", correct: false, explanation: "Simply viewing a specimen isn't the hazard." },
              { id: "c", text: "Taking photographs of them with a flash", correct: false, explanation: "Photography poses no exposure risk." },
            ] },
            { id: "q6", type: "recall", prompt: "Which toxic heavy metal is found in the mineral galena?", options: [], answer: "lead", accept: ["pb"], explanation: "Galena is lead sulfide (PbS); never soak it in water you'll drink." },
          ],
        },
        {
          id: "l11-evidence",
          title: "Crystals as a practice",
          objective: "Understand crystal work as a practice of intention and ritual, and how to use it well.",
          estMinutes: 6,
          blocks: [
            { kind: "callout", tone: "tip", title: "The heart of the practice", text: "Crystal work is a practice of intention, focus, and meaning. A stone becomes an anchor for an aim you're holding — calm, courage, clarity — something you can see, carry, and return to. Worked this way, the value lives in the ritual and the attention it gathers, and many people find that genuinely steadying." },
            { kind: "callout", tone: "evidence", title: "What the research shows", text: "There's no evidence that crystals give off a healing energy or treat any illness. In a well-known experiment, psychologist Christopher French gave volunteers either real quartz or convincing glass fakes to hold while meditating, and both groups reported the same tingling and warmth. (It was presented at a conference rather than published in a journal, so treat it as an illustration.) What people felt came from expectation and focused attention, the placebo effect, which is real and can genuinely help you feel calmer. That's the honest reason a stone works well as a ritual anchor." },
            { kind: "callout", tone: "tip", title: "Quartz and real physics", text: "Some crystals (notably quartz) are genuinely piezoelectric — squeeze them and they produce a tiny voltage, which is why quartz keeps time in watches. It's a lovely reminder that these are remarkable natural objects with real, beautiful properties, quite apart from how you choose to work with them ritually." },
            { kind: "callout", tone: "tip", title: "Ritual and attention shape experience", text: "Expectation, ritual, and focused attention genuinely change subjective experience like calm and perceived sense of ease. That's exactly why a crystal makes such a good ritual or mindfulness anchor — a reminder to slow down, breathe, and set an intention. The benefit is in the practice you build around the stone." },
            { kind: "callout", tone: "safety", title: "The one firm line", text: "Never use a crystal in place of medical or mental-health care. The real danger isn't the stone — it's delay: choosing a gem over a doctor for a treatable condition. Enjoy crystals as ritual and as beautiful natural objects; see a professional for anything medical." },
            { kind: "callout", tone: "culture", title: "A respect note", text: "'Smudging' with white sage is rooted in Indigenous North American ceremony, and burning palo santo comes from Indigenous and folk traditions in South America. Both raise over-harvesting and appropriation concerns. Source respectfully, or use alternatives like incense or sound." },
            { kind: "keyfacts", items: [
              "Crystal work is a practice of intention, focus, and ritual.",
              "The stone is an anchor for your attention — the practice is where the value lives.",
              "Quartz's piezoelectricity is real, elegant physics and part of what makes these objects remarkable.",
              "Ritual and intention genuinely shape experience — and never replace medical care.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Crystal work is best understood as…", options: [
              { id: "a", text: "A practice of intention, focus and ritual", correct: true, explanation: "Correct — the stone anchors your attention, and the practice is where the value lives." },
              { id: "b", text: "A replacement for medical treatment", correct: false, explanation: "Never — crystals are not a substitute for medical care." },
              { id: "c", text: "A way to find out what is wrong", correct: false, explanation: "Diagnosis belongs to a clinician." },
            ] },
            { id: "q2", type: "mcq", prompt: "A healthy, grounded way to use crystals is…", options: [
              { id: "a", text: "As a reminder of something you intend", correct: true, explanation: "Yes — that captures the real strength of the practice and keeps it safe." },
              { id: "b", text: "As a replacement for treatment your doctor prescribed", correct: false, explanation: "Never — crystals are not a substitute for medical care." },
              { id: "c", text: "As a way to find out what illness you have", correct: false, explanation: "Crystals can't diagnose anything." },
            ] },
            { id: "q3", type: "true-false", prompt: "The strength of a crystal practice comes from the intention, ritual, and focus you bring to it.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — choosing a stone for a purpose and returning to it is where the practice works." },
              { id: "f", text: "False", correct: false, explanation: "Intention and ritual are exactly what give the practice its meaning." },
            ] },
            { id: "q4", type: "mcq", prompt: "Quartz's piezoelectricity (used in watches) tells us that…", options: [
              { id: "a", text: "Squeezing it makes a tiny voltage", correct: true, explanation: "Correct — it's genuine physics and part of what makes the mineral remarkable." },
              { id: "b", text: "Quartz is only ordinary glass", correct: false, explanation: "No — quartz is a crystalline mineral with real piezoelectric behavior." },
              { id: "c", text: "Quartz gives off radiation", correct: false, explanation: "Piezoelectricity has nothing to do with radioactivity." },
            ] },
            { id: "q5", type: "mcq", prompt: "What is the single most important safety rule when using crystals?", options: [
              { id: "a", text: "Never use them in place of real care", correct: true, explanation: "Right — the real risk is delaying real treatment." },
              { id: "b", text: "Always soak them in tap water before you start", correct: false, explanation: "Soaking can damage stones and is unsafe for toxic ones." },
              { id: "c", text: "Only ever buy the most expensive stones", correct: false, explanation: "Price has nothing to do with safety." },
            ] },
            { id: "q6", type: "true-false", prompt: "The placebo effect on subjective calm and perceived pain is a real, measurable psychological phenomenon.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — ritual and expectation genuinely shift subjective experience; that's why a crystal can be a useful mindfulness anchor." },
              { id: "f", text: "False", correct: false, explanation: "It is true — placebo effects on subjective measures are well documented." },
            ] },
          ],
        },
      ],
    },
  ],

  finalTest: [
    { id: "f1", lessonId: "l1-mineral-rock-crystal", type: "mcq", prompt: "What makes something a crystal?", options: [
      { id: "a", text: "Its atoms repeat in an orderly pattern", correct: true, explanation: "The pattern inside is the whole definition. Geologists call it a lattice." },
      { id: "b", text: "It is see-through and has a natural shine", correct: false, explanation: "Plenty of crystals are cloudy or dull, and window glass is clear without being one." },
      { id: "c", text: "It was made slowly by a living creature", correct: false, explanation: "That describes a pearl or coral. Minerals form without anything living." },
      { id: "d", text: "It is several minerals packed together", correct: false, explanation: "That is a rock, like granite." },
    ] },
    { id: "f2", lessonId: "l6-quartz-family", type: "mcq", prompt: "Clear quartz, amethyst and citrine are…", options: [
      { id: "a", text: "The same mineral in different colors", correct: true, explanation: "All three are quartz. Tiny traces of iron and natural radiation do the coloring." },
      { id: "b", text: "Three minerals that share a birthday month", correct: false, explanation: "Amethyst is February and citrine is November, and both of them are quartz." },
      { id: "c", text: "Three kinds of colored volcanic glass", correct: false, explanation: "Volcanic glass is obsidian, which has no crystal pattern at all." },
      { id: "d", text: "Softer relatives of the diamond", correct: false, explanation: "Diamond is pure carbon. Quartz is silicon and oxygen." },
    ] },
    { id: "f3", lessonId: "l3-mohs-hardness", type: "mcq", prompt: "On the Mohs scale, where do talc and diamond sit?", options: [
      { id: "a", text: "Talc is 1 and diamond is 10", correct: true, explanation: "Talc crumbles under a fingernail, and diamond scratches everything else." },
      { id: "b", text: "Talc is 10 and diamond is 1", correct: false, explanation: "The scale runs the other way, with the hardest mineral at the top." },
      { id: "c", text: "Both are 7, the same as quartz", correct: false, explanation: "Seven belongs to quartz. Talc and diamond are the two ends of the scale." },
      { id: "d", text: "Talc is 2 and diamond is 9", correct: false, explanation: "Those spots belong to gypsum, which is selenite, and to ruby and sapphire." },
    ] },
    { id: "f4", lessonId: "l6-quartz-family", type: "mcq", prompt: "Most of the citrine for sale started out as…", options: [
      { id: "a", text: "Amethyst that was heated", correct: true, explanation: "Heat turns purple amethyst yellow to orange. It is fine to sell as long as the shop says so." },
      { id: "b", text: "Topaz that was polished", correct: false, explanation: "Topaz is a different and harder mineral. It gets confused with citrine because both can be golden." },
      { id: "c", text: "Howlite that was dyed", correct: false, explanation: "Dyed howlite is usually sold as turquoise." },
      { id: "d", text: "Citrine, straight from a mine", correct: false, explanation: "Natural citrine exists, but it is fairly rare and usually a paler yellow." },
    ] },
    { id: "f5", lessonId: "l7-beyond-quartz", type: "mcq", prompt: "Why isn't obsidian a true crystal?", options: [
      { id: "a", text: "It cooled too fast to form a pattern", correct: true, explanation: "Lava that chills in a hurry turns to glass, so the atoms never line up." },
      { id: "b", text: "It is too dark for light to pass through", correct: false, explanation: "Color has nothing to do with it. Black tourmaline is dark and is a crystal." },
      { id: "c", text: "It is a mix of several different minerals", correct: false, explanation: "That would make it a rock. Obsidian is natural glass." },
      { id: "d", text: "It is made in factories, never in nature", correct: false, explanation: "Obsidian is completely natural. It comes from volcanoes." },
    ] },
    { id: "f6", lessonId: "l7-beyond-quartz", type: "mcq", prompt: "Why should you keep selenite away from water?", options: [
      { id: "a", text: "It is soft and slowly dissolves", correct: true, explanation: "Selenite is gypsum, a 2 on the hardness scale, and water wears it away." },
      { id: "b", text: "It rusts and stains your hands", correct: false, explanation: "Rust needs iron, and selenite has none. Pyrite is the one that breaks down in damp air." },
      { id: "c", text: "It soaks up water and swells", correct: false, explanation: "Selenite doesn't act like a sponge. It loses its surface instead." },
      { id: "d", text: "It gives off a harmful gas", correct: false, explanation: "Selenite isn't toxic. The water is a problem for the stone and not for you." },
    ] },
    { id: "f7", lessonId: "l5-history", type: "mcq", prompt: "Where does today's birthstone list come from?", options: [
      { id: "a", text: "A jewelers' group wrote it in 1912", correct: true, explanation: "The American jewelers' association set the list, and the trade has edited it several times since." },
      { id: "b", text: "Egyptian priests carved it into temples", correct: false, explanation: "Egypt loved its stones, but no temple had this list." },
      { id: "c", text: "Medieval doctors matched stones to months", correct: false, explanation: "Medieval books did give stones powers, but they are not the source of the modern list." },
      { id: "d", text: "Crystal healers agreed on it in the 1980s", correct: false, explanation: "The list was already about seventy years old by then." },
    ] },
    { id: "f8", lessonId: "l10-toxic-crystals", type: "mcq", prompt: "Which stone should never touch water you plan to drink?", options: [
      { id: "a", text: "Cinnabar", correct: true, explanation: "Cinnabar contains mercury, which is poisonous." },
      { id: "b", text: "Clear quartz", correct: false, explanation: "Clean clear quartz is one of the few stones that doesn't react with water." },
      { id: "c", text: "Amethyst", correct: false, explanation: "Amethyst is quartz, so poison isn't the worry. Sunlight is, because it fades." },
      { id: "d", text: "Rose quartz", correct: false, explanation: "This is quartz too. It is not on the toxic list." },
    ] },
    { id: "f9", lessonId: "l10-toxic-crystals", type: "mcq", prompt: "What is the safe way to make crystal water?", options: [
      { id: "a", text: "Seal the stone in its own glass jar inside the water", correct: true, explanation: "The stone never touches what you drink, so it can't leave anything behind." },
      { id: "b", text: "Rinse the stone well, then drop it in", correct: false, explanation: "Rinsing removes dust, but it doesn't stop a toxic stone from leaching." },
      { id: "c", text: "Boil the stone first to clean out any poison", correct: false, explanation: "Boiling kills germs. It can't remove metals like lead or mercury." },
      { id: "d", text: "Soak a polished stone instead of a raw one", correct: false, explanation: "Polishing doesn't help. Polished malachite still leaches copper." },
    ] },
    { id: "f10", lessonId: "l8-cleansing-charging", type: "mcq", prompt: "Which of these can fade if you leave it in the sun?", options: [
      { id: "a", text: "Amethyst", correct: true, explanation: "Sunlight slowly bleaches it. Rose quartz, citrine and fluorite can fade as well." },
      { id: "b", text: "Obsidian", correct: false, explanation: "Black volcanic glass keeps its color in the sun." },
      { id: "c", text: "Garnet", correct: false, explanation: "Garnet's color comes from the metals built into it, so light doesn't bleach it." },
      { id: "d", text: "Clear quartz", correct: false, explanation: "It has no color to lose, but keep a clear ball out of the sun because it can start a fire." },
    ] },
    { id: "f11", lessonId: "l11-evidence", type: "mcq", prompt: "In the French experiment, people held either real or fake crystals. What happened?", options: [
      { id: "a", text: "Both groups felt the same tingling", correct: true, explanation: "The feeling came from expecting it and paying attention, which is why a stone still works as a reminder." },
      { id: "b", text: "Only the people with real crystals felt anything", correct: false, explanation: "The fakes worked just as well, which is what made the study famous." },
      { id: "c", text: "Nobody in either group felt anything at all", correct: false, explanation: "Plenty of people felt warmth and tingling. It just didn't depend on the stone." },
      { id: "d", text: "People with real crystals got better faster", correct: false, explanation: "The study asked about sensations. It didn't test whether anyone got well." },
    ] },
    { id: "f12", lessonId: "l2-crystal-systems", type: "mcq", prompt: "Crystals are sorted into seven systems by…", options: [
      { id: "a", text: "The symmetry of the pattern inside", correct: true, explanation: "Cubic, hexagonal and the rest describe how the atoms are arranged." },
      { id: "b", text: "The color you see on the outside", correct: false, explanation: "Color can change with a trace of iron. The pattern inside doesn't." },
      { id: "c", text: "The country where they were first dug up", correct: false, explanation: "The same mineral has the same system wherever it is found." },
      { id: "d", text: "How hard they are on a scale of 1 to 10", correct: false, explanation: "That is the Mohs scale, which measures scratching." },
    ] },
    { id: "f13", lessonId: "l4-how-crystals-form", type: "mcq", prompt: "How do most quartz veins and geodes form?", options: [
      { id: "a", text: "Hot, mineral-rich water leaves them behind", correct: true, explanation: "The water moves through cracks and hollows, and the quartz settles out as it cools." },
      { id: "b", text: "Lava cools within a few minutes at the surface", correct: false, explanation: "Cooling that fast makes glass or crystals too small to see." },
      { id: "c", text: "Tiny sea creatures build them up over the years", correct: false, explanation: "Living things make shells, coral and pearls. Quartz grows without them." },
      { id: "d", text: "Ice squeezes sand until it turns clear", correct: false, explanation: "Pressure can turn sand into rock, but it doesn't fill a geode with points." },
    ] },
    { id: "f14", lessonId: "l9-buying-wisely", type: "true-false", prompt: "It is fine to buy a treated stone, as long as the seller tells you about the treatment.", options: [
      { id: "t", text: "True", correct: true, explanation: "Heating and dyeing are common. The trouble starts when nobody mentions it." },
      { id: "f", text: "False", correct: false, explanation: "Treated stones aren't fakes. What matters is that you know what you are paying for." },
    ] },
    { id: "f15", lessonId: "l11-evidence", type: "true-false", prompt: "There is strong scientific evidence that crystals heal illness.", options: [
      { id: "t", text: "True", correct: false, explanation: "No study has shown a crystal treating an illness." },
      { id: "f", text: "False", correct: true, explanation: "There is no good evidence for healing. The calm people feel comes from ritual and attention." },
    ] },
    { id: "f16", lessonId: "l11-evidence", type: "true-false", prompt: "A crystal can help you focus or calm down, even though it doesn't heal the body.", options: [
      { id: "t", text: "True", correct: true, explanation: "Holding something and slowing down can change how you feel. The stone is a reminder to do it." },
      { id: "f", text: "False", correct: false, explanation: "Ritual and attention do affect mood, so a stone can be useful without any healing power." },
    ] },
    { id: "f17", lessonId: "l14-real-synthetic-fake", type: "mcq", prompt: "What is a lab-grown ruby?", options: [
      { id: "a", text: "A real ruby that people grew", correct: true, explanation: "It is the same mineral, corundum, with the same hardness. It just didn't come from a mine." },
      { id: "b", text: "Red glass cut to look like a ruby", correct: false, explanation: "That is an imitation. Glass is a different material and much softer." },
      { id: "c", text: "A pale ruby that was dyed darker", correct: false, explanation: "That is a treated stone, which starts out in the ground." },
      { id: "d", text: "Ruby dust pressed together with glue", correct: false, explanation: "That is called reconstituted stone." },
    ] },
    { id: "f18", lessonId: "l14-real-synthetic-fake", type: "mcq", prompt: "What is an imitation gemstone?", options: [
      { id: "a", text: "A different material that looks like the gem", correct: true, explanation: "Glass sold as ruby and cubic zirconia sold as diamond are the usual ones." },
      { id: "b", text: "The same mineral, grown by people in a lab", correct: false, explanation: "That is a synthetic stone, and it is the real mineral." },
      { id: "c", text: "A mined gem that has been heated for color", correct: false, explanation: "That is a treated stone. It is still the gem it says it is." },
      { id: "d", text: "A mined gem with a small flaw inside it", correct: false, explanation: "Small flaws are normal, and they often mean the stone is natural." },
    ] },
    { id: "f19", lessonId: "l13-color-fluorescence", type: "mcq", prompt: "Why do some stones glow under a blacklight?", options: [
      { id: "a", text: "They turn invisible UV light into light you can see", correct: true, explanation: "Certain atoms take in the UV and give it back as color." },
      { id: "b", text: "They store up sunlight and let it out after dark", correct: false, explanation: "The glow here happens while the lamp is on. No sunshine needs saving up." },
      { id: "c", text: "They get warm under the lamp and start to shine", correct: false, explanation: "Heat has nothing to do with it. The stones stay cool." },
      { id: "d", text: "They have been painted with a glowing coating", correct: false, explanation: "Some fakes are coated, but fluorite and others glow all by themselves." },
    ] },
    { id: "f20", lessonId: "l10-toxic-crystals", type: "mcq", prompt: "Torbernite and autunite are both a pretty green or yellow. What is the danger?", options: [
      { id: "a", text: "They contain uranium and are radioactive", correct: true, explanation: "They are toxic as well, so collectors keep them out of bedrooms and never cut them." },
      { id: "b", text: "They catch fire if they are left in the sun", correct: false, explanation: "The stone that can start a fire is a clear ball, because it focuses sunlight." },
      { id: "c", text: "They are sharp enough to cut your fingers", correct: false, explanation: "They are actually quite soft and crumbly." },
      { id: "d", text: "They dissolve skin if you hold them too long", correct: false, explanation: "They don't burn on contact. The harm comes from radiation, dust and swallowing." },
    ] },
    { id: "f21", lessonId: "l12-birthstones", type: "mcq", prompt: "Ruby and sapphire are the same mineral. Which one?", options: [
      { id: "a", text: "Corundum", correct: true, explanation: "Red corundum is called ruby, and every other color is called sapphire." },
      { id: "b", text: "Beryl", correct: false, explanation: "Beryl gives us emerald and aquamarine." },
      { id: "c", text: "Quartz", correct: false, explanation: "Quartz gives us amethyst and citrine." },
      { id: "d", text: "Feldspar", correct: false, explanation: "Feldspar gives us moonstone and labradorite." },
    ] },
    { id: "f22", lessonId: "l6-quartz-family", type: "mcq", prompt: "Agate, carnelian and jasper are quartz too. What makes them different from a clear point?", options: [
      { id: "a", text: "Their crystals are too small to see", correct: true, explanation: "The family name is chalcedony. The chemistry is the same and the grains are tiny." },
      { id: "b", text: "They were melted and cooled into glass", correct: false, explanation: "Glass has no crystals of any size. These have millions of small ones." },
      { id: "c", text: "They were grown in a lab and dyed", correct: false, explanation: "Some agate is dyed, but the stones themselves come from the ground." },
      { id: "d", text: "They are much softer than other quartz", correct: false, explanation: "They are about as hard as a quartz point, close to 7." },
    ] },
    { id: "f23", lessonId: "l4-how-crystals-form", type: "mcq", prompt: "Melted rock cools very slowly, deep underground. What do you get?", options: [
      { id: "a", text: "Bigger crystals", correct: true, explanation: "Slow cooling gives the atoms time to line up, so the crystals grow large." },
      { id: "b", text: "Smooth, dark glass", correct: false, explanation: "Glass is what you get when it cools in a hurry." },
      { id: "c", text: "No crystals at all", correct: false, explanation: "It is the opposite. Time is what crystals need most." },
      { id: "d", text: "Layers of soft salt", correct: false, explanation: "Salt forms when salty water dries up." },
    ] },
    { id: "f24", lessonId: "l3-mohs-hardness", type: "true-false", prompt: "A hard stone is also a stone that won't break.", options: [
      { id: "t", text: "True", correct: false, explanation: "Hard only means it resists scratches. A diamond can still chip if you hit it the wrong way." },
      { id: "f", text: "False", correct: true, explanation: "Scratching and breaking are different. Jade is softer than quartz and much harder to break." },
    ] },
    { id: "f25", lessonId: "l11-evidence", type: "true-false", prompt: "The most important rule is to never use a crystal instead of medical care.", options: [
      { id: "t", text: "True", correct: true, explanation: "The stone itself is rarely the danger. Waiting too long to see a doctor is." },
      { id: "f", text: "False", correct: false, explanation: "This is the one firm rule. Enjoy the stone, and take medical worries to a professional." },
    ] },
  ],
};
