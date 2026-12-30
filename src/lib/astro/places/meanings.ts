/**
 * What each line on the Places map means for someone's life.
 *
 * 12 bodies x 4 angles = 48 readings. Written for a reader who has never opened
 * a chart: `title` and `feel` stand alone with no astrology words in them.
 * `why` for any line is built from PLANET_IS + ANGLE_IS, so the explanation can
 * only ever name the planet that is really there.
 *
 * Every reading says "may" or "tends to". None promises love, money, health or
 * safety, and none tells anyone to stay away from a place.
 */

export type PlaceAngle = "ASC" | "DSC" | "MC" | "IC";
export interface PlaceReading { title: string; feel: string; goodFor: string; watch: string }
export interface PlacePlanet { is: string; trip: string; live: string; ASC: PlaceReading; DSC: PlaceReading; MC: PlaceReading; IC: PlaceReading }

/** The four kinds of line, as the part of life they touch. Color the map by these. */
export const ANGLE_IS: Record<PlaceAngle, { part: string; why: string }> = {
  ASC: { part: "You", why: "was rising over the horizon here at the minute you were born, so it shows up in you and in how people first see you" },
  DSC: { part: "Your people", why: "was setting here at the minute you were born, so it tends to reach you through a partner, a friend or anyone you deal with one to one" },
  MC: { part: "Your work", why: "was at its highest point in the sky here at the minute you were born, so it shows up in work and in what you’re known for" },
  IC: { part: "Your home", why: "was directly under your feet here at the minute you were born, so it shows up at home, with family and in your private life" },
};

