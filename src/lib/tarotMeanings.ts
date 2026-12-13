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
    upright: "The Fool stands at the edge of a cliff with a small bag and a white rose, ready to step into something new. This card points to a fresh start, curiosity, and the willingness to begin before you have every answer. Trust yourself enough to take the first step, and keep your eyes open as you go.",
    reversed: "Reversed, The Fool points to a new start that has gone wrong in one of two directions: leaping without looking, or holding back out of fear. Either way, the beginning isn't getting the attention it needs. Ask yourself whether you need more caution or more courage right now.",
    love: "In love, The Fool speaks to new romance, fresh emotional beginnings, or the willingness to be vulnerable. It can also warn against blindly ignoring red flags in your eagerness to connect.",
    career: "At work, this card signals a new opportunity, career pivot, or the courage to pitch that bold idea. It rewards those willing to take calculated risks and start something that hasn't been done before.",
    spiritual: "The little dog at the Fool's heels is the instinct that keeps you safe while you wander. Spiritually, this card asks you to stay curious and let your own instincts walk beside you.",
    advice: "Take the first small step, and watch where you're putting your feet."
  },
  "major-1": {
    upright: "The Magician stands with one hand raised to the sky and one pointing to the earth, with a cup, a sword, a wand, and a coin on the table in front of him. This card says you have the skills and resources you need, and that focus is what turns them into something real. Pick one thing and give it your full attention.",
    reversed: "Reversed, The Magician points to talent that isn't being used well. Your energy may be scattered, self-doubt may be blocking you, or someone may be using clever words to mislead, and that someone can be you, talking yourself into something. Check whether your actions match what you say you want.",
    love: "In relationships, The Magician represents clear communication, attraction, and the power to create what you want together. Reversed, it warns of manipulation, mixed messages, or lack of genuine connection.",
    career: "At work, this is pure manifestation energy—the ability to pitch, close, persuade, and create results. You have the tools. Reversed suggests poor communication, lost opportunities, or lack of follow-through.",
    spiritual: "The Magician's raised hand and lowered hand show an idea being brought down into the physical world. Spiritually, this card asks you to connect what you believe with what you actually do each day.",
    advice: "Use what's already on your table. Choose one goal and act on it today."
  },
  "major-2": {
    upright: "The High Priestess sits between a black pillar and a white pillar, with a veil of pomegranates behind her and a scroll half hidden in her lap. This card points to intuition, quiet knowing, and things that are not yet fully revealed. Slow down and listen to what you sense before you look for answers outside yourself.",
    reversed: "Reversed, The High Priestess points to being out of touch with your intuition, or to secrets kept from you or by you. You may be ignoring a feeling you already have. Ask yourself what you know but haven't wanted to look at.",
    love: "In love, she represents deep connection, intuition about a partner, and the sacred knowing that precedes words. Reversed, she can signal secrets, emotional unavailability, or intuitive confusion.",
    career: "At work, this card speaks to hidden information, strategic listening, and trusting your read on a situation or person. Reversed suggests miscommunication, missing crucial intel, or poor judgment.",
    spiritual: "Her scroll is only half visible, a reminder that some understanding arrives slowly. Spiritually, this card invites quiet time, like meditation or journaling, so your inner voice has room to speak.",
    advice: "Get quiet before you decide, and write down what your gut is telling you."
  },
  "major-3": {
    upright: "The Empress rests on soft cushions in a field of ripe wheat, with a stream running through the forest behind her. This card points to nurturing, creativity, comfort, and things growing at their natural pace. Tend what you care about, including yourself, and enjoy the pleasures of your senses.",
    reversed: "Reversed, The Empress points to growth that has stalled because care is missing somewhere. You may be giving so much to others that you have nothing left, or a project may feel creatively blocked. Ask where you need to receive some of the care you usually give.",
    love: "In love, The Empress is sensuality, deep connection, growing something together, and lasting beauty in relationship. Reversed, it can signal lack of care, disconnection from your body, or codependency.",
    career: "At work, this is creative flow, abundance mindset, and projects that feel generative. It can also mean self-employment or creative ventures. Reversed suggests creative blocks or difficulty closing projects.",
    spiritual: "The ripe wheat at The Empress's feet grew because it was tended through a whole season. Spiritually, this card asks you to treat your body and your rest as part of your practice.",
    advice: "Nourish yourself first, then the things you're growing."
  },
  "major-4": {
    upright: "The Emperor sits on a stone throne carved with rams' heads, wearing armor under his robes. This card points to structure, responsibility, and leadership that creates stability. Set clear boundaries, make a plan, and take charge of what is yours to run.",
    reversed: "Reversed, The Emperor points to control that has gone wrong in one of two ways: too much of it, as rigid or domineering behavior, or too little, as chaos and avoided responsibility. Something needs firmer and fairer structure. Ask whether you're gripping too tightly or not holding the reins at all.",
    love: "In love, The Emperor represents stability, commitment, and a partner who leads with integrity. Reversed, he can signal domination, emotional coldness, or lack of follow-through.",
    career: "At work, this is executive energy, clear systems, and the ability to lead. You know what needs to be done and you do it. Reversed suggests chaos, avoidance of responsibility, or poor management.",
    spiritual: "The Emperor's stone throne is built to last, and the armor under his robe shows he protects what he builds. Spiritually, this card asks you to be the steady authority in your own life.",
    advice: "Set one clear boundary that protects what matters to you."
  },
  "major-5": {
    upright: "The Hierophant sits between two pillars and raises his hand in blessing over two students kneeling before him. This card points to tradition, teachers, shared values, and learning within an established system. A mentor, a community, or a proven method can help you right now.",
    reversed: "Reversed, The Hierophant points to questioning the rules. A tradition or institution may feel too tight, and you may need to find your own way of doing things. Ask which beliefs you hold because they're true for you and which you hold because you were told to.",
    love: "In love, The Hierophant represents commitment and a relationship built on shared values. Reversed, it can signal rigid expectations or a relationship that doesn't fit conventional rules.",
    career: "At work, this is institutional power, credentials, mentorship, and traditional career paths. You might be drawn to teaching or formal positions of authority. Reversed suggests resistance to structure or feeling stifled by it.",
    spiritual: "The two crossed keys at The Hierophant's feet stand for knowledge handed from one generation to the next. Spiritually, this card invites you to learn from a teacher or a tradition and keep what genuinely helps you.",
    advice: "Ask someone who has done this before, then decide what fits you."
  },
  "major-6": {
    upright: "The Lovers shows two people standing beneath an angel, with a tree of fruit behind one and a tree of flames behind the other. This card points to a meaningful relationship and to an important choice made from your values. Choose what is true for you, with your whole heart.",
    reversed: "Reversed, The Lovers points to something out of alignment in a relationship or a choice. Values may not match, the give and take may be uneven, or you may be choosing against what you actually want. An honest conversation, with someone else or with yourself, is probably due.",
    love: "In love, The Lovers radiates romance, deep compatibility, and the decision to commit fully. Reversed, it warns of conflicts, dishonesty, or relationships built on false foundations.",
    career: "At work, this is alignment—you're doing work that matches your values. Reversed suggests you're in the wrong role or have lost integrity in how you work.",
    spiritual: "The angel above The Lovers blesses the choice the two people make together. Spiritually, this card asks you to let your values, rather than your fears, guide what you commit to.",
    advice: "Make the choice you can stand behind, and say it honestly."
  },
  "major-7": {
    upright: "The Chariot shows a driver standing in a chariot pulled by two sphinxes, one black and one white, with no reins in his hands. This card points to determination, focus, and moving forward by getting opposing forces to pull in one direction. Decide where you're going and commit to it.",
    reversed: "Reversed, The Chariot points to losing direction or control. Different parts of your life, or different people, may be pulling you different ways, or you may be pushing hard without a clear destination. Stop and decide where you're actually trying to go.",
    love: "In love, The Chariot represents pursuit, commitment, and moving forward together. It can also signal the need to claim your own power in a relationship. Reversed suggests power struggles or feeling stuck.",
    career: "At work, this is unstoppable forward motion—promotions, projects completed, goals hit. You're driving the vision. Reversed suggests stalled projects, lack of direction, or power struggles with authority.",
    spiritual: "The charioteer steers two sphinxes without reins, using will instead of force. Spiritually, this card asks you to bring your conflicting impulses into line through a clear intention.",
    advice: "Name your destination, then steer every choice toward it."
  },
  "major-8": {
    upright: "Strength shows a woman gently closing a lion's mouth, with an infinity sign above her head. This card points to courage, patience, and the kind of power that comes from calm rather than force. Meet what is difficult, inside you or around you, with steadiness and compassion.",
    reversed: "Reversed, Strength points to self-doubt or to emotions running the show. You may be questioning whether you can handle something, or reacting with force when gentleness would work better. Give yourself the patience you'd give a frightened animal.",
    love: "In love, Strength is unconditional presence, emotional maturity, and the courage to love without trying to control. Reversed suggests insecurity, attempts to control a partner, or emotional fragility.",
    career: "At work, this is inner confidence, the ability to lead without aggression, and resilience through challenge. Reversed suggests doubt, burnout, or using power inappropriately.",
    spiritual: "The woman calms the lion with her bare hands. Spiritually, this card asks you to befriend your strongest feelings instead of fighting them.",
    advice: "Be gentle and steady with yourself, especially where you feel wild."
  },
  "major-9": {
    upright: "The Hermit stands alone on a mountain peak, holding up a lantern with a six-pointed star inside. This card points to solitude, reflection, and finding answers by turning inward. Time on your own right now can show you what you actually think.",
    reversed: "Reversed, The Hermit points to solitude that has turned into isolation. You may be withdrawing when you need people, or thinking in circles without getting anywhere. If the quiet has stopped helping and started weighing on you, that's a sign to reach out rather than retreat further.",
    love: "In love, The Hermit can signal a need for space, time apart to reconnect with self, or a partner who needs solitude. Reversed suggests emotional unavailability or loneliness within relationship.",
    career: "At work, this is deep focus, research, or work best done independently. You're moving your work forward through concentration. Reversed suggests avoidance of teamwork or lack of progress due to overthinking.",
    spiritual: "The Hermit's lantern lights only the next few steps, and that is enough to keep walking. Spiritually, this card invites solitude that helps you hear yourself, like a walk, a meditation, or a day offline.",
    advice: "Take some quiet time on purpose, and come back when you've heard yourself."
  },
  "major-10": {
    upright: "The Wheel of Fortune shows a great wheel turning in the sky, with creatures rising on one side and sinking on the other. This card points to cycles, turning points, and the fact that circumstances change. Notice what is shifting and look for the opening it creates.",
    reversed: "Reversed, the Wheel points to resisting a change or feeling stuck in a pattern that keeps repeating. Things may feel like they're going against you. Ask what part of the cycle you can influence and what you might need to let go.",
    love: "In love, The Wheel signals cycles, timing, and the turning of seasons in relationship. Reversed suggests feeling unlucky in love or stuck in repetitive relationship patterns.",
    career: "At work, this is opportunity, timing, and the cyclical nature of careers. Something is turning in your favor or moving on. Reversed suggests bad timing, missed opportunities, or feeling stuck.",
    spiritual: "The sphinx sits calmly on top of the turning wheel while everything else moves. Spiritually, this card asks you to find a still center that doesn't depend on whether things are going up or down.",
    advice: "Look at what's changing, and adjust your plan to meet it."
  },
  "major-11": {
    upright: "Justice sits between two pillars with a raised sword in one hand and balanced scales in the other. This card points to fairness, honesty, and cause and effect, the plain fact that choices lead to results. It asks for a clear-eyed look at your own part in a situation and a fair decision about what to do next.",
    reversed: "Reversed, Justice points to unfairness or to a truth being avoided. You may be dealing with a situation that isn't fair to you, or someone, possibly you, may not be owning their part. Ask what an honest accounting would look like and where you need to ask for fairness.",
    love: "In love, Justice represents honesty, fairness, and balance between partners. It can signal a need to have an honest conversation. Reversed suggests dishonesty, imbalance, or unfair treatment.",
    career: "At work, this is accountability, clear consequences, and fair dealings. Contracts, legal matters, and honest evaluation matter here. Reversed suggests legal issues, unfair treatment, or avoidance of responsibility.",
    spiritual: "Justice holds the sword upright and the scales level, cutting through to the truth while weighing both sides. Spiritually, this card asks you to make choices you'd be at peace with if everyone could see them.",
    advice: "Be honest about your part, and ask for fairness where you're owed it."
  },
  "major-12": {
    upright: "The Hanged Man hangs upside down by one foot from a living tree, calm, with a halo around his head. This card points to a pause, a surrender of control, and seeing a situation from a new angle. Waiting right now can show you something that pushing would miss.",
    reversed: "Reversed, The Hanged Man points to a pause that has turned into stalling. You may be resisting a necessary wait, or putting off a decision while telling yourself you're being patient. Ask whether you're gaining perspective or avoiding a choice.",
    love: "In love, The Hanged Man can signal the need to see your relationship differently, to sacrifice something small for the greater good, or to pause before acting. Reversed suggests feeling trapped or victimized.",
    career: "At work, this is a pause in momentum, a different way of approaching a problem, or the need to let go of control. Reversed suggests stagnation or refusal to adapt.",
    spiritual: "The Hanged Man looks peaceful even though he is upside down, which shows that a change in view can bring calm. Spiritually, this card invites you to let go of how you think things should go and see what's actually there.",
    advice: "Stop pushing for a day, and look at the problem from another side."
  },
  "major-13": {
    upright: "Death rides a white horse past a fallen king and a child who looks up without fear, while the sun rises between two towers. This card is about endings and change, and it is not a prediction of anyone's physical death. Something has run its course, and letting it close makes room for what comes next.",
    reversed: "Reversed, Death points to holding on to something that has already ended, or fearing a change that has already begun. Resisting it tends to make the transition slower and harder. Ask what you're keeping alive out of habit or fear.",
    love: "In love, Death signals the end of a chapter—an old pattern ending, a shift in the relationship dynamic, or moving forward. Reversed suggests being stuck in an old relationship pattern or refusing to let someone go.",
    career: "At work, this is a significant change—career pivot, ending a project, or moving roles. Something is concluding to make space for something new. Reversed suggests job stagnation or refusing necessary change.",
    spiritual: "The sun rising behind the rider shows that every ending in this card leads into a new day. Spiritually, this card asks you to let an old version of yourself go with some gratitude.",
    advice: "Let what's finished be finished, and make space for the next thing."
  },
  "major-14": {
    upright: "Temperance shows an angel with one foot on land and one in the water, pouring liquid between two cups. This card points to balance, moderation, patience, and blending different parts of your life into something that works. Steady, moderate steps will serve you better than extremes.",
    reversed: "Reversed, Temperance points to imbalance or excess. Too much of one thing, whether work, spending, worry, or control, is throwing everything else off, and impatience may be pushing you to extremes. Look for the one area that needs to come back toward the middle.",
    love: "In love, Temperance is harmony, balance between partners, and the ability to blend two people into one relationship. Reversed suggests conflict, inability to compromise, or emotional excess.",
    career: "At work, this is steady progress, good timing, and balance between ambition and sustainability. You're building something that lasts. Reversed suggests imbalance—working too hard, moving too fast, or inconsistency.",
    spiritual: "The angel pours water from one cup to the other without spilling, a picture of patient blending. Spiritually, this card asks you to bring your opposites together slowly, without forcing it.",
    advice: "Choose the moderate option, and give it time."
  },
  "major-15": {
    upright: "The Devil shows two people chained to a pedestal, but the chains around their necks are loose enough to lift off. This card points to unhealthy attachments, habits, or patterns that hold you more than you'd like. Naming what has a hold on you is the first step toward loosening it.",
    reversed: "Reversed, The Devil points to breaking free. You're seeing a habit, relationship, or belief that held you for what it is, and you're starting to take your power back. Keep going, and ask for support if the pull is strong.",
    love: "In love, The Devil can signal toxic patterns, codependency, or bondage to someone or something. Reversed suggests breaking free from unhealthy dynamics and reclaiming yourself.",
    career: "At work, this is recognizing that you've accepted limiting beliefs, that your job has become a cage, or that fear has bound you. Reversed is breaking free from a bad situation and stepping into your power.",
    spiritual: "The loose chains in The Devil show that the two people could leave if they noticed they were free to. Spiritually, this card asks you to look honestly at your shadow and at the habits that keep you stuck.",
    advice: "Name one thing that has too much hold on you, and loosen it a little."
  },
  "major-16": {
    upright: "The Tower shows lightning striking a tall tower and knocking off its crown while two figures fall. This card points to sudden change, a shock, or a truth that breaks open something built on a weak foundation. It is unsettling, and it also clears the way to build on something more solid.",
    reversed: "Reversed, The Tower points to an upheaval that is being held off or felt slowly instead of all at once. You may be trying to keep something standing that needs to change, or you may be living through the aftershocks. Ask what you would build differently if you started fresh.",
    love: "In love, The Tower is a shocking revelation or a sudden shift that shakes the relationship's foundations. Reversed suggests tension building or the slow aftermath of collapse.",
    career: "At work, this is an unexpected change, a sudden change in direction, or a plan that falls through. Something you relied on gives way. Reversed suggests you're either rebuilding or still feeling the aftershocks.",
    spiritual: "The lightning in The Tower is a flash of sudden insight that shows what was hollow. Spiritually, this card asks you to let a hard truth rearrange what needed rearranging.",
    advice: "When something shakes, check the foundation before you rebuild."
  },
  "major-17": {
    upright: "The Star shows a woman kneeling by a pool under a bright star, pouring water onto the land and back into the pool. This card points to hope, healing, and renewal after a hard time. Let yourself feel hopeful again, and take small steps that help you recover.",
    reversed: "Reversed, The Star points to losing hope or feeling disconnected from what gives your life meaning. You may be tired in a way that makes the future hard to picture. Start with one small thing that has helped before, and reach out to someone if the heaviness hangs on.",
    love: "In love, The Star is hope, healing after heartbreak, and faith that love can feel good again. Reversed suggests losing hope in love or in a relationship.",
    career: "At work, this is inspiration, finding meaning in your work, and moving toward a career goal that calls to you. Reversed suggests loss of motivation or feeling directionless.",
    spiritual: "The woman pours water back onto the earth and into the pool, giving freely after the storm of The Tower. Spiritually, this card asks you to do something that renews you, even something small.",
    advice: "Do one small thing today that gives you a little hope."
  },
  "major-18": {
    upright: "The Moon shows a path running between two towers toward distant mountains, with a dog and a wolf howling and a crayfish crawling out of the water. This card points to uncertainty, dreams, anxiety, and things that aren't clear yet. Move slowly, trust your instincts, and don't treat your fears as facts.",
    reversed: "Reversed, The Moon points to confusion starting to clear. Something hidden may be coming to light, or a fear that felt huge may be shrinking now that you can see it. Let the new clarity guide your next step.",
    love: "In love, The Moon signals intuition about a partner, hidden aspects in relationship, or need to trust gut feelings. Reversed suggests clarity about someone's true nature or seeing through romantic illusions.",
    career: "At work, this is unclear situations, intuitive decisions, and trusting your read when you don't have full information. Reversed suggests the fog lifting or finally understanding what was hidden.",
    spiritual: "The path in The Moon keeps going even though the light is dim. Spiritually, this card asks you to pay attention to your dreams and feelings without letting fear choose the direction.",
    advice: "Don't decide in the fog. Wait for more light, and check your fears against the facts."
  },
  "major-19": {
    upright: "The Sun shows a child riding a white horse beneath a bright sun, with sunflowers growing over a garden wall. This card points to joy, warmth, success, and feeling like yourself. Enjoy what is going well and let other people see you happy.",
    reversed: "Reversed, The Sun points to joy that is hard to reach right now. You may be tired, pushing for a happiness you don't feel, or not letting yourself enjoy what's good. Look for one simple thing that brings you real warmth.",
    love: "In love, The Sun is partnership bliss, shared joy, and the radiance of being truly happy with someone. Reversed suggests surface happiness that's hollow or joy that's hard to access.",
    career: "At work, this is success, recognition, and work that energizes you. Projects are succeeding. Reversed suggests burnout, hollow success, or work that's consuming rather than fulfilling.",
    spiritual: "The child in The Sun rides without a saddle, arms open and unafraid. Spiritually, this card invites plain, simple joy that you don't have to earn.",
    advice: "Do something today just because it makes you happy."
  },
  "major-20": {
    upright: "Judgement shows an angel blowing a trumpet as people rise from their coffins with their arms open. This card points to a wake-up call, an honest look back, and answering a call you've been hearing for a while. You're ready to take stock and step into a new chapter.",
    reversed: "Reversed, Judgement points to avoiding a call or being too hard on yourself about the past. Self-criticism may be keeping you from moving on. Ask what you'd do if you forgave yourself for what's behind you.",
    love: "In love, Judgement signals the decision to commit, clarity on what you want in partnership, or a relationship reaching a turning point. Reversed suggests avoidance of commitment or fear of being seen fully.",
    career: "At work, this is clarity on your path, readiness for the next level, or a major decision point. You know what needs to happen. Reversed suggests doubt, procrastination, or fear of promotion.",
    spiritual: "The people in Judgement rise because they hear the trumpet and answer it. Spiritually, this card asks you to listen for what is calling you now and to answer it.",
    advice: "Look back honestly once, then answer the call in front of you."
  },
  "major-21": {
    upright: "The World shows a dancer inside a laurel wreath, with four figures in the corners of the card. This card points to completion, wholeness, and a cycle coming to a satisfying end. Take time to celebrate what you've finished before you start the next thing.",
    reversed: "Reversed, The World points to something left unfinished. You may be very close to completing a goal but stuck on the last step, or not ready to close the chapter. Ask what one thing would let you call this done.",
    love: "In love, The World is partnership completion, marriage, or the arrival at the relationship you've been seeking. Reversed suggests unfinished business or being stuck before the next phase.",
    career: "At work, this is project completion, career fulfillment, or arriving at a goal. You did it. Reversed suggests incomplete projects or a career plateau.",
    spiritual: "The dancer in The World moves freely inside the wreath, at home in the whole picture. Spiritually, this card asks you to recognize how far you've come and feel complete before moving on.",
    advice: "Finish the last step, then celebrate before you start again."
  },

  // MINOR ARCANA - WANDS (Fire element - Passion, Creativity, Action)
  "wands-1": {
    upright: "The Ace of Wands shows a hand coming out of a cloud holding a wooden staff that is sprouting new leaves. This card points to a new idea, a burst of energy, or the start of a creative project. Act on the spark while it's fresh.",
    reversed: "Reversed, the Ace of Wands points to a spark that isn't catching. Enthusiasm may have stalled, a project may be delayed, or you may be unsure what to do with an idea. Ask what small step would get it moving.",
    love: "In love, the Ace signals new passion, exciting attraction, or rekindled desire. Reversed suggests lack of spark or creative connection.",
    career: "At work, this is a new opportunity, a project you're excited about, or breakthrough thinking. Reversed suggests creative blocks or opportunity delays.",
    spiritual: "The leaves sprouting from the staff show new life in what looked like plain wood. Spiritually, this card asks you to follow what genuinely excites you.",
    advice: "Take one concrete step on the idea today."
  },
  "wands-2": {
    upright: "The Two of Wands shows a figure on a castle wall holding a small globe and looking out over the sea. This card points to planning, looking ahead, and deciding where to take what you've started. You can see your options, and it's time to choose one.",
    reversed: "Reversed, the Two of Wands points to fear of the unknown or a plan that hasn't been thought through. You may be playing it safe or stuck in indecision. Ask what you need to know before you can choose.",
    love: "In love, this card signals planning together, making decisions as a couple, or choosing to deepen commitment. Reversed suggests indecision about the relationship or unclear direction.",
    career: "At work, this is strategic thinking, planning your next move, or deciding between opportunities. Reversed suggests lack of clarity or hesitation on your career path.",
    spiritual: "The figure holds the whole world in one hand while standing safely on the wall. Spiritually, this card asks you to look past what is familiar and imagine a bigger life.",
    advice: "Write down your two best options, and pick one."
  },
  "wands-3": {
    upright: "The Three of Wands shows a figure on a cliff watching ships sail out across the water. This card points to progress, expansion, and plans starting to pay off. Keep looking ahead, and be ready to go further than you first planned.",
    reversed: "Reversed, the Three of Wands points to delays and frustration. Plans may be moving slower than you hoped, or obstacles keep appearing where you expected a clear path. Ask whether you need more help, more patience, or a different route.",
    love: "In love, this card signals relationship growth, expanding together, or meeting new people. Reversed suggests relationship feeling stuck or expansion that's unwanted.",
    career: "At work, this is business growth, successful projects, and expansion. Reversed suggests stalled growth or projects that aren't moving as expected.",
    spiritual: "The figure waits for the ships, trusting they're on their way. Spiritually, this card asks you to keep your vision wide while you wait for results.",
    advice: "Check on what you've already set in motion, and plan your next step."
  },
  "wands-4": {
    upright: "The Four of Wands shows four staffs holding up a garland of flowers, with people celebrating in front of a castle. This card points to celebration, homecoming, and a milestone worth marking. Enjoy the stability and belonging you've built.",
    reversed: "Reversed, the Four of Wands points to tension at home or in a group that should feel supportive. A celebration may feel hollow, or you may not be letting yourself rest after a win. Ask where you need more real belonging.",
    love: "In love, this card signals wedding, commitment celebration, or deep happiness in partnership. Reversed suggests celebrating prematurely or joy that doesn't feel genuine.",
    career: "At work, this is project completion, team celebration, or achievement reached. Reversed suggests incomplete work or hollow success.",
    spiritual: "The garland strung between the four staffs marks a safe place to gather. Spiritually, this card asks you to honor your milestones with the people who matter.",
    advice: "Mark the milestone with the people you love."
  },
  "wands-5": {
    upright: "The Five of Wands shows five people waving staffs at each other in a scuffle where nobody seems to be winning. This card points to competition, disagreement, and clashing ideas. The friction can sharpen everyone if it stays fair.",
    reversed: "Reversed, the Five of Wands points to a conflict settling down. Tension is easing, people are finding common ground, or you're choosing not to fight over something that isn't worth it. Let the peace hold.",
    love: "In love, this card signals conflict, miscommunication, or passion without harmony. Reversed suggests resolving conflict and moving toward understanding.",
    career: "At work, this is workplace conflict, competing priorities, or office politics. Reversed suggests conflict resolution or finding alignment.",
    spiritual: "No one in the Five of Wands is hurt, which makes the struggle look more like practice than war. Spiritually, this card asks you to learn from friction without making enemies.",
    advice: "Keep the disagreement about the idea, not the person."
  },
  "wands-6": {
    upright: "The Six of Wands shows a rider crowned with laurel, carrying a wreathed staff through a cheering crowd. This card points to success, recognition, and confidence after a win. Let yourself be seen and accept the praise.",
    reversed: "Reversed, the Six of Wands points to recognition that doesn't come, or success that feels hollow. You may feel overlooked, or sense the praise won't last. Ask what success would mean to you if nobody else were watching.",
    love: "In love, this card signals being adored, attracting attention, or mutual admiration. Reversed suggests feeling invisible or success in love that doesn't feel authentic.",
    career: "At work, this is recognition, promotion, and being valued. Your work is being noticed. Reversed suggests being overlooked or success that feels undeserved.",
    spiritual: "The rider wears the wreath, but the crowd walks alongside him. Spiritually, this card asks you to share your wins and stay humble in them.",
    advice: "Accept the compliment, and thank the people who helped."
  },
  "wands-7": {
    upright: "The Seven of Wands shows a figure on high ground holding off six staffs raised from below. This card points to standing your ground, defending your position, and holding firm under pressure. You have the advantage if you stay steady.",
    reversed: "Reversed, the Seven of Wands points to being worn down. You may be tired of defending yourself, or giving in to pressure when you'd rather hold firm. Ask which battles are actually worth your energy.",
    love: "In love, this card signals defending your relationship, navigating opposition from others, or standing up for what you need. Reversed suggests giving in or losing your voice.",
    career: "At work, this is defending your ideas, standing firm despite pressure, or facing workplace conflict with conviction. Reversed suggests compromising when you shouldn't or backing down.",
    spiritual: "The defender wears mismatched shoes, as if called to the fight on short notice. Spiritually, this card asks you to protect what you believe in even when you feel unprepared.",
    advice: "Hold your ground on what matters, and let the rest go."
  },
  "wands-8": {
    upright: "The Eight of Wands shows eight staffs flying through a clear sky. This card points to speed, movement, and news or progress arriving quickly. Act while things are moving.",
    reversed: "Reversed, the Eight of Wands points to delays and stalled momentum. Messages may be slow, plans may be stuck, or you may be rushing something that needs more time. Ask whether to wait or change course.",
    love: "In love, this card signals fast progress, quick decisions, or rapid relationship development. Reversed suggests relationship moving slowly or communication delays.",
    career: "At work, this is fast progress, quick wins, or rapid advancement. Reversed suggests project delays or slow-moving initiatives.",
    spiritual: "The wands fly through open sky with nothing in their way. Spiritually, this card asks you to go with the energy when it is clearly flowing.",
    advice: "Answer the message, and keep things moving."
  },
  "wands-9": {
    upright: "The Nine of Wands shows a tired figure with a bandaged head leaning on a staff, with eight more staffs standing behind. This card points to resilience, persistence, and the last stretch of a long effort. You're closer to the end than it feels.",
    reversed: "Reversed, the Nine of Wands points to exhaustion and defensiveness. You may be running on empty, or guarding yourself so closely that no one can help. Ask what you can set down and who you can let in.",
    love: "In love, this card signals perseverance through relationship challenges or holding strong in your commitments. Reversed suggests exhaustion in relationship or need to release.",
    career: "At work, this is persevering through difficulty, not giving up on a goal, or holding your position. Reversed suggests burnout or needing to step back.",
    spiritual: "The figure is wounded and still standing watch. Spiritually, this card asks you to honor how much you've endured and rest where you can.",
    advice: "Keep going, and take the rest you need along the way."
  },
  "wands-10": {
    upright: "The Ten of Wands shows a figure bent over, carrying ten heavy staffs toward a house in the distance. This card points to being overloaded with responsibility. You're carrying more than one person should.",
    reversed: "Reversed, the Ten of Wands points to putting some of the load down. You may be delegating, saying no, or realizing that some burdens were never yours to carry. Let the relief in.",
    love: "In love, this card signals relationship that's become burdensome or codependency where you're carrying too much. Reversed suggests healthier balance or releasing unhealthy patterns.",
    career: "At work, this is workload that's unsustainable, burnout, or overcommitment. You're carrying too much. Reversed suggests finally setting boundaries or delegating.",
    spiritual: "The figure can barely see the house ahead because the staffs block the view. Spiritually, this card asks you to put some weight down so you can see where you're going.",
    advice: "Hand one task to someone else this week."
  },
  "wands-11": {
    upright: "The Page of Wands shows a young person in a desert studying a sprouting staff. This card points to curiosity, enthusiasm, and the start of an adventure or a new interest. Follow what excites you and learn as you go.",
    reversed: "Reversed, the Page of Wands points to enthusiasm without follow-through. Ideas may be scattered, or the excitement may fade before anything gets done. Pick one idea and give it a real try.",
    love: "In love, this card signals a playful new attraction or an approach to love that's still a little immature. Reversed suggests immaturity or lack of sincerity.",
    career: "At work, this is a young employee, new ideas, or youthful energy in the workplace. Reversed suggests inexperience without growth or impulsiveness in decision-making.",
    spiritual: "The Page looks at the staff as if it were the most interesting thing in the world. Spiritually, this card asks you to approach life with a beginner's curiosity.",
    advice: "Try the new thing, and finish one small piece of it."
  },
  "wands-12": {
    upright: "The Knight of Wands rides a rearing horse across the desert with his staff raised. This card points to bold action, adventure, and passion that moves fast. Go after what you want with energy, and keep enough awareness to avoid needless risks.",
    reversed: "Reversed, the Knight of Wands points to impulsive or reckless action. You or someone around you may be rushing without a plan or leaving things half done. Slow down long enough to aim.",
    love: "In love, this card signals a passionate, active partner or sudden romantic pursuit. Reversed suggests reckless passion or someone acting without consideration.",
    career: "At work, this is bold career moves, entrepreneurial energy, or taking risks. Reversed suggests poor decision-making or moving without strategy.",
    spiritual: "The Knight's horse is all forward motion. Spiritually, this card asks you to let passion move you while you choose the direction.",
    advice: "Act boldly, and decide where you're going first."
  },
  "wands-13": {
    upright: "The Queen of Wands sits on a throne decorated with lions, holding a sunflower, with a black cat at her feet. This card points to confidence, warmth, and a magnetic presence that draws people in. Own your strengths and let yourself shine.",
    reversed: "Reversed, the Queen of Wands points to confidence that has slipped. Insecurity may be hiding behind a bold front, or confidence may have turned into jealousy or control. Ask what you need to feel secure without having to prove anything.",
    love: "In love, this card signals a confident, passionate partner or becoming more confident in your sensuality. Reversed suggests jealousy or manipulation in relationship.",
    career: "At work, this is creative leadership, confidence in your abilities, and magnetic presence. People follow your vision. Reversed suggests ego or difficult personality.",
    spiritual: "The black cat at the Queen's feet is her quieter, intuitive side. Spiritually, this card asks you to trust your warmth and your instincts together.",
    advice: "Walk in like you belong there, because you do."
  },
  "wands-14": {
    upright: "The King of Wands sits on a throne decorated with lions and salamanders, holding a flowering staff. This card points to vision, leadership, and turning big ideas into something real. Lead with your vision and invite others to build it with you.",
    reversed: "Reversed, the King of Wands points to leadership that has turned domineering or impulsive. Vision may be pushing past other people's needs, or big plans may lack follow-through. Ask whether you're leading people or running over them.",
    love: "In love, this card signals a passionate, ambitious partner or being inspired by someone's vision. Reversed suggests domination or vision that serves only ego.",
    career: "At work, this is entrepreneurial success, visionary leadership, or building something at scale. Reversed suggests arrogance or vision built on false foundations.",
    spiritual: "The salamanders on the King's robe stand for fire that is lived with rather than feared. Spiritually, this card asks you to use your drive in service of something bigger than you.",
    advice: "Share the vision clearly, then let others help carry it."
  },

  // MINOR ARCANA - CUPS (Water element - Emotions, Love, Relationships)
  "cups-1": {
    upright: "The Ace of Cups shows a hand holding a cup that overflows in five streams, with a dove dropping a wafer into it. This card points to new feelings, love, compassion, and emotional openness. Let your heart open to what is coming in.",
    reversed: "Reversed, the Ace of Cups points to blocked or held-back feelings. You may be protecting yourself after a hurt, or not letting love in. Ask what it would take to feel a little safer opening up.",
    love: "In love, the Ace signals new love, deep attraction, or renewed passion. Reversed suggests emotional unavailability or heartbreak.",
    career: "At work, this is creative inspiration, workplace harmony, or being moved by your work. Reversed suggests emotional disconnection from your job.",
    spiritual: "The cup overflows because it receives more than it can hold. Spiritually, this card asks you to let compassion flow to others and to yourself.",
    advice: "Tell someone how you feel."
  },
  "cups-2": {
    upright: "The Two of Cups shows two people exchanging cups beneath a winged lion's head. This card points to partnership, mutual respect, and a connection where both people give and receive. A relationship or collaboration has real balance.",
    reversed: "Reversed, the Two of Cups points to an imbalance or a break in connection. One person may be giving more than the other, or communication may have broken down. Ask what each of you needs that isn't being said.",
    love: "In love, this card signals deep connection, mutual attraction, or the beginning of real partnership. Reversed suggests disconnection or misalignment.",
    career: "At work, this is collaboration, partnership, and working well with someone. Reversed suggests friction with a partner or inability to work together.",
    spiritual: "The cups meet in the middle, with each person reaching halfway. Spiritually, this card asks you to give and receive love on equal terms.",
    advice: "Meet the other person halfway."
  },
  "cups-3": {
    upright: "The Three of Cups shows three women raising their cups in a toast, surrounded by fruit and flowers. This card points to friendship, celebration, and community. Gather with your people and enjoy the connection.",
    reversed: "Reversed, the Three of Cups points to a social circle gone sour. There may be gossip, too much partying, or a sense of being left out of the group. Ask which friendships genuinely feed you.",
    love: "In love, this card signals social joy in a relationship, a shared circle of friends, or friend groups coming together. Reversed suggests gossip, outside interference, or feeling left out of each other's social lives.",
    career: "At work, this is teamwork, office camaraderie, and enjoying your colleagues. Reversed suggests office gossip, cliques, or feeling left out of the team.",
    spiritual: "The three women dance in a circle where no one stands above another. Spiritually, this card asks you to find joy and support in community.",
    advice: "Call a friend, and make a plan to celebrate something."
  },
  "cups-4": {
    upright: "The Four of Cups shows a person sitting under a tree with arms crossed, looking at three cups while a hand from a cloud offers a fourth. This card points to boredom, withdrawal, and feeling unmoved by what's around you. It also gently suggests that something worth noticing may be on offer right now.",
    reversed: "Reversed, the Four of Cups points to coming out of a slump. Interest is returning, and you're starting to notice the opportunities around you again. Say yes to something that sparks a little curiosity.",
    love: "In love, this card signals disconnection from a partner, being in your head instead of with them, or missing romantic signals. Reversed suggests reconnection or seeing someone anew.",
    career: "At work, this is disengagement, lack of motivation, or being too caught up in problems to see opportunities. Reversed suggests renewed engagement.",
    spiritual: "The cup offered from the cloud waits patiently beside the seated figure. Spiritually, this card asks you to look up from your thoughts and notice what life is offering.",
    advice: "Take a second look at what's being offered before you say no."
  },
  "cups-5": {
    upright: "The Five of Cups shows a cloaked figure looking down at three spilled cups, while two full cups stand behind them. This card points to grief, regret, and disappointment. The loss is real, and so is what remains.",
    reversed: "Reversed, the Five of Cups points to moving through grief toward acceptance. You're beginning to turn around and see the cups that are still standing. Let the healing happen at its own pace.",
    love: "In love, this card signals heartbreak, betrayal, or relationship loss. Reversed suggests moving through heartbreak and healing.",
    career: "At work, this is a project that didn't land, a setback, or disappointment in your career path. Reversed suggests recovering and moving forward.",
    spiritual: "A bridge in the background leads to a house, a way back for when you're ready. Spiritually, this card asks you to grieve fully and then notice what is still yours.",
    advice: "Let yourself grieve, and then look at what's still standing."
  },
  "cups-6": {
    upright: "The Six of Cups shows a child handing a cup of flowers to a younger child in a peaceful courtyard. This card points to nostalgia, childhood memories, kindness, and someone or something from the past returning. Let good memories comfort you.",
    reversed: "Reversed, the Six of Cups points to being stuck in the past. You may be romanticizing how things used to be, or finding it hard to accept how they are now. Ask what from the past you want to keep and what you're ready to let go.",
    love: "In love, this card signals reconnection with an old flame or bringing innocence back to a relationship. Reversed suggests unhealthy attachment to past relationship.",
    career: "At work, this is returning to a previous role or industry, or finding joy in how things used to be. Reversed suggests being unable to adapt to change.",
    spiritual: "The flowers in the cups are a simple gift, given freely. Spiritually, this card asks you to reconnect with the openness and kindness you had as a child.",
    advice: "Revisit a good memory, then bring its warmth into today."
  },
  "cups-7": {
    upright: "The Seven of Cups shows a figure facing seven cups floating in the clouds, each holding something different, from jewels to a snake. This card points to many options, daydreams, and wishful thinking. Some choices are real and some are fantasy, so look closely before you choose.",
    reversed: "Reversed, the Seven of Cups points to clarity after confusion. You can see which options are real and which were wishful thinking. Choose the one that's actually within reach.",
    love: "In love, this card signals illusions about someone, projecting onto a partner, or tempting but unrealistic options. Reversed suggests clarity about someone's true nature.",
    career: "At work, this is unrealistic job options, fantasy about work, or being deceived about a role. Reversed suggests clarity on the best choice.",
    spiritual: "The cups float in the clouds, which is where daydreams live. Spiritually, this card asks you to enjoy your imagination while keeping your feet on the ground.",
    advice: "Pick one option, and test it against reality."
  },
  "cups-8": {
    upright: "The Eight of Cups shows a figure walking away from eight stacked cups toward the mountains under a waning moon. This card points to leaving something that no longer fulfills you, even though it took effort to build. Walking away can take real courage.",
    reversed: "Reversed, the Eight of Cups points to staying in something you've outgrown, or going back to it out of fear. You may sense it's time to go but feel unable to leave. Ask what you'd need in order to take the first step.",
    love: "In love, this card signals ending a relationship or walking away from someone who isn't right for you. Reversed suggests returning to an ex or staying in something unhealthy.",
    career: "At work, this is quitting a job that's wrong for you, leaving a career path, or moving away from mediocre success. Reversed suggests staying too long in a bad situation.",
    spiritual: "The figure leaves the cups behind to search for something deeper in the hills. Spiritually, this card asks you to follow the pull toward meaning, even when the path feels lonely.",
    advice: "If it no longer fills you, start planning your exit."
  },
  "cups-9": {
    upright: "The Nine of Cups shows a satisfied figure sitting with arms folded in front of nine cups lined up on a curtained shelf. It's often called the wish card, and it points to contentment and enjoying what you wished for. Let yourself feel satisfied.",
    reversed: "Reversed, the Nine of Cups points to getting what you wanted and finding it doesn't satisfy, or waiting on a wish that hasn't come. Ask what would actually make you feel content.",
    love: "In love, this card signals happiness in relationship, getting the partner you wanted, or deep satisfaction. Reversed suggests hollow relationship or happiness that doesn't feel genuine.",
    career: "At work, this is career success, achievement of professional goals, and satisfaction in your work. Reversed suggests success that feels empty or unfulfilling.",
    spiritual: "The figure sits proudly in front of the cups and enjoys them. Spiritually, this card asks you to appreciate what you have before reaching for more.",
    advice: "Enjoy what you have, and notice what truly satisfies you."
  },
  "cups-10": {
    upright: "The Ten of Cups shows a couple with arms raised to a rainbow of cups, while two children dance beside them near a home. This card points to emotional fulfillment, family, and a deep sense of belonging. Love and home feel whole.",
    reversed: "Reversed, the Ten of Cups points to strain behind the happy picture. Harmony at home may be shaky, or the happiness may be more on the surface than underneath. Ask what needs honest attention in your closest relationships.",
    love: "In love, this card signals lasting partnership or deep family happiness. Reversed suggests strain at home or family tension that needs attention.",
    career: "At work, this is a harmonious team, a workplace that feels like family, or deep satisfaction in your work community. Reversed suggests tension under a friendly surface.",
    spiritual: "The rainbow arcs over everyone in the card, not only the couple. Spiritually, this card asks you to cherish the people who make you feel at home.",
    advice: "Spend time with the people who feel like home."
  },
  "cups-11": {
    upright: "The Page of Cups shows a young person looking with surprise at a fish poking its head out of a cup. This card points to new feelings, creative ideas, and messages that catch you off guard in a good way. Stay open and curious.",
    reversed: "Reversed, the Page of Cups points to feelings handled immaturely. You or someone around you may be too guarded to feel or too reactive to think, or a creative idea may be blocked. Give your feelings some room without acting on every one.",
    love: "In love, this card signals a sweet message, a new crush, or a tender beginning. Reversed suggests emotional immaturity in a relationship.",
    career: "At work, this is new emotional intelligence in yourself or a colleague, or receiving good news about a role. Reversed suggests emotional avoidance at work.",
    spiritual: "The fish in the cup is a surprise from the deep. Spiritually, this card asks you to welcome intuitive messages, even odd ones.",
    advice: "Follow the playful idea, and see where it goes."
  },
  "cups-12": {
    upright: "The Knight of Cups rides a calm white horse, holding a cup out in front of him like an offering. This card points to romance, idealism, and following your heart. Act on your feelings, and keep one foot in reality.",
    reversed: "Reversed, the Knight of Cups points to charm without substance. Moods may swing, promises may go unkept, or someone may be more in love with an idea than with the actual person. Ask whether the words match the actions.",
    love: "In love, this card signals a romantic person in your life or a love letter energy. Reversed suggests manipulation or false charm.",
    career: "At work, this is creative inspiration, pursuing a passion project, or following your emotional truth at work. Reversed suggests wasted time on meaningless pursuits.",
    spiritual: "The Knight moves slowly, carrying the cup carefully so it won't spill. Spiritually, this card asks you to follow your heart with care.",
    advice: "Offer what you feel, and back it up with action."
  },
  "cups-13": {
    upright: "The Queen of Cups sits at the edge of the sea, gazing at an ornate cup with a closed lid. This card points to compassion, emotional understanding, and intuition. You can hold space for others while staying true to what you feel.",
    reversed: "Reversed, the Queen of Cups points to emotions overflowing their banks. You may be absorbing other people's feelings until you lose track of your own, or giving care in a way that becomes controlling. Ask what you need for yourself.",
    love: "In love, this card signals an emotionally available, intuitive partner or becoming more emotionally aware yourself. Reversed suggests codependency or emotional overwhelm.",
    career: "At work, this is emotional intelligence, being the person people turn to, or bringing compassion to work. Reversed suggests being overwhelmed by others' emotions.",
    spiritual: "The Queen's cup is closed, keeping what is precious safe inside. Spiritually, this card asks you to protect your inner life while you care for others.",
    advice: "Care for others, and check in with your own feelings too."
  },
  "cups-14": {
    upright: "The King of Cups sits on a throne floating on a rough sea, calm while the water moves around him. This card points to emotional maturity, steadiness, and handling strong feelings with wisdom. Stay calm and kind under pressure.",
    reversed: "Reversed, the King of Cups points to emotions being pushed down rather than handled. A calm surface may be hiding a storm, or feelings may be used to manipulate. Ask what you're not letting yourself feel.",
    love: "In love, this card signals a partner with deep emotional wisdom or becoming more emotionally mature yourself. Reversed suggests emotional unavailability or coldness.",
    career: "At work, this is leadership through emotional intelligence, being the steady presence, or emotional expertise in your field. Reversed suggests emotional coldness in leadership.",
    spiritual: "The King stays steady on his throne while the sea rolls around him. Spiritually, this card asks you to feel deeply without being thrown by it.",
    advice: "Feel it fully, then respond calmly."
  },

  // MINOR ARCANA - SWORDS (Air element - Intellect, Truth, Conflict)
  "swords-1": {
    upright: "The Ace of Swords shows a hand from a cloud holding an upright sword topped with a crown. This card points to clarity, truth, and a breakthrough in understanding. See the situation clearly and say what's true.",
    reversed: "Reversed, the Ace of Swords points to confusion or a truth that is hard to hear. Clear thinking may be clouded, or something may be said too harshly. Take time to understand before you speak.",
    love: "In love, this card signals clarity about a relationship or honest conversation. Reversed suggests confusion or avoiding a necessary conversation.",
    career: "At work, this is mental clarity, breakthrough thinking, or understanding something crucial. Reversed suggests confusion or missed information.",
    spiritual: "The sword cuts straight up through the clouds. Spiritually, this card asks you to cut through confusion and face what is true.",
    advice: "Name the truth plainly and kindly."
  },
  "swords-2": {
    upright: "The Two of Swords shows a blindfolded woman sitting by the sea with two swords crossed over her chest. This card points to a stalemate, a hard choice, and avoiding a decision to keep the peace. Not choosing can only last so long.",
    reversed: "Reversed, the Two of Swords points to the stalemate breaking. The blindfold is slipping, and you're starting to see what you've been avoiding, even if the choice still feels hard. Gather the facts and make the decision.",
    love: "In love, this card signals being torn between two people or choices in a relationship. Reversed suggests making the choice or gaining clarity.",
    career: "At work, this is being stuck between options or a difficult career decision. Reversed suggests clarity on the right choice.",
    spiritual: "The blindfold shuts out the view so the woman can listen inward, while the sea behind her keeps moving. Spiritually, this card asks you to quiet your mind and then open your eyes.",
    advice: "Take off the blindfold, and look at both options honestly."
  },
  "swords-3": {
    upright: "The Three of Swords shows a red heart pierced by three swords under a gray, rainy sky. This card points to heartbreak, grief, and painful truth. It hurts, and the hurt deserves to be felt.",
    reversed: "Reversed, the Three of Swords points to healing after hurt. The worst of the pain may be easing, or a painful conversation may be moving toward understanding. Keep giving yourself time.",
    love: "In love, this card signals painful communication, betrayal, or heartbreaking truth. Reversed suggests healing from pain or moving past conflict.",
    career: "At work, this is difficult feedback, conflict, or painful truth about your role. Reversed suggests healing or moving past workplace conflict.",
    spiritual: "Rain falls behind the heart the way tears come after a hurt. Spiritually, this card asks you to let sorrow move through you instead of holding it in.",
    advice: "Let yourself feel it, and lean on someone you trust."
  },
  "swords-4": {
    upright: "The Four of Swords shows a knight lying at rest on a tomb inside a church, with one sword beneath him and three on the wall above. This card points to rest, recovery, and stepping back to recharge. Your mind and body need a break.",
    reversed: "Reversed, the Four of Swords points to resisting rest. You may be pushing on even though you're exhausted, or finding it hard to switch off. If you don't choose rest, exhaustion tends to choose it for you.",
    love: "In love, this card signals a pause in conflict, the eye of the storm, or need for space. Reversed suggests conflict returning or inability to rest.",
    career: "At work, this is taking time off, stepping back from conflict, or mental reset. Reversed suggests inability to take a break.",
    spiritual: "The stained-glass window above the knight shows peace returning while he sleeps. Spiritually, this card asks you to treat rest as part of healing.",
    advice: "Schedule real rest, and protect it."
  },
  "swords-5": {
    upright: "The Five of Swords shows a smirking figure gathering swords while two others walk away defeated. This card points to conflict, winning at a cost, and hollow victories. Ask whether being right is worth what it's costing.",
    reversed: "Reversed, the Five of Swords points to the fight winding down. You're ready to put the sword away, make peace, or forgive, yourself included. Reconciliation is possible once winning matters less.",
    love: "In love, this card signals relationship conflict that leaves lingering hurt. Reversed suggests reconciliation or choosing peace.",
    career: "At work, this is office conflict with damage on all sides or winning something that wasn't worth winning. Reversed suggests reconciliation or moving on.",
    spiritual: "The figures walking away have turned their backs on the fight. Spiritually, this card asks you to choose peace over pride.",
    advice: "Let it go, even if you could win."
  },
  "swords-6": {
    upright: "The Six of Swords shows a ferryman rowing a woman and child across the water toward a calmer shore. This card points to transition, moving on from difficulty, and leaving rough water behind. The journey may feel quiet and sad, and it is taking you somewhere easier.",
    reversed: "Reversed, the Six of Swords points to finding it hard to move on. Unfinished business may be weighing down the boat, or you may be heading back to what you left. Ask what you need to settle before you can go.",
    love: "In love, this card signals moving past relationship conflict or leaving a relationship. Reversed suggests staying in conflict or returning to someone you left.",
    career: "At work, this is moving to a new role or leaving a conflict situation. Reversed suggests being stuck or returning to a bad job.",
    spiritual: "The water is rough on one side of the boat and smooth on the other. Spiritually, this card asks you to keep moving toward calmer water.",
    advice: "Keep moving forward, one quiet step at a time."
  },
  "swords-7": {
    upright: "The Seven of Swords shows a figure sneaking away from a camp with five swords, glancing back at the two left behind. This card points to deception, sneakiness, or trying to get away with something. Check whether someone, possibly you, is cutting corners.",
    reversed: "Reversed, the Seven of Swords points to the truth coming out. A deception may be unraveling, or your conscience may be asking you to come clean. Choose honesty, even when it's uncomfortable.",
    love: "In love, this card signals deception, betrayal, or secrets in the relationship. Reversed suggests truth coming to light or choosing honesty.",
    career: "At work, this is dishonest tactics, corporate deception, or cutting corners unethically. Reversed suggests honesty or being caught.",
    spiritual: "The figure tiptoes and looks over his shoulder, which is how a secret feels from the inside. Spiritually, this card asks you to live in a way that doesn't need hiding.",
    advice: "Be straightforward, and watch for anyone who isn't."
  },
  "swords-8": {
    upright: "The Eight of Swords shows a blindfolded, loosely bound woman standing among eight swords, with an open gap in front of her. This card points to feeling trapped, powerless, or stuck in your own fearful thinking. The bindings are looser than they feel.",
    reversed: "Reversed, the Eight of Swords points to breaking free. You're seeing that you have more choices than you thought, and you're starting to step out. Keep going.",
    love: "In love, this card signals feeling trapped in relationship or by another person's expectations. Reversed suggests liberation or recognizing you have choices.",
    career: "At work, this is feeling stuck in a job or role that's limiting. Reversed suggests finding freedom or recognizing your options.",
    spiritual: "The swords stand around the woman, but none of them blocks her way. Spiritually, this card asks you to question the thoughts that keep you in place.",
    advice: "List the options you've ruled out, and look at them again."
  },
  "swords-9": {
    upright: "The Nine of Swords shows a person sitting up in bed with their face in their hands, with nine swords on the dark wall behind them. This card points to worry, anxiety, and sleepless nights. Fears often feel bigger in the dark than they are.",
    reversed: "Reversed, the Nine of Swords points to worry starting to lift. You're finding some relief or perspective, and the fear looks smaller now. If the worry keeps coming back, talking it through with someone can help.",
    love: "In love, this card signals anxiety about relationship or sleepless nights over someone. Reversed suggests relief and peace.",
    career: "At work, this is work anxiety or stress that's keeping you up. Reversed suggests finding peace or perspective.",
    spiritual: "The swords hang on the wall without touching the person, the way worries often do. Spiritually, this card asks you to separate your fears from what is actually happening.",
    advice: "Write the worry down, and ask in the morning what you can do about it."
  },
  "swords-10": {
    upright: "The Ten of Swords shows a figure lying face down with ten swords in their back, while the sky turns gold at the horizon. This card points to a painful ending and the feeling of hitting rock bottom. The dawn behind the figure shows that this is the end of something, and recovery can start from here.",
    reversed: "Reversed, the Ten of Swords points to recovery after the worst. You came through it, and you're starting to stand back up even if you can't feel it yet. Be gentle with yourself as you heal.",
    love: "In love, this card signals a painful ending or a heartbreak that feels total. Reversed suggests healing and moving forward.",
    career: "At work, this is a painful setback or an ending that feels like collapse. Reversed suggests recovery and finding new direction.",
    spiritual: "The dawn breaking on the horizon is the most important detail in this card. Spiritually, it asks you to trust that a new day follows even the hardest ending.",
    advice: "Let it be over, and turn toward the light."
  },
  "swords-11": {
    upright: "The Page of Swords stands on a windy hilltop holding a sword up, alert and watching. This card points to curiosity, quick thinking, and new ideas. Ask questions and learn all you can.",
    reversed: "Reversed, the Page of Swords points to careless words. There may be gossip, hasty judgments, or promises made without follow-through. Think before you speak.",
    love: "In love, this card signals lively conversation or a curious new connection. Reversed suggests criticism or hurtful words.",
    career: "At work, this is a quick-minded colleague, intellectual curiosity, or asking important questions. Reversed suggests gossip or mean-spirited workplace behavior.",
    spiritual: "The Page watches everything from high ground with the wind blowing. Spiritually, this card asks you to stay curious and alert.",
    advice: "Ask the question, and listen to the answer."
  },
  "swords-12": {
    upright: "The Knight of Swords charges forward on a galloping horse, sword raised, into a strong wind. This card points to speed, conviction, and going after the truth. Act decisively, and make sure you're heading in the right direction.",
    reversed: "Reversed, the Knight of Swords points to rushing in and hurting people along the way. Directness may have turned into aggression or arguing for its own sake. Slow down and consider who's in your path.",
    love: "In love, this card signals intellectual partner or direct communication. Reversed suggests harsh criticism or argumentative energy.",
    career: "At work, this is someone who advocates for truth, calls out problems, or fights for integrity. Reversed suggests unnecessary conflict or being overly critical.",
    spiritual: "The trees in the background bend in the wind the Knight rides through. Spiritually, this card asks you to use your conviction with care.",
    advice: "Speak up, and choose your words carefully."
  },
  "swords-13": {
    upright: "The Queen of Swords sits on a throne among the clouds, her sword raised in one hand and the other hand held open. This card points to clear thinking, honesty, and good boundaries. You see situations as they are and can say what needs to be said.",
    reversed: "Reversed, the Queen of Swords points to sharpness without kindness. Honesty may have turned cold or cutting, or you may be keeping people at a distance. Ask how to be clear and warm at the same time.",
    love: "In love, this card signals an intelligent, independent partner or becoming more clear-minded about love. Reversed suggests emotional distance or using intellect to avoid feeling.",
    career: "At work, this is intellectual leadership, clarity in decision-making, and the respect that comes from being sharp. Reversed suggests being difficult or isolating through criticism.",
    spiritual: "The Queen's open hand balances her raised sword. Spiritually, this card asks you to pair honesty with an open heart.",
    advice: "Say what's true, and say it kindly."
  },
  "swords-14": {
    upright: "The King of Swords sits facing forward on his throne, holding his sword upright, with butterflies carved behind him. This card points to clear judgment, fairness, and leading with reason. Make decisions based on facts and principles.",
    reversed: "Reversed, the King of Swords points to logic without empathy. Reason may be used to control people or to avoid feelings. Ask whether your judgment has room for compassion.",
    love: "In love, this card signals a mentally sharp partner or clarity about what you need. Reversed suggests coldness or using logic to avoid intimacy.",
    career: "At work, this is intellectual leadership, final authority, and respect earned through expertise. Reversed suggests rigidity or intellectual bullying.",
    spiritual: "The butterflies behind the King stand for a mind that keeps changing and learning. Spiritually, this card asks you to keep your principles clear and your mind open.",
    advice: "Decide by the facts, and remember the people affected."
  },

  // MINOR ARCANA - PENTACLES (Earth element - Finances, Work, Material Stability)
  "pentacles-1": {
    upright: "The Ace of Pentacles shows a hand from a cloud holding a golden coin over a garden with an archway. This card points to a new practical opportunity in work, money, health, or home. Plant the seed and tend it.",
    reversed: "Reversed, the Ace of Pentacles points to a practical opportunity that slipped by or isn't as solid as it looks. You may also be so focused on what's missing that you overlook what's available. Look closely before you commit.",
    love: "In love, this card signals a steady new start or a relationship built on solid ground. Reversed suggests money worries or practical stress in a relationship.",
    career: "At work, this is new job, promotion, or financial opportunity. Reversed suggests missed opportunity or problems with a job offer.",
    spiritual: "The archway in the garden leads somewhere new. Spiritually, this card asks you to treat the physical world, including your body and your home, as worth caring for.",
    advice: "Take one practical step that turns the opportunity into something real."
  },
  "pentacles-2": {
    upright: "The Two of Pentacles shows a figure juggling two coins inside an infinity loop, while ships ride big waves behind. This card points to balancing several demands and staying flexible. You can handle this if you keep your rhythm.",
    reversed: "Reversed, the Two of Pentacles points to overwhelm. Too many things are in the air, and something may drop. Ask what you can put down or move to later.",
    love: "In love, this card signals managing relationship alongside other demands or financial partnership. Reversed suggests imbalance or neglect.",
    career: "At work, this is multitasking, managing competing priorities, or financial juggling. Reversed suggests losing track of something important.",
    spiritual: "The juggler keeps moving with the waves instead of fighting them. Spiritually, this card asks you to find balance while things are in motion.",
    advice: "Pick the two most important things, and let the rest wait."
  },
  "pentacles-3": {
    upright: "The Three of Pentacles shows a stonemason working in a cathedral while two people holding plans discuss the work with him. This card points to teamwork, skill, and building something well together. Your contribution matters, and so does everyone else's.",
    reversed: "Reversed, the Three of Pentacles points to poor teamwork. People may not be pulling together, or you may be trying to do everything alone. Ask what would help the group work as a team.",
    love: "In love, this card signals partnership working smoothly or building something together. Reversed suggests inability to work as a team.",
    career: "At work, this is team success, skilled work being recognized, or learning from others. Reversed suggests team dysfunction or sloppy execution.",
    spiritual: "The cathedral is built by many hands over a long time. Spiritually, this card asks you to value your part in something larger.",
    advice: "Ask for input, and share the credit."
  },
  "pentacles-4": {
    upright: "The Four of Pentacles shows a figure clutching a coin to their chest, with one balanced on their head and two under their feet. This card points to security, saving, and holding tightly to what you have. Some caution is wise, as long as it doesn't become a cage.",
    reversed: "Reversed, the Four of Pentacles points to loosening your grip. You may be letting go of control, becoming more generous, or realizing that the fear of losing something was costing you more than the loss would. Let things flow a little more.",
    love: "In love, this card signals holding back emotionally or financially, or possessiveness. Reversed suggests generosity and emotional openness.",
    career: "At work, this is holding onto a secure position or financial gain. Reversed suggests letting go of outdated security to pursue growth.",
    spiritual: "The figure holds the coins so tightly that nothing can move. Spiritually, this card asks you to notice where fear is making you grip.",
    advice: "Keep what you need, and loosen your hold on the rest."
  },
  "pentacles-5": {
    upright: "The Five of Pentacles shows two people struggling through the snow past a lit church window. This card points to hardship, worry about money or health, and feeling left out in the cold. Help may be closer than it looks.",
    reversed: "Reversed, the Five of Pentacles points to a hard time easing. You're finding help, getting back on your feet, or coming in from the cold. Keep accepting support.",
    love: "In love, this card signals struggling together or financial stress in relationship. Reversed suggests stability returning.",
    career: "At work, this is financial strain or a hard stretch at work. Reversed suggests things starting to improve.",
    spiritual: "The church window glows just above the two travelers, warm and within reach. Spiritually, this card asks you to look for the help and kindness that are nearby.",
    advice: "Ask for help, and accept it when it's offered."
  },
  "pentacles-6": {
    upright: "The Six of Pentacles shows a merchant holding scales and giving coins to two people kneeling at his feet. This card points to generosity, fair exchange, and giving and receiving. Share what you can, and accept help when it's offered.",
    reversed: "Reversed, the Six of Pentacles points to giving with strings attached, or an exchange that isn't fair. Someone may be using money or help to hold power. Ask whether the giving in your life feels balanced.",
    love: "In love, this card signals balanced giving and receiving or supporting each other. Reversed suggests imbalance or one person giving too much.",
    career: "At work, this is fair compensation, mentoring others, or balanced business exchange. Reversed suggests unfair deals or someone being taken advantage of.",
    spiritual: "The merchant's scales show that giving works best when it's fair. Spiritually, this card asks you to give freely without keeping score.",
    advice: "Give what you can, and notice who gives back."
  },
  "pentacles-7": {
    upright: "The Seven of Pentacles shows a farmer leaning on a hoe and looking at a bush full of coins. This card points to patience, long-term effort, and stepping back to see how your work is growing. Results are coming slowly.",
    reversed: "Reversed, the Seven of Pentacles points to impatience or frustration with slow results. You may be tempted to give up early, or to keep investing in something that isn't growing. Take an honest look at whether to continue.",
    love: "In love, this card signals investing in relationship or evaluating if it's worth your time. Reversed suggests impatience or abandoning relationship too early.",
    career: "At work, this is long-term career building or assessing if your job path is right. Reversed suggests jumping ship too soon.",
    spiritual: "The farmer pauses to look at the plant rather than pulling it up to check the roots. Spiritually, this card asks you to trust slow growth.",
    advice: "Step back, take stock, and decide whether to keep tending it."
  },
  "pentacles-8": {
    upright: "The Eight of Pentacles shows a craftsman carving coins at a workbench, with finished coins hanging beside him. This card points to skill, practice, and dedication to your craft. Steady work is building something real.",
    reversed: "Reversed, the Eight of Pentacles points to work that has lost its care. You may be going through the motions, or perfectionism may be taking the joy out of it. Ask what would make the work feel worth doing well again.",
    love: "In love, this card signals putting real effort into a relationship and learning each other well. Reversed suggests going through the motions.",
    career: "At work, this is skill development, professional growth, and becoming excellent at your craft. Reversed suggests lack of focus or effort.",
    spiritual: "The craftsman gives his full attention to one coin at a time. Spiritually, this card asks you to bring that attention to whatever is in your hands.",
    advice: "Practice one skill a little every day."
  },
  "pentacles-9": {
    upright: "The Nine of Pentacles shows a well-dressed woman in a vineyard with a hooded falcon resting on her glove. This card points to independence, comfort, and enjoying what you've earned through your own effort. Take pleasure in what you've built.",
    reversed: "Reversed, the Nine of Pentacles points to success that looks good on the outside but feels hollow inside. You may be overworking to keep up appearances, or spending may have crept ahead of what feels sustainable. Ask what independence would really look like for you.",
    love: "In love, this card signals strong independence or enjoying pleasure together. Reversed suggests a polished front that hides loneliness, or independence that keeps others out.",
    career: "At work, this is career success built on your skills, financial independence, or satisfaction in your position. Reversed suggests lack of fulfillment despite success.",
    spiritual: "The falcon on her glove is hooded and calm, a picture of self-discipline. Spiritually, this card asks you to enjoy your comforts while staying true to yourself.",
    advice: "Enjoy something you earned, without apologizing for it."
  },
  "pentacles-10": {
    upright: "The Ten of Pentacles shows an old man with his dogs, a couple, and a child gathered beneath an archway with a family crest. This card points to long-term security, family, and building something that lasts beyond you. Think about what you'll pass on.",
    reversed: "Reversed, the Ten of Pentacles points to tension over family or money. Traditions may be breaking, or disputes may be straining what was once unified, and what's being passed down feels complicated. Ask what kind of legacy you actually want.",
    love: "In love, this card signals family stability, marriage as partnership for life, or building legacy together. Reversed suggests family dysfunction.",
    career: "At work, this is industry legacy, building an institution, or career that outlasts you. Reversed suggests losing legacy or family business conflict.",
    spiritual: "The family crest on the archway connects the generations in the card. Spiritually, this card asks you to honor where you come from and choose what you carry forward.",
    advice: "Build something steady that others can rely on."
  },
  "pentacles-11": {
    upright: "The Page of Pentacles stands in a green field holding up a single coin and studying it closely. This card points to a new goal, learning, and taking a practical step toward something you want. Study, plan, and start.",
    reversed: "Reversed, the Page of Pentacles points to plans without action. You may be dreaming about a goal without doing the groundwork, or losing focus. Pick one practical step and take it.",
    love: "In love, this card signals someone steady and sincere, or an eagerness to build something together. Reversed suggests plans that never turn into action.",
    career: "At work, this is an apprenticeship, a training opportunity, or a fresh start in learning. Reversed suggests lack of engagement or immaturity.",
    spiritual: "The Page studies the coin as if it held a whole future. Spiritually, this card asks you to give your full attention to what you're learning.",
    advice: "Learn one practical skill that moves you toward your goal."
  },
  "pentacles-12": {
    upright: "The Knight of Pentacles sits on a still, heavy horse at the edge of a plowed field, looking at the coin in his hand. This card points to steady effort, reliability, and slow progress that adds up. Keep doing the work.",
    reversed: "Reversed, the Knight of Pentacles points to routine that has become a rut. Progress may have stalled, or boredom may be making you question the whole plan. Ask what small change would bring the work back to life.",
    love: "In love, this card signals a reliable partner or stable relationship being built. Reversed suggests relationship feeling stagnant or partner being unengaged.",
    career: "At work, this is steady advancement, reliable performance, and building a solid career. Reversed suggests being stuck or bored.",
    spiritual: "The Knight's horse stands still beside plowed ground, ready for the work. Spiritually, this card asks you to value patience and consistency.",
    advice: "Do the next steady thing, even if it's dull."
  },
  "pentacles-13": {
    upright: "The Queen of Pentacles sits on a throne in a flowering garden, holding a coin in her lap, with a rabbit at her feet. This card points to nurturing, practicality, and creating a warm, comfortable home. You take care of people in ways they can feel.",
    reversed: "Reversed, the Queen of Pentacles points to giving so much to others that you neglect yourself. Work and home may be out of balance, or care may be tipping into smothering. Ask what you need in order to feel looked after too.",
    love: "In love, this card signals a nurturing partner or building a comfortable home together. Reversed suggests caring for everyone else while your own needs go missing.",
    career: "At work, this is a warm, capable leader, practical care, or creating a pleasant work environment. Reversed suggests neglect or difficulty balancing work and personal life.",
    spiritual: "The rabbit at the Queen's feet stands for abundance that grows from care. Spiritually, this card asks you to nourish yourself as well as others.",
    advice: "Make your space comfortable, and save some care for yourself."
  },
  "pentacles-14": {
    upright: "The King of Pentacles sits on a throne covered in grapevines, holding a coin, with his castle behind him. This card points to stability, success, and wealth built through patience and good decisions. Use your resources wisely and generously.",
    reversed: "Reversed, the King of Pentacles points to money becoming too important. Success may be measured only in wealth, or resources may be used to control people. Ask what you're building all this for.",
    love: "In love, this card signals a successful partner or stability through financial security. Reversed suggests materialism ruining relationship or wealth being weaponized.",
    career: "At work, this is CEO energy, financial success, or expertise in your field. Reversed suggests greed or success without ethics.",
    spiritual: "The grapevines around the King show what years of patient tending produce. Spiritually, this card asks you to use what you've built to support others.",
    advice: "Make one steady, sensible money decision."
  }
} as const;
