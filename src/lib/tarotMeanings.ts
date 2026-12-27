/**
 * The one source of truth for what each tarot card means (Dec 2026).
 *
 * Before this, src/lib/tarot.ts carried its own short upright/reversed text
 * and this file carried a longer one, and the two disagreed on some cards
 * (Two of Swords reversed was "a forced choice" in one and "clarity" in the
 * other). Now `upright` and `reversed` here are the core meaning, tarot.ts
 * reads them for uprightMeaning/reversedMeaning, and love/career follow the
 * same reading. Mainstream Rider-Waite-Smith meanings, written as themes to
 * reflect on; `spiritual` and `advice` are tied to what is drawn on the card.
 */
export interface CardMeaning {
  upright: string;
  reversed: string;
  love: string;
  career: string;
  spiritual: string;
  advice: string;
}

export const tarotMeanings: Record<string, CardMeaning> = {
  // MAJOR ARCANA (0-21)
  "major-0": {
    upright: "The Fool shows a red bundle tied to a stick, a lemon, a luggage tag and an old key, everything you need for a trip that hasn't started yet. This card points to a fresh start, curiosity, and the willingness to begin before you have every answer. Trust yourself enough to take the first step, and keep your eyes open as you go.",
    reversed: "Reversed, The Fool points to a new start that has gone wrong in one of two directions: leaping without looking, or holding back out of fear. Either way, the beginning isn't getting the attention it needs. Ask yourself whether you need more caution or more courage right now.",
    love: "In love, The Fool speaks to new romance, fresh emotional beginnings, or the willingness to be vulnerable. It can also warn against blindly ignoring red flags in your eagerness to connect.",
    career: "At work, this card signals a new opportunity, career pivot, or the courage to pitch that bold idea. It rewards those willing to take calculated risks and start something that hasn't been done before.",
    spiritual: "The Fool packs light, with only a small bundle, a lemon and a key, because the trip matters more than the luggage. Spiritually, this card asks you to stay curious and let your own instincts walk beside you.",
    advice: "Take the first small step, and watch where you're putting your feet."
  },
  "major-1": {
    upright: "The Magician shows a bottle and a glass of red wine, a shell, a wooden wand and a sprig of rosemary laid out together, like tools set out before work. This card says you have the skills and resources you need, and that focus is what turns them into something real. Pick one thing and give it your full attention.",
    reversed: "Reversed, The Magician points to talent that isn't being used well. Your energy may be scattered, self-doubt may be blocking you, or someone may be using clever words to mislead, and that someone can be you, talking yourself into something. Check whether your actions match what you say you want.",
    love: "In relationships, The Magician represents clear communication, attraction, and the power to create what you want together. Reversed, it warns of manipulation, mixed messages, or lack of genuine connection.",
    career: "At work, this is pure manifestation energy—the ability to pitch, close, persuade, and create results. You have the tools. Reversed suggests poor communication, lost opportunities, or lack of follow-through.",
    spiritual: "Everything on The Magician's card is ready to use, which is what an idea looks like once it has what it needs to become real. Spiritually, this card asks you to connect what you believe with what you actually do each day.",
    advice: "Use what's already on your table. Choose one goal and act on it today."
  },
  "major-2": {
    upright: "The High Priestess shows a crescent moon above a blue and white bowl, two figs and a starry blue veil draped behind them. This card points to intuition, quiet knowing, and things that are not yet fully revealed. Slow down and listen to what you sense before you look for answers outside yourself.",
    reversed: "Reversed, The High Priestess points to being out of touch with your intuition, or to secrets kept from you or by you. You may be ignoring a feeling you already have. Ask yourself what you know but haven't wanted to look at.",
    love: "In love, she represents deep connection, intuition about a partner, and the sacred knowing that precedes words. Reversed, she can signal secrets, emotional unavailability, or intuitive confusion.",
    career: "At work, this card speaks to hidden information, strategic listening, and trusting your read on a situation or person. Reversed suggests miscommunication, missing crucial intel, or poor judgment.",
    spiritual: "The veil on The High Priestess's card hides part of the picture, a reminder that some understanding arrives slowly. Spiritually, this card invites quiet time, like meditation or journaling, so your inner voice has room to speak.",
    advice: "Get quiet before you decide, and write down what your gut is telling you."
  },
  "major-3": {
    upright: "The Empress shows a vase of fresh flowers on soft linen, with ripe pomegranates and a small bowl beside it. This card points to nurturing, creativity, comfort, and things growing at their natural pace. Tend what you care about, including yourself, and enjoy the pleasures of your senses.",
    reversed: "Reversed, The Empress points to growth that has stalled because care is missing somewhere. You may be giving so much to others that you have nothing left, or a project may feel creatively blocked. Ask where you need to receive some of the care you usually give.",
    love: "In love, The Empress is sensuality, deep connection, growing something together, and lasting beauty in relationship. Reversed, it can signal lack of care, disconnection from your body, or codependency.",
    career: "At work, this is creative flow, abundance mindset, and projects that feel generative. It can also mean self-employment or creative ventures. Reversed suggests creative blocks or difficulty closing projects.",
    spiritual: "The flowers and ripe fruit on The Empress's card grew because someone tended them through a whole season. Spiritually, this card asks you to treat your body and your rest as part of your practice.",
    advice: "Nourish yourself first, then the things you're growing."
  },
  "major-4": {
    upright: "The Emperor shows a gold crown, a scepter and a coin stamped with a ruler's face, resting on a red cloak. This card points to structure, responsibility, and leadership that creates stability. Set clear boundaries, make a plan, and take charge of what is yours to run.",
    reversed: "Reversed, The Emperor points to control that has gone wrong in one of two ways: too much of it, as rigid or domineering behavior, or too little, as chaos and avoided responsibility. Something needs firmer and fairer structure. Ask whether you're gripping too tightly or not holding the reins at all.",
    love: "In love, The Emperor represents stability, commitment, and a partner who leads with integrity. Reversed, he can signal domination, emotional coldness, or lack of follow-through.",
    career: "At work, this is executive energy, clear systems, and the ability to lead. You know what needs to be done and you do it. Reversed suggests chaos, avoidance of responsibility, or poor management.",
    spiritual: "The Emperor's crown and scepter are heavy and made to last, the tools of someone who protects what he builds. Spiritually, this card asks you to be the steady authority in your own life.",
    advice: "Set one clear boundary that protects what matters to you."
  },
  "major-5": {
    upright: "The Hierophant shows an old green book, a tall staff with three crossbars and an embroidered stole, the tools of a teacher passing on tradition. This card points to tradition, teachers, shared values, and learning within an established system. A mentor, a community, or a proven method can help you right now.",
    reversed: "Reversed, The Hierophant points to questioning the rules. A tradition or institution may feel too tight, and you may need to find your own way of doing things. Ask which beliefs you hold because they're true for you and which you hold because you were told to.",
    love: "In love, The Hierophant represents commitment and a relationship built on shared values. Reversed, it can signal rigid expectations or a relationship that doesn't fit conventional rules.",
    career: "At work, this is institutional power, credentials, mentorship, and traditional career paths. You might be drawn to teaching or formal positions of authority. Reversed suggests resistance to structure or feeling stifled by it.",
    spiritual: "The worn book on The Hierophant's card stands for knowledge handed from one generation to the next. Spiritually, this card invites you to learn from a teacher or a tradition and keep what genuinely helps you.",
    advice: "Ask someone who has done this before, then decide what fits you."
  },
  "major-6": {
    upright: "The Lovers shows two glasses of wine, one white and one red, side by side with a fig, a peach and a sprig of blossom. This card points to a meaningful relationship and to an important choice made from your values. Choose what is true for you, with your whole heart.",
    reversed: "Reversed, The Lovers points to something out of alignment in a relationship or a choice. Values may not match, the give and take may be uneven, or you may be choosing against what you actually want. An honest conversation, with someone else or with yourself, is probably due.",
    love: "In love, The Lovers radiates romance, deep compatibility, and the decision to commit fully. Reversed, it warns of conflicts, dishonesty, or relationships built on false foundations.",
    career: "At work, this is alignment—you're doing work that matches your values. Reversed suggests you're in the wrong role or have lost integrity in how you work.",
    spiritual: "The two glasses on The Lovers card hold different wines poured for the same table, a choice two people make together. Spiritually, this card asks you to let your values, rather than your fears, guide what you commit to.",
    advice: "Make the choice you can stand behind, and say it honestly."
  },
  "major-7": {
    upright: "The Chariot shows a small red car with a Rome license plate, a packed suitcase, a key on a tassel and a sprig of laurel. This card points to determination, focus, and moving forward by getting opposing forces to pull in one direction. Decide where you're going and commit to it.",
    reversed: "Reversed, The Chariot points to losing direction or control. Different parts of your life, or different people, may be pulling you different ways, or you may be pushing hard without a clear destination. Stop and decide where you're actually trying to go.",
    love: "In love, The Chariot represents pursuit, commitment, and moving forward together. It can also signal the need to claim your own power in a relationship. Reversed suggests power struggles or feeling stuck.",
    career: "At work, this is unstoppable forward motion—promotions, projects completed, goals hit. You're driving the vision. Reversed suggests stalled projects, lack of direction, or power struggles with authority.",
    spiritual: "The key on The Chariot's card is already in hand, so the trip goes wherever you steer it. Spiritually, this card asks you to bring your conflicting impulses into line through a clear intention.",
    advice: "Name your destination, then steer every choice toward it."
  },
  "major-8": {
    upright: "Strength shows a calm lion beside a red poppy, with a gold infinity sign resting at its feet. This card points to courage, patience, and the kind of power that comes from calm rather than force. Meet what is difficult, inside you or around you, with steadiness and compassion.",
    reversed: "Reversed, Strength points to self-doubt or to emotions running the show. You may be questioning whether you can handle something, or reacting with force when gentleness would work better. Give yourself the patience you'd give a frightened animal.",
    love: "In love, Strength is unconditional presence, emotional maturity, and the courage to love without trying to control. Reversed suggests insecurity, attempts to control a partner, or emotional fragility.",
    career: "At work, this is inner confidence, the ability to lead without aggression, and resilience through challenge. Reversed suggests doubt, burnout, or using power inappropriately.",
    spiritual: "The lion on the Strength card rests calmly beside a poppy, not caged or chained. Spiritually, this card asks you to befriend your strongest feelings instead of fighting them.",
    advice: "Be gentle and steady with yourself, especially where you feel wild."
  },
  "major-9": {
    upright: "The Hermit shows an old brass lantern lit beside a stack of books, the kind of light you read by alone. This card points to solitude, reflection, and finding answers by turning inward. Time on your own right now can show you what you actually think.",
    reversed: "Reversed, The Hermit points to solitude that has turned into isolation. You may be withdrawing when you need people, or thinking in circles without getting anywhere. If the quiet has stopped helping and started weighing on you, that's a sign to reach out rather than retreat further.",
    love: "In love, The Hermit can signal a need for space, time apart to reconnect with self, or a partner who needs solitude. Reversed suggests emotional unavailability or loneliness within relationship.",
    career: "At work, this is deep focus, research, or work best done independently. You're moving your work forward through concentration. Reversed suggests avoidance of teamwork or lack of progress due to overthinking.",
    spiritual: "The Hermit's lantern lights only the next few steps, and that is enough to keep walking. Spiritually, this card invites solitude that helps you hear yourself, like a walk, a meditation, or a day offline.",
    advice: "Take some quiet time on purpose, and come back when you've heard yourself."
  },
  "major-10": {
    upright: "The Wheel of Fortune shows a wooden wheel standing over a fold of dark blue cloth, with a sword lying across it. This card points to cycles, turning points, and the fact that circumstances change. Notice what is shifting and look for the opening it creates.",
    reversed: "Reversed, the Wheel points to resisting a change or feeling stuck in a pattern that keeps repeating. Things may feel like they're going against you. Ask what part of the cycle you can influence and what you might need to let go.",
    love: "In love, The Wheel signals cycles, timing, and the turning of seasons in relationship. Reversed suggests feeling unlucky in love or stuck in repetitive relationship patterns.",
    career: "At work, this is opportunity, timing, and the cyclical nature of careers. Something is turning in your favor or moving on. Reversed suggests bad timing, missed opportunities, or feeling stuck.",
    spiritual: "The wheel keeps turning, and every turn brings a different part of it to the top. Spiritually, this card asks you to find a still center that doesn't depend on whether things are going up or down.",
    advice: "Look at what's changing, and adjust your plan to meet it."
  },
  "major-11": {
    upright: "Justice shows an owl perched on a law book, with an upright sword, a sealed scroll and an olive branch beside it. This card points to fairness, honesty, and cause and effect, the plain fact that choices lead to results. It asks for a clear-eyed look at your own part in a situation and a fair decision about what to do next.",
    reversed: "Reversed, Justice points to unfairness or to a truth being avoided. You may be dealing with a situation that isn't fair to you, or someone, possibly you, may not be owning their part. Ask what an honest accounting would look like and where you need to ask for fairness.",
    love: "In love, Justice represents honesty, fairness, and balance between partners. It can signal a need to have an honest conversation. Reversed suggests dishonesty, imbalance, or unfair treatment.",
    career: "At work, this is accountability, clear consequences, and fair dealings. Contracts, legal matters, and honest evaluation matter here. Reversed suggests legal issues, unfair treatment, or avoidance of responsibility.",
    spiritual: "The sword on the Justice card stands straight while the owl watches calmly, cutting through to the truth while weighing both sides. Spiritually, this card asks you to make choices you'd be at peace with if everyone could see them.",
    advice: "Be honest about your part, and ask for fairness where you're owed it."
  },
  "major-12": {
    upright: "The Hanged Man shows a blue scarf and a single boot hanging from a branch, with an hourglass and a small candle below. This card points to a pause, a surrender of control, and seeing a situation from a new angle. Waiting right now can show you something that pushing would miss.",
    reversed: "Reversed, The Hanged Man points to a pause that has turned into stalling. You may be resisting a necessary wait, or putting off a decision while telling yourself you're being patient. Ask whether you're gaining perspective or avoiding a choice.",
    love: "In love, The Hanged Man can signal the need to see your relationship differently, to sacrifice something small for the greater good, or to pause before acting. Reversed suggests feeling trapped or victimized.",
    career: "At work, this is a pause in momentum, a different way of approaching a problem, or the need to let go of control. Reversed suggests stagnation or refusal to adapt.",
    spiritual: "Everything on The Hanged Man's card hangs still and waits, which shows that a pause can bring calm. Spiritually, this card invites you to let go of how you think things should go and see what's actually there.",
    advice: "Stop pushing for a day, and look at the problem from another side."
  },
  "major-13": {
    upright: "Death shows a skull among dark and pale flowers, with an hourglass and fallen petals around it. This card is about endings and change, and it is not a prediction of anyone's physical death. Something has run its course, and letting it close makes room for what comes next.",
    reversed: "Reversed, Death points to holding on to something that has already ended, or fearing a change that has already begun. Resisting it tends to make the transition slower and harder. Ask what you're keeping alive out of habit or fear.",
    love: "In love, Death signals the end of a chapter—an old pattern ending, a shift in the relationship dynamic, or moving forward. Reversed suggests being stuck in an old relationship pattern or refusing to let someone go.",
    career: "At work, this is a significant change—career pivot, ending a project, or moving roles. Something is concluding to make space for something new. Reversed suggests job stagnation or refusing necessary change.",
    spiritual: "The petals have fallen on the Death card, but the flowers beside them are still open, so every ending here sits next to something still growing. Spiritually, this card asks you to let an old version of yourself go with some gratitude.",
    advice: "Let what's finished be finished, and make space for the next thing."
  },
  "major-14": {
    upright: "Temperance shows a white pitcher pouring water into two bowls, with a folded cloth and a sprig of olive. This card points to balance, moderation, patience, and blending different parts of your life into something that works. Steady, moderate steps will serve you better than extremes.",
    reversed: "Reversed, Temperance points to imbalance or excess. Too much of one thing, whether work, spending, worry, or control, is throwing everything else off, and impatience may be pushing you to extremes. Look for the one area that needs to come back toward the middle.",
    love: "In love, Temperance is harmony, balance between partners, and the ability to blend two people into one relationship. Reversed suggests conflict, inability to compromise, or emotional excess.",
    career: "At work, this is steady progress, good timing, and balance between ambition and sustainability. You're building something that lasts. Reversed suggests imbalance—working too hard, moving too fast, or inconsistency.",
    spiritual: "The pitcher pours into two bowls without spilling, a picture of patient blending. Spiritually, this card asks you to bring your opposites together slowly, without forcing it.",
    advice: "Choose the moderate option, and give it time."
  },
  "major-15": {
    upright: "The Devil shows an open iron shackle on a chain, a spilled goblet of red wine, a bunch of grapes and a thorny stem. This card points to unhealthy attachments, habits, or patterns that hold you more than you'd like. Naming what has a hold on you is the first step toward loosening it.",
    reversed: "Reversed, The Devil points to breaking free. You're seeing a habit, relationship, or belief that held you for what it is, and you're starting to take your power back. Keep going, and ask for support if the pull is strong.",
    love: "In love, The Devil can signal toxic patterns, codependency, or bondage to someone or something. Reversed suggests breaking free from unhealthy dynamics and reclaiming yourself.",
    career: "At work, this is recognizing that you've accepted limiting beliefs, that your job has become a cage, or that fear has bound you. Reversed is breaking free from a bad situation and stepping into your power.",
    spiritual: "The shackle on The Devil's card is already open, so whoever wore it could leave once they noticed. Spiritually, this card asks you to look honestly at your shadow and at the habits that keep you stuck.",
    advice: "Name one thing that has too much hold on you, and loosen it a little."
  },
  "major-16": {
    upright: "The Tower shows a crumbling stone tower with a crown fallen at its base and a bolt of lightning beside it. This card points to sudden change, a shock, or a truth that breaks open something built on a weak foundation. It is unsettling, and it also clears the way to build on something more solid.",
    reversed: "Reversed, The Tower points to an upheaval that is being held off or felt slowly instead of all at once. You may be trying to keep something standing that needs to change, or you may be living through the aftershocks. Ask what you would build differently if you started fresh.",
    love: "In love, The Tower is a shocking revelation or a sudden shift that shakes the relationship's foundations. Reversed suggests tension building or the slow aftermath of collapse.",
    career: "At work, this is an unexpected change, a sudden change in direction, or a plan that falls through. Something you relied on gives way. Reversed suggests you're either rebuilding or still feeling the aftershocks.",
    spiritual: "The lightning in The Tower is a flash of sudden insight that shows what was hollow. Spiritually, this card asks you to let a hard truth rearrange what needed rearranging.",
    advice: "When something shakes, check the foundation before you rebuild."
  },
  "major-17": {
    upright: "The Star shows a gold eight-pointed star resting on soft cloth, with small stars above it and a sprig of white blossom. This card points to hope, healing, and renewal after a hard time. Let yourself feel hopeful again, and take small steps that help you recover.",
    reversed: "Reversed, The Star points to losing hope or feeling disconnected from what gives your life meaning. You may be tired in a way that makes the future hard to picture. Start with one small thing that has helped before, and reach out to someone if the heaviness hangs on.",
    love: "In love, The Star is hope, healing after heartbreak, and faith that love can feel good again. Reversed suggests losing hope in love or in a relationship.",
    career: "At work, this is inspiration, finding meaning in your work, and moving toward a career goal that calls to you. Reversed suggests loss of motivation or feeling directionless.",
    spiritual: "The Star shines quietly after the storm of The Tower, giving its light freely. Spiritually, this card asks you to do something that renews you, even something small.",
    advice: "Do one small thing today that gives you a little hope."
  },
  "major-18": {
    upright: "The Moon shows a crescent moon and stars above a dark blue blanket and a smooth gray stone. This card points to uncertainty, dreams, anxiety, and things that aren't clear yet. Move slowly, trust your instincts, and don't treat your fears as facts.",
    reversed: "Reversed, The Moon points to confusion starting to clear. Something hidden may be coming to light, or a fear that felt huge may be shrinking now that you can see it. Let the new clarity guide your next step.",
    love: "In love, The Moon signals intuition about a partner, hidden aspects in relationship, or need to trust gut feelings. Reversed suggests clarity about someone's true nature or seeing through romantic illusions.",
    career: "At work, this is unclear situations, intuitive decisions, and trusting your read when you don't have full information. Reversed suggests the fog lifting or finally understanding what was hidden.",
    spiritual: "The light on The Moon card is dim, but it is enough to keep going by. Spiritually, this card asks you to pay attention to your dreams and feelings without letting fear choose the direction.",
    advice: "Don't decide in the fog. Wait for more light, and check your fears against the facts."
  },
  "major-19": {
    upright: "The Sun shows a bright golden sun above a sunflower in full bloom. This card points to joy, warmth, success, and feeling like yourself. Enjoy what is going well and let other people see you happy.",
    reversed: "Reversed, The Sun points to joy that is hard to reach right now. You may be tired, pushing for a happiness you don't feel, or not letting yourself enjoy what's good. Look for one simple thing that brings you real warmth.",
    love: "In love, The Sun is partnership bliss, shared joy, and the radiance of being truly happy with someone. Reversed suggests surface happiness that's hollow or joy that's hard to access.",
    career: "At work, this is success, recognition, and work that energizes you. Projects are succeeding. Reversed suggests burnout, hollow success, or work that's consuming rather than fulfilling.",
    spiritual: "The sunflower on The Sun card faces the light with nothing held back, open and unafraid. Spiritually, this card invites plain, simple joy that you don't have to earn.",
    advice: "Do something today just because it makes you happy."
  },
  "major-20": {
    upright: "Judgement shows a brass trumpet with a white banner hanging from it and white lilies opening below. This card points to a wake-up call, an honest look back, and answering a call you've been hearing for a while. You're ready to take stock and step into a new chapter.",
    reversed: "Reversed, Judgement points to avoiding a call or being too hard on yourself about the past. Self-criticism may be keeping you from moving on. Ask what you'd do if you forgave yourself for what's behind you.",
    love: "In love, Judgement signals the decision to commit, clarity on what you want in partnership, or a relationship reaching a turning point. Reversed suggests avoidance of commitment or fear of being seen fully.",
    career: "At work, this is clarity on your path, readiness for the next level, or a major decision point. You know what needs to happen. Reversed suggests doubt, procrastination, or fear of promotion.",
    spiritual: "The trumpet in Judgement is a call, and the lilies opening below it are the answer. Spiritually, this card asks you to listen for what is calling you now and to answer it.",
    advice: "Look back honestly once, then answer the call in front of you."
  },
  "major-21": {
    upright: "The World shows a globe on a brass stand inside a laurel wreath, with a star shining above it. This card points to completion, wholeness, and a cycle coming to a satisfying end. Take time to celebrate what you've finished before you start the next thing.",
    reversed: "Reversed, The World points to something left unfinished. You may be very close to completing a goal but stuck on the last step, or not ready to close the chapter. Ask what one thing would let you call this done.",
    love: "In love, The World is partnership completion, marriage, or the arrival at the relationship you've been seeking. Reversed suggests unfinished business or being stuck before the next phase.",
    career: "At work, this is project completion, career fulfillment, or arriving at a goal. You did it. Reversed suggests incomplete projects or a career plateau.",
    spiritual: "The globe sits inside the wreath, the whole world held in one complete circle. Spiritually, this card asks you to recognize how far you've come and feel complete before moving on.",
    advice: "Finish the last step, then celebrate before you start again."
  },

  // MINOR ARCANA - WANDS (Fire element - Passion, Creativity, Action)
  "wands-1": {
    upright: "The Ace of Wands shows a single budding branch with a flame burning at its tip. This card points to a new idea, a burst of energy, or the start of a creative project. Act on the spark while it's fresh.",
    reversed: "Reversed, the Ace of Wands points to a spark that isn't catching. Enthusiasm may have stalled, a project may be delayed, or you may be unsure what to do with an idea. Ask what small step would get it moving.",
    love: "In love, the Ace signals new passion, exciting attraction, or rekindled desire. Reversed suggests lack of spark or creative connection.",
    career: "At work, this is a new opportunity, a project you're excited about, or breakthrough thinking. Reversed suggests creative blocks or opportunity delays.",
    spiritual: "The leaves sprouting from the staff show new life in what looked like plain wood. Spiritually, this card asks you to follow what genuinely excites you.",
    advice: "Take one concrete step on the idea today."
  },
  "wands-2": {
    upright: "The Two of Wands shows two lit, budding branches with a small crystal set between them. This card points to planning, looking ahead, and deciding where to take what you've started. You can see your options, and it's time to choose one.",
    reversed: "Reversed, the Two of Wands points to fear of the unknown or a plan that hasn't been thought through. You may be playing it safe or stuck in indecision. Ask what you need to know before you can choose.",
    love: "In love, this card signals planning together, making decisions as a couple, or choosing to deepen commitment. Reversed suggests indecision about the relationship or unclear direction.",
    career: "At work, this is strategic thinking, planning your next move, or deciding between opportunities. Reversed suggests lack of clarity or hesitation on your career path.",
    spiritual: "The crystal between the two branches holds a bigger plan than either branch alone. Spiritually, this card asks you to look past what is familiar and imagine a bigger life.",
    advice: "Write down your two best options, and pick one."
  },
  "wands-3": {
    upright: "The Three of Wands shows three lit branches standing on a horizon where the sun is just rising. This card points to progress, expansion, and plans starting to pay off. Keep looking ahead, and be ready to go further than you first planned.",
    reversed: "Reversed, the Three of Wands points to delays and frustration. Plans may be moving slower than you hoped, or obstacles keep appearing where you expected a clear path. Ask whether you need more help, more patience, or a different route.",
    love: "In love, this card signals relationship growth, expanding together, or meeting new people. Reversed suggests relationship feeling stuck or expansion that's unwanted.",
    career: "At work, this is business growth, successful projects, and expansion. Reversed suggests stalled growth or projects that aren't moving as expected.",
    spiritual: "The sun is only starting to rise behind the three branches, and what you sent out is on its way. Spiritually, this card asks you to keep your vision wide while you wait for results.",
    advice: "Check on what you've already set in motion, and plan your next step."
  },
  "wands-4": {
    upright: "The Four of Wands shows four lit branches standing around a small gold wreath. This card points to celebration, homecoming, and a milestone worth marking. Enjoy the stability and belonging you've built.",
    reversed: "Reversed, the Four of Wands points to tension at home or in a group that should feel supportive. A celebration may feel hollow, or you may not be letting yourself rest after a win. Ask where you need more real belonging.",
    love: "In love, this card signals wedding, commitment celebration, or deep happiness in partnership. Reversed suggests celebrating prematurely or joy that doesn't feel genuine.",
    career: "At work, this is project completion, team celebration, or achievement reached. Reversed suggests incomplete work or hollow success.",
    spiritual: "The wreath set between the four branches marks a safe place to gather. Spiritually, this card asks you to honor your milestones with the people who matter.",
    advice: "Mark the milestone with the people you love."
  },
  "wands-5": {
    upright: "The Five of Wands shows five lit branches crossed over each other in a tangle. This card points to competition, disagreement, and clashing ideas. The friction can sharpen everyone if it stays fair.",
    reversed: "Reversed, the Five of Wands points to a conflict settling down. Tension is easing, people are finding common ground, or you're choosing not to fight over something that isn't worth it. Let the peace hold.",
    love: "In love, this card signals conflict, miscommunication, or passion without harmony. Reversed suggests resolving conflict and moving toward understanding.",
    career: "At work, this is workplace conflict, competing priorities, or office politics. Reversed suggests conflict resolution or finding alignment.",
    spiritual: "None of the five branches has fallen, which makes the tangle look more like practice than war. Spiritually, this card asks you to learn from friction without making enemies.",
    advice: "Keep the disagreement about the idea, not the person."
  },
  "wands-6": {
    upright: "The Six of Wands shows six lit branches standing in a row, with the tallest one in the middle. This card points to success, recognition, and confidence after a win. Let yourself be seen and accept the praise.",
    reversed: "Reversed, the Six of Wands points to recognition that doesn't come, or success that feels hollow. You may feel overlooked, or sense the praise won't last. Ask what success would mean to you if nobody else were watching.",
    love: "In love, this card signals being adored, attracting attention, or mutual admiration. Reversed suggests feeling invisible or success in love that doesn't feel authentic.",
    career: "At work, this is recognition, promotion, and being valued. Your work is being noticed. Reversed suggests being overlooked or success that feels undeserved.",
    spiritual: "The tallest branch stands in the middle, but the others stand right beside it. Spiritually, this card asks you to share your wins and stay humble in them.",
    advice: "Accept the compliment, and thank the people who helped."
  },
  "wands-7": {
    upright: "The Seven of Wands shows one lit branch standing upright while six more lean in toward it from both sides. This card points to standing your ground, defending your position, and holding firm under pressure. You have the advantage if you stay steady.",
    reversed: "Reversed, the Seven of Wands points to being worn down. You may be tired of defending yourself, or giving in to pressure when you'd rather hold firm. Ask which battles are actually worth your energy.",
    love: "In love, this card signals defending your relationship, navigating opposition from others, or standing up for what you need. Reversed suggests giving in or losing your voice.",
    career: "At work, this is defending your ideas, standing firm despite pressure, or facing workplace conflict with conviction. Reversed suggests compromising when you shouldn't or backing down.",
    spiritual: "The center branch holds its ground even with six others leaning in on it. Spiritually, this card asks you to protect what you believe in even when you feel unprepared.",
    advice: "Hold your ground on what matters, and let the rest go."
  },
  "wands-8": {
    upright: "The Eight of Wands shows eight lit branches flying through open air in the same direction. This card points to speed, movement, and news or progress arriving quickly. Act while things are moving.",
    reversed: "Reversed, the Eight of Wands points to delays and stalled momentum. Messages may be slow, plans may be stuck, or you may be rushing something that needs more time. Ask whether to wait or change course.",
    love: "In love, this card signals fast progress, quick decisions, or rapid relationship development. Reversed suggests relationship moving slowly or communication delays.",
    career: "At work, this is fast progress, quick wins, or rapid advancement. Reversed suggests project delays or slow-moving initiatives.",
    spiritual: "The wands fly through open sky with nothing in their way. Spiritually, this card asks you to go with the energy when it is clearly flowing.",
    advice: "Answer the message, and keep things moving."
  },
  "wands-9": {
    upright: "The Nine of Wands shows nine lit branches still standing, one of them tied with string where it cracked. This card points to resilience, persistence, and the last stretch of a long effort. You're closer to the end than it feels.",
    reversed: "Reversed, the Nine of Wands points to exhaustion and defensiveness. You may be running on empty, or guarding yourself so closely that no one can help. Ask what you can set down and who you can let in.",
    love: "In love, this card signals perseverance through relationship challenges or holding strong in your commitments. Reversed suggests exhaustion in relationship or need to release.",
    career: "At work, this is persevering through difficulty, not giving up on a goal, or holding your position. Reversed suggests burnout or needing to step back.",
    spiritual: "One branch is cracked and tied back together, and it is still standing with the rest. Spiritually, this card asks you to honor how much you've endured and rest where you can.",
    advice: "Keep going, and take the rest you need along the way."
  },
  "wands-10": {
    upright: "The Ten of Wands shows ten lit branches tied together in one heavy bundle. This card points to being overloaded with responsibility. You're carrying more than one person should.",
    reversed: "Reversed, the Ten of Wands points to putting some of the load down. You may be delegating, saying no, or realizing that some burdens were never yours to carry. Let the relief in.",
    love: "In love, this card signals relationship that's become burdensome or codependency where you're carrying too much. Reversed suggests healthier balance or releasing unhealthy patterns.",
    career: "At work, this is workload that's unsustainable, burnout, or overcommitment. You're carrying too much. Reversed suggests finally setting boundaries or delegating.",
    spiritual: "The bundle is tied so tightly that no single branch can be seen on its own. Spiritually, this card asks you to put some weight down so you can see where you're going.",
    advice: "Hand one task to someone else this week."
  },
  "wands-11": {
    upright: "The Page of Wands shows a single lit branch tied with an orange ribbon, with a struck match, a dry leaf and a luggage tag at its foot. This card points to curiosity, enthusiasm, and the start of an adventure or a new interest. Follow what excites you and learn as you go.",
    reversed: "Reversed, the Page of Wands points to enthusiasm without follow-through. Ideas may be scattered, or the excitement may fade before anything gets done. Pick one idea and give it a real try.",
    love: "In love, this card signals a playful new attraction or an approach to love that's still a little immature. Reversed suggests immaturity or lack of sincerity.",
    career: "At work, this is a young employee, new ideas, or youthful energy in the workplace. Reversed suggests inexperience without growth or impulsiveness in decision-making.",
    spiritual: "The match is freshly struck, the way a new interest feels when it first catches. Spiritually, this card asks you to approach life with a beginner's curiosity.",
    advice: "Try the new thing, and finish one small piece of it."
  },
  "wands-12": {
    upright: "The Knight of Wands shows a lit branch leaning hard forward, its flame and red ribbon streaming back over a map and a compass. This card points to bold action, adventure, and passion that moves fast. Go after what you want with energy, and keep enough awareness to avoid needless risks.",
    reversed: "Reversed, the Knight of Wands points to impulsive or reckless action. You or someone around you may be rushing without a plan or leaving things half done. Slow down long enough to aim.",
    love: "In love, this card signals a passionate, active partner or sudden romantic pursuit. Reversed suggests reckless passion or someone acting without consideration.",
    career: "At work, this is bold career moves, entrepreneurial energy, or taking risks. Reversed suggests poor decision-making or moving without strategy.",
    spiritual: "Everything on the Knight's card leans forward, from the flame to the ribbon. Spiritually, this card asks you to let passion move you while you choose the direction.",
    advice: "Act boldly, and decide where you're going first."
  },
  "wands-13": {
    upright: "The Queen of Wands shows a lit branch wrapped in a red scarf, with a sunflower, a feather and a small bowl of red berries at its base. This card points to confidence, warmth, and a magnetic presence that draws people in. Own your strengths and let yourself shine.",
    reversed: "Reversed, the Queen of Wands points to confidence that has slipped. Insecurity may be hiding behind a bold front, or confidence may have turned into jealousy or control. Ask what you need to feel secure without having to prove anything.",
    love: "In love, this card signals a confident, passionate partner or becoming more confident in your sensuality. Reversed suggests jealousy or manipulation in relationship.",
    career: "At work, this is creative leadership, confidence in your abilities, and magnetic presence. People follow your vision. Reversed suggests ego or difficult personality.",
    spiritual: "The feather at the Queen's feet is her quieter, intuitive side. Spiritually, this card asks you to trust your warmth and your instincts together.",
    advice: "Walk in like you belong there, because you do."
  },
  "wands-14": {
    upright: "The King of Wands shows a tall lit branch wrapped in a red scarf, standing steady above a dry oak leaf. This card points to vision, leadership, and turning big ideas into something real. Lead with your vision and invite others to build it with you.",
    reversed: "Reversed, the King of Wands points to leadership that has turned domineering or impulsive. Vision may be pushing past other people's needs, or big plans may lack follow-through. Ask whether you're leading people or running over them.",
    love: "In love, this card signals a passionate, ambitious partner or being inspired by someone's vision. Reversed suggests domination or vision that serves only ego.",
    career: "At work, this is entrepreneurial success, visionary leadership, or building something at scale. Reversed suggests arrogance or vision built on false foundations.",
    spiritual: "The flame on the King's branch burns steadily, fire that is lived with rather than feared. Spiritually, this card asks you to use your drive in service of something bigger than you.",
    advice: "Share the vision clearly, then let others help carry it."
  },

  // MINOR ARCANA - CUPS (Water element - Emotions, Love, Relationships)
  "cups-1": {
    upright: "The Ace of Cups shows a single white cup so full that water spills over its edge onto a water lily. This card points to new feelings, love, compassion, and emotional openness. Let your heart open to what is coming in.",
    reversed: "Reversed, the Ace of Cups points to blocked or held-back feelings. You may be protecting yourself after a hurt, or not letting love in. Ask what it would take to feel a little safer opening up.",
    love: "In love, the Ace signals new love, deep attraction, or renewed passion. Reversed suggests emotional unavailability or heartbreak.",
    career: "At work, this is creative inspiration, workplace harmony, or being moved by your work. Reversed suggests emotional disconnection from your job.",
    spiritual: "The cup overflows because it receives more than it can hold. Spiritually, this card asks you to let compassion flow to others and to yourself.",
    advice: "Tell someone how you feel."
  },
  "cups-2": {
    upright: "The Two of Cups shows two matching white cups standing side by side, with a white blossom between them. This card points to partnership, mutual respect, and a connection where both people give and receive. A relationship or collaboration has real balance.",
    reversed: "Reversed, the Two of Cups points to an imbalance or a break in connection. One person may be giving more than the other, or communication may have broken down. Ask what each of you needs that isn't being said.",
    love: "In love, this card signals deep connection, mutual attraction, or the beginning of real partnership. Reversed suggests disconnection or misalignment.",
    career: "At work, this is collaboration, partnership, and working well with someone. Reversed suggests friction with a partner or inability to work together.",
    spiritual: "The two cups stand as equals, each one just as full as the other. Spiritually, this card asks you to give and receive love on equal terms.",
    advice: "Meet the other person halfway."
  },
  "cups-3": {
    upright: "The Three of Cups shows three white cups standing close together with flowers at their feet. This card points to friendship, celebration, and community. Gather with your people and enjoy the connection.",
    reversed: "Reversed, the Three of Cups points to a social circle gone sour. There may be gossip, too much partying, or a sense of being left out of the group. Ask which friendships genuinely feed you.",
    love: "In love, this card signals social joy in a relationship, a shared circle of friends, or friend groups coming together. Reversed suggests gossip, outside interference, or feeling left out of each other's social lives.",
    career: "At work, this is teamwork, office camaraderie, and enjoying your colleagues. Reversed suggests office gossip, cliques, or feeling left out of the team.",
    spiritual: "The three cups stand in a small circle where no one stands above another. Spiritually, this card asks you to find joy and support in community.",
    advice: "Call a friend, and make a plan to celebrate something."
  },
  "cups-4": {
    upright: "The Four of Cups shows three cups standing together and a fourth set a little apart from them. This card points to boredom, withdrawal, and feeling unmoved by what's around you. It also gently suggests that something worth noticing may be on offer right now.",
    reversed: "Reversed, the Four of Cups points to coming out of a slump. Interest is returning, and you're starting to notice the opportunities around you again. Say yes to something that sparks a little curiosity.",
    love: "In love, this card signals disconnection from a partner, being in your head instead of with them, or missing romantic signals. Reversed suggests reconnection or seeing someone anew.",
    career: "At work, this is disengagement, lack of motivation, or being too caught up in problems to see opportunities. Reversed suggests renewed engagement.",
    spiritual: "The fourth cup waits patiently off to the side, whether or not anyone looks at it. Spiritually, this card asks you to look up from your thoughts and notice what life is offering.",
    advice: "Take a second look at what's being offered before you say no."
  },
  "cups-5": {
    upright: "The Five of Cups shows three cups knocked over in a spill of water, with two still standing behind them. This card points to grief, regret, and disappointment. The loss is real, and so is what remains.",
    reversed: "Reversed, the Five of Cups points to moving through grief toward acceptance. You're beginning to turn around and see the cups that are still standing. Let the healing happen at its own pace.",
    love: "In love, this card signals heartbreak, betrayal, or relationship loss. Reversed suggests moving through heartbreak and healing.",
    career: "At work, this is a project that didn't land, a setback, or disappointment in your career path. Reversed suggests recovering and moving forward.",
    spiritual: "Two cups are still standing behind the spill, a way back for when you're ready. Spiritually, this card asks you to grieve fully and then notice what is still yours.",
    advice: "Let yourself grieve, and then look at what's still standing."
  },
  "cups-6": {
    upright: "The Six of Cups shows six cups with small white flowers floating in the water. This card points to nostalgia, childhood memories, kindness, and someone or something from the past returning. Let good memories comfort you.",
    reversed: "Reversed, the Six of Cups points to being stuck in the past. You may be romanticizing how things used to be, or finding it hard to accept how they are now. Ask what from the past you want to keep and what you're ready to let go.",
    love: "In love, this card signals reconnection with an old flame or bringing innocence back to a relationship. Reversed suggests unhealthy attachment to past relationship.",
    career: "At work, this is returning to a previous role or industry, or finding joy in how things used to be. Reversed suggests being unable to adapt to change.",
    spiritual: "The flowers in the cups are a simple gift, given freely. Spiritually, this card asks you to reconnect with the openness and kindness you had as a child.",
    advice: "Revisit a good memory, then bring its warmth into today."
  },
  "cups-7": {
    upright: "The Seven of Cups shows seven cups, each filled with something different, from clear water to a dark swirl. This card points to many options, daydreams, and wishful thinking. Some choices are real and some are fantasy, so look closely before you choose.",
    reversed: "Reversed, the Seven of Cups points to clarity after confusion. You can see which options are real and which were wishful thinking. Choose the one that's actually within reach.",
    love: "In love, this card signals illusions about someone, projecting onto a partner, or tempting but unrealistic options. Reversed suggests clarity about someone's true nature.",
    career: "At work, this is unrealistic job options, fantasy about work, or being deceived about a role. Reversed suggests clarity on the best choice.",
    spiritual: "Every cup holds something different, which is how daydreams look from the outside. Spiritually, this card asks you to enjoy your imagination while keeping your feet on the ground.",
    advice: "Pick one option, and test it against reality."
  },
  "cups-8": {
    upright: "The Eight of Cups shows seven cups gathered together and an eighth far off in the distance. This card points to leaving something that no longer fulfills you, even though it took effort to build. Walking away can take real courage.",
    reversed: "Reversed, the Eight of Cups points to staying in something you've outgrown, or going back to it out of fear. You may sense it's time to go but feel unable to leave. Ask what you'd need in order to take the first step.",
    love: "In love, this card signals ending a relationship or walking away from someone who isn't right for you. Reversed suggests returning to an ex or staying in something unhealthy.",
    career: "At work, this is quitting a job that's wrong for you, leaving a career path, or moving away from mediocre success. Reversed suggests staying too long in a bad situation.",
    spiritual: "One cup has moved far from the others, leaving them behind to look for something deeper. Spiritually, this card asks you to follow the pull toward meaning, even when the path feels lonely.",
    advice: "If it no longer fills you, start planning your exit."
  },
  "cups-9": {
    upright: "The Nine of Cups shows nine full cups lined up neatly in rows. It's often called the wish card, and it points to contentment and enjoying what you wished for. Let yourself feel satisfied.",
    reversed: "Reversed, the Nine of Cups points to getting what you wanted and finding it doesn't satisfy, or waiting on a wish that hasn't come. Ask what would actually make you feel content.",
    love: "In love, this card signals happiness in relationship, getting the partner you wanted, or deep satisfaction. Reversed suggests hollow relationship or happiness that doesn't feel genuine.",
    career: "At work, this is career success, achievement of professional goals, and satisfaction in your work. Reversed suggests success that feels empty or unfulfilling.",
    spiritual: "Every cup is full and in its place, there to be enjoyed. Spiritually, this card asks you to appreciate what you have before reaching for more.",
    advice: "Enjoy what you have, and notice what truly satisfies you."
  },
  "cups-10": {
    upright: "The Ten of Cups shows ten full cups set in a circle with warm light glowing in the middle. This card points to emotional fulfillment, family, and a deep sense of belonging. Love and home feel whole.",
    reversed: "Reversed, the Ten of Cups points to strain behind the happy picture. Harmony at home may be shaky, or the happiness may be more on the surface than underneath. Ask what needs honest attention in your closest relationships.",
    love: "In love, this card signals lasting partnership or deep family happiness. Reversed suggests strain at home or family tension that needs attention.",
    career: "At work, this is a harmonious team, a workplace that feels like family, or deep satisfaction in your work community. Reversed suggests tension under a friendly surface.",
    spiritual: "The light in the middle reaches every cup in the circle, not only a few. Spiritually, this card asks you to cherish the people who make you feel at home.",
    advice: "Spend time with the people who feel like home."
  },
  "cups-11": {
    upright: "The Page of Cups shows a cup with a golden fish leaning out over its rim. This card points to new feelings, creative ideas, and messages that catch you off guard in a good way. Stay open and curious.",
    reversed: "Reversed, the Page of Cups points to feelings handled immaturely. You or someone around you may be too guarded to feel or too reactive to think, or a creative idea may be blocked. Give your feelings some room without acting on every one.",
    love: "In love, this card signals a sweet message, a new crush, or a tender beginning. Reversed suggests emotional immaturity in a relationship.",
    career: "At work, this is new emotional intelligence in yourself or a colleague, or receiving good news about a role. Reversed suggests emotional avoidance at work.",
    spiritual: "The fish in the cup is a surprise from the deep. Spiritually, this card asks you to welcome intuitive messages, even odd ones.",
    advice: "Follow the playful idea, and see where it goes."
  },
  "cups-12": {
    upright: "The Knight of Cups shows a white horse leaping out of a cup in a splash of water. This card points to romance, idealism, and following your heart. Act on your feelings, and keep one foot in reality.",
    reversed: "Reversed, the Knight of Cups points to charm without substance. Moods may swing, promises may go unkept, or someone may be more in love with an idea than with the actual person. Ask whether the words match the actions.",
    love: "In love, this card signals a romantic person in your life or a love letter energy. Reversed suggests manipulation or false charm.",
    career: "At work, this is creative inspiration, pursuing a passion project, or following your emotional truth at work. Reversed suggests wasted time on meaningless pursuits.",
    spiritual: "The horse leaps out of the cup carrying the water with it, so the feeling goes wherever it goes. Spiritually, this card asks you to follow your heart with care.",
    advice: "Offer what you feel, and back it up with action."
  },
  "cups-13": {
    upright: "The Queen of Cups shows a crowned white swan resting in a wide cup of water. This card points to compassion, emotional understanding, and intuition. You can hold space for others while staying true to what you feel.",
    reversed: "Reversed, the Queen of Cups points to emotions overflowing their banks. You may be absorbing other people's feelings until you lose track of your own, or giving care in a way that becomes controlling. Ask what you need for yourself.",
    love: "In love, this card signals an emotionally available, intuitive partner or becoming more emotionally aware yourself. Reversed suggests codependency or emotional overwhelm.",
    career: "At work, this is emotional intelligence, being the person people turn to, or bringing compassion to work. Reversed suggests being overwhelmed by others' emotions.",
    spiritual: "The swan rests calmly inside the cup, keeping what is precious close. Spiritually, this card asks you to protect your inner life while you care for others.",
    advice: "Care for others, and check in with your own feelings too."
  },
  "cups-14": {
    upright: "The King of Cups shows a crowned golden lion sitting calmly in a cup of water. This card points to emotional maturity, steadiness, and handling strong feelings with wisdom. Stay calm and kind under pressure.",
    reversed: "Reversed, the King of Cups points to emotions being pushed down rather than handled. A calm surface may be hiding a storm, or feelings may be used to manipulate. Ask what you're not letting yourself feel.",
    love: "In love, this card signals a partner with deep emotional wisdom or becoming more emotionally mature yourself. Reversed suggests emotional unavailability or coldness.",
    career: "At work, this is leadership through emotional intelligence, being the steady presence, or emotional expertise in your field. Reversed suggests emotional coldness in leadership.",
    spiritual: "The lion sits steady in the cup while the water moves around him. Spiritually, this card asks you to feel deeply without being thrown by it.",
    advice: "Feel it fully, then respond calmly."
  },

  // MINOR ARCANA - SWORDS (Air element - Intellect, Truth, Conflict)
  "swords-1": {
    upright: "The Ace of Swords shows a single sword standing straight up with its point to the sky. This card points to clarity, truth, and a breakthrough in understanding. See the situation clearly and say what's true.",
    reversed: "Reversed, the Ace of Swords points to confusion or a truth that is hard to hear. Clear thinking may be clouded, or something may be said too harshly. Take time to understand before you speak.",
    love: "In love, this card signals clarity about a relationship or honest conversation. Reversed suggests confusion or avoiding a necessary conversation.",
    career: "At work, this is mental clarity, breakthrough thinking, or understanding something crucial. Reversed suggests confusion or missed information.",
    spiritual: "The sword points straight up, clear and direct. Spiritually, this card asks you to cut through confusion and face what is true.",
    advice: "Name the truth plainly and kindly."
  },
  "swords-2": {
    upright: "The Two of Swords shows two swords crossed into an X. This card points to a stalemate, a hard choice, and avoiding a decision to keep the peace. Not choosing can only last so long.",
    reversed: "Reversed, the Two of Swords points to the stalemate breaking. The blindfold is slipping, and you're starting to see what you've been avoiding, even if the choice still feels hard. Gather the facts and make the decision.",
    love: "In love, this card signals being torn between two people or choices in a relationship. Reversed suggests making the choice or gaining clarity.",
    career: "At work, this is being stuck between options or a difficult career decision. Reversed suggests clarity on the right choice.",
    spiritual: "The two crossed swords hold each other still, like a mind that hasn't decided yet. Spiritually, this card asks you to quiet your mind and then open your eyes.",
    advice: "Take off the blindfold, and look at both options honestly."
  },
  "swords-3": {
    upright: "The Three of Swords shows a stone heart pierced by three swords. This card points to heartbreak, grief, and painful truth. It hurts, and the hurt deserves to be felt.",
    reversed: "Reversed, the Three of Swords points to healing after hurt. The worst of the pain may be easing, or a painful conversation may be moving toward understanding. Keep giving yourself time.",
    love: "In love, this card signals painful communication, betrayal, or heartbreaking truth. Reversed suggests healing from pain or moving past conflict.",
    career: "At work, this is difficult feedback, conflict, or painful truth about your role. Reversed suggests healing or moving past workplace conflict.",
    spiritual: "The crack running through the heart is where the hurt went in. Spiritually, this card asks you to let sorrow move through you instead of holding it in.",
    advice: "Let yourself feel it, and lean on someone you trust."
  },
  "swords-4": {
    upright: "The Four of Swords shows four swords laid out in a cross, their points meeting at a quiet center. This card points to rest, recovery, and stepping back to recharge. Your mind and body need a break.",
    reversed: "Reversed, the Four of Swords points to resisting rest. You may be pushing on even though you're exhausted, or finding it hard to switch off. If you don't choose rest, exhaustion tends to choose it for you.",
    love: "In love, this card signals a pause in conflict, the eye of the storm, or need for space. Reversed suggests conflict returning or inability to rest.",
    career: "At work, this is taking time off, stepping back from conflict, or mental reset. Reversed suggests inability to take a break.",
    spiritual: "The four swords point to an empty middle, a still place where peace can return. Spiritually, this card asks you to treat rest as part of healing.",
    advice: "Schedule real rest, and protect it."
  },
  "swords-5": {
    upright: "The Five of Swords shows three swords standing upright and two more lying on the ground. This card points to conflict, winning at a cost, and hollow victories. Ask whether being right is worth what it's costing.",
    reversed: "Reversed, the Five of Swords points to the fight winding down. You're ready to put the sword away, make peace, or forgive, yourself included. Reconciliation is possible once winning matters less.",
    love: "In love, this card signals relationship conflict that leaves lingering hurt. Reversed suggests reconciliation or choosing peace.",
    career: "At work, this is office conflict with damage on all sides or winning something that wasn't worth winning. Reversed suggests reconciliation or moving on.",
    spiritual: "Two of the swords lie on the ground, out of the fight. Spiritually, this card asks you to choose peace over pride.",
    advice: "Let it go, even if you could win."
  },
  "swords-6": {
    upright: "The Six of Swords shows six swords standing in two neat rows of three. This card points to transition, moving on from difficulty, and leaving rough water behind. The journey may feel quiet and sad, and it is taking you somewhere easier.",
    reversed: "Reversed, the Six of Swords points to finding it hard to move on. Unfinished business may be weighing down the boat, or you may be heading back to what you left. Ask what you need to settle before you can go.",
    love: "In love, this card signals moving past relationship conflict or leaving a relationship. Reversed suggests staying in conflict or returning to someone you left.",
    career: "At work, this is moving to a new role or leaving a conflict situation. Reversed suggests being stuck or returning to a bad job.",
    spiritual: "The six swords stand in an orderly line, the way things settle once you reach calmer ground. Spiritually, this card asks you to keep moving toward calmer water.",
    advice: "Keep moving forward, one quiet step at a time."
  },
  "swords-7": {
    upright: "The Seven of Swords shows six swords gathered together and a seventh standing off on its own. This card points to deception, sneakiness, or trying to get away with something. Check whether someone, possibly you, is cutting corners.",
    reversed: "Reversed, the Seven of Swords points to the truth coming out. A deception may be unraveling, or your conscience may be asking you to come clean. Choose honesty, even when it's uncomfortable.",
    love: "In love, this card signals deception, betrayal, or secrets in the relationship. Reversed suggests truth coming to light or choosing honesty.",
    career: "At work, this is dishonest tactics, corporate deception, or cutting corners unethically. Reversed suggests honesty or being caught.",
    spiritual: "One sword has slipped away from the rest, which is how a secret feels from the inside. Spiritually, this card asks you to live in a way that doesn't need hiding.",
    advice: "Be straightforward, and watch for anyone who isn't."
  },
  "swords-8": {
    upright: "The Eight of Swords shows eight swords standing in a ring around an empty patch of ground. This card points to feeling trapped, powerless, or stuck in your own fearful thinking. The bindings are looser than they feel.",
    reversed: "Reversed, the Eight of Swords points to breaking free. You're seeing that you have more choices than you thought, and you're starting to step out. Keep going.",
    love: "In love, this card signals feeling trapped in relationship or by another person's expectations. Reversed suggests liberation or recognizing you have choices.",
    career: "At work, this is feeling stuck in a job or role that's limiting. Reversed suggests finding freedom or recognizing your options.",
    spiritual: "The swords stand in a ring, but there is space between them to walk out. Spiritually, this card asks you to question the thoughts that keep you in place.",
    advice: "List the options you've ruled out, and look at them again."
  },
  "swords-9": {
    upright: "The Nine of Swords shows nine swords scattered at odd angles, as if dropped in a hurry. This card points to worry, anxiety, and sleepless nights. Fears often feel bigger in the dark than they are.",
    reversed: "Reversed, the Nine of Swords points to worry starting to lift. You're finding some relief or perspective, and the fear looks smaller now. If the worry keeps coming back, talking it through with someone can help.",
    love: "In love, this card signals anxiety about relationship or sleepless nights over someone. Reversed suggests relief and peace.",
    career: "At work, this is work anxiety or stress that's keeping you up. Reversed suggests finding peace or perspective.",
    spiritual: "The swords are scattered everywhere, but none of them points at anything, the way worries often don't. Spiritually, this card asks you to separate your fears from what is actually happening.",
    advice: "Write the worry down, and ask in the morning what you can do about it."
  },
  "swords-10": {
    upright: "The Ten of Swords shows ten swords driven into the ground in a close row. This card points to a painful ending and the feeling of hitting rock bottom. Once the last sword is down, nothing more can fall, and recovery can start from here.",
    reversed: "Reversed, the Ten of Swords points to recovery after the worst. You came through it, and you're starting to stand back up even if you can't feel it yet. Be gentle with yourself as you heal.",
    love: "In love, this card signals a painful ending or a heartbreak that feels total. Reversed suggests healing and moving forward.",
    career: "At work, this is a painful setback or an ending that feels like collapse. Reversed suggests recovery and finding new direction.",
    spiritual: "When the tenth sword is down, there are none left to fall. Spiritually, it asks you to trust that a new day follows even the hardest ending.",
    advice: "Let it be over, and turn toward the light."
  },
  "swords-11": {
    upright: "The Page of Swords shows a sword whose blade reflects a blue sky with a small bird flying across it. This card points to curiosity, quick thinking, and new ideas. Ask questions and learn all you can.",
    reversed: "Reversed, the Page of Swords points to careless words. There may be gossip, hasty judgments, or promises made without follow-through. Think before you speak.",
    love: "In love, this card signals lively conversation or a curious new connection. Reversed suggests criticism or hurtful words.",
    career: "At work, this is a quick-minded colleague, intellectual curiosity, or asking important questions. Reversed suggests gossip or mean-spirited workplace behavior.",
    spiritual: "The blade reflects the whole open sky, watching everything at once. Spiritually, this card asks you to stay curious and alert.",
    advice: "Ask the question, and listen to the answer."
  },
  "swords-12": {
    upright: "The Knight of Swords shows a sword driving forward at a slant, with a blue ribbon whipping in the wind and dirt flying behind it. This card points to speed, conviction, and going after the truth. Act decisively, and make sure you're heading in the right direction.",
    reversed: "Reversed, the Knight of Swords points to rushing in and hurting people along the way. Directness may have turned into aggression or arguing for its own sake. Slow down and consider who's in your path.",
    love: "In love, this card signals intellectual partner or direct communication. Reversed suggests harsh criticism or argumentative energy.",
    career: "At work, this is someone who advocates for truth, calls out problems, or fights for integrity. Reversed suggests unnecessary conflict or being overly critical.",
    spiritual: "The ribbon on the Knight's sword whips back in the wind it rushes through. Spiritually, this card asks you to use your conviction with care.",
    advice: "Speak up, and choose your words carefully."
  },
  "swords-13": {
    upright: "The Queen of Swords shows an upright sword beside a blue thistle, resting on folded gray cloth. This card points to clear thinking, honesty, and good boundaries. You see situations as they are and can say what needs to be said.",
    reversed: "Reversed, the Queen of Swords points to sharpness without kindness. Honesty may have turned cold or cutting, or you may be keeping people at a distance. Ask how to be clear and warm at the same time.",
    love: "In love, this card signals an intelligent, independent partner or becoming more clear-minded about love. Reversed suggests emotional distance or using intellect to avoid feeling.",
    career: "At work, this is intellectual leadership, clarity in decision-making, and the respect that comes from being sharp. Reversed suggests being difficult or isolating through criticism.",
    spiritual: "The thistle beside the Queen's sword is both lovely and sharp, a balance of soft and firm. Spiritually, this card asks you to pair honesty with an open heart.",
    advice: "Say what's true, and say it kindly."
  },
  "swords-14": {
    upright: "The King of Swords shows a single sword standing perfectly upright in front of a draped gray cloth. This card points to clear judgment, fairness, and leading with reason. Make decisions based on facts and principles.",
    reversed: "Reversed, the King of Swords points to logic without empathy. Reason may be used to control people or to avoid feelings. Ask whether your judgment has room for compassion.",
    love: "In love, this card signals a mentally sharp partner or clarity about what you need. Reversed suggests coldness or using logic to avoid intimacy.",
    career: "At work, this is intellectual leadership, final authority, and respect earned through expertise. Reversed suggests rigidity or intellectual bullying.",
    spiritual: "The King's sword stands perfectly straight, a mind that stays clear while it keeps learning. Spiritually, this card asks you to keep your principles clear and your mind open.",
    advice: "Decide by the facts, and remember the people affected."
  },

  // MINOR ARCANA - PENTACLES (Earth element - Finances, Work, Material Stability)
  "pentacles-1": {
    upright: "The Ace of Pentacles shows a single bronze coin resting in the sand beside a tiny green sprout. This card points to a new practical opportunity in work, money, health, or home. Plant the seed and tend it.",
    reversed: "Reversed, the Ace of Pentacles points to a practical opportunity that slipped by or isn't as solid as it looks. You may also be so focused on what's missing that you overlook what's available. Look closely before you commit.",
    love: "In love, this card signals a steady new start or a relationship built on solid ground. Reversed suggests money worries or practical stress in a relationship.",
    career: "At work, this is new job, promotion, or financial opportunity. Reversed suggests missed opportunity or problems with a job offer.",
    spiritual: "The small sprout beside the coin is something new just starting to grow. Spiritually, this card asks you to treat the physical world, including your body and your home, as worth caring for.",
    advice: "Take one practical step that turns the opportunity into something real."
  },
  "pentacles-2": {
    upright: "The Two of Pentacles shows two coins joined by a cord that loops in a figure eight. This card points to balancing several demands and staying flexible. You can handle this if you keep your rhythm.",
    reversed: "Reversed, the Two of Pentacles points to overwhelm. Too many things are in the air, and something may drop. Ask what you can put down or move to later.",
    love: "In love, this card signals managing relationship alongside other demands or financial partnership. Reversed suggests imbalance or neglect.",
    career: "At work, this is multitasking, managing competing priorities, or financial juggling. Reversed suggests losing track of something important.",
    spiritual: "The cord between the coins keeps moving in its loop instead of pulling tight. Spiritually, this card asks you to find balance while things are in motion.",
    advice: "Pick the two most important things, and let the rest wait."
  },
  "pentacles-3": {
    upright: "The Three of Pentacles shows three coins resting on and around a block of cut stone. This card points to teamwork, skill, and building something well together. Your contribution matters, and so does everyone else's.",
    reversed: "Reversed, the Three of Pentacles points to poor teamwork. People may not be pulling together, or you may be trying to do everything alone. Ask what would help the group work as a team.",
    love: "In love, this card signals partnership working smoothly or building something together. Reversed suggests inability to work as a team.",
    career: "At work, this is team success, skilled work being recognized, or learning from others. Reversed suggests team dysfunction or sloppy execution.",
    spiritual: "The cut stone is the start of a building that many hands will finish over a long time. Spiritually, this card asks you to value your part in something larger.",
    advice: "Ask for input, and share the credit."
  },
  "pentacles-4": {
    upright: "The Four of Pentacles shows four coins tied tightly together with cord. This card points to security, saving, and holding tightly to what you have. Some caution is wise, as long as it doesn't become a cage.",
    reversed: "Reversed, the Four of Pentacles points to loosening your grip. You may be letting go of control, becoming more generous, or realizing that the fear of losing something was costing you more than the loss would. Let things flow a little more.",
    love: "In love, this card signals holding back emotionally or financially, or possessiveness. Reversed suggests generosity and emotional openness.",
    career: "At work, this is holding onto a secure position or financial gain. Reversed suggests letting go of outdated security to pursue growth.",
    spiritual: "The coins are bound so tightly that none of them can move. Spiritually, this card asks you to notice where fear is making you grip.",
    advice: "Keep what you need, and loosen your hold on the rest."
  },
  "pentacles-5": {
    upright: "The Five of Pentacles shows five coins scattered across bare sand, two of them tipped up on their edges. This card points to hardship, worry about money or health, and feeling left out in the cold. Help may be closer than it looks.",
    reversed: "Reversed, the Five of Pentacles points to a hard time easing. You're finding help, getting back on your feet, or coming in from the cold. Keep accepting support.",
    love: "In love, this card signals struggling together or financial stress in relationship. Reversed suggests stability returning.",
    career: "At work, this is financial strain or a hard stretch at work. Reversed suggests things starting to improve.",
    spiritual: "The coins are scattered, but none of them is lost. Spiritually, this card asks you to look for the help and kindness that are nearby.",
    advice: "Ask for help, and accept it when it's offered."
  },
  "pentacles-6": {
    upright: "The Six of Pentacles shows six coins split evenly into two piles of three. This card points to generosity, fair exchange, and giving and receiving. Share what you can, and accept help when it's offered.",
    reversed: "Reversed, the Six of Pentacles points to giving with strings attached, or an exchange that isn't fair. Someone may be using money or help to hold power. Ask whether the giving in your life feels balanced.",
    love: "In love, this card signals balanced giving and receiving or supporting each other. Reversed suggests imbalance or one person giving too much.",
    career: "At work, this is fair compensation, mentoring others, or balanced business exchange. Reversed suggests unfair deals or someone being taken advantage of.",
    spiritual: "The coins are split evenly, which shows that giving works best when it's fair. Spiritually, this card asks you to give freely without keeping score.",
    advice: "Give what you can, and notice who gives back."
  },
  "pentacles-7": {
    upright: "The Seven of Pentacles shows seven coins on the ground with a young plant growing out of the sand beside them. This card points to patience, long-term effort, and stepping back to see how your work is growing. Results are coming slowly.",
    reversed: "Reversed, the Seven of Pentacles points to impatience or frustration with slow results. You may be tempted to give up early, or to keep investing in something that isn't growing. Take an honest look at whether to continue.",
    love: "In love, this card signals investing in relationship or evaluating if it's worth your time. Reversed suggests impatience or abandoning relationship too early.",
    career: "At work, this is long-term career building or assessing if your job path is right. Reversed suggests jumping ship too soon.",
    spiritual: "The young plant is left to grow, not pulled up to check its roots. Spiritually, this card asks you to trust slow growth.",
    advice: "Step back, take stock, and decide whether to keep tending it."
  },
  "pentacles-8": {
    upright: "The Eight of Pentacles shows eight coins in two neat columns beside a hammer and a nail. This card points to skill, practice, and dedication to your craft. Steady work is building something real.",
    reversed: "Reversed, the Eight of Pentacles points to work that has lost its care. You may be going through the motions, or perfectionism may be taking the joy out of it. Ask what would make the work feel worth doing well again.",
    love: "In love, this card signals putting real effort into a relationship and learning each other well. Reversed suggests going through the motions.",
    career: "At work, this is skill development, professional growth, and becoming excellent at your craft. Reversed suggests lack of focus or effort.",
    spiritual: "The coins are lined up one by one, each given the same care. Spiritually, this card asks you to bring that attention to whatever is in your hands.",
    advice: "Practice one skill a little every day."
  },
  "pentacles-9": {
    upright: "The Nine of Pentacles shows nine coins set out in three even rows, with a sprig of leaves in the corner. This card points to independence, comfort, and enjoying what you've earned through your own effort. Take pleasure in what you've built.",
    reversed: "Reversed, the Nine of Pentacles points to success that looks good on the outside but feels hollow inside. You may be overworking to keep up appearances, or spending may have crept ahead of what feels sustainable. Ask what independence would really look like for you.",
    love: "In love, this card signals strong independence or enjoying pleasure together. Reversed suggests a polished front that hides loneliness, or independence that keeps others out.",
    career: "At work, this is career success built on your skills, financial independence, or satisfaction in your position. Reversed suggests lack of fulfillment despite success.",
    spiritual: "The coins sit in neat, even rows, a picture of patience and self-discipline. Spiritually, this card asks you to enjoy your comforts while staying true to yourself.",
    advice: "Enjoy something you earned, without apologizing for it."
  },
  "pentacles-10": {
    upright: "The Ten of Pentacles shows ten coins stacked in a pyramid, row upon row. This card points to long-term security, family, and building something that lasts beyond you. Think about what you'll pass on.",
    reversed: "Reversed, the Ten of Pentacles points to tension over family or money. Traditions may be breaking, or disputes may be straining what was once unified, and what's being passed down feels complicated. Ask what kind of legacy you actually want.",
    love: "In love, this card signals family stability, marriage as partnership for life, or building legacy together. Reversed suggests family dysfunction.",
    career: "At work, this is industry legacy, building an institution, or career that outlasts you. Reversed suggests losing legacy or family business conflict.",
    spiritual: "Each row of coins rests on the one below it, the way each generation rests on the last. Spiritually, this card asks you to honor where you come from and choose what you carry forward.",
    advice: "Build something steady that others can rely on."
  },
  "pentacles-11": {
    upright: "The Page of Pentacles shows a single coin standing on its edge in the sand. This card points to a new goal, learning, and taking a practical step toward something you want. Study, plan, and start.",
    reversed: "Reversed, the Page of Pentacles points to plans without action. You may be dreaming about a goal without doing the groundwork, or losing focus. Pick one practical step and take it.",
    love: "In love, this card signals someone steady and sincere, or an eagerness to build something together. Reversed suggests plans that never turn into action.",
    career: "At work, this is an apprenticeship, a training opportunity, or a fresh start in learning. Reversed suggests lack of engagement or immaturity.",
    spiritual: "The coin stands upright on its own, as if it held a whole future. Spiritually, this card asks you to give your full attention to what you're learning.",
    advice: "Learn one practical skill that moves you toward your goal."
  },
  "pentacles-12": {
    upright: "The Knight of Pentacles shows a coin resting on rough linen beside a leatherworker's awl. This card points to steady effort, reliability, and slow progress that adds up. Keep doing the work.",
    reversed: "Reversed, the Knight of Pentacles points to routine that has become a rut. Progress may have stalled, or boredom may be making you question the whole plan. Ask what small change would bring the work back to life.",
    love: "In love, this card signals a reliable partner or stable relationship being built. Reversed suggests relationship feeling stagnant or partner being unengaged.",
    career: "At work, this is steady advancement, reliable performance, and building a solid career. Reversed suggests being stuck or bored.",
    spiritual: "The awl sits ready beside the coin, a tool for slow and steady work. Spiritually, this card asks you to value patience and consistency.",
    advice: "Do the next steady thing, even if it's dull."
  },
  "pentacles-13": {
    upright: "The Queen of Pentacles shows a coin resting on a soft cloth with figs, berries and a clay bowl beside it. This card points to nurturing, practicality, and creating a warm, comfortable home. You take care of people in ways they can feel.",
    reversed: "Reversed, the Queen of Pentacles points to giving so much to others that you neglect yourself. Work and home may be out of balance, or care may be tipping into smothering. Ask what you need in order to feel looked after too.",
    love: "In love, this card signals a nurturing partner or building a comfortable home together. Reversed suggests caring for everyone else while your own needs go missing.",
    career: "At work, this is a warm, capable leader, practical care, or creating a pleasant work environment. Reversed suggests neglect or difficulty balancing work and personal life.",
    spiritual: "The ripe figs beside the Queen's coin stand for abundance that grows from care. Spiritually, this card asks you to nourish yourself as well as others.",
    advice: "Make your space comfortable, and save some care for yourself."
  },
  "pentacles-14": {
    upright: "The King of Pentacles shows a coin propped on a heavy woven cloth beside a lidded brass jar. This card points to stability, success, and wealth built through patience and good decisions. Use your resources wisely and generously.",
    reversed: "Reversed, the King of Pentacles points to money becoming too important. Success may be measured only in wealth, or resources may be used to control people. Ask what you're building all this for.",
    love: "In love, this card signals a successful partner or stability through financial security. Reversed suggests materialism ruining relationship or wealth being weaponized.",
    career: "At work, this is CEO energy, financial success, or expertise in your field. Reversed suggests greed or success without ethics.",
    spiritual: "The heavy cloth and the brass jar are things kept and cared for over many years. Spiritually, this card asks you to use what you've built to support others.",
    advice: "Make one steady, sensible money decision."
  }
} as const;
