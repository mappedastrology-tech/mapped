/**
 * Practice knowledge Dolly can search: witchcraft and spellwork, palmistry,
 * and the how-to side of tarot, numerology and Human Design.
 *
 * Why this file exists (Dec 2026): Dolly's book library covered astrology,
 * crystals, herbs, meditation and magic history, but nothing on modern
 * witchcraft, palm reading, or how to actually work a spread or a number. The
 * app's own content (tarot meanings, numerology meanings, Human Design, the
 * ritual library) answers "what does X mean"; these notes answer "how does
 * this practice work" and "how do I do it".
 *
 * Written for Mapped in plain words, as common knowledge of each tradition,
 * not copied from any book. Dec 14 2026: every note here was audited against
 * reputable sources and 17 were corrected (history, dates, the simian line,
 * retrograde cycles and more); see docs/dolly-knowledge-sources.md. Claims are framed as tradition, never as fact
 * about the world, and safety notes sit with anything a reader could misuse
 * (fire, herbs, oils, stones).
 */
export interface PracticeNote {
  id: string;
  domain: "witchcraft" | "palmistry" | "tarot" | "numerology" | "human-design" | "astrology" | "practice";
  title: string;
  text: string;
  keywords: string[];
}

export const PRACTICE_NOTES: PracticeNote[] = [
  // ── Witchcraft and spellwork ─────────────────────────────────────────────
  {
    id: "craft-what-is-witchcraft",
    domain: "witchcraft",
    title: "What witchcraft is today",
    text: "Modern witchcraft is a practice, not one religion: working with intention, nature, the moon and seasons, and symbolic tools to shape your own life. Many witches are solitary and eclectic, borrowing from folk magic, astrology, herbs and tarot. Some follow Wicca, a religion founded in England in the mid-1900s with a Goddess and God, a ritual calendar and covens; not every witch is Wiccan. Common styles people name: green or garden witchcraft (plants), kitchen or hearth witchcraft (cooking and home), hedge witchcraft (trance and spirit work), and folk or traditional craft (regional customs). There is no single right way, and no initiation is needed to practice at home. Witchcraft is not Satanism.",
    keywords: ["witchcraft", "witch", "wicca", "wiccan", "eclectic", "solitary", "green witch", "kitchen witch", "hedge witch", "folk magic", "pagan", "craft", "beginner"],
  },
  {
    id: "craft-wicca",
    domain: "witchcraft",
    title: "Wicca and the Wiccan Rede",
    text: "Wicca was brought to public attention by Gerald Gardner in the 1950s and grew into initiatory lineages (Gardnerian, Alexandrian) plus eclectic and solitary forms; most Wiccans today practise alone. It honours a Goddess and a God, marks eight sabbats and the full moons (esbats), and works ritual inside a cast circle. Its best-known ethic is the Wiccan Rede, 'an it harm none, do what ye will', first made public by Doreen Valiente in 1964. The Threefold Law (what you send out returns three times) grew out of a scene in Gardner's 1949 novel High Magic's Aid and was stated as a rule by Raymond Buckland in the late 1960s; many Wiccans hold it and many other witches do not.",
    keywords: ["wicca", "wiccan", "gardner", "rede", "harm none", "threefold law", "rule of three", "esbat", "sabbat", "coven", "goddess", "god"],
  },
  {
    id: "craft-how-a-spell-works",
    domain: "witchcraft",
    title: "How a spell is put together",
    text: "Most spells follow the same shape. 1) Name one clear intention, written as if it is already true. 2) Choose timing: a moon phase, a weekday or planetary hour that fits the goal. 3) Gather correspondences: candle color, herbs, stones, symbols that stand for the goal. 4) Cleanse the space and ground yourself. 5) Focus and raise energy: speak words, chant, visualize the outcome, or work with your hands (tying knots, carving, mixing). 6) Release it: let the candle burn down safely, bury or keep the object, and stop dwelling on it. 7) Close and ground, then take one real-world step toward the goal. Keep notes on what you did and what followed. A spell is focused intention; it works alongside action, not instead of it.",
    keywords: ["spell", "spells", "spellwork", "cast a spell", "how to cast", "spell casting", "how do spells work", "intention", "ritual steps", "beginner spell"],
  },
  {
    id: "craft-circle-cleansing",
    domain: "witchcraft",
    title: "Cleansing a space, grounding, and casting a circle",
    text: "Cleansing clears a space or object before work: smoke from a herb bundle or incense, sound (a bell, clapping, singing bowl), sweeping with a broom toward the door, sprinkling salt water, or simply opening windows. Grounding settles you first: feel your feet, breathe slowly, picture roots going down. Casting a circle marks sacred space: walk or point clockwise (deosil) around the area, often calling the four elements at the directions, and picture a boundary of light. Close it afterward by thanking each direction and walking counterclockwise (widdershins). Many practitioners skip the circle for small, everyday workings.",
    keywords: ["cleanse", "cleansing", "smoke cleansing", "smudge", "smudging", "grounding", "centering", "cast a circle", "circle casting", "deosil", "widdershins", "quarters", "call the quarters", "sacred space", "salt water", "broom", "besom"],
  },
  {
    id: "craft-elements-directions",
    domain: "witchcraft",
    title: "The four elements and the directions",
    text: "In much Western ritual practice each direction holds an element: Earth in the north (body, home, money, stability; salt, stones, pentacles), Air in the east (mind, words, beginnings; incense, feathers, swords), Fire in the south (will, courage, passion; candles, wands), and Water in the west (feeling, love, dreams; bowls of water, shells, cups). Spirit sits at the center. These pairings come from northern-hemisphere traditions; some southern-hemisphere witches swap north and south. The same four elements map to the tarot suits and the astrological signs.",
    keywords: ["elements", "four elements", "directions", "north", "east", "south", "west", "earth", "air", "fire", "water", "spirit", "quarters", "watchtowers"],
  },
  {
    id: "craft-altar-tools",
    domain: "witchcraft",
    title: "Altars and the witch's tools",
    text: "An altar is any surface you dedicate to practice: a shelf, a windowsill, a tray. People often place something for each element, a candle, seasonal items, photos or offerings, and change it with the seasons. Traditional tools: the athame (a ritual blade used to direct energy, never to cut), the wand, the chalice (water and the feminine), the pentacle (a disc with a five-pointed star, for earth and protection), the cauldron, the besom (broom) and the Book of Shadows, a personal notebook of spells, rituals and results. None of them are required; a candle, a glass of water and your intention are enough to start.",
    keywords: ["altar", "tools", "athame", "wand", "chalice", "pentacle", "pentagram", "cauldron", "besom", "book of shadows", "grimoire", "witch tools", "supplies"],
  },
  {
    id: "craft-candle-magic",
    domain: "witchcraft",
    title: "Candle magic",
    text: "Candle magic is the simplest spell form: a candle stands for the goal and burning it releases the intention. Pick a color that fits (green for money and growth, pink for self-love, red for courage, white for anything, black for protection and banishing). You can carve a word or symbol into it, dress it with a little oil, and roll it in dried herbs. A common rule: rub oil from the ends toward the middle to draw something in, and from the middle out to send something away. Small chime or tealight candles can burn down in one sitting. Safety: never leave a flame unattended, use a fireproof dish, keep herbs off the wick, and keep pets and fabric away. If you must stop, snuff it rather than blow it out, and relight it later.",
    keywords: ["candle", "candle magic", "candle spell", "candle color", "dressing a candle", "carving", "anointing", "chime candle", "tealight", "fire safety", "black candle", "green candle", "pink candle"],
  },
  {
    id: "craft-candle-colors",
    domain: "witchcraft",
    title: "Candle colors in tradition",
    text: "Common candle color meanings: white for cleansing and as a stand-in for any color; black for protection, banishing and absorbing heavy energy; red for courage, passion and action; pink for self-love, gentle love and friendship; orange for joy, creativity and success; yellow for clarity, study and communication; green for money, growth and healing; blue for peace, truth and calm communication; purple for spiritual work and intuition; brown for home, grounding and animals; gold for solar success and confidence; silver for the moon and intuition.",
    keywords: ["candle colors", "color meanings", "white candle", "black candle", "red candle", "pink candle", "green candle", "blue candle", "purple candle", "yellow candle", "orange candle", "brown candle", "gold candle", "silver candle"],
  },
  {
    id: "craft-moon-magic",
    domain: "witchcraft",
    title: "Working with the moon",
    text: "Witches time work by the moon's cycle. New moon: set intentions, start things, plant ideas. Waxing moon: attract and build, money, love, courage, momentum. Full moon: the peak; celebrate, give thanks, charge tools and water, do divination, and release what is finished. Waning moon: banish, cut cords, clean house, end habits. Dark moon (the day or so before the new moon): rest, reflect, shadow work. Full-moon gatherings are called esbats. A ritual held a day or two either side of the exact phase still counts in most traditions.",
    keywords: ["moon magic", "moon phase", "new moon", "full moon", "waxing", "waning", "dark moon", "esbat", "moon ritual", "full moon ritual", "new moon ritual", "lunar", "when to cast"],
  },
  {
    id: "craft-moon-water",
    domain: "witchcraft",
    title: "Moon water and charging under the moon",
    text: "Moon water is water left out overnight under a moon phase, usually the full moon, to take on its energy for later use in cleansing, baths, watering plants or spells. Set an intention as you put it out and cover the jar so nothing falls in. Only drink it if it started as clean drinking water in a food-safe container and was covered; otherwise use it outside the body. People also lay crystals and tarot decks in moonlight to recharge them. Moonlight is gentle on stones, but morning sun can fade amethyst, rose quartz and other colored stones, so bring them in early, and keep water-sensitive stones like selenite and malachite dry.",
    keywords: ["moon water", "full moon water", "charge", "charging", "charge crystals", "moonlight", "recharge deck", "sun water"],
  },
  {
    id: "craft-days-planetary-hours",
    domain: "witchcraft",
    title: "Magical days and planetary hours",
    text: "Each weekday is ruled by a classical planet, and practitioners time spells to match: Sunday, Sun (success, confidence, health and vitality as a theme); Monday, Moon (home, dreams, intuition); Tuesday, Mars (courage, protection, action); Wednesday, Mercury (communication, study, travel); Thursday, Jupiter (growth, luck, money, legal matters); Friday, Venus (love, beauty, friendship, art); Saturday, Saturn (endings, boundaries, banishing, discipline). Planetary hours refine this: daylight and night are each split into twelve unequal hours, the first hour after sunrise belongs to the day's ruler, and the rest follow the old Chaldean order, Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon, repeating.",
    keywords: ["days of the week", "magical days", "planetary days", "planetary hours", "chaldean order", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "timing", "best day for"],
  },
  {
    id: "craft-wheel-of-the-year",
    domain: "witchcraft",
    title: "The Wheel of the Year (the eight sabbats)",
    text: "Many witches and pagans keep eight seasonal festivals. Northern-hemisphere dates: Samhain (Oct 31 to Nov 1, ancestors, the thinning veil, the witches' new year); Yule (winter solstice, about Dec 21, the return of the light); Imbolc (Feb 1 to 2, first stirrings of spring, Brigid, cleansing); Ostara (spring equinox, about Mar 20, balance, seeds, eggs); Beltane (May 1, fertility, fire, passion, flowers); Litha (summer solstice, about Jun 21, the sun at its height); Lughnasadh or Lammas (Aug 1, first harvest, bread, gratitude); Mabon (autumn equinox, about Sep 22, second harvest, balance, thanks). In the southern hemisphere the wheel is flipped, so Samhain falls around May 1 and Beltane around Oct 31.",
    keywords: ["wheel of the year", "sabbat", "sabbats", "samhain", "yule", "imbolc", "ostara", "beltane", "litha", "lughnasadh", "lammas", "mabon", "solstice", "equinox", "pagan holidays"],
  },
  {
    id: "craft-protection",
    domain: "witchcraft",
    title: "Protection magic",
    text: "Protection work is among the oldest folk magic. Common forms include hanging rosemary, bay or rowan by the door, a line of salt across a threshold, iron (an old nail or horseshoe) by the entry, and stones like black tourmaline. Modern protection jars of salt, herbs and sharp things adapt the historical witch bottle: in 17th-century England people sealed bent pins, nails, hair, nail clippings and often urine in a stoneware or glass bottle and buried it under a hearth, floor or threshold as counter-magic against a suspected witch. Folk protection is for peace of mind; if a real person makes you feel unsafe, real-world help (a trusted person, police, a domestic violence line) comes first.",
    keywords: ["protection", "protection spell", "protect", "ward", "warding", "witch bottle", "protection jar", "salt line", "threshold", "evil eye", "iron", "rowan", "black tourmaline", "shield", "psychic protection", "banish", "banishing"],
  },
  {
    id: "craft-jar-spells",
    domain: "witchcraft",
    title: "Jar spells, honey jars and freezer spells",
    text: "Jar spells hold an intention in a sealed container: layers of herbs, salt, sugar, stones or written words, often sealed with candle wax. The honey jar is a sweetening spell from African American Hoodoo (rootwork): a written name and a wish go into honey or sugar so a person becomes sweeter toward you, and a small candle is often burned on the lid. Practitioners also trace freezer work to Hoodoo: a name or situation written on paper is frozen to stop someone's effect on you, a boundary rather than harm. Mapped's ritual library includes both. Many practitioners keep sweetening and boundary work but avoid anything meant to control or hurt a person, and credit Hoodoo when they use these methods.",
    keywords: ["jar spell", "spell jar", "honey jar", "sweetening", "sweeten", "freezer spell", "freeze", "freezing", "bottle spell", "boundary spell", "name in honey"],
  },
  {
    id: "craft-love-magic",
    domain: "witchcraft",
    title: "Love magic and consent",
    text: "Love spells are among the most asked-about. Most modern practitioners distinguish two kinds. Self-love and attraction work (drawing the right person, opening your heart, feeling magnetic) is widely practiced: pink or red candles, rose, rose quartz, Venus and Friday timing, a waxing moon. Spells to make a specific person love you, come back or obey you are widely discouraged because they try to override someone else's will, and even traditions that allow them warn they tend to backfire. Sweetening work like the honey jar sits between: it asks for kindness, not control.",
    keywords: ["love spell", "love magic", "attract love", "self-love ritual", "make someone love me", "get my ex back", "bring back", "binding", "obsession", "venus", "rose quartz", "consent"],
  },
  {
    id: "craft-hexes-curses",
    domain: "witchcraft",
    title: "Hexes, curses and binding: the tradition",
    text: "Folk magic everywhere includes curses and hexes, from ancient Greek and Roman curse tablets to cursing psalms and poppets. Binding spells, in one sense, aim to stop someone from harming you or others. Practitioners disagree sharply about whether any of this is ethical; many follow 'harm none', and many believe harmful work returns to the sender. Mapped's practice focuses on protection, boundaries, release and cord-cutting, which handle most of what people want from a hex: getting someone's effect off you.",
    keywords: ["hex", "hexes", "curse", "curses", "cursing", "binding", "poppet", "revenge", "curse tablet", "jinx", "uncrossing", "break a curse"],
  },
  {
    id: "craft-cord-cutting",
    domain: "witchcraft",
    title: "Cord-cutting and release rituals",
    text: "Cord-cutting is a release ritual for ending an emotional tie: tie two candles (or two paper figures) together with string, one for you and one for the tie, light them, and as the flame reaches the string, the cord burns through; or cut it with scissors while saying what you are releasing. Waning or full moon timing fits. Other release forms: write what you are done with and burn it safely, tear it up, or bury it. Afterward cleanse, eat something, and do one practical thing that supports the ending, like muting a number. Mapped's Journal has a 'burn after writing' mode built for this.",
    keywords: ["cord cutting", "cut cords", "release", "release ritual", "letting go", "let go", "breakup ritual", "burn ritual", "burn after writing", "ending", "move on"],
  },
  {
    id: "craft-money-magic",
    domain: "witchcraft",
    title: "Money and abundance work",
    text: "Money spells traditionally use green or gold candles, cinnamon, basil, bay leaves, mint and coins, Jupiter (Thursday) or Venus timing, and a waxing moon. Common forms: write a wish on a bay leaf and burn or keep it; carry a charm bag with a coin and cinnamon in your wallet; anoint a green candle and visualize bills being paid easily. Mapped frames money rituals as intentions rather than a sum by a date: focus on steadiness, opportunities and good decisions, and pair the work with a concrete step like sending the invoice or applying for the job. No ritual replaces financial advice.",
    keywords: ["money spell", "money magic", "abundance", "prosperity", "wealth", "money ritual", "bay leaf", "cinnamon", "green candle", "job spell", "career spell", "luck"],
  },
  {
    id: "craft-sigils",
    domain: "witchcraft",
    title: "Sigils",
    text: "A sigil is a symbol made to carry one intention. The popular method, from the artist-occultist Austin Osman Spare: write the intention as a short positive sentence, cross out repeating letters (some also remove vowels), then combine the remaining letters into one abstract shape. Charge it with focus (staring at it, breathwork, a candle), then let the conscious mind forget it by burning, hiding or carrying it. People draw sigils on candles, paper, jars, or in the air.",
    keywords: ["sigil", "sigils", "sigil magic", "symbol", "austin osman spare", "chaos magic", "make a sigil"],
  },
  {
    id: "craft-herbs-in-spells",
    domain: "witchcraft",
    title: "Kitchen herbs in spellwork",
    text: "Common kitchen-witch correspondences: rosemary (protection, memory, cleansing), bay leaf (wishes, success), basil (money, love, peace in the home), cinnamon (success, warmth, speed), lavender (calm, sleep, love), mint (money, freshness), rose (love, self-love), thyme (courage), salt (purification, protection), black pepper (banishing), chamomile (peace, luck), mugwort (dreams and divination). Safety: using herbs in jars, bags or candles is different from eating them; don't ingest an herb for a magical reason if you're pregnant, nursing, on medication or unsure, and check that plants are safe around pets. Burning herbs makes smoke, so ventilate.",
    keywords: ["herbs", "herb magic", "kitchen witch", "kitchen witchcraft", "rosemary", "bay leaf", "basil", "cinnamon", "lavender", "mint", "thyme", "mugwort", "chamomile", "salt", "black pepper", "spell herbs", "correspondences"],
  },
  {
    id: "craft-white-sage",
    domain: "witchcraft",
    title: "White sage, smudging and alternatives",
    text: "'Smudging' properly names specific Indigenous North American ceremonies, and white sage is sacred in several of them and has been heavily overharvested. Many practitioners now say 'smoke cleansing' and use alternatives they can grow or buy responsibly: garden sage, rosemary, lavender, bay, juniper, cedar or mugwort bundles, or incense. Sound, sweeping, salt water and open windows cleanse without smoke at all.",
    keywords: ["white sage", "sage", "smudge", "smudging", "smoke cleansing", "palo santo", "cleansing herbs", "alternatives", "cultural appropriation"],
  },
  {
    id: "craft-crystal-practice",
    domain: "witchcraft",
    title: "Crystals in practice: cleansing, charging and grids",
    text: "Practitioners cleanse stones between uses with smoke, sound, moonlight, or by resting them on selenite or a bed of salt (salt touching the stone can scratch or damage some). Water cleansing is not safe for every stone: selenite, halite, and many soft or porous stones dissolve or degrade, and malachite and some others contain toxic minerals, so never make drinkable elixirs from them. Long exposure to strong sunlight can fade some coloured stones, such as amethyst, kunzite, rose quartz, fluorite and some citrine. A crystal grid arranges stones in a pattern around a center stone and written intention. Crystal work is a reflective tradition, not a treatment for any illness.",
    keywords: ["crystals", "crystal", "cleanse crystals", "charge crystals", "crystal grid", "selenite", "elixir", "gem water", "program a crystal", "stone safety"],
  },
  {
    id: "craft-divination-methods",
    domain: "witchcraft",
    title: "Kinds of divination",
    text: "Divination is any method for looking at a question from a new angle: tarot and oracle cards, runes, pendulums (a weighted string that swings for yes or no), scrying (gazing into water, a mirror or a flame until images come), tasseography (reading tea leaves), bibliomancy (opening a book at random), and astrology itself. In Mapped they are used for reflection: they show patterns and possibilities, not a fixed future.",
    keywords: ["divination", "pendulum", "scrying", "mirror", "tea leaves", "tasseography", "bibliomancy", "oracle", "runes", "fortune telling", "psychic"],
  },
  {
    id: "craft-shadow-work",
    domain: "witchcraft",
    title: "Shadow work",
    text: "Shadow work borrows Carl Jung's idea of the shadow: the parts of ourselves we deny or hide, which tend to show up as strong reactions to other people. In practice it means journaling on prompts like 'what irritated me today, and where do I do the same?', noticing patterns, and meeting those parts with curiosity instead of shame. Dark and waning moons and Pluto or Saturn transits are traditional times for it. It can stir up real pain; going slowly, and working with a therapist for anything heavy, is part of doing it well.",
    keywords: ["shadow work", "shadow", "jung", "shadow self", "shadow work prompts", "inner child", "triggers"],
  },
  {
    id: "craft-ancestor-work",
    domain: "witchcraft",
    title: "Ancestor work",
    text: "Ancestor work honors those who came before: a small altar with photos, names, heirlooms, a candle and an offering of their favorite food or drink; cooking family recipes; telling their stories; or researching family history. Samhain and Día de los Muertos are traditional times. People can choose which ancestors to honor, including chosen family, mentors, or 'the well ones' of their line, and nobody is obliged to honor someone who harmed them.",
    keywords: ["ancestor", "ancestors", "ancestral work", "ancestor altar", "samhain", "offerings", "family history", "dia de los muertos", "beloved dead"],
  },
  {
    id: "craft-closed-practices",
    domain: "witchcraft",
    title: "Closed and living traditions",
    text: "Some traditions are tied to a specific people and history. Vodou, Santería or Lucumí, and many Indigenous ceremonies are passed on through community and, for many roles, initiation rather than books. Hoodoo (also called conjure or rootwork) is African American folk magic from the US South. It has no required initiation and is usually learned through family and community, but it grew out of Black American history, and practitioners differ on whether outsiders should practise it. People outside these traditions are encouraged to learn the history with respect, buy from practitioners of that tradition, credit sources, and not claim titles or ceremonies that are given, not taken. Open folk practices, like Western European kitchen and garden magic, need no permission.",
    keywords: ["closed practice", "hoodoo", "rootwork", "conjure", "vodou", "voodoo", "santeria", "lucumi", "brujeria", "indigenous", "appropriation", "open practice"],
  },
  {
    id: "craft-book-of-shadows",
    domain: "witchcraft",
    title: "Keeping a Book of Shadows",
    text: "A Book of Shadows (or grimoire) is a practitioner's record: correspondences, spells and rituals, what you did, the date and moon phase, and what happened afterward. Over months it shows what actually works for you. Mapped's Journal works as one: write after a ritual, note the sky, and your ritual check-ins (mood and how well it fit) are saved with your practice history.",
    keywords: ["book of shadows", "grimoire", "spell book", "record", "magical journal", "journal"],
  },
  {
    id: "craft-manifestation",
    domain: "witchcraft",
    title: "Manifestation methods",
    text: "Manifestation is the modern, often non-religious cousin of spellwork: getting very clear about what you want and keeping attention on it. Popular methods: scripting (writing about your life as if the goal has happened), the 3-6-9 method (writing an intention 3 times in the morning, 6 at midday, 9 at night), vision boards, and affirmations. Grounded versions treat it as focus and motivation that shapes what you notice and do; it never means you caused a hardship by thinking wrong.",
    keywords: ["manifestation", "manifest", "manifesting", "law of attraction", "scripting", "369", "3 6 9", "vision board", "affirmations", "affirmation"],
  },
  {
    id: "craft-baths-and-oils",
    domain: "witchcraft",
    title: "Ritual baths and anointing oils",
    text: "A ritual bath uses warm water, salt (Epsom or sea salt), herbs or flowers in a muslin bag, and candlelight to cleanse or set an intention; many people soak, then let the water drain away what they're releasing. Anointing oils are a carrier oil (olive, sweet almond, jojoba) with a few drops of essential oil and dried herbs. Safety: dilute essential oils before they touch skin, keep them out of bathwater undiluted, test a small patch first, avoid many oils in pregnancy and around cats and dogs, and keep candles away from towels and curtains.",
    keywords: ["ritual bath", "spell bath", "cleansing bath", "bath ritual", "anointing oil", "oil", "essential oils", "carrier oil", "salt bath", "epsom"],
  },
  // ── Palmistry ────────────────────────────────────────────────────────────
  {
    id: "palm-what-is",
    domain: "palmistry",
    title: "What palmistry is and which hand to read",
    text: "Palmistry (chiromancy) reads the shape of the hand, the lines, the fleshy mounts and the fingers as a map of temperament. Hand reading appears in old Indian texts and in ancient Greece, spread through medieval Europe, and had a big revival in the 1800s. A common rule: the non-dominant hand shows what you were born with and the dominant hand shows what you've made of it, though traditions differ. The main creases form before birth and stay put; finer lines can come and go, and palmists read those changes. In Mapped, palm reading is for reflection; it does not predict lifespan, health or events.",
    keywords: ["palmistry", "palm reading", "chiromancy", "which hand", "dominant hand", "left hand", "right hand", "palm"],
  },
  {
    id: "palm-hand-shapes",
    domain: "palmistry",
    title: "Hand shapes and the four elements",
    text: "Modern palmistry sorts hands by element using palm shape and finger length. Earth hand: square palm, short fingers, practical, steady, hands-on. Air hand: square palm, long fingers, curious, talkative, analytical. Fire hand: long rectangular palm, short fingers, energetic, impulsive, enthusiastic. Water hand: long palm, long slender fingers, sensitive, intuitive, imaginative. Most hands mix two types.",
    keywords: ["hand shape", "earth hand", "air hand", "fire hand", "water hand", "palm shape", "finger length", "square palm"],
  },
  {
    id: "palm-heart-line",
    domain: "palmistry",
    title: "The heart line",
    text: "The heart line runs across the top of the palm, under the fingers, starting at the little-finger edge. It speaks to emotional life and how you love. Ending under the index finger is read as idealistic and content in love; under the middle finger as more self-focused or physical in love; straight and short as private or practical about feelings; long and curving as warm and expressive. Breaks, islands and chains are read as emotionally turbulent periods. Some readers call a heart line that branches into a small fork a sign of balance between head and heart.",
    keywords: ["heart line", "love line", "emotions line", "palm heart line"],
  },
  {
    id: "palm-head-line",
    domain: "palmistry",
    title: "The head line",
    text: "The head line runs across the middle of the palm, usually starting between the thumb and index finger. It reflects thinking style. Straight: logical, practical. Sloping down toward the wrist: imaginative, creative. Long: thorough, wide-ranging thought. Short: quick and decisive. Joined to the life line at the start: cautious, close to family early on; separate from it: independent and adventurous early. Wavy or broken stretches are read as changes in focus or direction.",
    keywords: ["head line", "wisdom line", "mind line", "palm head line"],
  },
  {
    id: "palm-life-line",
    domain: "palmistry",
    title: "The life line",
    text: "The life line curves around the base of the thumb. Older manuals such as Cheiro's and Benham's claimed it showed how long a person would live; Benham even marked ages along it up to 70. Modern readers have dropped that idea. Most studies measuring life lines after death found no link with age at death; one 1990 study did, but a 2019 study using its method could not repeat it. Today the line is read for vitality and turning points. A wide arc into the palm is read as energetic and outgoing, a tight arc near the thumb as reserved. Breaks are read as big changes, and a parallel 'sister line' as support.",
    keywords: ["life line", "short life line", "broken life line", "vitality", "palm life line", "lifespan"],
  },
  {
    id: "palm-fate-line",
    domain: "palmistry",
    title: "The fate line and minor lines",
    text: "The fate (or destiny) line runs up the center of the palm toward the middle finger and speaks to career, direction and how much life feels self-chosen versus shaped by circumstance; not everyone has one. Minor lines: the sun or Apollo line (under the ring finger) for recognition and creative fulfilment; the Mercury line (toward the little finger) for communication and business sense; short horizontal lines on the edge under the little finger, read as close relationships; the girdle of Venus (a curve above the heart line) for sensitivity; and the bracelet lines across the wrist.",
    keywords: ["fate line", "destiny line", "sun line", "apollo line", "mercury line", "marriage line", "relationship lines", "girdle of venus", "bracelet lines", "rascettes", "minor lines", "children lines"],
  },
  {
    id: "palm-mounts",
    domain: "palmistry",
    title: "The mounts of the palm",
    text: "The mounts are the fleshy pads, each named for a planet. Venus (base of the thumb): love, warmth, appetite for life. Jupiter (under the index finger): ambition, leadership, confidence. Saturn (under the middle finger): responsibility, seriousness, wisdom. Apollo or the Sun (under the ring finger): creativity, joy, recognition. Mercury (under the little finger): communication, wit, business. The Moon or Luna (outer edge, opposite the thumb, near the wrist): imagination, intuition, dreams. Mars (upper and lower, plus the plain of Mars in the middle): courage and self-control. A full, well-padded mount is read as that quality being strong.",
    keywords: ["mounts", "mount of venus", "mount of jupiter", "mount of saturn", "mount of apollo", "mount of mercury", "mount of the moon", "luna", "mount of mars", "plain of mars"],
  },
  {
    id: "palm-markings",
    domain: "palmistry",
    title: "Marks and special features",
    text: "Palmists read small marks by where they sit. A star is read as a sudden, intense event; on the Jupiter or Sun mount it is lucky, but older books call it ominous on Saturn. A cross marks a challenge or turning point; a square, protection (it often encloses a break); an island, a period of strain; a chain, scattered energy; a triangle, talent; a grille, obstacles. The mystic cross, an X between the head and heart lines, is linked to intuition. A simian line is one crease where the head and heart lines merge, read as intense focus. Doctors call it a single palmar crease; about 1 in 30 people have one, and it is usually just a normal variation.",
    keywords: ["star", "cross", "square", "island", "chain", "triangle", "mystic cross", "simian line", "markings", "rare markings", "palm marks"],
  },
  {
    id: "palm-fingers-thumb",
    domain: "palmistry",
    title: "Fingers and the thumb",
    text: "Each finger carries its mount's theme: index (Jupiter) for confidence and ambition, middle (Saturn) for responsibility, ring (Apollo) for creativity, little (Mercury) for communication. A long index finger relative to the ring finger is read as a natural leader; a ring finger longer than the index, as a risk-taker and creative. The thumb is read in three parts: the tip joint for willpower, the middle joint for logic, and the fleshy base (the Mount of Venus) for warmth and love. A supple thumb that bends back is read as adaptable and generous; a stiff one as determined, cautious and reserved.",
    keywords: ["fingers", "thumb", "index finger", "ring finger", "little finger", "pinky", "finger length", "flexible thumb", "phalanges"],
  },
  // ── Tarot practice ───────────────────────────────────────────────────────
  {
    id: "tarot-how-to-read",
    domain: "tarot",
    title: "How to read tarot",
    text: "Ask an open question ('what do I need to understand about this?') rather than a yes or no about the future. Shuffle while thinking about it, draw into a spread, and read each card first by its position, then by how the cards relate: repeated suits, many Major Arcana (big life themes), lots of court cards (people or roles), or numbers that repeat. Notice the picture and your first reaction before checking a book meaning. Reversed cards can mean the energy is blocked, internal, delayed or overdone; some readers don't use reversals at all. Jumping cards that fall out while shuffling are often read as extra messages.",
    keywords: ["how to read tarot", "tarot reading", "read tarot", "beginner tarot", "reversals", "reversed cards", "jumper card", "jumping card", "shuffle", "tarot question", "learn tarot"],
  },
  {
    id: "tarot-structure",
    domain: "tarot",
    title: "The structure of the deck",
    text: "A tarot deck has 78 cards. The 22 Major Arcana, The Fool (0) through The World (21), are big life lessons, often read as the Fool's journey. The 56 Minor Arcana form four suits: Wands (fire: drive, creativity, work), Cups (water: feelings, love, relationships), Swords (air: thoughts, conflict, truth) and Pentacles (earth: money, body, home). That element scheme is the Rider-Waite-Smith convention; a few decks swap Wands and Swords. Each suit runs Ace to Ten plus four court cards, Page, Knight, Queen and King. Numbers carry themes across suits: Aces beginnings, Twos choices and partnership, Threes growth, Fours stability, Fives conflict, Sixes harmony, Sevens challenge, Eights movement, Nines near-completion, Tens completion, sometimes tipping into excess.",
    keywords: ["tarot deck", "major arcana", "minor arcana", "suits", "wands", "cups", "swords", "pentacles", "court cards", "page", "knight", "queen", "king", "fool's journey", "numbers in tarot", "78 cards"],
  },
  {
    id: "tarot-court-cards",
    domain: "tarot",
    title: "Reading court cards",
    text: "Court cards can be a person in your life, a side of yourself, or an approach the situation calls for. Pages are students and messengers (curiosity, news, beginner energy). Knights are action and pursuit, sometimes too much. Queens are inward mastery and care. Kings are outward mastery, leadership and responsibility. Combine the rank with the suit's element: the Queen of Cups is emotional wisdom; the Knight of Swords charges ahead with ideas.",
    keywords: ["court cards", "page", "knight", "queen", "king", "who is this card", "person card"],
  },
  {
    id: "tarot-history",
    domain: "tarot",
    title: "Where tarot comes from",
    text: "Tarot began as a card game in northern Italy in the 1430s or 1440s, when the extra picture cards were called trionfi, or triumphs; the name tarocchi only appears around 1500. Fortune-telling with tarot is first clearly recorded in the 1700s and took off in France after Antoine Court de Gebelin claimed in 1781 that the cards held ancient Egyptian wisdom; there is no evidence for that. The reader Etteilla then published a tarot fortune-telling manual and, in 1789, his own deck. The most widely used deck today, the Rider-Waite-Smith, was published in London in 1909, conceived by A. E. Waite and drawn by Pamela Colman Smith, who gave every card a scene; Mapped's tarot follows it.",
    keywords: ["tarot history", "history of tarot", "rider waite", "rider-waite-smith", "pamela colman smith", "tarocchi", "oracle deck", "oracle vs tarot", "difference between tarot and oracle"],
  },
  {
    id: "tarot-spreads",
    domain: "tarot",
    title: "Common spreads",
    text: "One card: a daily theme or quick check-in. Three cards: past, present, future; or situation, challenge, advice; or you, them, the relationship. The Horseshoe (seven cards) walks through past, present, hidden influences, obstacles, outside influences, advice and likely direction. The Celtic Cross (ten cards) covers the present, what crosses it, the root, the past, what's possible, the near future, yourself, your surroundings, hopes and fears, and the outcome. Mapped offers a Daily Pull, Past/Present/Future, Yes or No, The Cross, a Relationship Spread, the Horseshoe and the Celtic Cross, plus a freestyle fanned pull.",
    keywords: ["spread", "spreads", "celtic cross", "three card spread", "horseshoe", "relationship spread", "yes or no", "daily pull", "past present future"],
  },
  {
    id: "tarot-deck-care",
    domain: "tarot",
    title: "Caring for a physical deck",
    text: "Practitioners cleanse a deck when readings feel muddy or someone else has handled it: knock on it three times, fan it through incense smoke, lay it in moonlight, put a clear quartz on top, or simply shuffle it back into order. Many people 'meet' a new deck by going through each card and noting first impressions. The old idea that your first deck must be a gift is a superstition; buying your own is fine.",
    keywords: ["cleanse tarot deck", "tarot deck care", "new deck", "bond with deck", "gifted deck"],
  },
  // ── Numerology practice ──────────────────────────────────────────────────
  {
    id: "num-how-calculated",
    domain: "numerology",
    title: "How the core numbers are calculated",
    text: "Mapped uses Pythagorean numerology. Letters take the values 1 to 9 in order and repeat (A, J, S = 1; B, K, T = 2; on to I and R = 9). Life Path: reduce the birth month, day and year separately (keeping 11 and 22), add them, and reduce again. Mapped keeps 11, 22 and 33 as master numbers, though not every numerologist counts 33. Expression uses every letter of the full birth name, Soul Urge the vowels, Personality the consonants, and Birthday the day of the month. Personal Year adds birth month, birth day and the current year, changing each 1 January. Chaldean numerology uses a different chart, values 1 to 8, popularised by Cheiro in 1926.",
    keywords: ["how to calculate", "life path", "life path number", "calculate life path", "expression number", "destiny number", "soul urge", "heart's desire", "personality number", "birthday number", "personal year", "pythagorean", "chaldean", "letter values", "master numbers"],
  },
  {
    id: "num-master-karmic",
    domain: "numerology",
    title: "Master numbers and karmic debt numbers",
    text: "Master numbers are totals kept unreduced because tradition reads them as heightened versions of their root: 11 (from 2) the intuitive messenger, 22 (from 4) the master builder, and, in many modern systems, 33 (from 6) the master teacher. The earliest writers used only 11 and 22, and some numerologists still read 33 as a strong 6. Karmic debt numbers 13, 14, 16 and 19 show up when a core number passes through one of them on its last step, or when you were born on the 13th, 14th, 16th or 19th: 13 is about work and discipline, 14 freedom and moderation, 16 ego and rebuilding after upheaval, and 19 independence and accepting help. They're read as lessons, not punishments.",
    keywords: ["master number", "master numbers", "11", "22", "33", "karmic debt", "13", "14", "16", "19", "karmic lesson"],
  },
  {
    id: "num-angel-numbers",
    domain: "numerology",
    title: "Angel numbers and repeating numbers",
    text: "Angel numbers are repeating sequences people notice, like 111, 222, 333 or 444, read in modern spiritual tradition as nudges: 111 new beginnings and watching your thoughts, 222 balance and trust, 333 support and creativity, 444 protection and steady foundations, 555 change, 666 rebalancing (not evil), 777 inner wisdom, 888 abundance and flow, 999 endings, 1111 alignment. This is a recent tradition built on numerology's number meanings; the meaning is what the number prompts you to reflect on.",
    keywords: ["angel number", "angel numbers", "111", "222", "333", "444", "555", "666", "777", "888", "999", "1111", "11:11", "repeating numbers", "seeing numbers"],
  },
  // ── Human Design ─────────────────────────────────────────────────────────
  {
    id: "hd-overview",
    domain: "human-design",
    title: "What Human Design is",
    text: "Human Design is a system created by Ra Uru Hu in 1987 that blends astrology, the I Ching's 64 hexagrams, the Kabbalah Tree of Life and the chakras. It uses two moments: your birth (the Personality, shown in black) and a moment about 88 degrees of the Sun's movement earlier, roughly three months before birth (the Design, shown in red). The planets at both moments activate gates on a body chart called the BodyGraph, which has nine centers joined by 36 channels. From that come your Type, Strategy, Authority and Profile. An exact birth time matters, because some gates change within hours.",
    keywords: ["human design", "what is human design", "bodygraph", "ra uru hu", "personality", "design", "red and black", "gates", "channels", "centers", "i ching", "88 degrees"],
  },
  {
    id: "hd-types-summary",
    domain: "human-design",
    title: "The five types at a glance",
    text: "Human Design names five types, though its founding school counts four and treats the Manifesting Generator as a kind of Generator. Generator (the system estimates about 37% of people): steady life-force energy; strategy is to wait to respond; signature satisfaction, not-self frustration. Manifesting Generator (about 33%): a Generator who moves fast and may skip steps; strategy is to respond, and many teachers add 'then inform'; signature satisfaction, not-self frustration, often with anger. Manifestor (about 9%): initiators; strategy is to inform before acting; peace, not-self anger. Projector (about 20%): guides; wait for recognition and the invitation; success, not-self bitterness. Reflector (about 1%): no defined centers; wait about a lunar month before big decisions; surprise, not-self disappointment.",
    keywords: ["types", "generator", "manifesting generator", "mg", "manifestor", "projector", "reflector", "strategy", "signature", "not-self", "wait to respond", "invitation", "inform"],
  },
  {
    id: "hd-authority-profile",
    domain: "human-design",
    title: "Authority, profile and definition",
    text: "Authority is how you make decisions well: Emotional (wait out the wave, never decide at the high or the low), Sacral (a gut 'uh-huh' or 'unh-unh' in the moment), Splenic (a quiet instant knowing), Ego or Heart (what you truly want and will commit to), Self-Projected (hear yourself talk it out), Mental, also called Environmental or Sounding Board (Projectors only: talk it through with trusted people, in the right place), and Lunar for Reflectors. Profile is two numbers: the line of your Personality (black) Sun, then the line of your Design (red) Sun, for example 1/3 or 4/6. Definition says how your defined centers connect: single, split, triple split, quadruple split, or none for Reflectors.",
    keywords: ["authority", "emotional authority", "sacral authority", "splenic authority", "ego authority", "self-projected", "mental authority", "lunar authority", "profile", "lines", "1/3", "2/4", "3/5", "4/6", "5/1", "6/2", "definition", "split definition"],
  },
  {
    id: "hd-centers",
    domain: "human-design",
    title: "Defined and open centers",
    text: "The nine centers are Head, Ajna, Throat, G (identity and direction), Heart or Ego (willpower), Sacral (life force), Solar Plexus (emotions), Spleen (instinct and health awareness) and Root (pressure and drive). A defined (colored) center is consistent energy you carry and give out. An open (white) center takes in and amplifies other people's energy; it's where you can gain wisdom, and also where you can be conditioned into acting out of character, the 'not-self'.",
    keywords: ["centers", "defined center", "open center", "undefined center", "head center", "ajna", "throat center", "g center", "heart center", "ego center", "sacral", "solar plexus", "spleen", "root center", "conditioning"],
  },
  {
    id: "hd-kind-use",
    domain: "human-design",
    title: "Are two types compatible? Using Human Design kindly with other people",
    text: "Use Human Design to understand someone, never to decide what they are allowed to be. A type is not an excuse for hurting someone, a reason to refuse a job, or proof that two people can't work: any two types can have a good relationship, and how they treat each other matters far more. With children, use it as a prompt to watch and listen, not as a label. With a partner or a coworker, ask them how they like to decide things and be asked. Waiting for a response or an invitation never means putting off medical care, leaving danger, or legal and money deadlines. An open center is not a flaw and does not need to be fixed.",
    keywords: ["compatible types", "projector and generator", "manifestor and projector", "kids", "child", "parenting", "partner", "coworker", "open center bad", "fix my open center"],
  },
  // ── Astrology practice extras ────────────────────────────────────────────
  {
    id: "astro-saturn-return",
    domain: "astrology",
    title: "The Saturn return",
    text: "Saturn takes about 29.5 years to go around the zodiac, so it comes back to the place it held at your birth around ages 27 to 30, again at 56 to 60, and for some at 85 to 89. The first Saturn return is famous as astrology's coming of age: structures that don't fit (jobs, relationships, places, beliefs) get tested, and you're pushed to build a life on your own terms and take responsibility for it. The house and sign of your natal Saturn show the area of life most involved. It can feel heavy, but people usually come out of it steadier and clearer about what they want.",
    keywords: ["saturn return", "saturn", "age 29", "27", "28", "29", "30", "second saturn return", "coming of age", "saturn transit"],
  },
  {
    id: "astro-progressions",
    domain: "astrology",
    title: "Secondary progressions",
    text: "Secondary progressions move the birth chart forward on a 'day for a year' rule: the sky about 30 days after your birth describes your inner development around age 30. The progressed Moon moves about 12 to 15 degrees a year, so it changes sign roughly every two to two and a half years and comes back to its birth position at about 27; it shows your shifting emotional focus. The progressed Sun changes sign roughly every 30 years, a major shift in identity, and a progressed new or full Moon marks the start or peak of a roughly 30-year inner cycle. Progressions describe inner growth, while transits describe outside events and pressures.",
    keywords: ["progressions", "progressed", "secondary progressions", "progressed moon", "progressed sun", "progressed chart", "day for a year", "progressed lunar phase"],
  },
  {
    id: "astro-transits-how",
    domain: "astrology",
    title: "How to read a transit",
    text: "A transit is a planet in today's sky making an aspect to a point in your birth chart. Read it by three things: the transiting planet (what kind of energy: Saturn tests and structures, Jupiter expands, Pluto transforms, Uranus disrupts and frees, Neptune dissolves and inspires, Mars energizes), the natal point it touches (which part of you), and the aspect (conjunction intensifies, square and opposition create friction to work through, trine and sextile flow). Fast planets (Moon, Mercury, Venus, Mars) bring days or weeks of weather; slow ones (Saturn to Pluto) shape chapters lasting a year or more. Retrograde planets can make the same aspect three times.",
    keywords: ["transit", "transits", "how to read transits", "transiting", "aspect to natal", "outer planet transit", "pluto transit", "saturn transit", "jupiter transit", "uranus transit", "neptune transit"],
  },
  {
    id: "astro-retrograde-general",
    domain: "astrology",
    title: "What retrograde means",
    text: "A planet is retrograde when, seen from Earth, it appears to move backward through the zodiac for a while; it's an optical effect of orbits, but astrology reads it as that planet's themes turning inward: reviewing, revising, revisiting. Mercury goes retrograde three or four times a year for about three weeks (tradition: double-check plans, contracts, travel and messages, and expect old contacts to resurface). Venus retrograde, about every 19 months for roughly six weeks, revisits love and values; Mars retrograde, about every 26 months for roughly 60 to 80 days, redirects drive. The outer planets are retrograde for months every year. A planet retrograde when you were born is read as a theme you work out in your own way.",
    keywords: ["retrograde", "mercury retrograde", "venus retrograde", "mars retrograde", "retrograde meaning", "natal retrograde", "shadow period", "station", "stationing"],
  },
  {
    id: "astro-houses-quick",
    domain: "astrology",
    title: "The twelve houses at a glance",
    text: "The houses divide the chart into areas of life. 1st: self, body, first impressions (the Ascendant). 2nd: money, possessions, self-worth. 3rd: communication, siblings, neighborhood, learning. 4th: home, family, roots (the IC). 5th: romance, creativity, children, play. 6th: daily work, routines, health habits, pets. 7th: partnership, marriage, open enemies (the Descendant). 8th: shared resources, intimacy, transformation, death and rebirth. 9th: travel, higher learning, beliefs. 10th: career, reputation, public life (the Midheaven). 11th: friends, groups, hopes. 12th: solitude, the unconscious, hidden matters, retreat.",
    keywords: ["houses", "twelve houses", "1st house", "2nd house", "3rd house", "4th house", "5th house", "6th house", "7th house", "8th house", "9th house", "10th house", "11th house", "12th house", "house meanings", "first house", "seventh house", "tenth house"],
  },
  {
    id: "astro-aspects-quick",
    domain: "astrology",
    title: "The major aspects",
    text: "Aspects are angles between planets. Conjunction (0°): energies fuse and intensify. Sextile (60°): an easy opening that needs a little effort. Square (90°): friction and pressure that drive growth. Trine (120°): natural flow and talent, sometimes taken for granted. Opposition (180°): a tug of war that asks for balance, often played out through other people. Minor aspects include the quincunx or inconjunct (150°, awkward adjustment) and the semi-sextile (30°). The orb is how far from exact an aspect can be and still count, usually a few degrees, wider for the Sun and Moon.",
    keywords: ["aspects", "conjunction", "sextile", "square", "trine", "opposition", "quincunx", "inconjunct", "semi-sextile", "orb", "orbs", "aspect meaning"],
  },
  {
    id: "astro-synastry-composite",
    domain: "astrology",
    title: "Synastry, composite and compatibility",
    text: "Synastry lays two birth charts over each other and reads the aspects between one person's planets and the other's, plus where each person's planets land in the other's houses. Key contacts: Sun-Moon (basic harmony), Venus-Mars (attraction), Moon-Moon (emotional fit), Saturn contacts (commitment and weight), and the 7th house. A composite chart averages the two charts into one chart for the relationship itself, describing what the pair becomes together. No single aspect makes or breaks a relationship; the overall pattern and the people's choices matter more.",
    keywords: ["synastry", "composite", "compatibility", "relationship chart", "davison", "venus mars", "sun moon", "chart comparison", "are we compatible"],
  },
];
