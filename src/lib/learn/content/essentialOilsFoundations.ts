import type { Course } from "../types";

/** FLAGSHIP #7 — Essential oils, taught evidence-first and safety-first. */
export const essentialOilsFoundations: Course = {
  id: "essential-oils-foundations",
  domain: "essential-oils",
  title: "Essential Oils: Safe & Effective Use",
  subtitle: "Aromatherapy done responsibly",
  level: "foundations",
  icon: "🪔",
  summary:
    "Understand what essential oils are, what aromatherapy can and can't do, and how to dilute and use them safely around people and pets — with the math, the methods, and the honest evidence.",
  estMinutes: 70,
  status: "published",
  passThreshold: 0.8,
  finalTestSize: 12,
  safetyNote:
    "Essential oils must be diluted, some are phototoxic (citrus + sun), and many are toxic to cats and dogs. Never ingest without expert guidance. Not a substitute for medical care.",

  outline: [
    { module: "Basics", lessons: ["What essential oils are", "Carriers & dilution", "Dilution math made simple", "Methods: diffusion, topical & inhalation"] },
    { module: "Common Oils", lessons: ["Lavender & peppermint", "Tea tree, eucalyptus & citrus", "Quality, adulteration & the 'therapeutic grade' myth"] },
    { module: "Safety First", lessons: ["Phototoxicity & the sun", "Skin sensitization & patch testing", "\"Hot\" oils & where never to apply", "Oils toxic to cats & dogs", "Pregnancy, children & special cautions"] },
  ],

  modules: [
    {
      id: "m1",
      title: "Basics",
      lessons: [
        {
          id: "l1-what-they-are",
          title: "What essential oils are",
          objective: "Explain what an essential oil is and how it's made.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "An essential oil is a highly concentrated, volatile extract of a plant's aromatic compounds — the 'essence' of its scent. 'Essential' refers to that essence, not to the oil being necessary or nutritionally essential. Unlike a fixed (fatty) oil such as olive or almond, an essential oil evaporates and leaves no greasy stain; it is really a mixture of dozens to hundreds of small aromatic molecules." },
            { kind: "text", text: "Most are made by steam distillation; citrus oils are usually cold-pressed from the peel. Because they're concentrated, a tiny amount represents a large quantity of plant material — a single drop of rose oil takes a few hundred grams of petals (often quoted as about 60 roses). That concentration is exactly why oils must be respected and diluted." },
            { kind: "callout", tone: "history", title: "An old craft, a modern word", text: "Distillation of aromatic plants is ancient — refined by Persian scholars like Ibn Sina (Avicenna) around 1000 CE. But the word 'aromatherapy' is less than a century old: French chemist René-Maurice Gattefossé put it on the cover of his 1937 book, Aromathérapie, after years of studying oils like lavender." },
            { kind: "callout", tone: "evidence", title: "Chemistry, not magic", text: "An oil's effects come from its chemistry: terpenes, esters, aldehydes, phenols and the like. The same molecules that make an oil smell pleasant can also irritate skin, react with sunlight, or harm pets — which is why 'natural' tells you nothing about 'safe.'" },
            { kind: "keyfacts", items: [
              "Essential oils are concentrated, volatile aromatic plant extracts — not fatty oils.",
              "Most are steam-distilled; citrus oils are cold-pressed from the peel.",
              "A single oil is a complex mix of many active chemical compounds.",
              "Concentrated = potent — they are not 'gentle because natural.'",
            ] },
            { kind: "table", headers: ["Term", "What it means"], rows: [
              ["Volatile", "Evaporates readily — gives the scent and means it won't leave a fatty stain"],
              ["Carrier (fixed) oil", "A non-volatile fatty oil used to dilute, e.g. jojoba, almond"],
              ["Distillation", "Steam separates the aromatic compounds from plant material"],
              ["Cold-pressing", "Mechanical squeezing of citrus peel — keeps reactive compounds"],
            ] },
            { kind: "sort", prompt: "Does it vanish or stay greasy?", instructions: "Picture a drop on paper, then tap", groups: [
              { name: "Evaporates", items: ["Lavender", "Lemon", "Peppermint"] },
              { name: "Leaves a greasy spot", items: ["Jojoba", "Sweet almond", "Olive"] },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "An essential oil is…", options: [
              { id: "a", text: "The scent of a plant in concentrated form", correct: true, explanation: "Correct — the plant's aromatic 'essence,' highly concentrated." },
              { id: "b", text: "A fat that your body needs from food", correct: false, explanation: "No — 'essential' here means essence, not dietary necessity." },
              { id: "c", text: "A tea that has been watered down", correct: false, explanation: "It's the opposite — highly concentrated." },
              { id: "d", text: "One single, pure chemical compound", correct: false, explanation: "No — each oil is a mix of many compounds." },
            ] },
            { id: "q2", type: "mcq", prompt: "Most essential oils are produced by…", options: [
              { id: "a", text: "Steam that carries off the scent", correct: true, explanation: "Yes — distillation, with citrus cold-pressed from peel." },
              { id: "b", text: "Freezing the whole plant until it breaks", correct: false, explanation: "That's not how oils are extracted." },
              { id: "c", text: "Adding chemicals to a bowl of water", correct: false, explanation: "They're physically extracted from plants." },
            ] },
            { id: "q4", type: "mcq", prompt: "How does an essential oil differ from a carrier oil like almond?", options: [
              { id: "a", text: "It evaporates, and a carrier oil stays put", correct: true, explanation: "Correct — essential oils evaporate and leave no greasy stain." },
              { id: "b", text: "It is the same thing with a different label on it", correct: false, explanation: "No — carriers are fatty oils used to dilute." },
              { id: "c", text: "It is weaker, because carriers are concentrated", correct: false, explanation: "It's the reverse — essential oils are the concentrated ones." },
            ] },
            { id: "q3", type: "true-false", prompt: "Because essential oils are natural, they are automatically gentle and safe.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — they're concentrated and potent; natural ≠ safe." },
              { id: "f", text: "False", correct: true, explanation: "Correct — concentration demands respect and dilution." },
            ] },
            { id: "q5", type: "recall", prompt: "What single word describes an oil that evaporates readily and gives off scent?", options: [], answer: "volatile", accept: ["volatile", "volatility"], explanation: "Volatile compounds evaporate at room temperature — the source of an oil's aroma." },
          ],
        },
        {
          id: "l2-dilution",
          title: "Carriers & dilution",
          objective: "Apply safe dilution ratios for topical use and choose an appropriate carrier oil.",
          estMinutes: 6,
          blocks: [
            { kind: "callout", tone: "safety", title: "Dilute before skin contact", text: "Almost all essential oils should be diluted in a carrier oil (like jojoba, sweet almond, or fractionated coconut) before they touch skin. Applying them 'neat' (undiluted) risks irritation, burns, and sensitization — and the damage can be permanent." },
            { kind: "callout", tone: "safety", title: "Not straight into the bath", text: "Drops of essential oil float on bathwater and land on your skin at full strength, where they can burn. Mix them into a carrier oil or an unscented bath product first, keep to the same dilution you would use on skin, and mind the tub, because oil makes it slippery." },
            { kind: "text", text: "A carrier oil is a non-volatile fatty oil that 'carries' a few drops of essential oil across a larger area of skin, slowing absorption and reducing irritation. Water is not a carrier — oil and water don't mix, so a drop of essential oil floating on water stays full-strength where it touches you." },
            { kind: "table", headers: ["Carrier oil", "Why people choose it"], rows: [
              ["Jojoba", "Technically a liquid wax; long shelf life, resists going rancid"],
              ["Fractionated coconut", "Light, non-greasy, very stable and long-lasting"],
              ["Sweet almond", "Inexpensive, mild; avoid with nut allergies"],
              ["Grapeseed", "Light and cheap, but oxidizes faster"],
            ] },
            { kind: "table", headers: ["Who", "Typical dilution"], rows: [
              ["Adults, general use", "1–3% (≈ 6–18 drops per ounce of carrier)"],
              ["Adults, body massage / larger area", "Often 1% to keep total exposure low"],
              ["Children, elderly, sensitive skin, face", "0.5–1% or lower"],
              ["Babies / infants under 2", "Avoid most oils — check a professional first"],
            ] },
            { kind: "callout", tone: "tip", title: "Always patch test", text: "Before using a new oil or blend, apply a small diluted amount to your inner forearm and wait 24 hours to check for a reaction. A reaction now is far better than one over a large area later." },
            { kind: "callout", tone: "evidence", title: "More is not better", text: "A higher concentration doesn't give a stronger 'benefit' — it mostly raises the odds of irritation and sensitization. The lowest effective dilution is the safest one." },
            { kind: "match", prompt: "How strong should it be?", instructions: "Tap who each mix is for", pairs: [
              { cue: "A grown-up's arm", match: "1% to 3%" },
              { cue: "A big back massage", match: "About 1%, because it covers so much skin" },
              { cue: "A child or a sensitive face", match: "Between half a percent and 1%" },
              { cue: "A baby under two", match: "None, unless a professional says so" },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "A typical dilution for general adult topical use is…", options: [
              { id: "a", text: "1–3% in a carrier oil", correct: true, explanation: "Correct — roughly 6–18 drops per ounce." },
              { id: "b", text: "100% (undiluted)", correct: false, explanation: "Never — neat application risks irritation/sensitization." },
              { id: "c", text: "50%", correct: false, explanation: "Far too strong for skin." },
              { id: "d", text: "Whatever smells strongest", correct: false, explanation: "Strength of scent is not a safety guide." },
            ] },
            { id: "q2", type: "mcq", prompt: "For children and sensitive skin, you should use…", options: [
              { id: "a", text: "A lower dilution (≤1%)", correct: true, explanation: "Yes — go gentler, and check oils are age-appropriate." },
              { id: "b", text: "A higher dilution than adults", correct: false, explanation: "The opposite — lower." },
              { id: "c", text: "The same as adults always", correct: false, explanation: "Children need extra caution." },
            ] },
            { id: "q4", type: "mcq", prompt: "Why is water NOT a substitute for a carrier oil?", options: [
              { id: "a", text: "Oil floats on it at full strength", correct: true, explanation: "Correct — only a fatty carrier actually disperses the oil." },
              { id: "b", text: "Water makes the essential oil stronger", correct: false, explanation: "It doesn't strengthen them; it just fails to dilute them." },
              { id: "c", text: "It is one, and it works perfectly well", correct: false, explanation: "It isn't — oils float on water undispersed." },
            ] },
            { id: "q3", type: "true-false", prompt: "You should patch test a new oil before broader use.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — apply diluted to the forearm and wait 24h." },
              { id: "f", text: "False", correct: false, explanation: "Patch testing is an important safety step." },
            ] },
            { id: "q5", type: "recall", prompt: "Fill in the blank: essential oils should always be ______ in a carrier oil before skin contact.", options: [], answer: "diluted", accept: ["diluted", "dilute"], explanation: "Dilution in a carrier oil is the core rule of safe topical use." },
          ],
        },
        {
          id: "l3-dilution-math",
          title: "Dilution math made simple",
          objective: "Calculate how many drops of essential oil to add for a target dilution percentage.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "Dilution percentage is just the share of essential oil in the finished blend. The handy rule of thumb: there are about 20 drops of essential oil in 1 mL. So a 1% dilution is roughly 1 drop per 5 mL of carrier; double the drops to get 2%, and so on." },
            { kind: "callout", tone: "tip", title: "The drop rule", text: "For a 1% dilution, use about 1 drop of essential oil per 5 mL of carrier oil. 2% ≈ 2 drops per 5 mL. 3% ≈ 3 drops per 5 mL. (1 teaspoon ≈ 5 mL; 1 fluid ounce ≈ 30 mL.)" },
            { kind: "table", headers: ["Carrier amount", "1%", "2%", "3%"], rows: [
              ["5 mL (1 tsp)", "1 drop", "2 drops", "3 drops"],
              ["15 mL (1 tbsp)", "3 drops", "6 drops", "9 drops"],
              ["30 mL (1 oz)", "6 drops", "12 drops", "18 drops"],
            ] },
            { kind: "text", text: "Worked example: you want a 2% face serum in 10 mL of jojoba. 10 mL ÷ 5 = 2, and 2 × 2 drops = 4 drops total. For sensitive facial skin many people would drop to 1% (just 2 drops in 10 mL) instead." },
            { kind: "callout", tone: "safety", title: "Drops aren't exact — round down", text: "Drop size varies with the oil's viscosity and the orifice reducer, so treat drop counts as approximate. When in doubt, round down: under-diluting a little is far safer than over-diluting. Phototoxic and 'hot' oils have their own hard limits, covered later." },
            { kind: "match", prompt: "Count the drops", instructions: "Tap the mix that needs each amount", pairs: [
              { cue: "1 teaspoon at 1%", match: "1 drop" },
              { cue: "1 tablespoon at 1%", match: "3 drops" },
              { cue: "1 tablespoon at 2%", match: "6 drops" },
              { cue: "1 ounce at 2%", match: "12 drops" },
              { cue: "1 ounce at 3%", match: "18 drops" },
            ] },
            { kind: "keyfacts", items: [
              "~20 drops of essential oil ≈ 1 mL.",
              "1% ≈ 1 drop per 5 mL of carrier.",
              "Multiply drops by the percentage you want.",
              "Drop size varies — round down when unsure.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Roughly how many drops of essential oil are in 1 mL?", options: [
              { id: "a", text: "About 20", correct: true, explanation: "Correct — the standard rule of thumb is ~20 drops per mL." },
              { id: "b", text: "About 2", correct: false, explanation: "Far too few." },
              { id: "c", text: "About 200", correct: false, explanation: "Far too many." },
            ] },
            { id: "q2", type: "mcq", prompt: "For a 2% dilution in 30 mL (1 oz) of carrier, you'd add about…", options: [
              { id: "a", text: "12 drops", correct: true, explanation: "Correct — 6 drops per ounce is 1%, so 2% is 12." },
              { id: "b", text: "2 drops", correct: false, explanation: "That would be far below 1%." },
              { id: "c", text: "30 drops", correct: false, explanation: "That's well above 2%." },
              { id: "d", text: "60 drops", correct: false, explanation: "That would be roughly 10% — far too strong." },
            ] },
            { id: "q3", type: "mcq", prompt: "If a drop count comes out between two numbers, the safer choice is to…", options: [
              { id: "a", text: "Round down", correct: true, explanation: "Correct — under-diluting slightly is safer than over-diluting." },
              { id: "b", text: "Round up", correct: false, explanation: "That pushes concentration higher — riskier." },
              { id: "c", text: "Double it for good measure", correct: false, explanation: "Never — more is not better." },
            ] },
            { id: "q4", type: "true-false", prompt: "A higher dilution percentage simply gives a stronger benefit with no added risk.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — it mainly raises irritation and sensitization risk." },
              { id: "f", text: "False", correct: true, explanation: "Correct — the lowest effective dilution is the safest." },
            ] },
          ],
        },
        {
          id: "l4-methods",
          title: "Methods: diffusion, topical & inhalation",
          objective: "Compare diffusion, topical, and direct inhalation, and explain why ingestion is discouraged.",
          estMinutes: 5,
          blocks: [
            { kind: "flip", prompt: "Four ways people use oils", instructions: "Turn each one to see if it is a good idea", cards: [
              { img: "/rituals/tier1-rain-ritual.webp", name: "Air", label: "Good idea", title: "Let it drift around the room", caption: "Run a diffuser for half an hour with a window open, then give the air a break." },
              { img: "/rituals/tier0-sun-on-skin.webp", name: "Fabric", label: "Good idea", title: "Put one drop on something soft", caption: "A tissue or a scarf works well. Breathe it in, and keep the damp spot off your skin." },
              { img: "/rituals/tier2-crystal-bath.webp", name: "Bath", label: "Only if it is mixed first", title: "Don't drip it straight in", caption: "Oil floats, so it lands on you at full strength. Mix it into a carrier oil or an unscented bath product first." },
              { img: "/rituals/tier1-glass-of-water.webp", name: "Drink", label: "Bad idea", title: "Please don't drink it", caption: "Oil doesn't mix with water, so it can burn your mouth and your gut. Some oils are poisonous in small amounts." },
            ] },
            { kind: "table", headers: ["Method", "How to do it safely"], rows: [
              ["Diffusion (room inhalation)", "Use a diffuser in a ventilated room, in intervals (e.g. 30–60 min on/off), not continuously"],
              ["Direct inhalation", "A drop on a tissue or a personal inhaler held near the nose — keep it off skin and out of eyes"],
              ["Topical (on skin)", "Always diluted in a carrier; patch test; avoid eyes and mucous membranes"],
              ["Ingestion (swallowing)", "Discouraged — only under qualified professional guidance"],
            ] },
            { kind: "callout", tone: "evidence", title: "Match the method to the goal", text: "Inhalation (diffusion or a tissue) is the gentlest route and best for mood and a fresh-smelling room. Topical use suits localized aims like a diluted massage blend. There is no everyday reason to swallow essential oils." },
            { kind: "callout", tone: "safety", title: "Diffuser cautions", text: "Diffuse intermittently in a room people and pets can leave; continuous diffusion in a sealed space can trigger headaches, nausea, or breathing irritation — especially for children, pets, and those with asthma. Clean water diffusers regularly to avoid mold." },
            { kind: "callout", tone: "safety", title: "Don't ingest casually", text: "Swallowing essential oils can irritate or damage the mouth, throat, and gut, and even small amounts of some oils are toxic. Never drink them or add them to water without expert supervision, and keep all oils away from children and pets." },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "When diffusing essential oils, you should…", options: [
              { id: "a", text: "Run it for a while, then give the air a break", correct: true, explanation: "Yes — give the air a break and ventilate." },
              { id: "b", text: "Leave it running nonstop in a sealed room", correct: false, explanation: "That over-concentrates the air and can irritate." },
              { id: "c", text: "Point the mist straight at a baby or a pet", correct: false, explanation: "Never — they're far more sensitive." },
            ] },
            { id: "q2", type: "mcq", prompt: "Ingesting essential oils is…", options: [
              { id: "a", text: "Best avoided without expert guidance", correct: true, explanation: "Correct — it carries real risk of harm." },
              { id: "b", text: "Always safe when it is mixed into water", correct: false, explanation: "No — oils don't mix with water and can harm the gut." },
              { id: "c", text: "Recommended as part of a daily routine", correct: false, explanation: "Definitely not." },
            ] },
            { id: "q4", type: "mcq", prompt: "The gentlest route for a simple mood lift or fresh room is…", options: [
              { id: "a", text: "Breathing it in from a tissue", correct: true, explanation: "Correct — inhalation is the lowest-exposure method." },
              { id: "b", text: "Drinking a few drops in a glass of water", correct: false, explanation: "Ingestion is discouraged and risky." },
              { id: "c", text: "Rubbing the undiluted oil on your skin", correct: false, explanation: "Neat topical use risks irritation and sensitization." },
            ] },
            { id: "q3", type: "true-false", prompt: "Topical oils should be kept away from the eyes and mucous membranes.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — they can burn sensitive tissue." },
              { id: "f", text: "False", correct: false, explanation: "Keep them well away from eyes and mucous membranes." },
            ] },
            { id: "q5", type: "recall", prompt: "Essential oils should never be taken how (the route to avoid)?", options: [], answer: "ingested", accept: ["ingested", "ingestion", "internally", "swallowed", "orally", "by mouth", "eaten", "drunk"], explanation: "Never ingest essential oils without qualified professional guidance — swallowing them can damage the mouth, throat, and gut." },
          ],
        },
      ],
    },
    {
      id: "m2",
      title: "Common Oils",
      lessons: [
        {
          id: "l4-lavender-peppermint",
          title: "Lavender & peppermint",
          objective: "Summarize the evidence and cautions for lavender and peppermint.",
          estMinutes: 5,
          blocks: [
            { kind: "table", headers: ["Oil", "Used for", "Evidence"], rows: [
              ["Lavender", "Relaxation, sleep, anxiety", "Modest evidence (inhaled and a standardized oral form) for anxiety/sleep"],
              ["Peppermint", "Alertness, tension headache, nausea", "Some evidence for tension headache and alertness; peppermint capsules (not the oil neat) studied for IBS"],
            ] },
            { kind: "callout", tone: "evidence", title: "What 'modest evidence' means", text: "Lavender is among the most-studied oils. Inhaled lavender and a standardized oral capsule (Silexan, a pharmaceutical product made and dosed under controlled conditions, not a bottle of lavender oil) show small effects on anxiety and sleep quality in some trials. That's genuinely promising for relaxation — but it is symptom support, not a treatment for an anxiety disorder or insomnia diagnosis." },
            { kind: "callout", tone: "history", title: "Gattefossé's burn", text: "The founding aromatherapy legend has chemist René-Maurice Gattefossé plunging a burned hand into lavender oil. The story is often embellished, but it cemented lavender as the field's signature oil — and a reminder that anecdotes are where evidence starts, not where it ends." },
            { kind: "callout", tone: "safety", title: "Peppermint caution", text: "Keep peppermint and other menthol-rich oils away from the faces of infants and young children — menthol and 1,8-cineole can slow or affect their breathing. Peppermint is also toxic to cats and a known skin irritant if used too strong (more on both later)." },
            { kind: "sort", prompt: "Lavender or peppermint?", instructions: "Tap the one that fits", groups: [
              { name: "Lavender", items: ["Winding down at night", "Mild worry"] },
              { name: "Peppermint", items: ["A sleepy afternoon", "A tension headache", "Keep it off a baby's face"] },
            ] },
            { kind: "keyfacts", items: [
              "Lavender: best-supported oil for relaxation, sleep, and mild anxiety — supportive, not curative.",
              "Peppermint: studied for tension headache (applied diluted to the temples) and alertness.",
              "Neither is a substitute for medical treatment.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Lavender oil has modest evidence for…", options: [
              { id: "a", text: "Anxiety and sleep", correct: true, explanation: "Correct — its best-supported uses." },
              { id: "b", text: "Curing infections", correct: false, explanation: "Not its evidence base." },
              { id: "c", text: "Healing broken bones", correct: false, explanation: "No evidence for that." },
              { id: "d", text: "Reversing diabetes", correct: false, explanation: "No — it doesn't treat disease." },
            ] },
            { id: "q2", type: "mcq", prompt: "Peppermint oil should be kept away from…", options: [
              { id: "a", text: "The faces of babies and small children", correct: true, explanation: "Yes — menthol can affect their breathing." },
              { id: "b", text: "The hands and feet of healthy adults", correct: false, explanation: "Adults can use it diluted and sensibly." },
              { id: "c", text: "Any kind of diffuser, in any room", correct: false, explanation: "It can be diffused sensibly (just not toward babies/pets)." },
            ] },
            { id: "q4", type: "mcq", prompt: "Peppermint applied to the temples is sometimes used for…", options: [
              { id: "a", text: "Tension headache (diluted)", correct: true, explanation: "Correct — there's some evidence for tension-type headache." },
              { id: "b", text: "Curing migraines permanently", correct: false, explanation: "No — it's symptom support at best." },
              { id: "c", text: "Replacing pain medication", correct: false, explanation: "Never a substitute for medical care." },
            ] },
            { id: "q3", type: "true-false", prompt: "Aromatherapy with lavender is a proven cure for medical conditions.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — the evidence is modest and symptom-focused, not curative." },
              { id: "f", text: "False", correct: true, explanation: "Correct — it can help relaxation, not cure disease." },
            ] },
          ],
        },
        {
          id: "l5-tea-tree-citrus",
          title: "Tea tree, eucalyptus & citrus",
          objective: "Recall key uses and cautions for tea tree, eucalyptus, and citrus oils.",
          estMinutes: 5,
          blocks: [
            { kind: "table", headers: ["Oil", "Used for", "Key caution"], rows: [
              ["Tea tree", "Topical antimicrobial (acne, skin)", "Never ingest — toxic if swallowed; highly toxic to pets"],
              ["Eucalyptus", "Congestion, fresh scent", "Strong (1,8-cineole); keep from young children's faces; toxic to pets"],
              ["Citrus (lemon, bergamot, lime)", "Uplifting mood, fresh scent", "Cold-pressed citrus is phototoxic in sun (next lesson)"],
            ] },
            { kind: "callout", tone: "evidence", title: "Tea tree, honestly", text: "Tea tree (melaleuca) has real, if modest, topical antimicrobial evidence — it's been studied for mild acne and minor skin infections, usually diluted. But it must never be swallowed; even small amounts ingested have caused poisoning, especially in children." },
            { kind: "callout", tone: "safety", title: "Eucalyptus and small children", text: "Eucalyptus and rosemary are rich in 1,8-cineole, which can trigger breathing problems in infants and young children if applied near the face or used too strong. Keep them off children's faces and out of their chest rubs unless a product is specifically formulated and age-appropriate." },
            { kind: "callout", tone: "evidence", title: "What aromatherapy can do", text: "At best, these oils offer modest, mostly short-term effects — fresher air, a mood lift, mild symptom relief. They are not treatments for disease and cannot replace antibiotics or other medicine." },
            { kind: "sort", prompt: "Which bottle would you reach for?", instructions: "Tap what each oil is usually used for", groups: [
              { name: "A stuffy nose", items: ["Eucalyptus"] },
              { name: "Spots on your skin", items: ["Tea tree"] },
              { name: "A lift in mood", items: ["Lemon", "Bergamot"] },
              { name: "Winding down", items: ["Lavender", "Chamomile"] },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Tea tree oil…", options: [
              { id: "a", text: "Can help skin, but is poisonous to swallow", correct: true, explanation: "Correct — useful on skin, toxic if swallowed." },
              { id: "b", text: "Is safe to drink once a day, in a little water", correct: false, explanation: "No — it's toxic if ingested." },
              { id: "c", text: "Cures infections inside the body when swallowed", correct: false, explanation: "Never ingest it." },
              { id: "d", text: "Has no safety warnings that you need to know", correct: false, explanation: "It is toxic if swallowed and dangerous to pets." },
            ] },
            { id: "q2", type: "mcq", prompt: "Aromatherapy's realistic benefits are…", options: [
              { id: "a", text: "Small and short, like a lift in your mood", correct: true, explanation: "Yes — helpful but not curative." },
              { id: "b", text: "Large enough to cure serious diseases", correct: false, explanation: "It can't do that." },
              { id: "c", text: "Strong enough to replace your medicine", correct: false, explanation: "Never a substitute for medical care." },
            ] },
            { id: "q4", type: "mcq", prompt: "Which compound makes eucalyptus risky near young children's faces?", options: [
              { id: "a", text: "1,8-cineole", correct: true, explanation: "Correct — cineole can cause breathing problems in small children." },
              { id: "b", text: "Plain water", correct: false, explanation: "Water isn't the concern." },
              { id: "c", text: "Vitamin C from fruit", correct: false, explanation: "Not present in any meaningful sense here." },
            ] },
            { id: "q3", type: "true-false", prompt: "Cold-pressed citrus oils need special care around sun exposure.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — they're phototoxic (covered next)." },
              { id: "f", text: "False", correct: false, explanation: "They are phototoxic and need sun caution." },
            ] },
            { id: "q5", type: "recall", prompt: "Tea tree oil is useful on skin but must never be done what to it?", options: [], answer: "ingested", accept: ["ingested", "swallowed", "ingestion", "eaten", "drunk", "taken internally", "ingest"], explanation: "Tea tree is topical-only; swallowing it has caused serious poisoning, especially in children." },
          ],
        },
        {
          id: "l7-quality",
          title: "Quality, adulteration & the 'therapeutic grade' myth",
          objective: "Judge essential-oil quality and recognize the 'therapeutic grade' marketing claim.",
          estMinutes: 6,
          blocks: [
            { kind: "callout", tone: "evidence", title: "There is no official 'grade'", text: "Phrases like 'therapeutic grade,' 'CPTG,' or 'medical grade' are marketing terms. No government body or independent standard certifies essential oils as a medical 'grade.' A high price and a confident label do not guarantee purity or safety." },
            { kind: "text", text: "Essential oils are commonly adulterated — stretched with cheaper oils, synthetic aroma chemicals, or vegetable oil — because pure oils are expensive to produce. Adulteration can change an oil's chemistry, making it more irritating or unpredictable, and it can hide what you're actually putting on your skin or breathing." },
            { kind: "list", ordered: false, items: [
              "Look for the Latin botanical name (e.g. Lavandula angustifolia), not just 'lavender.'",
              "Look for the country of origin and ideally the extraction method.",
              "Reputable sellers can provide a batch GC/MS report (a chemical fingerprint of the oil).",
              "Be wary of identical low prices across very different oils — true rose or melissa cannot be cheap.",
              "'100% pure' on the label is unverified marketing on its own.",
            ] },
            { kind: "callout", tone: "history", title: "Why the hype exists", text: "Much essential-oil marketing comes from multi-level-marketing companies whose claims (curing illness, ingesting oils, 'grades') outrun the evidence. Treat dramatic health claims and pressure to ingest as red flags, not selling points." },
            { kind: "callout", tone: "safety", title: "Storage protects quality", text: "Store oils in dark glass, tightly capped, away from heat and light. Oxidized (old, off-smelling) oils — especially citrus and pine — are more likely to irritate and sensitize skin. Most oils keep 1–3 years; citrus oils oxidize faster." },
            { kind: "sort", prompt: "Proof or just a promise?", instructions: "Tap what each label is worth", groups: [
              { name: "Real information", items: ["The Latin plant name", "A lab report for the batch", "How it was extracted"] },
              { name: "Only advertising", items: ["Therapeutic grade", "100% pure", "Medical grade"] },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "'Therapeutic grade' on an essential-oil label means…", options: [
              { id: "a", text: "Nothing official, because it is only advertising", correct: true, explanation: "Correct — there is no regulated grading standard." },
              { id: "b", text: "A government agency approved it as a medicine", correct: false, explanation: "No such certification exists." },
              { id: "c", text: "The oil is guaranteed to be pure and safe", correct: false, explanation: "The phrase guarantees nothing." },
            ] },
            { id: "q2", type: "mcq", prompt: "A genuine sign of a quality oil is…", options: [
              { id: "a", text: "A Latin plant name and a batch lab report", correct: true, explanation: "Correct — botanical name plus a chemical report shows transparency." },
              { id: "b", text: "The words '100% pure' and nothing else", correct: false, explanation: "That's unverified marketing." },
              { id: "c", text: "A very low price on every oil they sell", correct: false, explanation: "Suspiciously cheap oils are often adulterated." },
            ] },
            { id: "q3", type: "mcq", prompt: "Adulteration of essential oils can…", options: [
              { id: "a", text: "Make the oil harsher on your skin", correct: true, explanation: "Correct — fillers and synthetics alter how an oil behaves on skin." },
              { id: "b", text: "Make every oil safer than it was before", correct: false, explanation: "It does the opposite — it hides what you're using." },
              { id: "c", text: "Change nothing that you would ever notice", correct: false, explanation: "It can meaningfully change safety and quality." },
            ] },
            { id: "q4", type: "true-false", prompt: "A high price and a 'medical grade' label prove an oil is pure and safe.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — neither price nor label guarantees purity." },
              { id: "f", text: "False", correct: true, explanation: "Correct — judge by botanical name, origin, and testing instead." },
            ] },
            { id: "q5", type: "true-false", prompt: "Oxidized, off-smelling oils are more likely to irritate and sensitize skin.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — discard old, oxidized oils, especially citrus and pine." },
              { id: "f", text: "False", correct: false, explanation: "Oxidation increases irritation and sensitization risk." },
            ] },
          ],
        },
      ],
    },
    {
      id: "m3",
      title: "Safety First",
      lessons: [
        {
          id: "l6-phototoxicity",
          title: "Phototoxicity & the sun",
          objective: "Explain phototoxicity and which citrus oils require sun caution.",
          estMinutes: 6,
          blocks: [
            { kind: "callout", tone: "safety", title: "What phototoxicity is", text: "Some cold-pressed citrus oils contain compounds called furanocoumarins (notably bergapten) that react with UV light. After the oil is on skin, sun or a tanning bed can trigger burns, blistering, or long-lasting dark patches — sometimes hours after application, on skin that felt fine." },
            { kind: "text", text: "The classic culprit is bergamot; its furanocoumarin bergapten is so reactive that bergamot was once a sunscreen ingredient before its risk was understood. This is why the safe topical limits below are far lower than ordinary dilution percentages." },
            { kind: "table", headers: ["Oil (cold-pressed)", "Max skin dilution before sun", "Then avoid sun for"], rows: [
              ["Bergamot", "~0.4%", "12–18 hours"],
              ["Lime (cold-pressed)", "~0.7%", "12–18 hours"],
              ["Lemon (cold-pressed)", "~2%", "12–18 hours"],
              ["Grapefruit", "~4%", "12–18 hours"],
              ["Sweet orange", "Not phototoxic", "—"],
            ] },
            { kind: "callout", tone: "tip", title: "The easy outs", text: "Steam-distilled citrus oils, and bergamot labelled 'FCF' (furanocoumarin-free / bergapten-free), are essentially non-phototoxic. Oils used only in a diffuser — never on skin — aren't a phototoxic risk. If you do apply a phototoxic oil topically, keep that skin covered or out of the sun for 12–18 hours." },
            { kind: "callout", tone: "evidence", title: "Not every citrus is a culprit", text: "Phototoxicity depends on the specific oil and how it was made. Cold-pressed bergamot, lime, lemon, and bitter orange are the main concerns; steam-distilled versions and sweet orange are low-risk. When in doubt, check the bottle for 'expressed/cold-pressed' versus 'steam-distilled.'" },
            { kind: "sort", prompt: "Can you wear it in the sun?", instructions: "Tap what each oil on your skin means", groups: [
              { name: "Stay covered", items: ["Pressed bergamot", "Pressed lime", "Pressed lemon"] },
              { name: "Sun is fine", items: ["Sweet orange", "Bergamot marked FCF", "Steam-distilled lime"] },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Phototoxicity from citrus oils causes…", options: [
              { id: "a", text: "Burns or dark patches once the sun hits it", correct: true, explanation: "Correct — a reaction with sunlight." },
              { id: "b", text: "A safe and even tan, without any burning", correct: false, explanation: "No — it causes damage, not safe tanning." },
              { id: "c", text: "Nothing that you would ever notice", correct: false, explanation: "It's a real skin hazard." },
              { id: "d", text: "Instant protection from the sun", correct: false, explanation: "The opposite — it makes UV damage worse." },
            ] },
            { id: "q2", type: "mcq", prompt: "Which is essentially NON-phototoxic?", options: [
              { id: "a", text: "Any citrus oil used only in a diffuser", correct: true, explanation: "Right — the reaction only happens when the oil is on your skin." },
              { id: "b", text: "Pressed bergamot, dabbed on your neck", correct: false, explanation: "That's one of the most phototoxic." },
              { id: "c", text: "Pressed lime, rubbed into your hands", correct: false, explanation: "Also phototoxic." },
            ] },
            { id: "q4", type: "mcq", prompt: "Which compound is mainly responsible for bergamot's phototoxicity?", options: [
              { id: "a", text: "Bergapten", correct: true, explanation: "Correct — bergapten reacts with UV light on the skin." },
              { id: "b", text: "Menthol, as in mint", correct: false, explanation: "Menthol is a peppermint compound, unrelated here." },
              { id: "c", text: "Vitamin D, as in milk", correct: false, explanation: "Not involved in phototoxicity." },
            ] },
            { id: "q3", type: "true-false", prompt: "After applying a phototoxic citrus oil to skin, you should keep that skin out of the sun for several hours.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — roughly 12–18 hours." },
              { id: "f", text: "False", correct: false, explanation: "Sun exposure is exactly the risk to avoid." },
            ] },
            { id: "q5", type: "recall", prompt: "What family of UV-reactive compounds makes cold-pressed citrus oils phototoxic?", options: [], answer: "furanocoumarins", accept: ["furanocoumarins", "furanocoumarin", "furocoumarins", "furocoumarin", "bergapten"], explanation: "Furanocoumarins such as bergapten react with UV light, causing burns and dark patches." },
          ],
        },
        {
          id: "l7-sensitization",
          title: "Skin sensitization & patch testing",
          objective: "Explain sensitization and how to reduce the risk.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Sensitization is when repeated exposure trains your immune system to react to an oil — so a substance you once tolerated suddenly triggers rashes or allergy-like responses, sometimes permanently. It's different from simple irritation: irritation happens immediately to almost anyone at high enough strength, while sensitization is a learned allergic response unique to you that can flare from then on, even at tiny doses." },
            { kind: "table", headers: ["", "Irritation", "Sensitization"], rows: [
              ["What it is", "Direct chemical irritation of skin", "Immune system 'learns' to react (allergy)"],
              ["Who", "Anyone, if oil is strong enough", "Only people who become sensitized"],
              ["Onset", "Usually quick, on contact", "Builds over repeated exposures"],
              ["Reversible?", "Settles once oil is removed", "Often long-lasting or permanent"],
            ] },
            { kind: "callout", tone: "safety", title: "Lower the risk", text: "Always dilute, always patch test new oils, don't use the same oil at high strength every day, and discard oxidized (old, off-smelling) oils — oxidized citrus, pine, and tea tree oils are especially prone to sensitizing skin." },
            { kind: "callout", tone: "tip", title: "Known sensitizers to handle gently", text: "Oxidized citrus and pine, oakmoss, cinnamon bark, clove, lemongrass, and ylang-ylang are among the more sensitizing oils. Rotate oils, keep dilutions low, and store everything in dark glass away from heat to slow oxidation." },
            { kind: "sort", prompt: "Irritated or allergic?", instructions: "Tap what each one describes", groups: [
              { name: "Irritation", items: ["Stings right away", "Settles once it is washed off"] },
              { name: "Allergy", items: ["Builds up over many uses", "Flares from one tiny drop"] },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Sensitization is…", options: [
              { id: "a", text: "Your body learning to react to an oil", correct: true, explanation: "Correct — and it can be long-lasting." },
              { id: "b", text: "An oil slowly getting stronger as it gets older", correct: false, explanation: "No — it's an immune reaction in you, not the oil." },
              { id: "c", text: "A harmless reaction that always goes away", correct: false, explanation: "It can be persistent." },
            ] },
            { id: "q2", type: "mcq", prompt: "Which reduces sensitization risk?", options: [
              { id: "a", text: "Diluting, patch testing and changing oils often", correct: true, explanation: "Yes — all good habits." },
              { id: "b", text: "Using the same undiluted oil every single day", correct: false, explanation: "That increases the risk." },
              { id: "c", text: "Keeping your old oils for years to come", correct: false, explanation: "Oxidized oils sensitize more." },
            ] },
            { id: "q4", type: "mcq", prompt: "How does sensitization differ from simple irritation?", options: [
              { id: "a", text: "It is an allergy, so it can last for years", correct: true, explanation: "Correct — that's the key distinction." },
              { id: "b", text: "It is exactly the same thing with a longer name", correct: false, explanation: "No — one is immune-mediated, the other direct." },
              { id: "c", text: "It fades within the hour, and irritation never does", correct: false, explanation: "It's the reverse." },
            ] },
            { id: "q3", type: "true-false", prompt: "Oxidized (old, off-smelling) citrus and pine oils are more likely to sensitize skin.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — discard them." },
              { id: "f", text: "False", correct: false, explanation: "They are more sensitizing — discard them." },
            ] },
          ],
        },
        {
          id: "l10-hot-oils",
          title: "\"Hot\" oils & where never to apply",
          objective: "Identify 'hot' oils and the body areas where oils should never be applied.",
          estMinutes: 5,
          blocks: [
            { kind: "callout", tone: "safety", title: "What a 'hot' oil is", text: "'Hot' oils cause a burning or stinging sensation on skin even when diluted, because compounds like cinnamaldehyde, eugenol, and carvacrol activate the body's heat/pain receptors. They include cinnamon bark, clove, oregano, thyme, and lemongrass, with peppermint giving a related cooling-then-stinging effect." },
            { kind: "table", headers: ["Hot oil", "Active compound", "Rough dermal max"], rows: [
              ["Cinnamon bark", "Cinnamaldehyde", "~0.07%"],
              ["Oregano", "Carvacrol", "~1%"],
              ["Clove bud", "Eugenol", "~0.5%"],
              ["Thyme (thymol)", "Thymol", "~1.3%"],
              ["Lemongrass", "Citral", "~0.7%"],
            ] },
            { kind: "callout", tone: "tip", title: "If a hot oil stings your skin", text: "Plain water on its own doesn't mix with oil and tends to spread it. Instead, wipe off what you can, smooth on more carrier oil to dilute and lift it, wipe again, then wash the area with mild soap and water. If the skin blisters or the burning doesn't settle, call poison control or a doctor." },
            { kind: "callout", tone: "safety", title: "Never apply oils to these areas", text: "Keep essential oils away from the eyes and the delicate skin around them, inside the ears, the nostrils, and other mucous membranes (mouth, genitals). Never put oils in the eyes or ears. If oil gets in an eye, poison centers advise rinsing it right away under gently running lukewarm water for 15 minutes, then calling poison control, and seeing a doctor if pain, redness or blurred vision continues." },
            { kind: "sort", prompt: "Hot or gentle?", instructions: "All of these still get diluted. Tap where each belongs", groups: [
              { name: "Hot", items: ["Cinnamon bark", "Oregano", "Clove", "Thyme"] },
              { name: "Gentler", items: ["Lavender", "Chamomile"] },
            ] },
            { kind: "keyfacts", items: [
              "Hot oils (cinnamon, clove, oregano, thyme, lemongrass) need very low dilutions.",
              "To remove a stinging oil from skin, lift it with carrier oil, then wash with soap and water.",
              "Oil in an eye: rinse with running water for 15 minutes and call poison control.",
              "Never apply oils to eyes, ears, nostrils, or other mucous membranes.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "A 'hot' essential oil is one that…", options: [
              { id: "a", text: "Burns or stings, even when diluted", correct: true, explanation: "Correct — cinnamon, clove, oregano and similar oils." },
              { id: "b", text: "Has been warmed up before you use it", correct: false, explanation: "It refers to the skin sensation, not temperature." },
              { id: "c", text: "Is popular with everyone this season", correct: false, explanation: "No — 'hot' describes the irritant heat effect." },
            ] },
            { id: "q2", type: "mcq", prompt: "If a hot oil is stinging your skin, you should…", options: [
              { id: "a", text: "Lift it off with carrier oil, then wash", correct: true, explanation: "Correct — oil dissolves oil, and soap clears what's left. Plain water alone doesn't." },
              { id: "b", text: "Splash it with plain cold water and nothing else", correct: false, explanation: "Plain water doesn't mix with oil and can spread it." },
              { id: "c", text: "Add a stronger oil on top to cancel it out", correct: false, explanation: "That makes it worse." },
            ] },
            { id: "q3", type: "mcq", prompt: "Compared with most oils, hot oils like cinnamon bark need…", options: [
              { id: "a", text: "A much weaker mix, often under 1%", correct: true, explanation: "Correct — cinnamon bark caps around 0.07%." },
              { id: "b", text: "A stronger mix than usual", correct: false, explanation: "The opposite — they're far more irritating." },
              { id: "c", text: "No carrier oil at all", correct: false, explanation: "Never neat — they can burn skin." },
            ] },
            { id: "q4", type: "true-false", prompt: "Essential oils can be safely placed directly in the eyes or ears.", options: [
              { id: "t", text: "True", correct: false, explanation: "Never — keep oils away from eyes, ears, and mucous membranes." },
              { id: "f", text: "False", correct: true, explanation: "Correct — never put oils in eyes or ears." },
            ] },
            { id: "q5", type: "recall", prompt: "To remove an essential oil that's stinging your skin, you add more ______ oil (not water).", options: [], answer: "carrier", accept: ["carrier", "carrier oil", "fixed", "vegetable", "fatty"], explanation: "Carrier (fatty) oil dilutes and lifts the essential oil; then wash with mild soap and water. Plain water alone won't mix with it. (Eyes are different: rinse an eye with running water.)" },
          ],
        },
        {
          id: "l8-pets",
          title: "Oils toxic to cats & dogs",
          objective: "Recognize which oils endanger pets and how to keep them safe.",
          estMinutes: 6,
          blocks: [
            { kind: "callout", tone: "safety", title: "Cats are especially vulnerable", text: "Cats lack key liver enzymes (glucuronyl transferases) needed to process many essential-oil compounds, especially phenols and the citrus compound d-limonene, so oils can build up to toxic levels. Dogs are somewhat more tolerant but still at real risk — and birds and small pets are extremely sensitive to airborne oils." },
            { kind: "text", text: "Pets are exposed three ways: licking spilled or applied oil, getting it on fur or paws (which they then groom off and swallow), and inhaling heavy diffuser output in a space they can't leave. Cats also self-groom constantly, so anything on their coat ends up ingested." },
            { kind: "table", headers: ["Risky for pets", "Includes"], rows: [
              ["Especially toxic", "Tea tree (melaleuca), wintergreen, pennyroyal, pine, sweet birch, citrus / d-limonene"],
              ["Also risky", "Peppermint, eucalyptus, clove, cinnamon, thyme, oregano, ylang-ylang"],
            ] },
            { kind: "callout", tone: "evidence", title: "Tea tree is a documented danger", text: "Tea tree oil poisoning in cats and dogs is well documented — even a small amount applied to skin or licked has caused tremors, weakness, and collapse. It is one of the clearest examples of 'natural' not meaning 'safe' for animals." },
            { kind: "callout", tone: "tip", title: "Keep pets safe", text: "Never apply essential oils to pets, don't let them lick or walk through oil, and store oils out of reach. If you diffuse, keep it short, in a well-ventilated room the pet can freely leave (or can't get into), with the diffuser where it can't be knocked over. The ASPCA advises not diffusing at all in a home with birds, and skipping diffusers for any pet with a history of breathing problems. Signs of poisoning — drooling, vomiting, tremors, wobbliness, difficulty breathing, lethargy — mean call a vet or pet poison line immediately and bring the bottle." },
            { kind: "sort", prompt: "Would the cat approve?", instructions: "Tap where each habit belongs", groups: [
              { name: "Safe habit", items: ["A door left open", "Short diffuser sessions", "Bottles in a closed cupboard"] },
              { name: "Not safe", items: ["A drop on the collar", "Tea tree on an itchy spot", "A diffuser running all day"] },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Why are cats especially vulnerable to essential oils?", options: [
              { id: "a", text: "Their liver can't break many of them down", correct: true, explanation: "Correct — so oils can reach toxic levels." },
              { id: "b", text: "They are allergic to every kind of strong smell", correct: false, explanation: "It's a metabolism issue, not a smell allergy." },
              { id: "c", text: "They aren't, because only dogs are at risk", correct: false, explanation: "Cats are actually more vulnerable than dogs." },
              { id: "d", text: "Their fur keeps the oil from reaching them", correct: false, explanation: "Oil on fur is groomed off and swallowed." },
            ] },
            { id: "q2", type: "mcq", prompt: "Which oil is notably toxic to pets?", options: [
              { id: "a", text: "Tea tree (melaleuca)", correct: true, explanation: "Yes — one of the most dangerous for cats and dogs." },
              { id: "b", text: "None — all oils are pet-safe", correct: false, explanation: "Many oils are dangerous to pets." },
              { id: "c", text: "Only synthetic oils", correct: false, explanation: "Natural oils like tea tree are the concern." },
            ] },
            { id: "q3", type: "mcq", prompt: "To keep pets safe you should…", options: [
              { id: "a", text: "Keep oils off them, and let them leave the room", correct: true, explanation: "Correct — ventilation and an escape route, never on the animal." },
              { id: "b", text: "Rub a well-diluted oil into their fur", correct: false, explanation: "Never apply oils to pets." },
              { id: "c", text: "Diffuse a lot with them in a closed room", correct: false, explanation: "That's dangerous for pets." },
            ] },
            { id: "q4", type: "true-false", prompt: "Because cats groom themselves, oil that lands on their fur can end up swallowed.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — grooming turns skin contact into ingestion." },
              { id: "f", text: "False", correct: false, explanation: "Grooming means fur contact becomes ingestion." },
            ] },
            { id: "q5", type: "recall", prompt: "Name one species that is especially vulnerable to essential-oil toxicity due to a missing liver enzyme.", options: [], answer: "cats", accept: ["cats", "cat", "felines", "feline"], explanation: "Cats lack glucuronyl transferase enzymes, so many oil compounds accumulate to toxic levels." },
          ],
        },
        {
          id: "l9-special-cautions",
          title: "Pregnancy, children & special cautions",
          objective: "Apply extra caution for vulnerable groups and frame oils honestly.",
          estMinutes: 5,
          blocks: [
            { kind: "callout", tone: "safety", title: "Extra-careful groups", text: "Pregnancy and breastfeeding, infants and young children, people with asthma or epilepsy, and anyone on medication should be extra cautious — some oils are contraindicated for these groups. When in doubt, check with a doctor or a qualified aromatherapist before use." },
            { kind: "table", headers: ["Group", "Key cautions"], rows: [
              ["Pregnancy / breastfeeding", "Use sparingly if at all; avoid oils like wintergreen, birch, pennyroyal, sage, hyssop, camphor, and others — check first"],
              ["Infants under 2", "Avoid most oils on skin entirely; very gentle, distant diffusion at most"],
              ["Children", "Lower dilutions (≤1%); avoid peppermint, eucalyptus, rosemary near the face"],
              ["Asthma / respiratory", "Strong aromas can trigger bronchospasm — introduce cautiously, ventilate"],
              ["Epilepsy", "Avoid oils high in camphor/eucalyptol (e.g. rosemary, eucalyptus, sage) — possible seizure risk"],
              ["Blood thinners, aspirin allergy", "Avoid wintergreen and sweet birch (methyl salicylate, an aspirin-like compound); clove may also add to blood thinners"],
            ] },
            { kind: "callout", tone: "safety", title: "Wintergreen and birch: the most dangerous common oils", text: "Wintergreen and sweet birch oils are almost pure methyl salicylate, the same family as aspirin but far more concentrated. A teaspoon swallowed can kill a small child. They also interact with blood thinners and are unsafe with an aspirin allergy or in pregnancy. Most home users are better off not keeping them at all." },
            { kind: "callout", tone: "safety", title: "Children aren't small adults", text: "Children have thinner skin, faster absorption, and developing airways. Use the lowest dilutions, prefer gentle oils (like lavender or chamomile, sparingly), keep diffusion light and intermittent, and store every bottle locked away, because poison centers get many calls about children swallowing essential oils. If a child swallows any, call poison control right away, even if they seem fine. Don't make them vomit, and have the bottle with you." },
            { kind: "callout", tone: "tip", title: "The honest bottom line", text: "Used sensibly — diluted, ventilated, away from eyes, pets, and vulnerable people — essential oils can be a pleasant support for mood and relaxation. They are not a treatment for disease and never a substitute for medical care. If a symptom is serious or persistent, see a clinician." },
            { kind: "match", prompt: "Who needs which warning?", instructions: "Tap the person each one is for", pairs: [
              { cue: "Someone with asthma", match: "A strong scent can set off an attack" },
              { cue: "Someone with epilepsy", match: "Skip rosemary, sage and eucalyptus" },
              { cue: "Someone on blood thinners", match: "Skip wintergreen and sweet birch" },
              { cue: "A baby under two", match: "Keep nearly all oils off the skin" },
              { cue: "Someone who is pregnant", match: "Check with your doctor before using any" },
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Who should be extra cautious with essential oils?", options: [
              { id: "a", text: "Pregnant people and young children", correct: true, explanation: "Correct — some oils are contraindicated for these groups." },
              { id: "b", text: "Nobody, because oils are safe for everyone", correct: false, explanation: "Several groups need caution." },
              { id: "c", text: "Only people who work as aromatherapists", correct: false, explanation: "It's the vulnerable groups who need extra care." },
            ] },
            { id: "q2", type: "mcq", prompt: "The honest role of essential oils is…", options: [
              { id: "a", text: "A pleasant and careful way to relax", correct: true, explanation: "Yes — supportive, not curative." },
              { id: "b", text: "A replacement for treatment", correct: false, explanation: "Never a substitute for medical care." },
              { id: "c", text: "A cure for a serious disease", correct: false, explanation: "They don't cure disease." },
            ] },
            { id: "q4", type: "mcq", prompt: "For young children, the safest approach is…", options: [
              { id: "a", text: "Weaker mixes, and bottles locked away", correct: true, explanation: "Correct — children absorb more and are at high poisoning risk." },
              { id: "b", text: "The same oils and strengths that adults use", correct: false, explanation: "Children need extra caution." },
              { id: "c", text: "Strong oils rubbed on the chest and face", correct: false, explanation: "Avoid peppermint/eucalyptus near a child's face." },
            ] },
            { id: "q3", type: "true-false", prompt: "When unsure about an oil's safety for a vulnerable group, you should check with a professional first.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — when in doubt, ask." },
              { id: "f", text: "False", correct: false, explanation: "Checking first is the safe choice." },
            ] },
            { id: "q5", type: "mcq", prompt: "Which oil is almost pure methyl salicylate, so that a teaspoon swallowed can kill a small child?", options: [
              { id: "a", text: "Wintergreen", correct: true, explanation: "Correct — wintergreen (and sweet birch) are aspirin-like and among the most dangerous oils to keep at home." },
              { id: "b", text: "Lavender", correct: false, explanation: "Lavender is one of the gentler oils, though it still shouldn't be swallowed." },
              { id: "c", text: "Sweet orange", correct: false, explanation: "Sweet orange isn't the methyl salicylate oil; it's wintergreen." },
            ] },
          ],
        },
      ],
    },
  ],

  finalTest: [
    { id: "f1", lessonId: "l1-what-they-are", type: "mcq", prompt: "What is an essential oil?", options: [
      { id: "a", text: "The strong scent of a plant in a bottle", correct: true, explanation: "It is a concentrated extract that evaporates quickly. A single drop can stand for a lot of plant." },
      { id: "b", text: "An oil your body needs, like omega-3", correct: false, explanation: "Essential means essence here. You don't need it in your diet." },
      { id: "c", text: "A tea made from flowers and then dried", correct: false, explanation: "A tea is mostly water. These oils hold almost none." },
      { id: "d", text: "Any oil with perfume added to it", correct: false, explanation: "That is a scented oil. An essential oil comes out of the plant itself." },
    ] },
    { id: "f2", lessonId: "l1-what-they-are", type: "mcq", prompt: "How are most essential oils made?", options: [
      { id: "a", text: "Steam carries the scent out of the plant", correct: true, explanation: "This is called distillation. Citrus is the exception, because its peel is pressed." },
      { id: "b", text: "Flowers are frozen and then crushed", correct: false, explanation: "Freezing doesn't separate the scent from the plant." },
      { id: "c", text: "Leaves are soaked in olive oil for weeks", correct: false, explanation: "That makes an infused oil, which is much milder." },
      { id: "d", text: "Petals are left to ferment in a jar", correct: false, explanation: "Fermenting makes alcohol. It isn't how these oils are made." },
    ] },
    { id: "f3", lessonId: "l2-dilution", type: "mcq", prompt: "You are an adult mixing an oil for your skin. How strong should it be?", options: [
      { id: "a", text: "About 1% to 3%", correct: true, explanation: "That is roughly 6 to 18 drops in an ounce of carrier oil." },
      { id: "b", text: "About 25%", correct: false, explanation: "That is far too strong and can burn. Stay at 3% or under." },
      { id: "c", text: "Half and half", correct: false, explanation: "At 50% you risk a burn and a lasting allergy." },
      { id: "d", text: "Straight from the bottle", correct: false, explanation: "Undiluted oil can burn, and the damage can be permanent." },
    ] },
    { id: "f4", lessonId: "l9-special-cautions", type: "mcq", prompt: "How should you change the mix for a child?", options: [
      { id: "a", text: "Make it weaker, at 1% or less", correct: true, explanation: "Their skin is thinner and takes in more. Under age two, skip most oils and ask first." },
      { id: "b", text: "Keep it the same as for an adult", correct: false, explanation: "Children aren't small adults. The same mix hits them harder." },
      { id: "c", text: "Make it stronger so it lasts longer", correct: false, explanation: "A stronger mix only raises the chance of a reaction." },
      { id: "d", text: "Skip the carrier and use a drop", correct: false, explanation: "Undiluted oil is the riskiest way to use it, on anyone." },
    ] },
    { id: "f5", lessonId: "l4-methods", type: "mcq", prompt: "Is it all right to swallow essential oils?", options: [
      { id: "a", text: "No, unless a qualified professional guides you", correct: true, explanation: "They can burn your mouth and gut, and some are poisonous in small amounts." },
      { id: "b", text: "Yes, as long as you stir a drop into water", correct: false, explanation: "Oil floats on water, so the drop reaches your mouth at full strength." },
      { id: "c", text: "Yes, if the label says therapeutic grade", correct: false, explanation: "No official body gives out that grade. It is advertising." },
      { id: "d", text: "Yes, because they come from real plants", correct: false, explanation: "Many poisons come from real plants too." },
    ] },
    { id: "f6", lessonId: "l4-lavender-peppermint", type: "mcq", prompt: "What is lavender best supported for?", options: [
      { id: "a", text: "Relaxing and sleeping a little better", correct: true, explanation: "The effects are modest, and they are some of the best studied in aromatherapy." },
      { id: "b", text: "Clearing an infection from the inside", correct: false, explanation: "No essential oil does that. See a doctor for an infection." },
      { id: "c", text: "Waking you up before a workout", correct: false, explanation: "People reach for peppermint for that." },
      { id: "d", text: "Curing an anxiety disorder for good", correct: false, explanation: "It can take the edge off. It isn't a treatment for a disorder." },
    ] },
    { id: "f7", lessonId: "l5-tea-tree-citrus", type: "mcq", prompt: "What is the one firm rule about tea tree oil?", options: [
      { id: "a", text: "Never swallow it", correct: true, explanation: "Even small amounts have poisoned people, mostly children. Keep it for the skin, diluted." },
      { id: "b", text: "Never use it on skin", correct: false, explanation: "Diluted tea tree is used on the skin for mild acne and small infections." },
      { id: "c", text: "Never store it in the dark", correct: false, explanation: "Dark glass is the best place for it, because light makes it go off." },
      { id: "d", text: "Never mix it with a carrier", correct: false, explanation: "You should always mix it with a carrier oil first." },
    ] },
    { id: "f8", lessonId: "l6-phototoxicity", type: "mcq", prompt: "You put bergamot oil on your arm and go out in the sun. What could happen?", options: [
      { id: "a", text: "A burn or a dark patch on that spot", correct: true, explanation: "It can show up hours later. Keep that skin covered for 12 to 18 hours." },
      { id: "b", text: "A deeper and more even tan", correct: false, explanation: "It burns in patches. There is no safe tan here." },
      { id: "c", text: "Nothing, because the oil blocks the sun", correct: false, explanation: "Bergamot makes skin more sensitive to the sun, not less." },
      { id: "d", text: "A stronger smell and nothing more", correct: false, explanation: "The smell isn't the issue. A chemical in the oil reacts with sunlight." },
    ] },
    { id: "f9", lessonId: "l6-phototoxicity", type: "mcq", prompt: "Which of these is safe to use before a sunny walk?", options: [
      { id: "a", text: "Lemon oil in a diffuser", correct: true, explanation: "The reaction only happens when the oil is on your skin." },
      { id: "b", text: "Pressed bergamot on your neck", correct: false, explanation: "This is the most reactive of them all." },
      { id: "c", text: "Pressed lime on your wrists", correct: false, explanation: "Lime is one of the main causes of these burns." },
      { id: "d", text: "Undiluted lemon on your arms", correct: false, explanation: "Pressed lemon on skin reacts with sun, and it should never go on undiluted." },
    ] },
    { id: "f10", lessonId: "l7-sensitization", type: "mcq", prompt: "What does it mean to become sensitized to an oil?", options: [
      { id: "a", text: "Your body has learned to react to it", correct: true, explanation: "It works like an allergy. It can come back with even a tiny amount, and it may never leave." },
      { id: "b", text: "You can smell it from farther away", correct: false, explanation: "This is about your immune system. Your nose isn't involved." },
      { id: "c", text: "The oil has grown stronger with age", correct: false, explanation: "Old oil is more likely to cause it, but the change is in you." },
      { id: "d", text: "You need more of it to feel the effect", correct: false, explanation: "Using more is what often starts the problem." },
    ] },
    { id: "f11", lessonId: "l8-pets", type: "mcq", prompt: "Why are cats in more danger from oils than people are?", options: [
      { id: "a", text: "Their liver can't break many of them down", correct: true, explanation: "They are missing an enzyme, so the oil builds up. They also lick whatever lands on their fur." },
      { id: "b", text: "Their fur soaks up oil and never lets it go", correct: false, explanation: "Fur does catch oil, and then they lick it off. The danger is what happens inside." },
      { id: "c", text: "Their sense of smell is too sharp for it", correct: false, explanation: "Strong smells do bother cats, but the real danger is poisoning." },
      { id: "d", text: "They sleep too much to notice a bad smell", correct: false, explanation: "They notice. They just can't process what they breathe and lick." },
    ] },
    { id: "f12", lessonId: "l8-pets", type: "mcq", prompt: "Which oil is well known for poisoning cats and dogs?", options: [
      { id: "a", text: "Tea tree", correct: true, explanation: "Even a little on the skin has caused shaking and collapse. Call a vet right away." },
      { id: "b", text: "Jojoba", correct: false, explanation: "Jojoba is a carrier. It isn't an essential oil." },
      { id: "c", text: "Sweet almond", correct: false, explanation: "This is a carrier oil too, used to dilute the strong ones." },
      { id: "d", text: "Olive", correct: false, explanation: "This is the cooking oil. It isn't on the list of toxic essential oils." },
    ] },
    { id: "f13", lessonId: "l8-pets", type: "mcq", prompt: "You love your diffuser and you have a dog. What is the safest habit?", options: [
      { id: "a", text: "Short sessions, with a door left open", correct: true, explanation: "The dog can walk away and the air stays fresh. Skip it completely if you have birds." },
      { id: "b", text: "A few drops on the dog's collar instead", correct: false, explanation: "Never put oils on a pet. They lick them, and the skin takes them in." },
      { id: "c", text: "All day, but only on the lowest setting", correct: false, explanation: "Even a low setting builds up when it never stops." },
      { id: "d", text: "A closed room, so the scent stays put", correct: false, explanation: "A pet that can't leave has to keep breathing it in." },
    ] },
    { id: "f14", lessonId: "l5-tea-tree-citrus", type: "mcq", prompt: "What can aromatherapy really do for you?", options: [
      { id: "a", text: "Lift your mood or help you unwind for a while", correct: true, explanation: "The effects are small and short, and that can still be a nice evening." },
      { id: "b", text: "Take the place of a medicine you don't like", correct: false, explanation: "Talk to your doctor before you change a medicine." },
      { id: "c", text: "Find out what is wrong before a doctor can", correct: false, explanation: "A scent can't diagnose anything." },
      { id: "d", text: "Cure an illness if you use enough of it", correct: false, explanation: "Using more only raises the risk of harm." },
    ] },
    { id: "f15", lessonId: "l2-dilution", type: "true-false", prompt: "Dilute an oil and test it on a small patch of skin before you use it.", options: [
      { id: "t", text: "True", correct: true, explanation: "Put a little on your inner arm and wait 24 hours." },
      { id: "f", text: "False", correct: false, explanation: "Skipping the test means finding out on a much bigger patch of skin." },
    ] },
    { id: "f16", lessonId: "l9-special-cautions", type: "true-false", prompt: "Essential oils can replace medical care.", options: [
      { id: "t", text: "True", correct: false, explanation: "They can make a hard day smell better. They can't treat a disease." },
      { id: "f", text: "False", correct: true, explanation: "Enjoy them for comfort, and see a doctor for anything serious or lasting." },
    ] },
    { id: "f17", lessonId: "l3-dilution-math", type: "mcq", prompt: "About how many drops of essential oil are in 1 mL?", options: [
      { id: "a", text: "20", correct: true, explanation: "It is a rule of thumb, because thick oils fall in bigger drops." },
      { id: "b", text: "2", correct: false, explanation: "Two drops is about a tenth of a milliliter." },
      { id: "c", text: "100", correct: false, explanation: "That would fill about 5 mL, or a teaspoon." },
      { id: "d", text: "200", correct: false, explanation: "That would fill about 10 mL, which is a whole small bottle." },
    ] },
    { id: "f18", lessonId: "l3-dilution-math", type: "mcq", prompt: "You have 1 ounce (30 mL) of carrier oil and want a 2% mix. How many drops?", options: [
      { id: "a", text: "12", correct: true, explanation: "One drop in 5 mL is 1%. Thirty mL needs 6 drops for 1%, so double it." },
      { id: "b", text: "2", correct: false, explanation: "That is enough for one teaspoon. You have six teaspoons here." },
      { id: "c", text: "6", correct: false, explanation: "That makes a 1% mix, which is a good choice for the face." },
      { id: "d", text: "60", correct: false, explanation: "That comes to about 10%, which is far too strong for skin." },
    ] },
    { id: "f19", lessonId: "l10-hot-oils", type: "mcq", prompt: "Cinnamon oil is stinging your arm. What do you do first?", options: [
      { id: "a", text: "Wipe on carrier oil to lift it off", correct: true, explanation: "Then wash with mild soap and water. Call poison control if it blisters or keeps burning." },
      { id: "b", text: "Hold your arm under the cold tap", correct: false, explanation: "Water alone doesn't mix with oil, so it tends to spread it." },
      { id: "c", text: "Leave it alone until it cools down", correct: false, explanation: "The sting is a warning. The longer it stays, the worse it can get." },
      { id: "d", text: "Put peppermint on top to calm it", correct: false, explanation: "Another strong oil adds to the irritation." },
    ] },
    { id: "f20", lessonId: "l7-quality", type: "mcq", prompt: "A bottle says therapeutic grade. What does that mean?", options: [
      { id: "a", text: "It is advertising", correct: true, explanation: "No government or independent body grades essential oils." },
      { id: "b", text: "A lab approved it", correct: false, explanation: "Some sellers do test their oils, but this phrase doesn't prove it." },
      { id: "c", text: "It is safe to drink", correct: false, explanation: "No label makes an oil safe to drink." },
      { id: "d", text: "It is the purest kind", correct: false, explanation: "Anyone can print it, so it tells you nothing about purity." },
    ] },
    { id: "f21", lessonId: "l10-hot-oils", type: "mcq", prompt: "Where should an essential oil never go?", options: [
      { id: "a", text: "In your eyes or ears", correct: true, explanation: "The same goes for the inside of your nose and mouth, because that skin is very thin." },
      { id: "b", text: "In a diffuser with water", correct: false, explanation: "That is one of the gentlest ways to use one." },
      { id: "c", text: "On your forearm, diluted", correct: false, explanation: "This is where you do a patch test." },
      { id: "d", text: "On your back, in massage oil", correct: false, explanation: "A well-diluted massage blend is fine for most adults." },
    ] },
    { id: "f22", lessonId: "l2-dilution", type: "mcq", prompt: "What is a carrier oil?", options: [
      { id: "a", text: "A plain, fatty oil you mix the strong one into", correct: true, explanation: "Jojoba, sweet almond and coconut are common ones." },
      { id: "b", text: "A stronger oil that carries the scent farther", correct: false, explanation: "A carrier makes the mix weaker, and that is the point." },
      { id: "c", text: "Water with a little soap, so the oil spreads", correct: false, explanation: "Water isn't a carrier, because oil just floats on it." },
      { id: "d", text: "A small bottle for taking oils in your bag", correct: false, explanation: "It does sound like that. A carrier is the oil you dilute with." },
    ] },
    { id: "f23", lessonId: "l6-phototoxicity", type: "mcq", prompt: "What makes pressed citrus oils react with the sun?", options: [
      { id: "a", text: "Compounds called furanocoumarins", correct: true, explanation: "Bergamot labeled FCF has had them taken out." },
      { id: "b", text: "The vitamin C from the fruit", correct: false, explanation: "Vitamin C stays in the juice. It isn't in the oil." },
      { id: "c", text: "The menthol that cools your skin", correct: false, explanation: "Menthol is in mint, and it causes a different set of problems." },
      { id: "d", text: "The sugar left over from the peel", correct: false, explanation: "Oils don't contain sugar." },
    ] },
    { id: "f24", lessonId: "l7-sensitization", type: "mcq", prompt: "How is an allergy to an oil different from simple irritation?", options: [
      { id: "a", text: "An allergy can last for years", correct: true, explanation: "Irritation fades once the oil is gone. An allergy can flare at the next tiny drop." },
      { id: "b", text: "An allergy only happens to children", correct: false, explanation: "Anyone can develop one, at any age." },
      { id: "c", text: "An allergy shows up on the first try", correct: false, explanation: "It usually builds over repeated use. Irritation is the quick one." },
      { id: "d", text: "An allergy goes away if you use more", correct: false, explanation: "Using more makes it worse." },
    ] },
    { id: "f25", lessonId: "l8-pets", type: "true-false", prompt: "Running a diffuser all day is fine for a pet that can't leave the room.", options: [
      { id: "t", text: "True", correct: false, explanation: "The oil builds up in the air and on their fur." },
      { id: "f", text: "False", correct: true, explanation: "Keep it short, open a door and let them choose to leave." },
    ] },
    { id: "f26", lessonId: "l9-special-cautions", type: "true-false", prompt: "Oil bottles should be locked away from children.", options: [
      { id: "t", text: "True", correct: true, explanation: "A mouthful of some oils can kill a small child. If one is swallowed, call poison control right away." },
      { id: "f", text: "False", correct: false, explanation: "Poison centers hear about swallowed oils often, and a high shelf isn't always enough." },
    ] },
    { id: "f27", lessonId: "l6-phototoxicity", type: "true-false", prompt: "Steam-distilled citrus and bergamot marked FCF are safe choices before going out in the sun.", options: [
      { id: "t", text: "True", correct: true, explanation: "Both are made without the part that reacts with sunlight." },
      { id: "f", text: "False", correct: false, explanation: "The sun warning is for pressed citrus. These two are low risk, once diluted." },
    ] },
    { id: "f28", lessonId: "l10-hot-oils", type: "mcq", prompt: "Oil splashes in someone's eye. What do poison centers say to do?", options: [
      { id: "a", text: "Rinse with lukewarm water for 15 minutes", correct: true, explanation: "Start right away, then call poison control. See a doctor if it still hurts or looks blurry." },
      { id: "b", text: "Rinse with carrier oil until the sting stops", correct: false, explanation: "Carrier oil is for skin. Eyes need running water." },
      { id: "c", text: "Keep the eye closed and wait for an hour", correct: false, explanation: "Waiting gives the oil time to do more harm." },
      { id: "d", text: "Rub the eye gently so the tears clear it", correct: false, explanation: "Rubbing can scratch the eye and spread the oil." },
    ] },
    { id: "f29", lessonId: "l9-special-cautions", type: "mcq", prompt: "Which oil is so concentrated that a teaspoon can kill a small child?", options: [
      { id: "a", text: "Wintergreen", correct: true, explanation: "It is almost pure methyl salicylate, a strong relative of aspirin. Most homes are better off without it." },
      { id: "b", text: "Sweet orange", correct: false, explanation: "It should stay out of reach too, but it isn't the one known for this." },
      { id: "c", text: "Frankincense", correct: false, explanation: "No oil is a drink, but this one isn't famous for deadly small doses." },
      { id: "d", text: "Chamomile", correct: false, explanation: "This is one of the gentler oils, though it still needs to be locked away." },
    ] },
  ],
};