export const PLACE_LINES: Record<string, PlacePlanet> = {
  Sun: {
    is: "The Sun stands for who you are and what makes you feel proud",
    trip: "You may come home surer of what you want.", live: "Over the years you may grow more confident and less willing to stay in the background.",
    ASC: { title: "You stand out here.", feel: "People may notice you sooner, and it can feel easier to act like yourself. You may take the lead without planning to.", goodFor: "Starting over, birthdays, and anything with your name on it.", watch: "It’s easy to make everything about you, so ask other people questions." },
    DSC: { title: "You meet people with a strong presence here.", feel: "Partners and friends here may be confident people who show you something about yourself.", goodFor: "Meeting a partner, a mentor or a business partner.", watch: "You may let someone else be the star. Keep your own plans." },
    MC: { title: "Your work gets seen here.", feel: "People may connect your name with what you do well. Bosses and the public tend to notice you.", goodFor: "Going after a bigger job, or putting your work in front of people.", watch: "Being visible is tiring, so plan some time when nobody needs you." },
    IC: { title: "You feel rooted here.", feel: "This may be a place where you stop performing and remember where you come from.", goodFor: "Family visits, buying a home and slowing down.", watch: "Work may feel far away, which is lovely on a break and harder when you need a job." },
  },
  Moon: {
    is: "The Moon stands for your feelings and what you need to feel okay",
    trip: "Your feelings may sit closer to the surface than usual.", live: "This can become a place you’re deeply attached to, and leaving it may be hard.",
    ASC: { title: "Your feelings show here.", feel: "You may pick up on moods quickly, and people may open up to you. Tears and laughter can both come easier.", goodFor: "Rest, journaling and time with people you trust.", watch: "Your mood may change with the room, so give yourself somewhere quiet to go." },
    DSC: { title: "People take care of you here, and you take care of them.", feel: "Friendships and love may turn close fast, with a lot of cooking, checking in and long talks.", goodFor: "Family trips and gentle relationships.", watch: "You may end up looking after everyone. Say what you need too." },
    MC: { title: "People trust you here.", feel: "You may become known for being kind or for knowing what people need. Your private life may be more public than you like.", goodFor: "Work with food, children, homes, health care or hospitality.", watch: "Your feelings about work may run high, so sleep on big decisions." },
    IC: { title: "This may feel like home.", feel: "You may feel at ease quickly, as if you’d been here before. Memories of childhood may come up.", goodFor: "Settling down, family and real rest.", watch: "Old family feelings may come up along with the comfort." },
  },
  Mercury: {
    is: "Mercury stands for how you think, talk and learn",
    trip: "Expect a full schedule and good conversations.", live: "You may read more, talk more and know everybody’s name.",
    ASC: { title: "You’re quick and curious here.", feel: "Words may come easily, and you may want to see, ask and try everything.", goodFor: "Classes, languages, writing and short trips.", watch: "Your mind may not switch off at night. Leave some empty hours." },
    DSC: { title: "You meet people you can talk to here.", feel: "Conversations may run for hours, and a friend or partner here may be funny, clever or younger than you.", goodFor: "Making friends, dating by talking first, and working with a partner.", watch: "You can talk about a feeling for a long time without saying it." },
    MC: { title: "Your ideas get heard here.", feel: "You may be known for what you write, say or explain, and work may come through people you know.", goodFor: "Writing, teaching, sales, media and interviews.", watch: "You may say yes to too many small jobs at once." },
    IC: { title: "Your home is busy here.", feel: "Expect visitors, books, phone calls and projects on the kitchen table.", goodFor: "Working from home, studying and reconnecting with siblings.", watch: "It may be hard to find quiet, so choose the bedroom carefully." },
  },
  Venus: {
    is: "Venus stands for love, beauty and what you enjoy",
    trip: "This is a good place for a trip that’s only for pleasure.", live: "You may make friends easily and spend more on nice things.",
    ASC: { title: "People are drawn to you here.", feel: "You may feel prettier, softer and easier to be around. Invitations tend to come without much work.", goodFor: "Dating, vacations, new clothes and making friends.", watch: "It can be tempting to keep things pleasant when something needs saying." },
    DSC: { title: "People come closer to you here.", feel: "You may meet someone kind, or feel closer to the person you came with. Asking for what you want can feel easier too.", goodFor: "Meeting a partner, a honeymoon or repairing a friendship.", watch: "You may see the best in someone before you really know them. Give it time." },
    MC: { title: "People like your style here.", feel: "You may be known for your taste or for being easy to work with, and contacts may turn into friends.", goodFor: "Art, design, fashion, beauty and work with clients.", watch: "Being liked and being paid well are different things, so ask for both." },
    IC: { title: "Home is lovely here.", feel: "You may want to cook, decorate and have people over. Evenings in may be the best part.", goodFor: "Living with a partner, a second home or a quiet week together.", watch: "You may avoid a hard talk to keep the peace at home." },
  },
  Mars: {
    is: "Mars stands for your energy, your drive and your temper",
    trip: "Plan something active, because sitting still may feel hard.", live: "You may get a lot done here, and you may argue more.",
    ASC: { title: "You have more push here.", feel: "You may feel braver, quicker and more willing to say what you want. Your body may ask to move.", goodFor: "Training, hiking, competing and starting something on your own.", watch: "Small things may annoy you faster, so slow down on the road and in arguments." },
    DSC: { title: "Sparks fly with people here.", feel: "Attraction may be strong and quick, and so may disagreements. People may be direct with you.", goodFor: "Passion, honest talks and a partner who challenges you.", watch: "If someone keeps picking fights, that’s about them, and you can leave." },
    MC: { title: "You chase goals harder here.", feel: "You may work long hours and want to win. People may see you as someone who gets things done.", goodFor: "Launching something, sports, building and sales.", watch: "You may clash with a boss, so choose which fights are worth it." },
    IC: { title: "Home is active here.", feel: "You may renovate, move furniture or feel restless indoors. Family may be loud.", goodFor: "Fixing up a house or getting your independence.", watch: "Tempers may be shorter at home. Get outside every day." },
  },
  Jupiter: {
    is: "Jupiter stands for growth, luck and faith that things can work out",
    trip: "Say yes to a plan you didn’t make.", live: "Life may get bigger here, along with your spending.",
    ASC: { title: "Life feels bigger here.", feel: "You may feel hopeful and be offered more. It can be easier to picture a different life.", goodFor: "Long trips, study abroad and a fresh start.", watch: "You may promise too much or spend too much, so set a number before you go." },
    DSC: { title: "Generous people find you here.", feel: "You may meet people who introduce you to others or teach you something. Some astrologers link this line with marriage.", goodFor: "Meeting a partner, a teacher or an investor.", watch: "Big promises are easy to make here. Wait to see what people do." },
    MC: { title: "Doors open at work here.", feel: "Chances may come through people who believe in you, and your work may reach further.", goodFor: "Asking for more, publishing, teaching and growing a business.", watch: "You may take on more than you can finish." },
    IC: { title: "There’s room for you here.", feel: "Home may feel generous and full of people. You may finally have space.", goodFor: "Growing a family, hosting and finding a bigger place.", watch: "A bigger home costs more to run, so check the monthly bills first." },
  },
  Saturn: {
    is: "Saturn stands for patience, duty and what you build slowly",
    trip: "Go with a purpose, like finishing a project.", live: "The first year may feel slow, and what you build may last.",
    ASC: { title: "You get serious here.", feel: "You may feel older, more responsible and more alone at first. People tend to take you seriously.", goodFor: "Finishing a degree, a hard project or a quiet reset.", watch: "You may be strict with yourself. Make one friend early and see them weekly." },
    DSC: { title: "Relationships are serious here.", feel: "You may meet someone older or steadier, or have to decide whether a relationship is worth the work.", goodFor: "Commitment, contracts and long-term partners.", watch: "Loyalty shouldn’t cost you your happiness. Keep people you can call." },
    MC: { title: "You earn respect here.", feel: "Progress may be slow and real. You may be given responsibility before you feel ready.", goodFor: "Learning a craft, leading and building a name that lasts.", watch: "Work may take over, so decide when your day ends." },
    IC: { title: "Home asks a lot of you here.", feel: "You may look after a parent, an old house or a budget. It can feel heavy and also steady.", goodFor: "Saving, restoring a house and family duties you’ve chosen.", watch: "It may get lonely, so invite people in before you feel like it." },
  },
  Uranus: {
    is: "Uranus stands for change, freedom and surprise",
    trip: "Leave a few days unplanned.", live: "You may change a lot here, and so may your address.",
    ASC: { title: "You surprise yourself here.", feel: "You may cut your hair, change your mind or say something you’ve held in for years.", goodFor: "Trying out a new version of your life.", watch: "Wait a week before a decision you can’t undo." },
    DSC: { title: "You meet unusual people here.", feel: "Someone may arrive suddenly and change how you see things. You may want more space than usual in love.", goodFor: "New friends, open minds and relationships with room in them.", watch: "People may leave as quickly as they came. Go slowly with your heart." },
    MC: { title: "Your work changes direction here.", feel: "You may be known for doing things your own way, and a job may start or end without much warning.", goodFor: "Technology, new ideas and working for yourself.", watch: "Keep some savings, because income may be uneven." },
    IC: { title: "Home keeps changing here.", feel: "You may move more than once, or live in a way your family wouldn’t have picked.", goodFor: "Leaving old patterns behind and living somewhere unusual.", watch: "Choose a short lease until you’re sure." },
  },
  Neptune: {
    is: "Neptune stands for dreams, imagination and what’s hard to see clearly",
    trip: "Go for art, water, music or quiet.", live: "You may feel inspired here and lose track of details.",
    ASC: { title: "You’re softer and dreamier here.", feel: "You may feel moved by music, light and strangers' stories. People may see what they want to see in you.", goodFor: "Art, prayer, retreat and time by the water.", watch: "You may lose track of time, money or your own needs, so write things down." },
    DSC: { title: "Love feels like a movie here.", feel: "You may feel a deep bond with someone and picture a future quickly.", goodFor: "Romance, making art together and being gentle.", watch: "You may not see someone clearly at first. Ask direct questions and keep your money separate." },
    MC: { title: "Your imagination leads your work here.", feel: "You may be drawn to art, healing or helping, and it may be hard to explain what you do.", goodFor: "Film, music, photography, charity and spiritual work.", watch: "Get agreements in writing, because details can stay vague." },
    IC: { title: "Home is a hideaway here.", feel: "You may want quiet, water and candles. Old memories may feel close.", goodFor: "Retreats, creative work and rest.", watch: "It’s easy to drift away from people, so keep one regular plan each week." },
  },
  Pluto: {
    is: "Pluto stands for power, deep change and what you keep hidden",
    trip: "You may think about this trip for a long time afterward.", live: "You may not be the same person when you leave, and you may be glad of it.",
    ASC: { title: "You find out how strong you are here.", feel: "You may feel intense and private, and small talk may bore you. People may find you hard to ignore.", goodFor: "Ending an old chapter or doing deep work on yourself.", watch: "You may hold on too tightly. Tell someone you trust how you’re doing." },
    DSC: { title: "Relationships go deep here.", feel: "You may meet someone you can’t stop thinking about, and learn a lot about trust.", goodFor: "Honest, close relationships and working through something together.", watch: "If someone tries to control you, that isn’t your lesson to learn. Get support and leave." },
    MC: { title: "You step into power here.", feel: "You may be given real influence, or have to rebuild your career from the ground up.", goodFor: "Leading, research, money and turning something around.", watch: "Office politics may be strong, so keep your work honest and your notes in order." },
    IC: { title: "Old family stories come up here.", feel: "You may learn something about where you come from, and let go of something you’ve carried.", goodFor: "Therapy, family history and making a home on your own terms.", watch: "This can be heavy to do alone, so keep people close." },
  },
  "North Node": {
    is: "The North Node stands for the direction you’re growing in",
    trip: "Notice who you meet, and what they ask you.", live: "You may feel stretched here in a way that makes sense later.",
    ASC: { title: "You grow into yourself here.", feel: "You may have to decide for yourself more often, and like who that makes you.", goodFor: "Independence and learning to go first.", watch: "Growing can be uncomfortable, and you’re allowed to rest from it." },
    DSC: { title: "The people here help you grow.", feel: "Someone may ask you to share, trust or meet them halfway, and it may change you.", goodFor: "Partnership, teamwork and asking for help.", watch: "A meeting can matter and still not be meant to last." },
    MC: { title: "You move toward your calling here.", feel: "Work may start to feel like it’s about something bigger than the job.", goodFor: "Changing careers or taking your own goals seriously.", watch: "You may miss home while you reach for more, so plan visits." },
    IC: { title: "You learn to belong here.", feel: "You may care less about what you’ve achieved and more about who’s at the table.", goodFor: "Making a home, family and staying put.", watch: "Slowing down may feel like falling behind. Give it a season." },
  },
  Chiron: {
    is: "Chiron stands for an old hurt and what it taught you",
    trip: "Be gentle with yourself, and don’t overbook.", live: "You may end up helping people with something you once needed help with.",
    ASC: { title: "You’re more tender here.", feel: "You may feel exposed about something you usually hide, and find that people are kind about it.", goodFor: "Being honest about what you’ve been through.", watch: "You may take comments personally. Give people a second chance to explain." },
    DSC: { title: "You understand people deeply here.", feel: "You may be drawn to people who’ve been hurt, or meet someone who understands your story.", goodFor: "Friendships built on honesty.", watch: "You can care about someone without fixing them." },
    MC: { title: "You help people through your work here.", feel: "What you’ve lived through may become something you teach.", goodFor: "Teaching, mentoring and caring work.", watch: "You may feel like a fake at first. Most people do." },
    IC: { title: "You make peace with home here.", feel: "Thoughts about family and childhood may come up, with a chance to do it differently.", goodFor: "Making the kind of home you wanted as a child.", watch: "Don’t do the hard parts alone. A friend or a therapist can help." },
  },
};

