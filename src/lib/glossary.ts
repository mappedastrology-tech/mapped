/**
 * Astrology glossary — powers both inline InfoTip tooltips
 * and the full Learn page. Written in Dolly's voice.
 */

export interface GlossaryEntry {
  term: string;
  short: string;     // 1-2 sentence tooltip version
  full: string;      // Longer explanation for the Learn page
  category: "basics" | "dignities" | "markers" | "chart-features" | "houses" | "planets";
}

export const GLOSSARY: GlossaryEntry[] = [
  // ─── BASICS ───
  {
    term: "Birth Chart",
    short: "A snapshot of the sky at the exact moment you were born. It maps where every planet was, what sign it was in, and which house it occupied.",
    full: "Your birth chart is the foundation of everything in astrology. It's a map of the sky frozen at the exact moment and place you were born. The positions of the Sun, Moon, and planets in the signs and houses tell the story of your personality, challenges, gifts, and life path. No two charts are identical — even twins born minutes apart can have different rising signs.",
    category: "basics",
  },
  {
    term: "Sign",
    short: "The zodiac sign a planet was in when you were born. It colors HOW that planet's energy expresses itself. On the chart wheel, the signs are the 12 names around the outer ring, and a dot under them marks where each planet sits.",
    full: "There are 12 zodiac signs, each with a distinct energy. When we say 'your Sun is in Scorpio,' we mean the Sun was moving through the Scorpio section of the sky when you were born. The sign modifies the planet — it tells you the style, flavor, and approach. Think of the planet as WHAT and the sign as HOW.",
    category: "basics",
  },
  {
    term: "House",
    short: "The area of life where a planet's energy plays out. There are 12 houses, each ruling a different life domain — self, money, communication, home, creativity, etc. On the chart wheel, the houses are the 12 slices. The 1st is the one just below the middle on the left, and they run counterclockwise from there.",
    full: "Houses are the 12 sections of your chart, each governing a different area of life. The 1st house is your identity and appearance. The 7th is partnerships. The 10th is career and public image. When a planet sits in a house, its energy gets channeled into that life area. So Sun in the 7th means your identity expresses through relationships. The house tells you WHERE in your life something happens.",
    category: "basics",
  },
  {
    term: "Planet",
    short: "Each planet represents a different part of you — the Sun is your core identity, the Moon is your emotions, Mercury is your mind, Venus is how you love.",
    full: "In astrology, planets are the actors in your chart. Each one governs a specific part of your psyche and life. The Sun is who you are at your core. The Moon is how you feel and what you need emotionally. Mercury is how you think and communicate. Venus is how you love and what you value. Mars is how you take action and assert yourself. Jupiter is where you grow and get lucky. Saturn is where you face challenges and build discipline. Uranus, Neptune, and Pluto are generational planets that shape deeper themes.",
    category: "planets",
  },
  {
    term: "Big Three",
    short: "Your Sun sign, Moon sign, and Rising sign — the three most important placements that define your core personality.",
    full: "Your Big Three is the starting point of understanding your chart. Your Sun sign is your core identity — who you are when you're fully yourself. Your Moon sign is your emotional inner world — how you feel, what you need, how you process. Your Rising sign (or Ascendant) is the mask you wear — how you come across to others and your instinctive approach to new situations. Together, these three placements give a surprisingly full picture of who you are.",
    category: "basics",
  },
  {
    term: "Rising Sign",
    short: "Also called the Ascendant. The sign that was rising on the eastern horizon when you were born. It shapes your outward personality and first impressions. On the chart wheel it's named in the middle, and a short line on the far left marks its exact degree.",
    full: "Your Rising sign changes about every two hours on average (some signs rise faster than others, depending on how far north or south you were born), which is why birth time matters so much. Without a birth time there is no Rising sign. It determines the entire layout of your houses and is the lens through which people first experience you. If your Sun sign is who you are, your Rising sign is who you appear to be. Many people identify more with their Rising sign than their Sun sign, especially in social situations.",
    category: "basics",
  },
  {
    term: "Retrograde",
    short: "When a planet appears to move backward in the sky. In your birth chart, it means that planet's energy turns inward — you process it privately and differently than most. It's marked with a small R (℞) next to the planet.",
    full: "Planets don't actually move backward — it's an optical illusion from Earth's perspective. But in astrology, the symbolism matters. When a planet is retrograde in your birth chart, its energy is internalized. Mercury retrograde natally means you think deeply and revise constantly. Venus retrograde means your love life doesn't follow the standard script. It's not bad — it just means that area of life works differently for you and requires more self-awareness.",
    category: "basics",
  },
  {
    term: "Aspect",
    short: "The angle between two planets in your chart. Certain angles create harmony (trines, sextiles) and others create tension (squares, oppositions).",
    full: "Aspects are the relationships between planets based on their geometric angles. On your chart page they're listed under Insights. A conjunction (0°, ☌) merges two planets' energies. A trine (120°, △) creates natural flow and talent. A sextile (60°, ⚹) offers opportunities. A square (90°, □) creates friction and growth through challenge. An opposition (180°, ☍) creates tension between two parts of yourself that need balancing. The most interesting charts usually have a mix — tension is what creates drive and growth.",
    category: "basics",
  },

  // ─── DIGNITIES ───
  {
    term: "Domicile",
    short: "A planet in the sign it rules — it's completely at home. This is the strongest, most natural expression of that planet's energy.",
    full: "When a planet is in domicile, it's in the sign it naturally rules. Sun in Leo, Moon in Cancer, Venus in Taurus — these planets are operating in their home territory. The energy flows effortlessly. You don't have to work at expressing this part of yourself — it just comes naturally. It's like speaking your native language. People with planets in domicile often take those gifts for granted because they feel so normal.",
    category: "dignities",
  },
  {
    term: "Exalted",
    short: "A planet in the sign where it's honored and amplified — its energy is at peak performance. Think of it as being a VIP guest.",
    full: "Exaltation is like being a celebrated guest in someone's home. The planet isn't in its own sign, but it's in a sign that brings out its best qualities. Mars in Capricorn is exalted — Mars's drive gets Capricorn's discipline and becomes incredibly effective. Venus in Pisces is exalted — Venus's love becomes unconditional and transcendent. Exalted planets often represent your strongest natural gifts.",
    category: "dignities",
  },
  {
    term: "Detriment",
    short: "A planet in the sign opposite its home — it's uncomfortable and has to work harder. The energy is available but doesn't come naturally.",
    full: "Detriment means a planet is in the sign opposite the one it rules. Sun in Aquarius (opposite Leo), Moon in Capricorn (opposite Cancer). The planet's energy still works, but it's like writing with your non-dominant hand. You can do it, but it requires conscious effort. People with planets in detriment often develop unique strengths precisely because they had to work harder at something others take for granted.",
    category: "dignities",
  },
  {
    term: "In Fall",
    short: "A planet in the sign opposite its exaltation — it's at its most challenged. The energy is muted or difficult to access, but working through it builds real depth.",
    full: "Fall is the opposite of exaltation. Moon in Scorpio (opposite Taurus), Mercury in Pisces (opposite Virgo). The planet's energy doesn't express easily in this sign — there's internal friction. But here's the thing: planets in fall often produce the most interesting, complex people. You develop depth, resilience, and self-awareness because nothing about this energy came for free. The challenge IS the gift — you just have to earn it.",
    category: "dignities",
  },

  // ─── MARKERS ───
  {
    term: "Fame Marker",
    short: "A placement in your chart that's traditionally associated with public recognition, visibility, and being known. Doesn't guarantee fame — but the energy is there.",
    full: "Astrologers traditionally link certain placements with visibility: the Sun, Jupiter, Venus, Neptune or Pluto in the 10th house, Venus in the 1st, Leo on the Midheaven. These placements give you natural visibility, charisma, or public appeal. Having a fame marker doesn't mean you'll be a celebrity — it means you have the raw material for public recognition in whatever field you pursue.",
    category: "markers",
  },
  {
    term: "Fortune Marker",
    short: "A placement astrologers associate with how you relate to money, resources and security. It describes a theme to notice, not a forecast.",
    full: "Fortune markers point to how you relate to money and resources. Jupiter, Venus or Saturn in the 2nd house (earned income and self-worth), Jupiter or Pluto in the 8th (shared money, investments, inheritance), Jupiter in Taurus — astrologers read these as themes around abundance and security. They describe an attitude worth knowing about, not money that will arrive.",
    category: "markers",
  },
  {
    term: "Marriage Marker",
    short: "A placement that suggests partnership is an especially important theme in your life. It describes what relationships ask of you, not whether or when you'll marry.",
    full: "Marriage markers highlight that committed partnership is central to your life path. Venus, Jupiter, the Sun, Saturn or Pluto in the 7th house — these placements suggest relationships aren't just nice to have, they're where you grow, shine, or find your purpose. People with multiple marriage markers often find that their biggest life changes happen through partnerships.",
    category: "markers",
  },
  {
    term: "Psychic Marker",
    short: "A placement linked to heightened intuition, empathy, or spiritual sensitivity. You pick up on things others miss.",
    full: "Psychic markers show up in people who have strong intuition, empathic abilities, or spiritual gifts. Neptune in the 12th or 1st, Moon in the 8th or 12th, Moon in Pisces or Scorpio. These aren't about crystal balls — they describe a sensitivity to atmosphere and mood. You may pick up on what's going on with people before anyone says it. The challenge is learning to trust it and protect your energy.",
    category: "markers",
  },
  {
    term: "Karmic Marker",
    short: "A placement suggesting unfinished lessons from the past. These areas of life feel heavy but offer the deepest growth.",
    full: "Karmic markers point to areas where you carry extra weight — sometimes from family patterns, sometimes from experiences that shaped you before you had words for them. Saturn in the 12th, 4th or 1st, Pluto in the 12th — these placements feel like you came into this life with homework already assigned. The good news: working through karmic placements produces the most profound personal transformation. The depth you gain is unmatched.",
    category: "markers",
  },

  {
    term: "Healing Marker",
    short: "A placement astrologers link with caretaking and a pull toward helping others feel better. It describes a theme in how you care for people, not medical skill or a health forecast.",
    full: "Healing markers sit in the 6th house, the house of daily routines, work and service: the Moon, Neptune or Pluto in the 6th. Astrologers read them as a strong instinct to look after people, fix what's hurting and show up in practical ways. The growth edge is remembering that caring for others works best when you also take care of yourself, and that real health questions belong with a professional.",
    category: "markers",
  },
  {
    term: "Leadership Marker",
    short: "A placement astrologers associate with taking charge, carrying authority, or being looked to when something needs deciding.",
    full: "Leadership markers include the Sun or Pluto in the 1st house, Saturn or Mars in the 10th, Aries on the Midheaven, and Capricorn rising. They describe a style of stepping forward and being visible when it counts. Having one doesn't mean you'll be in charge of anything; it describes how authority tends to feel to you, and what you might want to grow into.",
    category: "markers",
  },
  {
    term: "Creativity Marker",
    short: "A placement astrologers link with self-expression, making things, and play.",
    full: "Creativity markers sit mostly in the 5th house, the house of creativity, romance and fun: the Sun, Moon, Venus or Neptune in the 5th. Venus in Pisces is also on the list. They point to a need to express yourself and make things for the joy of it, whatever form that takes for you.",
    category: "markers",
  },

  // ─── HOUSES (abbreviated) ───
  {
    term: "1st House",
    short: "The house of self, identity, and first impressions. How you show up in the world.",
    full: "The 1st house is you — your physical presence, your instinctive behavior, and how people perceive you before you even speak. It's tied to your Rising sign. Planets here have an outsized effect on your personality because they color everything about how you move through the world.",
    category: "houses",
  },
  {
    term: "7th House",
    short: "The house of partnership, marriage, and one-on-one relationships. Who you attract and what you need from a partner.",
    full: "The 7th house is your mirror — it represents the people you draw into your life through committed partnership. It's not just romantic. Business partners, close collaborators, even open enemies fall here. Planets in the 7th shape what kind of partner you attract and what dynamics play out in your closest relationships.",
    category: "houses",
  },
  {
    term: "10th House",
    short: "The house of career, public image, and legacy. What you're known for and how you contribute to the world.",
    full: "The 10th house is your public face — your career, your reputation, your legacy. In Placidus houses (Mapped's default for Western charts) it begins at the Midheaven, the point at the top of the wheel labeled MC; in whole-sign houses the Midheaven can fall in the 9th, 10th or 11th instead. The Midheaven's sign describes your professional style and what you're drawn to contribute. Planets here get amplified publicly. Whatever sits in your 10th house, the world will see it.",
    category: "houses",
  },

  // ─── CHART FEATURES ───
  {
    term: "Orb",
    short: "How far two planets are from an exact angle, in degrees. A 1° orb means the aspect is almost exact; the smaller the number, the stronger astrologers consider the connection.",
    full: "Aspects are rarely exact. The orb is the gap between the actual angle and the perfect one. If your Sun is at 10° Aries and your Moon is at 13° Leo, they're 123° apart, which is a trine (120°) with a 3° orb. Mapped counts an aspect when it falls within 8° for conjunctions and oppositions, 7° for trines and squares, and 5° for sextiles. Other apps use slightly different limits, which is the most common reason two apps disagree about whether an aspect exists.",
    category: "chart-features",
  },
  {
    term: "Chart System",
    short: "The settings your chart is calculated with: the zodiac (Tropical is the Western zodiac; Sidereal is the Vedic one), the house system that divides the wheel into 12 houses (Placidus, Whole Sign and so on), and which version of the lunar nodes is used (True or Mean). You can change them under Zodiac System on your Account page.",
    full: "Astrologers don't all calculate charts the same way, so Mapped shows which settings yours uses. The zodiac: Tropical, the Western standard, ties the signs to the seasons; Sidereal, used in Vedic astrology, ties them to the constellations and sits about 24° behind, so most placements move back one sign. The ayanamsa is the exact size of that offset. The house system: Placidus (Mapped's default for Western charts) divides the wheel by time; Whole Sign makes each sign one house; Porphyry is used where Placidus can't be drawn, near the poles. The nodes: the True Node follows the Moon's actual path and the Mean Node smooths it into an average; they're usually within a degree or two of each other. If another app shows a different chart for you, a different setting here is the usual reason.",
    category: "chart-features",
  },
  {
    term: "Stellium",
    short: "Three or more planets clustered in the same sign or house. It concentrates a massive amount of energy in one area of your life.",
    full: "A stellium is like a spotlight on one part of your chart. When three or more planets share a sign or house, that area of life gets disproportionate focus. A 10th house stellium means career dominates your chart. A Scorpio stellium means intensity and transformation color everything. Stelliums create both incredible talent and potential overwhelm in that area — it's a lot of energy in one place.",
    category: "chart-features",
  },
  {
    term: "Grand Trine",
    short: "Three planets forming a perfect triangle (120° apart). It creates natural talent and flow in the element involved — but can also make you a little too comfortable.",
    full: "A Grand Trine connects three planets in the same element (all Fire, all Water, etc.) in a harmonious triangle. It represents natural gifts that come easily — sometimes too easily. Fire Grand Trines give effortless confidence and creativity. Water Grand Trines give deep emotional intelligence. The shadow is complacency: when things come naturally, you might not push yourself to grow.",
    category: "chart-features",
  },
  {
    term: "T-Square",
    short: "Two planets in opposition with a third squaring both. It creates persistent tension and drive — the most productive stress pattern in astrology.",
    full: "A T-Square is uncomfortable but powerful. Two planets oppose each other, and a third planet squares both, creating a pressure point. That third planet (the apex) becomes your focal point — where all the tension channels into action. Many highly successful people have T-Squares because the friction won't let them rest. It's the engine that drives achievement.",
    category: "chart-features",
  },
];

/** Quick lookup by term name */
export function getGlossaryEntry(term: string): GlossaryEntry | undefined {
  return GLOSSARY.find((g) => g.term.toLowerCase() === term.toLowerCase());
}

/** Get all entries for a category */
export function getGlossaryByCategory(category: GlossaryEntry["category"]): GlossaryEntry[] {
  return GLOSSARY.filter((g) => g.category === category);
}