/** The South Node sits exactly opposite the North Node, so its rising line IS the
 *  North Node's setting line, and so on. Show one line, and say both on it. */
export const SOUTH_NODE_SHARES: Record<PlaceAngle, PlaceAngle> = { ASC: "DSC", DSC: "ASC", MC: "IC", IC: "MC" };

/** The question first, then the lines that answer it, strongest match first.
 *  Six questions, not eight: Rest and Healing asked for the same three lines. */
export const PLACE_QUESTIONS: { id: string; label: string; ask: string; lines: [string, PlaceAngle][] }[] = [
  { id: "love", label: "Love", ask: "Where might love come easier?", lines: [["Venus", "DSC"], ["Venus", "ASC"], ["Jupiter", "DSC"], ["Moon", "DSC"], ["Sun", "DSC"], ["Mars", "DSC"], ["Venus", "IC"]] },
  { id: "home", label: "Home", ask: "Where might I feel at home?", lines: [["Moon", "IC"], ["Venus", "IC"], ["Jupiter", "IC"], ["Sun", "IC"], ["Moon", "ASC"], ["Neptune", "IC"]] },
  { id: "work", label: "Work", ask: "Where might my work go well?", lines: [["Sun", "MC"], ["Jupiter", "MC"], ["Mercury", "MC"], ["Saturn", "MC"], ["Venus", "MC"], ["Mars", "MC"], ["Pluto", "MC"]] },
  { id: "purpose", label: "Purpose", ask: "Where might I find my direction?", lines: [["North Node", "MC"], ["North Node", "ASC"], ["Sun", "MC"], ["Sun", "ASC"], ["North Node", "DSC"], ["North Node", "IC"]] },
  { id: "adventure", label: "Adventure", ask: "Where might I feel most alive?", lines: [["Jupiter", "ASC"], ["Uranus", "ASC"], ["Mars", "ASC"], ["Sun", "ASC"], ["Mercury", "ASC"]] },
  { id: "change", label: "Change", ask: "Where might I start over?", lines: [["Pluto", "ASC"], ["Uranus", "ASC"], ["Uranus", "IC"], ["Uranus", "MC"], ["Pluto", "MC"], ["Pluto", "IC"], ["Saturn", "ASC"], ["Chiron", "ASC"], ["Neptune", "ASC"]] },
];

/** "Venus was setting here at the minute you were born, so ..." Only ever names the real line. */
export function whyLine(planet: string, angle: PlaceAngle): string {
  const p = PLACE_LINES[planet];
  const name = /Node$/.test(planet) || planet === "Sun" || planet === "Moon" ? `The ${planet}` : planet;
  return `${p.is}. ${name} ${ANGLE_IS[angle].why}.`;
}
