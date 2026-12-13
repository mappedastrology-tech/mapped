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
    upright: "The Fool is your signal that you're standing at the edge of something new. This card radiates infinite potential, fresh energy, and the courage to take that first step into the unknown despite uncertainty. It's not recklessness—it's faith. You're being invited to trust yourself enough to begin, to let go of what you think you should know, and to embrace the adventure of becoming.",
    reversed: "When reversed, The Fool turns inward as impulsiveness, naivety, or self-sabotage. You might be holding back from opportunity due to fear, or rushing forward without genuine consideration. This reversal asks: Are you being careless when caution is needed? Or are you playing it too safe when you should leap?",
    love: "In love, The Fool speaks to new romance, fresh emotional beginnings, or the willingness to be vulnerable. It can also warn against blindly ignoring red flags in your eagerness to connect.",
    career: "At work, this card signals a new opportunity, career pivot, or the courage to pitch that bold idea. It rewards those willing to take calculated risks and start something that hasn't been done before.",
    spiritual: "Spiritually, The Fool calls you to trust your inner voice and the unfolding of your path, even when you can't see the whole picture. It's about faith in your own becoming.",
    advice: "Take the leap. You know enough to begin. Let go of the need to have it all figured out before you start."
  },
  "major-1": {
    upright: "The Magician is all about presence and intentionality. When this card shows up, it's telling you that you have everything you need right now to create what you want. This is the card of conscious power—manifestation through focused will, clear communication, and aligned action. You're not dreaming anymore; you're building.",
    reversed: "Reversed, The Magician becomes scattered, manipulative, or ineffective. Your power is fragmented; you're trying to manifest from a place of confusion, dishonesty, or misalignment. This reversal asks: Are your actions aligned with your words? Are you using your gifts to serve or to deceive?",
    love: "In relationships, The Magician represents clear communication, attraction, and the power to create what you want together. Reversed, it warns of manipulation, mixed messages, or lack of genuine connection.",
    career: "At work, this is pure manifestation energy—the ability to pitch, close, persuade, and create results. You have the tools. Reversed suggests poor communication, lost opportunities, or lack of follow-through.",
    spiritual: "Spiritually, The Magician is about claiming your personal power and aligning your will with your values. It's recognizing that you're not a victim of circumstance; you're the creator.",
    advice: "Stop waiting for permission. You have what it takes. Act from a place of clarity and integrity."
  },
  "major-2": {
    upright: "The High Priestess whispers, 'Listen.' This card is pure intuition, inner knowing, and the wisdom that lives beneath the noise. When she appears, it's time to trust your gut—especially when it contradicts logic. She guards sacred knowledge and asks you to slow down, go inward, and pay attention to what you feel rather than what you think you should know.",
    reversed: "Reversed, The High Priestess becomes secretive, confused, or out of touch with intuition. You might be ignoring important signs, being kept in the dark, or doubting your instincts when you shouldn't. This reversal asks: What are you refusing to see or feel?",
    love: "In love, she represents deep connection, intuition about a partner, and the sacred knowing that precedes words. Reversed, she can signal secrets, emotional unavailability, or intuitive confusion.",
    career: "At work, this card speaks to hidden information, strategic listening, and trusting your read on a situation or person. Reversed suggests miscommunication, missing crucial intel, or poor judgment.",
    spiritual: "Spiritually, she invites you to deepen your meditation practice, trust your inner voice, and honor the mystery of your own consciousness. She guards your inner temple.",
    advice: "Trust what you feel before you trust what you think. The answer is already within you—go quiet enough to hear it."
  },
  "major-3": {
    upright: "The Empress is sensuality, creativity, and abundance in its most natural form. She doesn't chase; she attracts through her presence and generosity. This card radiates fertility (of ideas, projects, and relationships), nurturing energy, and the reminder that softness is a strength. Growth takes time, and you're exactly where you need to bloom.",
    reversed: "Reversed, The Empress becomes blocked creativity, neediness, or unhealthy dependence. You might be neglecting self-care, struggling to get something you care about to grow, or giving too much without refilling your own cup. This reversal asks: Are you creatively blocked? Are you abandoning yourself to care for others?",
    love: "In love, The Empress is sensuality, deep connection, growing something together, and lasting beauty in relationship. Reversed, it can signal lack of care, disconnection from your body, or codependency.",
    career: "At work, this is creative flow, abundance mindset, and projects that feel generative. It can also mean self-employment or creative ventures. Reversed suggests creative blocks or difficulty closing projects.",
    spiritual: "Spiritually, The Empress invites you to honor your body, embrace pleasure as sacred, and trust in the cyclical nature of your growth. She's the goddess energy within you.",
    advice: "Stop forcing. Create space for what wants to grow. Trust your instinct to nurture, yourself included."
  },
  "major-4": {
    upright: "The Emperor is structure, discipline, and the authority you earn through commitment. Where The Empress nurtures through softness, The Emperor protects through strength and clear boundaries. This card is about standing firm in your power, taking control of your direction, and building something that lasts. Leadership through clarity, not cruelty.",
    reversed: "Reversed, The Emperor becomes tyrannical, rigid, or abdicated. You're either dominating too forcefully or refusing to take responsibility for your life. This reversal asks: Are you crushing others with your control, or are you passively accepting what you could change?",
    love: "In love, The Emperor represents stability, commitment, and a partner who leads with integrity. Reversed, he can signal domination, emotional coldness, or lack of follow-through.",
    career: "At work, this is executive energy, clear systems, and the ability to lead. You know what needs to be done and you do it. Reversed suggests chaos, avoidance of responsibility, or poor management.",
    spiritual: "Spiritually, The Emperor is about claiming sovereignty over your own life, setting non-negotiable boundaries, and honoring your own authority. It's healthy self-authority.",
    advice: "Lead your own life with clarity. Set boundaries that protect what matters. Take the reins."
  },
  "major-5": {
    upright: "The Hierophant is tradition, spiritual guidance, and the wisdom of lineage. This card represents teaching, learning from established systems, and honoring ancestral knowledge. It's not about blind obedience but rather recognizing that some practices hold power because they've been tested by time. Listen to mentors. Seek ritual and structure. Sometimes the old ways have medicine.",
    reversed: "Reversed, The Hierophant becomes dogmatic, restrictive, or outdated. You're either clinging to traditions that no longer serve you or rebelling against guidance you actually need. This reversal asks: Are you blindly following rules? Or do you need permission to honor your own truth over convention?",
    love: "In love, The Hierophant represents commitment, marriage, and relationship built on shared values. Reversed, it can signal rigid expectations, infidelity, or dismissal of traditional commitment.",
    career: "At work, this is institutional power, credentials, mentorship, and traditional career paths. You might be drawn to teaching or formal positions of authority. Reversed suggests resistance to structure or feeling stifled by it.",
    spiritual: "Spiritually, The Hierophant invites you to explore your faith, honor spiritual mentorship, and find meaning through practice and ritual. He's the inner sage.",
    advice: "Seek wisdom from those who've walked the path before you. Respect tradition when it serves, but don't let it cage you."
  },
  "major-6": {
    upright: "The Lovers is about choice, integrity, and alignment with your values. This isn't just romance—it's about who you choose to be, what you commit to, and whether your actions match your stated values. It's a crossroads moment. Choose with your whole self, not just your impulses. Real love (for a person, a path, a vision) requires that you show up as your authentic self.",
    reversed: "Reversed, The Lovers becomes misalignment, poor communication, or choosing against your own interests. You might be in a relationship without integrity, making choices from fear rather than love, or dishonoring yourself to keep the peace. This reversal asks: Are you compromising your values? Are you afraid to be honest?",
    love: "In love, The Lovers radiates romance, deep compatibility, and the decision to commit fully. Reversed, it warns of conflicts, dishonesty, or relationships built on false foundations.",
    career: "At work, this is alignment—you're doing work that matches your values. Reversed suggests you're in the wrong role or have lost integrity in how you work.",
    spiritual: "Spiritually, The Lovers calls you to align your choices with your higher self and to show up authentically in all your relationships, including with yourself.",
    advice: "Choose from your whole heart, not from fear. Make sure your life matches your values, not the other way around."
  },
  "major-7": {
    upright: "The Chariot is determination, willpower, and forward momentum. You're steering your own vehicle with clear intention. This card is not mindless hustle—it's purposeful drive backed by clarity and commitment. You're in control. Obstacles might surround you, but you're moving past them because you know where you're going and why.",
    reversed: "Reversed, The Chariot becomes blocked momentum, loss of control, or reckless rushing. You're going in circles, steering without direction, or forcing movement that isn't meant to happen. This reversal asks: Have you lost sight of your destination? Are you running on momentum alone?",
    love: "In love, The Chariot represents pursuit, commitment, and moving forward together. It can also signal the need to claim your own power in a relationship. Reversed suggests power struggles or feeling stuck.",
    career: "At work, this is unstoppable forward motion—promotions, projects completed, goals hit. You're driving the vision. Reversed suggests stalled projects, lack of direction, or power struggles with authority.",
    spiritual: "Spiritually, The Chariot is about claiming your personal will and directing it consciously toward your growth. It's mastery of self.",
    advice: "Know where you're going and why. Then drive toward it with everything you've got. Trust your steering."
  },
  "major-8": {
    upright: "Strength is quiet power, inner resolve, and compassion that doesn't mean weakness. This card isn't about force—it's about the strength to remain gentle when you could be harsh, to stand firm when you could break, to face your fears with a calm heart. You have more inner fortitude than you know. This is the strength of a person who's integrated their shadow.",
    reversed: "Reversed, Strength becomes self-doubt, loss of will, or domination through force. You're either questioning your own resilience or using power cruelly. This reversal asks: Have you lost faith in your ability to endure? Are you being harsh when gentleness would be stronger?",
    love: "In love, Strength is unconditional presence, emotional maturity, and the courage to love without trying to control. Reversed suggests insecurity, attempts to control a partner, or emotional fragility.",
    career: "At work, this is inner confidence, the ability to lead without aggression, and resilience through challenge. Reversed suggests doubt, burnout, or using power inappropriately.",
    spiritual: "Spiritually, Strength is about taming your inner beast, integrating your shadow, and discovering that your true power lies in composure and self-mastery.",
    advice: "Your real strength isn't in controlling others—it's in mastering yourself. Stay calm and steady."
  },
  "major-9": {
    upright: "The Hermit is retreat, reflection, and the wisdom that comes from solitude. This isn't isolation—it's a sacred pause. You're being called inward to listen to the voice that only speaks in quiet, to find the answers that live in contemplation, and to reconnect with your own inner light. Solitude right now is medicine, not exile.",
    reversed: "Reversed, The Hermit becomes isolation, loneliness, or withdrawal when you should be connecting. You might be hiding, avoiding community, or stuck in rumination that doesn't lead anywhere. This reversal asks: Are you isolating when you need support? Has the quiet stopped helping and started weighing on you? If so, that's a sign to reach out, not to retreat further.",
    love: "In love, The Hermit can signal a need for space, time apart to reconnect with self, or a partner who needs solitude. Reversed suggests emotional unavailability or loneliness within relationship.",
    career: "At work, this is deep focus, research, or work best done independently. You're moving your work forward through concentration. Reversed suggests avoidance of teamwork or lack of progress due to overthinking.",
    spiritual: "Spiritually, The Hermit invites you into deeper meditation practice, self-inquiry, and communion with the sacred within you. He's the inner monk.",
    advice: "Retreat. Listen. The answers you're seeking are waiting for you in the quiet. Trust the solitude."
  },
  "major-10": {
    upright: "The Wheel of Fortune spins on, and you're reminded that change is constant and inevitable. Nothing lasts forever—neither your struggles nor your wins. This card asks you to stay humble in the highs and hopeful in the lows. You're not in control of the wheel, but you can control how you ride it. Surrender to the cycle and trust the turning.",
    reversed: "Reversed, The Wheel becomes bad luck, resistance to change, or feeling victimized by circumstance. You're fighting the inevitable or believing you're powerless. This reversal asks: Are you refusing to let something go? Are you blaming fate instead of taking action?",
    love: "In love, The Wheel signals cycles, timing, and the turning of seasons in relationship. Reversed suggests feeling unlucky in love or stuck in repetitive relationship patterns.",
    career: "At work, this is opportunity, timing, and the cyclical nature of careers. Something is turning in your favor or moving on. Reversed suggests bad timing, missed opportunities, or feeling stuck.",
    spiritual: "Spiritually, The Wheel teaches detachment from outcomes, faith in the larger cycle, and the understanding that every season—even the dark ones—is necessary.",
    advice: "What's turning toward you? What needs to turn away? Trust the wheel and ride it wisely."
  },
  "major-11": {
    upright: "Justice is balance, truth, and cosmic accountability. This card is a mirror. It asks: Are your actions aligned with your values? Are you being fair? Justice doesn't mean punishment—it means clarity, honest assessment, and the principle that actions have consequences. You're getting exactly what you've earned, and that's the lesson.",
    reversed: "Reversed, Justice becomes injustice, imbalance, or legal delays. You might be facing unfairness, avoiding accountability, or caught in situations that feel unjust. This reversal asks: Are you being dishonest? Are you avoiding responsibility? Is the system failing you?",
    love: "In love, Justice represents honesty, fairness, and balance between partners. It can signal a need to have an honest conversation. Reversed suggests dishonesty, imbalance, or unfair treatment.",
    career: "At work, this is accountability, clear consequences, and fair dealings. Contracts, legal matters, and honest evaluation matter here. Reversed suggests legal issues, unfair treatment, or avoidance of responsibility.",
    spiritual: "Spiritually, Justice is the principle of karma—that you receive what you've sown. It's also the call to align your choices with your conscience.",
    advice: "Be honest about your role in what's happening. Take responsibility. The truth will set things right."
  },
  "major-12": {
    upright: "The Hanged Man invites you to stop, suspend your usual perspective, and see from a radically different angle. Pause. What are you refusing to see by staying in your normal viewpoint? This card is about voluntary surrender—not defeat, but the courage to let go of control and trust that you'll be okay. Surrender before you're forced to.",
    reversed: "Reversed, The Hanged Man becomes resistance to change, victim mentality, or unwillingness to gain a new perspective. You're stuck in your old view, refusing to see differently, or blaming circumstances. This reversal asks: What are you refusing to understand? Are you playing the victim?",
    love: "In love, The Hanged Man can signal the need to see your relationship differently, to sacrifice something small for the greater good, or to pause before acting. Reversed suggests feeling trapped or victimized.",
    career: "At work, this is a pause in momentum, a different way of approaching a problem, or the need to let go of control. Reversed suggests stagnation or refusal to adapt.",
    spiritual: "Spiritually, The Hanged Man is about enlightenment through surrender, the willingness to look foolish to gain wisdom, and trust in the sacred pause.",
    advice: "Stop struggling. Let go of control. The shift in perspective you need will come once you surrender."
  },
  "major-13": {
    upright: "Death is transformation and rebirth, not destruction, and it is not a prediction of anyone's physical death. Something is ending—a relationship, a job, a version of yourself—and something new is being born. This is not punishment; it's necessary. You can't grow into your next chapter while clinging to this one. Release what's completed its cycle so something fresh can emerge.",
    reversed: "Reversed, Death becomes resistance to necessary change, stagnation, or the belief that things will never shift. You're holding on when you should let go, or avoiding transformation that would serve you. This reversal asks: What are you refusing to release? What needs to end?",
    love: "In love, Death signals the end of a chapter—an old pattern ending, a shift in the relationship dynamic, or moving forward. Reversed suggests being stuck in an old relationship pattern or refusing to let someone go.",
    career: "At work, this is a significant change—career pivot, ending a project, or moving roles. Something is concluding to make space for something new. Reversed suggests job stagnation or refusing necessary change.",
    spiritual: "Spiritually, Death is about releasing the old self to make space for your evolution. Every ending is a beginning.",
    advice: "Let what needs to end, end. Trust that the ending makes space for something better to begin."
  },
  "major-14": {
    upright: "Temperance is the art of balance—not between extremes, but between the different parts of yourself. This card teaches patience, moderation, and the wisdom that sustainable growth comes from steady integration, not dramatic swings. You're blending opposing forces into something that works. Find the middle path that serves you.",
    reversed: "Reversed, Temperance becomes imbalance, excess, or lack of integration. You're swinging wildly between extremes, lacking patience, or refusing to find harmony. This reversal asks: Are you being impulsive? Are you out of balance? Are you mixing things that shouldn't be mixed?",
    love: "In love, Temperance is harmony, balance between partners, and the ability to blend two people into one relationship. Reversed suggests conflict, inability to compromise, or emotional excess.",
    career: "At work, this is steady progress, good timing, and balance between ambition and sustainability. You're building something that lasts. Reversed suggests imbalance—working too hard, moving too fast, or inconsistency.",
    spiritual: "Spiritually, Temperance is about alchemy—turning the different parts of yourself into a cohesive whole. It's integration and inner harmony.",
    advice: "Find the middle ground. Move at a sustainable pace. Balance serves you better than extremes."
  },
  "major-15": {
    upright: "The Devil exposes illusion. This card shows you the chains you've mistaken for personality, the patterns you've accepted as inevitable, and the ways you trap yourself through fear, shame, or addiction. The Devil doesn't bind you—you do. But now that you see the chains, what are you going to do about them? Freedom is possible.",
    reversed: "Reversed, The Devil releases, liberation from bondage, or seeing through the illusion clearly. You're breaking free from what held you or finally understanding that the chains were always yours to unlock. This is recovery and reclamation.",
    love: "In love, The Devil can signal toxic patterns, codependency, or bondage to someone or something. Reversed suggests breaking free from unhealthy dynamics and reclaiming yourself.",
    career: "At work, this is recognizing that you've accepted limiting beliefs, that your job has become a cage, or that fear has bound you. Reversed is breaking free from a bad situation and stepping into your power.",
    spiritual: "Spiritually, The Devil is about shadow work—seeing what you've denied about yourself and choosing liberation over comfort.",
    advice: "See your chains clearly. You put them on; you can take them off. Choose freedom."
  },
  "major-16": {
    upright: "The Tower is sudden upheaval, the breaking of false structures, and the liberation that comes from what looked like catastrophe. Something you believed was solid cracks. This is painful in the moment, but this breakdown is a breakthrough. You needed this disruption to rebuild on firmer ground. Trust the destruction.",
    reversed: "Reversed, The Tower suggests delayed crisis, avoidance of necessary upheaval, or the aftermath of collapse. You might be in the quiet before the storm, rebuilding, or resisting change that's coming anyway. This reversal asks: What aren't you seeing? What small crisis are you avoiding?",
    love: "In love, The Tower is a shocking revelation or a sudden shift that shakes the relationship's foundations. Reversed suggests tension building or the slow aftermath of collapse.",
    career: "At work, this is an unexpected change, a sudden change in direction, or a plan that falls through. Something you relied on gives way. Reversed suggests you're either rebuilding or still feeling the aftershocks.",
    spiritual: "Spiritually, The Tower demolishes illusions and attachments, clearing space for a more authentic foundation. It's brutal mercy.",
    advice: "Let it break. You'll build something better on the rubble. Trust the clearing."
  },
  "major-17": {
    upright: "The Star is hope, healing, and the gentle light guiding you forward. You don't have to be healed yet—just believe in healing. This card comes right after The Tower in the deck, reminding you that after destruction comes renewal, after confusion comes clarity. Trust the gentle pull toward what you're becoming. You're on the right path.",
    reversed: "Reversed, The Star becomes hopelessness, despair, or losing sight of your direction. You've given up on yourself or can't see the light anymore. This reversal asks: Have you lost faith? Can you find even one small thing to hope for? Where's your guiding light?",
    love: "In love, The Star is romantic hope, healing after heartbreak, and faith in soulmate connection. Reversed suggests despair about love or losing hope in a relationship.",
    career: "At work, this is inspiration, finding meaning in your work, and moving toward a career goal that calls to you. Reversed suggests loss of motivation or feeling directionless.",
    spiritual: "Spiritually, The Star is about reconnecting with your soul's purpose and trusting that you're being guided toward your highest good.",
    advice: "Hold onto hope. You're being guided. Trust the light, even when it's faint."
  },
  "major-18": {
    upright: "The Moon stirs shadows—illusions, uncertainty, dreams, and the fears lurking beneath. This card asks you to feel your way forward, not think your way out. Things are not as they seem. You're in a fog, but the fog itself holds information if you're willing to sense into it rather than demand clarity. Trust your intuition now; logic will come later.",
    reversed: "Reversed, The Moon brings clarity after confusion, the fog lifting, or facing what you've been denying. You're seeing through illusion now, and that clarity might sting. This reversal asks: What truth are you finally ready to face?",
    love: "In love, The Moon signals intuition about a partner, hidden aspects in relationship, or need to trust gut feelings. Reversed suggests clarity about someone's true nature or seeing through romantic illusions.",
    career: "At work, this is unclear situations, intuitive decisions, and trusting your read when you don't have full information. Reversed suggests the fog lifting or finally understanding what was hidden.",
    spiritual: "Spiritually, The Moon is about trusting the unconscious, dreams as guidance, and moving into deeper intuitive knowing.",
    advice: "Trust what you feel. The fog will clear in its own time. Follow your intuition through the darkness."
  },
  "major-19": {
    upright: "The Sun is radiance, joy, and permission to be happy. This card is warm, vital, and totally unbothered by your self-doubt. Everything is working. You're winning. Success, vitality, and true happiness are available to you now. Stop waiting for the other shoe to drop—the sun is shining on you. Bask in it.",
    reversed: "Reversed, The Sun becomes blocked joy, external pressure to be happy, or burnout masquerading as success. You're forcing positivity when you're tired, or something that looked like success has tarnished. This reversal asks: Are you burning out? Is this success actually serving you?",
    love: "In love, The Sun is partnership bliss, shared joy, and the radiance of being truly happy with someone. Reversed suggests surface happiness that's hollow or joy that's hard to access.",
    career: "At work, this is success, recognition, and work that energizes you. Projects are succeeding. Reversed suggests burnout, hollow success, or work that's consuming rather than fulfilling.",
    spiritual: "Spiritually, The Sun is about recognizing your own light, claiming your power, and letting yourself shine fully.",
    advice: "You've earned this happiness. Stop questioning it. Let yourself shine."
  },
  "major-20": {
    upright: "Judgement is a wake-up call—cosmic, clear, and kind. You're not being shamed or pressured; you're receiving an invitation to step up to the next level of yourself. This is about clarity on what you want, taking responsibility for your life, and rising to meet your own potential. The verdict is in: you're ready.",
    reversed: "Reversed, Judgement becomes self-doubt, avoiding your calling, or refusing to take the leap. You're not ready to be judged or you're judging yourself too harshly. This reversal asks: Are you afraid of your own power? Are you criticizing yourself into paralysis?",
    love: "In love, Judgement signals the decision to commit, clarity on what you want in partnership, or a relationship reaching a turning point. Reversed suggests avoidance of commitment or fear of being seen fully.",
    career: "At work, this is clarity on your path, readiness for the next level, or a major decision point. You know what needs to happen. Reversed suggests doubt, procrastination, or fear of promotion.",
    spiritual: "Spiritually, Judgement is about answering your own soul's call and rising to meet your spiritual potential.",
    advice: "You know what's being asked of you. Rise to it. The time for hesitation is over."
  },
  "major-21": {
    upright: "The World is completion, fulfillment, and wholeness. You've come full circle. A major cycle is ending with integrity, abundance, and the sense that you've arrived. This isn't the end; it's the natural conclusion of one chapter that makes space for the next. You're exactly where you need to be. Celebrate the completion.",
    reversed: "Reversed, The World becomes incompleteness, seeking closure that hasn't come, or refusing to move forward to the next chapter. Something remains unfinished, or you're not ready to let go and begin again. This reversal asks: What remains incomplete? What are you refusing to release?",
    love: "In love, The World is partnership completion, marriage, or the arrival at the relationship you've been seeking. Reversed suggests unfinished business or being stuck before the next phase.",
    career: "At work, this is project completion, career fulfillment, or arriving at a goal. You did it. Reversed suggests incomplete projects or a career plateau.",
    spiritual: "Spiritually, The World is oneness with your purpose, the integration of all you've learned, and wholeness of self.",
    advice: "Honor what you've completed. Rest in this wholeness. Then open yourself to what comes next."
  },

  // MINOR ARCANA - WANDS (Fire element - Passion, Creativity, Action)
  "wands-1": {
    upright: "The Ace of Wands ignites fresh creative energy and new possibilities. A spark of inspiration, an idea that won't quit, or the beginning of a project that excites you. This is pure potential energy—passion that wants to pour through you. Say yes to what calls you.",
    reversed: "Reversed, the Ace becomes blocked creativity, delayed projects, or inspiration that won't ignite. You're stuck creatively or your enthusiasm has stalled. This reversal asks: What's stopping the flow? What idea needs time to develop?",
    love: "In love, the Ace signals new passion, exciting attraction, or rekindled desire. Reversed suggests lack of spark or creative connection.",
    career: "At work, this is a new opportunity, a project you're excited about, or breakthrough thinking. Reversed suggests creative blocks or opportunity delays.",
    spiritual: "Spiritually, this is creative expression as spiritual practice, igniting your inner fire, and passion as a form of prayer.",
    advice: "Capture the spark. Let your passion flow. This excitement is telling you something important."
  },
  "wands-2": {
    upright: "Two of Wands is consideration, planning, and deciding which direction to take your momentum. You have options and the power to choose. This is the moment of strategic thinking—you've got the fire, now you're deciding where to aim it. Make your choice and commit.",
    reversed: "Reversed, Two of Wands becomes indecision, scattered energy, or fear of choosing. You're frozen between options or lacking clarity on next steps. This reversal asks: What's holding you back from deciding? Are you afraid of committing to one direction?",
    love: "In love, this card signals planning together, making decisions as a couple, or choosing to deepen commitment. Reversed suggests indecision about the relationship or unclear direction.",
    career: "At work, this is strategic thinking, planning your next move, or deciding between opportunities. Reversed suggests lack of clarity or hesitation on your career path.",
    spiritual: "Spiritually, this is spiritual planning—envisioning your path and consciously directing your energy toward it.",
    advice: "You know what you want. Choose it. Your next chapter depends on the decision you make now."
  },
  "wands-3": {
    upright: "Three of Wands is momentum, expansion, and things moving forward. You've launched something and it's growing. This is creative collaboration, moving beyond solo effort, and seeing your vision expand. Your reach is getting broader. You're onto something.",
    reversed: "Reversed, Three of Wands becomes blocked expansion, delayed growth, or creative frustration. What was moving stalls. This reversal asks: What's stopping the momentum? Are you trying to go it alone when you need help?",
    love: "In love, this card signals relationship growth, expanding together, or meeting new people. Reversed suggests relationship feeling stuck or expansion that's unwanted.",
    career: "At work, this is business growth, successful projects, and expansion. Reversed suggests stalled growth or projects that aren't moving as expected.",
    spiritual: "Spiritually, this is spiritual expansion, deepening practice, and your consciousness extending further.",
    advice: "The momentum is real. Keep feeding it. You're on the verge of bigger things."
  },
  "wands-4": {
    upright: "Four of Wands is celebration, completion, and the joy of what you've built coming to fruition. Pause here to acknowledge the good. Gather with people who matter. This is harmony, community, and the reward after effort. You've earned this moment of peace and celebration.",
    reversed: "Reversed, Four of Wands becomes lack of closure, delayed celebration, or inability to rest. You can't pause to enjoy what you've created, or the celebration feels hollow. This reversal asks: Are you still pushing when you should rest? Is something incomplete that you're pretending is finished?",
    love: "In love, this card signals wedding, commitment celebration, or deep happiness in partnership. Reversed suggests celebrating prematurely or joy that doesn't feel genuine.",
    career: "At work, this is project completion, team celebration, or achievement reached. Reversed suggests incomplete work or hollow success.",
    spiritual: "Spiritually, this is honoring your spiritual growth, gathering in community, and celebrating your evolution.",
    advice: "Stop and celebrate. You deserve to acknowledge what you've accomplished. Rest here for a moment."
  },
  "wands-5": {
    upright: "Five of Wands is conflict, competition, and competing energies or goals. Different people want different things; tension is high. This isn't necessarily bad—sometimes friction drives innovation. But it's asking: what are you fighting for? And is the fight worth it?",
    reversed: "Reversed, Five of Wands becomes resolution, peace after conflict, or clarity emerging from chaos. The fight is settling. Things are becoming clearer. You're finding common ground.",
    love: "In love, this card signals conflict, miscommunication, or passion without harmony. Reversed suggests resolving conflict and moving toward understanding.",
    career: "At work, this is workplace conflict, competing priorities, or office politics. Reversed suggests conflict resolution or finding alignment.",
    spiritual: "Spiritually, this is inner conflict between parts of yourself, desire battling discipline, or different spiritual paths competing for your attention.",
    advice: "Face the conflict directly. Fighting doesn't have to be destructive if you're clear about what matters."
  },
  "wands-6": {
    upright: "Six of Wands is recognition, success, and acknowledgment. Your efforts are being seen and rewarded. You're winning at something. This is confidence, visibility, and the affirmation that you're on the right track. Let yourself be seen.",
    reversed: "Reversed, Six of Wands becomes lack of recognition, false success, or success that comes at a cost. You're winning but it feels hollow, or you're being overlooked. This reversal asks: Are you seeking recognition from the wrong place? Is your success built on false foundations?",
    love: "In love, this card signals being adored, attracting attention, or mutual admiration. Reversed suggests feeling invisible or success in love that doesn't feel authentic.",
    career: "At work, this is recognition, promotion, and being valued. Your work is being noticed. Reversed suggests being overlooked or success that feels undeserved.",
    spiritual: "Spiritually, this is shining your light, being seen for your gifts, and claiming your power publicly.",
    advice: "Your wins are real. Own them. You deserve the recognition you're getting."
  },
  "wands-7": {
    upright: "Seven of Wands is standing your ground against opposition. You're facing resistance and you're holding firm. This takes courage and conviction. You believe in what you're doing, and you're willing to defend it. This is strength in the face of challenge.",
    reversed: "Reversed, Seven of Wands becomes capitulation, giving in to pressure, or defending from a place of insecurity. You're backing down when you shouldn't, or your defense is weak because you don't fully believe. This reversal asks: Are you standing for something you actually value?",
    love: "In love, this card signals defending your relationship, navigating opposition from others, or standing up for what you need. Reversed suggests giving in or losing your voice.",
    career: "At work, this is defending your ideas, standing firm despite pressure, or facing workplace conflict with conviction. Reversed suggests compromising when you shouldn't or backing down.",
    spiritual: "Spiritually, this is defending your beliefs, standing in your truth, and having the courage to be unpopular if necessary.",
    advice: "Stand firm. You're right to hold this ground. Don't let external pressure move you."
  },
  "wands-8": {
    upright: "Eight of Wands is momentum, swift progress, and things moving quickly. Delays are lifting. Communication flows. Manifestation accelerates. Energy that was stuck is now in motion. Keep moving; you're in the current now. Ride this wave.",
    reversed: "Reversed, Eight of Wands becomes delays, stalled energy, or things moving more slowly than you'd like. What should be swift is stuttering. This reversal asks: What's creating the blockage? Is the timing just not right?",
    love: "In love, this card signals fast progress, quick decisions, or rapid relationship development. Reversed suggests relationship moving slowly or communication delays.",
    career: "At work, this is fast progress, quick wins, or rapid advancement. Reversed suggests project delays or slow-moving initiatives.",
    spiritual: "Spiritually, this is rapid spiritual growth, fast insight, and enlightenment arriving quickly.",
    advice: "You're in the flow now. Move with it. Things are happening faster than you expected."
  },
  "wands-9": {
    upright: "Nine of Wands is resilience, holding your ground, and the strength to persist even when you're tired. You've been through challenges and you're still standing. This is about not giving up right before the breakthrough. You're almost there. Don't quit now.",
    reversed: "Reversed, Nine of Wands becomes burnout, exhaustion, or finally releasing what you've been carrying. You've held on long enough. It's time to rest or let something go. This reversal asks: How much longer can you sustain this effort? Is it time to surrender?",
    love: "In love, this card signals perseverance through relationship challenges or holding strong in your commitments. Reversed suggests exhaustion in relationship or need to release.",
    career: "At work, this is persevering through difficulty, not giving up on a goal, or holding your position. Reversed suggests burnout or needing to step back.",
    spiritual: "Spiritually, this is spiritual discipline, perseverance in your practice, and faith that the effort matters.",
    advice: "You've come this far. Don't quit now. You're closer to the breakthrough than you think."
  },
  "wands-10": {
    upright: "Ten of Wands is the weight of carrying too much. You've taken on more than you can comfortably hold, and it's exhausting. This burden was worth it to get you here, but now it's time to put some of it down. You don't have to carry everything alone.",
    reversed: "Reversed, Ten of Wands becomes releasing the burden, delegation, or finally asking for help. You're putting things down or distributing the weight. Relief is coming.",
    love: "In love, this card signals relationship that's become burdensome or codependency where you're carrying too much. Reversed suggests healthier balance or releasing unhealthy patterns.",
    career: "At work, this is workload that's unsustainable, burnout, or overcommitment. You're carrying too much. Reversed suggests finally setting boundaries or delegating.",
    spiritual: "Spiritually, this is releasing spiritual practices that no longer serve you or letting go of self-imposed expectations.",
    advice: "Put some things down. You don't have to do it all. Ask for help—it's a sign of strength."
  },
  "wands-11": {
    upright: "Page of Wands is youthful enthusiasm, curiosity, and the energy of a beginner. This person (or this part of you) is excited to learn, eager to explore, and full of creative ideas. They're not experienced, but they're fearless and that fearlessness is contagious. This is fresh energy entering your life.",
    reversed: "Reversed, Page of Wands becomes impulsive, immature, or all talk with no action. The enthusiasm is there but follow-through isn't. This reversal asks: Is someone acting recklessly? Are you all excitement and no substance?",
    love: "In love, this card can signal a younger person entering your life or an immature approach to relationship. Reversed suggests immaturity or lack of sincerity.",
    career: "At work, this is a young employee, new ideas, or youthful energy in the workplace. Reversed suggests inexperience without growth or impulsiveness in decision-making.",
    spiritual: "Spiritually, this is spiritual curiosity, the beginning of a practice, and the child-like wonder of exploration.",
    advice: "Tap into this fresh energy. What idea excites you despite the risk? Follow that."
  },
  "wands-12": {
    upright: "Knight of Wands is bold action, swagger, and the courage to charge forward. This is passionate, sometimes reckless, and always in motion. The Knight acts first and figures it out later. Directed properly, this is visionary. Misdirected, it's chaos. Are your actions aligned with your vision?",
    reversed: "Reversed, Knight of Wands becomes reckless action, movement without purpose, or passion without direction. You're (or someone is) acting impulsively without strategy. This reversal asks: What are you charging toward without thinking? Is the momentum serving you?",
    love: "In love, this card signals a passionate, active partner or sudden romantic pursuit. Reversed suggests reckless passion or someone acting without consideration.",
    career: "At work, this is bold career moves, entrepreneurial energy, or taking risks. Reversed suggests poor decision-making or moving without strategy.",
    spiritual: "Spiritually, this is spiritual enthusiasm, fast growth, and passionate pursuit of enlightenment.",
    advice: "Your passion is your power. Channel it strategically. Let your vision guide your boldness."
  },
  "wands-13": {
    upright: "Queen of Wands is charisma, confidence, and magnetic presence. This woman commands a room—not through force, but through sheer aliveness. She's creative, passionate, and knows her worth. She draws people to her. This is creative power expressed with confidence.",
    reversed: "Reversed, Queen of Wands becomes overbearing, jealous, or using charm to manipulate. The confidence has turned into ego. This reversal asks: Are you trying too hard to impress? Is someone using their charm against you?",
    love: "In love, this card signals a confident, passionate partner or becoming more confident in your sensuality. Reversed suggests jealousy or manipulation in relationship.",
    career: "At work, this is creative leadership, confidence in your abilities, and magnetic presence. People follow your vision. Reversed suggests ego or difficult personality.",
    spiritual: "Spiritually, this is embodying your creative power, expressing yourself fully, and claiming your light.",
    advice: "Own your power. You have something the world needs. Share it confidently."
  },
  "wands-14": {
    upright: "King of Wands is visionary leadership, entrepreneurial spirit, and the power to manifest your vision at scale. This is the CEO energy—big ideas, big ambition, and the drive to make them real. He inspires others to believe in his vision. This is leadership through passion and belief.",
    reversed: "Reversed, King of Wands becomes tyranny, arrogance, or vision without integrity. The vision becomes ego. This reversal asks: Are you leading from arrogance? Is someone trying to force their vision on you?",
    love: "In love, this card signals a passionate, ambitious partner or being inspired by someone's vision. Reversed suggests domination or vision that serves only ego.",
    career: "At work, this is entrepreneurial success, visionary leadership, or building something at scale. Reversed suggests arrogance or vision built on false foundations.",
    spiritual: "Spiritually, this is claiming your spiritual authority, inspiring others spiritually, and embodying your highest vision.",
    advice: "Dream big. Your vision is powerful. Now lead from integrity, not ego."
  },

  // MINOR ARCANA - CUPS (Water element - Emotions, Love, Relationships)
  "cups-1": {
    upright: "Ace of Cups is an outpouring of emotion, new love, or emotional awakening. Your heart is opening. Something has touched you deeply, and your capacity to feel is being renewed. This is authentic connection, creative inspiration from feeling, and the gift of opening to joy.",
    reversed: "Reversed, Ace of Cups becomes emotional shutdown, blocked love, or heartbreak so deep you've closed. You're protecting yourself from feeling. This reversal asks: What hurt so much you had to shut down? Can you open again?",
    love: "In love, the Ace signals new love, deep attraction, or renewed passion. Reversed suggests emotional unavailability or heartbreak.",
    career: "At work, this is creative inspiration, workplace harmony, or being moved by your work. Reversed suggests emotional disconnection from your job.",
    spiritual: "Spiritually, this is opening to grace, emotional healing, and the spiritual gifts that come through feeling.",
    advice: "Open your heart. What wants to flow through you? Trust your feelings."
  },
  "cups-2": {
    upright: "Two of Cups is deep connection, mutual respect, and the beginning of soulmate energy. Two people meet and recognize each other. This is balance, genuine understanding, and the kind of partnership where both people feel seen. This is real.",
    reversed: "Reversed, Two of Cups becomes disconnection, miscommunication, or imbalance in a relationship. Something is off between you. This reversal asks: Are you truly seen in this relationship? Is the connection real or just what you want to believe?",
    love: "In love, this card signals deep connection, mutual attraction, or the beginning of real partnership. Reversed suggests disconnection or misalignment.",
    career: "At work, this is collaboration, partnership, and working well with someone. Reversed suggests friction with a partner or inability to work together.",
    spiritual: "Spiritually, this is spiritual partnership, shared practice, and meeting another soul at their deepest.",
    advice: "This connection is real. Let yourself be known. True partnership requires vulnerability."
  },
  "cups-3": {
    upright: "Three of Cups is celebration, friendship, and gathering with joy. People are coming together. This is harmony, community, and the sweetness of belonging. Whether it's a party or intimate time with friends, this is about connection and celebration.",
    reversed: "Reversed, Three of Cups becomes isolation, disconnection from community, or celebration that feels forced. You're on the outside or pretending to have fun. This reversal asks: Do you feel truly welcome? Are you isolating when you need connection?",
    love: "In love, this card signals social joy in relationship, being part of a couple's community, or friend groups coming together. Reversed suggests feeling isolated in relationship.",
    career: "At work, this is teamwork, office camaraderie, and enjoying your colleagues. Reversed suggests feeling disconnected from team or workplace isolation.",
    spiritual: "Spiritually, this is spiritual community, sangha, and gathering to support each other's growth.",
    advice: "You belong. Gather with people who see and celebrate you. This is where you heal."
  },
  "cups-4": {
    upright: "Four of Cups is apathy, introspection, and being so caught up in your own mind that you're missing what's right in front of you. You're sitting with your thoughts, withdrawn from joy, possibly feeling low or overthinking. There's an offer being made, but you're too in your head to see it.",
    reversed: "Reversed, Four of Cups becomes awakening, seeing the offer, or shaking off the funk. You're coming out of your head and back to engagement. Something is shifting.",
    love: "In love, this card signals disconnection from a partner, being in your head instead of with them, or missing romantic signals. Reversed suggests reconnection or seeing someone anew.",
    career: "At work, this is disengagement, lack of motivation, or being too caught up in problems to see opportunities. Reversed suggests renewed engagement.",
    spiritual: "Spiritually, this is spiritual apathy, doubt, or being lost in your own questioning rather than in practice.",
    advice: "Look up from your thoughts. What are you missing while you're in your own head? Reconnect."
  },
  "cups-5": {
    upright: "Five of Cups is grief, disappointment, and loss. Something you hoped for hasn't happened. Someone has let you down. You're grieving what was or what could have been. This is painful and legitimate. Allow yourself to feel it.",
    reversed: "Reversed, Five of Cups becomes acceptance, moving through grief, or finding hope despite loss. You're integrating what happened and finding your way forward. This is the light starting to break through.",
    love: "In love, this card signals heartbreak, betrayal, or relationship loss. Reversed suggests moving through heartbreak and healing.",
    career: "At work, this is a project that didn't land, a setback, or disappointment in your career path. Reversed suggests recovering and moving forward.",
    spiritual: "Spiritually, this is spiritual crisis or loss of faith that's moving toward renewal.",
    advice: "Let yourself grieve. This loss is real. But it won't last forever. You'll find your way through."
  },
  "cups-6": {
    upright: "Six of Cups is nostalgia, innocence, and reunion. You're remembering something sweet or reconnecting with someone from your past. This card is about the past bringing comfort and joy. It's also about childlike wonder and reconnecting to your own innocence.",
    reversed: "Reversed, Six of Cups becomes living in the past, inability to move forward, or unhealthy attachment to what was. You're stuck in nostalgia or unable to grow. This reversal asks: What are you refusing to leave behind?",
    love: "In love, this card signals reconnection with an old flame or bringing innocence back to a relationship. Reversed suggests unhealthy attachment to past relationship.",
    career: "At work, this is returning to a previous role or industry, or finding joy in how things used to be. Reversed suggests being unable to adapt to change.",
    spiritual: "Spiritually, this is returning to practices that nourished you, reconnecting with your younger self's faith.",
    advice: "Remember what brought you joy. Let that memory guide you. But don't let it keep you from growing."
  },
  "cups-7": {
    upright: "Seven of Cups is illusion, fantasy, and too many choices without clarity. You're facing tempting options, but something doesn't match reality. This is about distinguishing what's real from what you're projecting onto a situation. Which option is actually aligned with your truth?",
    reversed: "Reversed, Seven of Cups becomes clarity, seeing through illusion, or choosing the real thing. You're getting clarity on what's genuine and what's not.",
    love: "In love, this card signals illusions about someone, projecting onto a partner, or tempting but unrealistic options. Reversed suggests clarity about someone's true nature.",
    career: "At work, this is unrealistic job options, fantasy about work, or being deceived about a role. Reversed suggests clarity on the best choice.",
    spiritual: "Spiritually, this is spiritual delusion or finally seeing your path clearly.",
    advice: "What's the actual truth here, beneath the fantasy? Choose what's real, not what sparkles."
  },
  "cups-8": {
    upright: "Eight of Cups is walking away from what no longer serves you. You're leaving behind emotional connections, situations, or relationships that have run their course. This takes courage. You're choosing your own path even if it means loss.",
    reversed: "Reversed, Eight of Cups becomes staying too long, inability to let go, or returning to what you left. You're stuck or trying to go backward. This reversal asks: What are you refusing to leave behind? Are you second-guessing the right choice?",
    love: "In love, this card signals ending a relationship or walking away from someone who isn't right for you. Reversed suggests returning to an ex or staying in something unhealthy.",
    career: "At work, this is quitting a job that's wrong for you, leaving a career path, or moving away from mediocre success. Reversed suggests staying too long in a bad situation.",
    spiritual: "Spiritually, this is abandoning spiritual practices that no longer serve you and seeking deeper truth.",
    advice: "If something's not working, you have permission to leave. Trust that walking away creates space for what's right."
  },
  "cups-9": {
    upright: "Nine of Cups is wish fulfillment, emotional satisfaction, and getting what you hoped for. This is abundance, contentment, and the sense that things are working out. You're happy. This is the wish card—your desires are manifesting.",
    reversed: "Reversed, Nine of Cups becomes emptiness despite getting what you wanted, hollow victory, or realizing the wish wasn't what you thought. You got what you asked for but it doesn't fulfill you. This reversal asks: Are you happy with what you have? Does success feel empty?",
    love: "In love, this card signals happiness in relationship, getting the partner you wanted, or deep satisfaction. Reversed suggests hollow relationship or happiness that doesn't feel genuine.",
    career: "At work, this is career success, achievement of professional goals, and satisfaction in your work. Reversed suggests success that feels empty or unfulfilling.",
    spiritual: "Spiritually, this is spiritual contentment, enlightenment experiences, and soul satisfaction.",
    advice: "You've got what you wanted. Pause and appreciate it. This is what fulfillment feels like."
  },
  "cups-10": {
    upright: "Ten of Cups is harmony, lasting love, and the completion of an emotional cycle at its highest expression. Family, close relationships, and deep satisfaction. This is the culmination—love, belonging, and home. You've found where you belong.",
    reversed: "Reversed, Ten of Cups becomes relationship breakdown, family dysfunction, or loss of harmony. Something that seemed solid has cracked. This reversal asks: Is this relationship sustainable? Is the harmony real?",
    love: "In love, this card signals marriage, lasting partnership, or deep family happiness. Reversed suggests relationship breakdown or family issues.",
    career: "At work, this is harmonious team, workplace family, or deep satisfaction in your work community. Reversed suggests team dysfunction.",
    spiritual: "Spiritually, this is spiritual home, enlightenment as complete integration, and the sense of belonging to something larger.",
    advice: "You belong here. Let yourself receive the love and harmony that's available. This is what you've been seeking."
  },
  "cups-11": {
    upright: "Page of Cups is new emotional awareness, messages of love, and open-hearted curiosity. This is the energy of someone (or this part of you) discovering feelings, receiving good news about relationships, or being receptive to emotional growth. The heart is open and ready to learn.",
    reversed: "Reversed, Page of Cups becomes emotional immaturity, emotional avoidance, or receiving news that's hard to hear. This reversal asks: Are you emotionally ready for this situation? Is someone being immature in their feelings?",
    love: "In love, this card signals a younger person in your life or the beginning of emotional awareness in yourself. Reversed suggests emotional immaturity in relationship.",
    career: "At work, this is new emotional intelligence in yourself or a colleague, or receiving good news about a role. Reversed suggests emotional avoidance at work.",
    spiritual: "Spiritually, this is awakening to your heart's wisdom, beginning heart-centered spiritual practice.",
    advice: "Open your heart to the message coming toward you. Your emotions are wisdom, not weakness."
  },
  "cups-12": {
    upright: "Knight of Cups is romantic gesture, emotional pursuit, and the energy of someone following their heart. This knight moves toward love and beauty. They're charming, passionate, and might sweep you off your feet. This is romance, creative inspiration, and emotional idealism.",
    reversed: "Reversed, Knight of Cups becomes emotional manipulation, false romance, or hollow charm. Someone is acting the romantic part without genuine feeling. This reversal asks: Is this romance genuine? Are you being seduced without real connection?",
    love: "In love, this card signals a romantic person in your life or a love letter energy. Reversed suggests manipulation or false charm.",
    career: "At work, this is creative inspiration, pursuing a passion project, or following your emotional truth at work. Reversed suggests wasted time on meaningless pursuits.",
    spiritual: "Spiritually, this is following your heart spiritually, pursuing what moves your soul.",
    advice: "Follow what makes your heart sing. But verify that the feeling is genuine, not just beautiful."
  },
  "cups-13": {
    upright: "Queen of Cups is emotional wisdom, intuition, and the power to hold space for others' feelings. She knows her own heart deeply and she's available to yours. She's nurturing, compassionate, and attuned. She has integrated her emotions into strength.",
    reversed: "Reversed, Queen of Cups becomes codependency, emotional overwhelm, or using emotions to manipulate. She (or you) is drowning in feelings or using nurturing as a form of control. This reversal asks: Are you taking on others' emotions as your own?",
    love: "In love, this card signals an emotionally available, intuitive partner or becoming more emotionally aware yourself. Reversed suggests codependency or emotional overwhelm.",
    career: "At work, this is emotional intelligence, being the person people turn to, or bringing compassion to work. Reversed suggests being overwhelmed by others' emotions.",
    spiritual: "Spiritually, this is embodying compassion, developing emotional wisdom, and spiritual healing presence.",
    advice: "Trust your heart's knowing. You understand what others need because you understand yourself."
  },
  "cups-14": {
    upright: "King of Cups is emotional mastery, wisdom, and the ability to navigate deep feelings with grace. This is a calm presence in emotional storms. He's wise about the heart and can guide others through their feelings. This is leadership through emotional intelligence and integrity.",
    reversed: "Reversed, King of Cups becomes emotional suppression, coldness, or using emotional knowledge manipulatively. He's disconnected from feeling or weaponizes his understanding of others. This reversal asks: Are you hiding your real feelings? Are you using emotional knowledge harmfully?",
    love: "In love, this card signals a partner with deep emotional wisdom or becoming more emotionally mature yourself. Reversed suggests emotional unavailability or coldness.",
    career: "At work, this is leadership through emotional intelligence, being the steady presence, or emotional expertise in your field. Reversed suggests emotional coldness in leadership.",
    spiritual: "Spiritually, this is spiritual mastery through emotional integration, deep inner peace.",
    advice: "Master your emotional landscape. Your depth is your strength, but only if you can stay present with it."
  },

  // MINOR ARCANA - SWORDS (Air element - Intellect, Truth, Conflict)
  "swords-1": {
    upright: "Ace of Swords is clarity, truth, and mental breakthrough. A clear thought cuts through confusion. You're seeing something with perfect clarity now. This is intellectual power—the ability to discern truth from illusion through pure mind. A new perspective has arrived.",
    reversed: "Reversed, Ace of Swords becomes confusion, miscommunication, or truth that's hard to swallow. Clarity is being clouded or you're avoiding a truth you're starting to see. This reversal asks: What don't you want to know? What truth are you resisting?",
    love: "In love, this card signals clarity about a relationship or honest conversation. Reversed suggests confusion or avoiding a necessary conversation.",
    career: "At work, this is mental clarity, breakthrough thinking, or understanding something crucial. Reversed suggests confusion or missed information.",
    spiritual: "Spiritually, this is enlightenment through insight, truth about your spiritual path, and mental clarity about your purpose.",
    advice: "You're seeing clearly now. Trust this clarity. Act on what you now understand."
  },
  "swords-2": {
    upright: "Two of Swords is a difficult choice between two equally valid options. You're stuck in indecision. The blindfold represents that you can't see the situation clearly enough to choose. This is mental stalemate. Sometimes the choice requires you to open your eyes and accept the consequences.",
    reversed: "Reversed, Two of Swords becomes clarity, making the choice, or resolving stalemate. You're ready to remove the blindfold and decide. Relief is coming.",
    love: "In love, this card signals being torn between two people or choices in a relationship. Reversed suggests making the choice or gaining clarity.",
    career: "At work, this is being stuck between options or a difficult career decision. Reversed suggests clarity on the right choice.",
    spiritual: "Spiritually, this is inner conflict or being at a crossroads spiritually.",
    advice: "You know what you need to choose. You're just afraid of the consequences. Choose anyway."
  },
  "swords-3": {
    upright: "Three of Swords is heartbreak, painful truth, and difficult communication. Someone has said something hurtful. A truth you didn't want to know has surfaced. This is loss through words or understanding. It hurts because it's true.",
    reversed: "Reversed, Three of Swords becomes healing from hurt, difficult conversations moving toward understanding, or separating from conflict. You're moving through the pain.",
    love: "In love, this card signals painful communication, betrayal, or heartbreaking truth. Reversed suggests healing from pain or moving past conflict.",
    career: "At work, this is difficult feedback, conflict, or painful truth about your role. Reversed suggests healing or moving past workplace conflict.",
    spiritual: "Spiritually, this is spiritual crisis or painful spiritual truth that's shifting your worldview.",
    advice: "The pain is real, but it won't last. What you're learning through this hurt will strengthen you."
  },
  "swords-4": {
    upright: "Four of Swords is rest, recovery, and the need to pause. You've been in mental conflict or intellectual struggle. Now you need silence to restore yourself. This is strategic retreat, meditation, and giving your mind the space to heal. Sleep on it.",
    reversed: "Reversed, Four of Swords becomes restlessness, inability to pause, or conflict returning. You can't settle or someone won't let you rest. This reversal asks: Are you truly rested? Is the conflict actually resolved?",
    love: "In love, this card signals a pause in conflict, the eye of the storm, or need for space. Reversed suggests conflict returning or inability to rest.",
    career: "At work, this is taking time off, stepping back from conflict, or mental reset. Reversed suggests inability to take a break.",
    spiritual: "Spiritually, this is meditation, rest in your spiritual practice, and letting your mind settle.",
    advice: "Stop fighting. Rest. Your mind needs restoration. The conflict will still be there when you're ready."
  },
  "swords-5": {
    upright: "Five of Swords is defeat, conflict that has damaged everyone involved, and hollow victory. Someone has won but at great cost. This is aftermath of conflict—the bitter victory where everyone loses. What was the point?",
    reversed: "Reversed, Five of Swords becomes reconciliation, moving past conflict, or refusing to fight anymore. You're choosing peace over victory.",
    love: "In love, this card signals relationship conflict that leaves lingering hurt. Reversed suggests reconciliation or choosing peace.",
    career: "At work, this is office conflict with damage on all sides or winning something that wasn't worth winning. Reversed suggests reconciliation or moving on.",
    spiritual: "Spiritually, this is spiritual conflict or recognizing that winning the argument isn't winning the war.",
    advice: "Sometimes the only way to win is to stop fighting. Choose peace over being right."
  },
  "swords-6": {
    upright: "Six of Swords is moving forward from difficulty, transition, and gentle passage away from conflict. You're leaving behind the swords (the conflict). This is a journey toward calmer waters. The destination might be uncertain, but the direction is clear.",
    reversed: "Reversed, Six of Swords becomes inability to move forward, staying stuck in conflict, or returning to what you're leaving. You're trapped or choosing to go back. This reversal asks: What's keeping you stuck? Are you returning to conflict?",
    love: "In love, this card signals moving past relationship conflict or leaving a relationship. Reversed suggests staying in conflict or returning to someone you left.",
    career: "At work, this is moving to a new role or leaving a conflict situation. Reversed suggests being stuck or returning to a bad job.",
    spiritual: "Spiritually, this is moving past spiritual conflict or leaving a practice that no longer serves you.",
    advice: "You're moving toward calmer waters. Trust the journey, even if you can't see the destination."
  },
  "swords-7": {
    upright: "Seven of Swords is deception, stolen victory, and the knowledge that not everything is as it seems. Someone is being dishonest or you're considering dishonesty to win. This is strategy that crosses ethical lines. The cost of this victory is your integrity.",
    reversed: "Reversed, Seven of Swords becomes honesty, facing truth, or being caught in deception. Secrets are surfacing. You're choosing integrity.",
    love: "In love, this card signals deception, betrayal, or secrets in the relationship. Reversed suggests truth coming to light or choosing honesty.",
    career: "At work, this is dishonest tactics, corporate deception, or cutting corners unethically. Reversed suggests honesty or being caught.",
    spiritual: "Spiritually, this is spiritual deception or recognizing where you've been dishonest with yourself.",
    advice: "You might win through deception, but the cost is too high. Choose the honest path, even if it's slower."
  },
  "swords-8": {
    upright: "Eight of Swords is feeling trapped, imprisoned by thoughts, and believing your options are limited. But the cage is partly illusion. You have more freedom than you think; the limiting beliefs are in your mind. You can leave if you're willing to move.",
    reversed: "Reversed, Eight of Swords becomes liberation, seeing that you have options, or choosing to break free. You're recognizing your power to change the situation.",
    love: "In love, this card signals feeling trapped in relationship or by another person's expectations. Reversed suggests liberation or recognizing you have choices.",
    career: "At work, this is feeling stuck in a job or role that's limiting. Reversed suggests finding freedom or recognizing your options.",
    spiritual: "Spiritually, this is feeling trapped by beliefs or practices that no longer serve you.",
    advice: "You have more freedom than you think. What would change if you moved? Try it."
  },
  "swords-9": {
    upright: "Nine of Swords is anxiety, insomnia, and the mind spinning in worry. You're caught in mental loops. The suffering is real, but much of it is in your mind. This is the middle of the night when everything feels worse. The dawn will come.",
    reversed: "Reversed, Nine of Swords becomes relief from anxiety, dawn breaking, or mental clarity. The worry is lifting. You're finding your way out of the spiral.",
    love: "In love, this card signals anxiety about relationship or sleepless nights over someone. Reversed suggests relief and peace.",
    career: "At work, this is work anxiety or stress that's keeping you up. Reversed suggests finding peace or perspective.",
    spiritual: "Spiritually, this is spiritual crisis or dark night of the soul.",
    advice: "This spiral isn't the truth; it's your anxious mind at 3am. The dawn will come. Hold on."
  },
  "swords-10": {
    upright: "Ten of Swords is devastation, hitting bottom, and the end of suffering through complete collapse. It can feel like as bad as it gets. But at the bottom is stillness and the beginning of healing. You can't go lower, so the only direction is up.",
    reversed: "Reversed, Ten of Swords becomes release from suffering, recovery, or healing beginning. You've reached the bottom and now you're climbing back.",
    love: "In love, this card signals a painful ending or a heartbreak that feels total. Reversed suggests healing and moving forward.",
    career: "At work, this is a painful setback or an ending that feels like collapse. Reversed suggests recovery and finding new direction.",
    spiritual: "Spiritually, this is ego death or complete spiritual breakdown that leads to rebirth.",
    advice: "You've hit bottom. That means the only way is up. Rest here, then begin to climb."
  },
  "swords-11": {
    upright: "Page of Swords is curiosity, questions, and youthful intellectual energy. This person (or this part of you) wants to know everything and isn't afraid to ask. They're clever, quick-minded, and eager to debate. Fresh thinking is entering your life.",
    reversed: "Reversed, Page of Swords becomes mean-spirited gossip, intellectual bullying, or cutting remarks without care. This reversal asks: Is someone using their intellect to hurt? Are you being cruel with your words?",
    love: "In love, this card signals intellectual connection or a younger person. Reversed suggests intellectual criticism or hurtful words.",
    career: "At work, this is a quick-minded colleague, intellectual curiosity, or asking important questions. Reversed suggests gossip or mean-spirited workplace behavior.",
    spiritual: "Spiritually, this is intellectual spiritual exploration, asking deep questions about faith.",
    advice: "Your questions are valid. Keep asking and stay curious. But use your mind kindly."
  },
  "swords-12": {
    upright: "Knight of Swords is intellectual prowess, advocacy, and charging toward truth. This knight moves fast, cuts through BS, and fights for what's right. They're direct, sometimes blunt, and always honest. They're the warrior of ideas.",
    reversed: "Reversed, Knight of Swords becomes harsh criticism, intellectual aggression, or fighting just to fight. This reversal asks: Are you using your intellect as a weapon? Are you being unnecessarily cruel with truth?",
    love: "In love, this card signals intellectual partner or direct communication. Reversed suggests harsh criticism or argumentative energy.",
    career: "At work, this is someone who advocates for truth, calls out problems, or fights for integrity. Reversed suggests unnecessary conflict or being overly critical.",
    spiritual: "Spiritually, this is spiritual warrior energy, defending your beliefs, or fighting for truth.",
    advice: "Use your mind as a sword for truth, not for cruelty. Honesty matters, but delivery matters too."
  },
  "swords-13": {
    upright: "Queen of Swords is clarity, independence, and the power of keen perception. She sees through BS and doesn't tolerate nonsense. She's intelligent, articulate, and unapologetically honest. She's mastered her mind and uses it wisely.",
    reversed: "Reversed, Queen of Swords becomes cold clarity that cuts without kindness, intellectual isolation, or loneliness through detachment. This reversal asks: Are you using your mind to keep people at distance? Is your clarity becoming coldness?",
    love: "In love, this card signals an intelligent, independent partner or becoming more clear-minded about love. Reversed suggests emotional distance or using intellect to avoid feeling.",
    career: "At work, this is intellectual leadership, clarity in decision-making, and the respect that comes from being sharp. Reversed suggests being difficult or isolating through criticism.",
    spiritual: "Spiritually, this is clear spiritual perception, using wisdom to guide others, and inner clarity.",
    advice: "Your mind is your greatest asset. Use your clarity to illuminate truth, not to isolate yourself."
  },
  "swords-14": {
    upright: "King of Swords is intellectual authority, decisive clarity, and the power to lead through truth. This is the judge, the lawyer, the person who knows the rules and applies them fairly. He is fair, logical, and commands respect through clarity.",
    reversed: "Reversed, King of Swords becomes tyranny through logic, cold judgment, or using intellect to dominate. This reversal asks: Are you being logically cruel? Is your judgment too harsh? Are you abusing intellectual authority?",
    love: "In love, this card signals a mentally sharp partner or clarity about what you need. Reversed suggests coldness or using logic to avoid intimacy.",
    career: "At work, this is intellectual leadership, final authority, and respect earned through expertise. Reversed suggests rigidity or intellectual bullying.",
    spiritual: "Spiritually, this is spiritual authority, wisdom, and the clear transmission of truth.",
    advice: "Your mind is powerful. Lead with it. But remember that wisdom includes compassion."
  },

  // MINOR ARCANA - PENTACLES (Earth element - Finances, Work, Material Stability)
  "pentacles-1": {
    upright: "Ace of Pentacles is a new opportunity in finances, work, or material abundance. This is concrete opportunity—a job offer, business idea, or financial opening. The universe is offering you something tangible. Now you have to reach out and take it.",
    reversed: "Reversed, Ace of Pentacles becomes missed opportunity, financial setback, or opportunity that's not as good as it seems. This reversal asks: What are you not seeing about this opportunity? Is something off about it?",
    love: "In love, this card signals stability or a partner who's financially secure. Reversed suggests financial instability in relationship.",
    career: "At work, this is new job, promotion, or financial opportunity. Reversed suggests missed opportunity or problems with a job offer.",
    spiritual: "Spiritually, this is material support for your spiritual practice or abundance manifesting.",
    advice: "Opportunity is knocking. Open the door. This is real and it won't wait forever."
  },
  "pentacles-2": {
    upright: "Two of Pentacles is juggling, balance, and managing multiple financial or work demands. You're handling it, but it takes focus. This is adaptability, keeping multiple balls in the air, and finding rhythm with complexity. You're capable, but stay present.",
    reversed: "Reversed, Two of Pentacles becomes dropped balls, financial mismanagement, or lack of balance. Something is sliding. This reversal asks: What are you not managing well? What needs attention?",
    love: "In love, this card signals managing relationship alongside other demands or financial partnership. Reversed suggests imbalance or neglect.",
    career: "At work, this is multitasking, managing competing priorities, or financial juggling. Reversed suggests losing track of something important.",
    spiritual: "Spiritually, this is balancing spiritual practice with material demands.",
    advice: "You've got this. But stay focused. Don't let the juggling become careless."
  },
  "pentacles-3": {
    upright: "Three of Pentacles is teamwork, collaboration, and skilled work coming together. This is expertise being recognized, craftwork at its best, and people combining their talents. You're part of something that's being built well.",
    reversed: "Reversed, Three of Pentacles becomes lack of collaboration, sloppy work, or lack of teamwork. Something isn't coming together as it should. This reversal asks: Is someone not pulling their weight? Is the work quality slipping?",
    love: "In love, this card signals partnership working smoothly or building something together. Reversed suggests inability to work as a team.",
    career: "At work, this is team success, skilled work being recognized, or learning from others. Reversed suggests team dysfunction or sloppy execution.",
    spiritual: "Spiritually, this is learning from teachers or spiritual community building together.",
    advice: "Great work happens through collaboration. Give credit to your team and invest in the partnership."
  },
  "pentacles-4": {
    upright: "Four of Pentacles is holding on, financial security, and resistance to change. You've built something and you're protecting it. This can be wise conservation, but it can also be stinginess or fear. Are you protecting or just hoarding?",
    reversed: "Reversed, Four of Pentacles becomes release, generosity, or letting go of what's been gripped too tightly. You're loosening the hold. Freedom comes from openness.",
    love: "In love, this card signals holding back emotionally or financially, or possessiveness. Reversed suggests generosity and emotional openness.",
    career: "At work, this is holding onto a secure position or financial gain. Reversed suggests letting go of outdated security to pursue growth.",
    spiritual: "Spiritually, this is holding onto control instead of trusting spiritual flow.",
    advice: "What are you gripping too tightly? Generosity, paradoxically, creates more abundance than hoarding."
  },
  "pentacles-5": {
    upright: "Five of Pentacles is financial hardship, being outside in the cold, and material struggle. This is financial stress, poverty mentality, or the pain of lacking what you need. But notice: there's a church in the distance. Help is available if you ask.",
    reversed: "Reversed, Five of Pentacles becomes moving through hardship, financial improvement, or finding help. You're coming in from the cold.",
    love: "In love, this card signals struggling together or financial stress in relationship. Reversed suggests stability returning.",
    career: "At work, this is financial strain or a hard stretch at work. Reversed suggests things starting to improve.",
    spiritual: "Spiritually, this is spiritual poverty or feeling abandoned by the universe.",
    advice: "Help is available. You don't have to suffer alone. Ask for support. It's there."
  },
  "pentacles-6": {
    upright: "Six of Pentacles is generosity, giving and receiving, and fair exchange. You're in a position to give and it feels good. This is balance in giving, fairness in business, and the prosperity that comes from being open-handed. What you give returns.",
    reversed: "Reversed, Six of Pentacles becomes miserliness, unfair exchange, or obligation instead of generosity. This reversal asks: Are you giving reluctantly? Is someone taking advantage of your generosity?",
    love: "In love, this card signals balanced giving and receiving or supporting each other. Reversed suggests imbalance or one person giving too much.",
    career: "At work, this is fair compensation, mentoring others, or balanced business exchange. Reversed suggests unfair deals or someone being taken advantage of.",
    spiritual: "Spiritually, this is giving your gifts freely and trusting that you're supported.",
    advice: "Give freely. Trust that generosity will return. The universe supports those with open hands."
  },
  "pentacles-7": {
    upright: "Seven of Pentacles is patience, long-term investment, and pausing to evaluate your progress. You've planted seeds and now you're assessing: is this worth continuing? Am I on track? This is about sustainable growth, not quick wins.",
    reversed: "Reversed, Seven of Pentacles becomes impatience, lack of follow-through, or abandoning projects too early. This reversal asks: Are you giving up right before the payoff? Is this effort actually worth it?",
    love: "In love, this card signals investing in relationship or evaluating if it's worth your time. Reversed suggests impatience or abandoning relationship too early.",
    career: "At work, this is long-term career building or assessing if your job path is right. Reversed suggests jumping ship too soon.",
    spiritual: "Spiritually, this is spiritual practice as investment, trusting that the seeds you're planting will grow.",
    advice: "You're planting something that takes time. Stay patient and keep tending it. Growth like this is slow."
  },
  "pentacles-8": {
    upright: "Eight of Pentacles is skill-building, dedication, and mastery through practice. You're developing expertise in your craft. This is apprenticeship energy—focused effort on becoming better. You're building something real.",
    reversed: "Reversed, Eight of Pentacles becomes lack of focus, avoiding practice, or surface-level skill. This reversal asks: Are you putting in the real work? Are you just going through the motions?",
    love: "In love, this card signals investing in relationship skills or deepening emotional understanding. Reversed suggests lack of effort in relationship.",
    career: "At work, this is skill development, professional growth, and becoming excellent at your craft. Reversed suggests lack of focus or effort.",
    spiritual: "Spiritually, this is spiritual practice as discipline, deepening meditation or study.",
    advice: "Mastery comes through practice. Keep practicing. The expertise you're building is real."
  },
  "pentacles-9": {
    upright: "Nine of Pentacles is self-sufficiency, luxury earned through your own effort, and the satisfaction of abundance. You've built this. You're independent and enjoying the fruits of your work. This is sustainable success that came through your hands.",
    reversed: "Reversed, Nine of Pentacles becomes dependence on others, inherited wealth without satisfaction, or abundance that came too easily. This reversal asks: Are you dependent when you could be independent? Is your success built on your own merit?",
    love: "In love, this card signals strong independence or enjoying pleasure together. Reversed suggests unhealthy dependence.",
    career: "At work, this is career success built on your skills, financial independence, or satisfaction in your position. Reversed suggests lack of fulfillment despite success.",
    spiritual: "Spiritually, this is spiritual abundance from your own practice, inner wealth.",
    advice: "You've earned this. Enjoy what you've built. You did this."
  },
  "pentacles-10": {
    upright: "Ten of Pentacles is legacy, family wealth, and the completion of a financial cycle. You've built something that lasts—for yourself and for those who come after. This is generational wealth, stability, and the sense of creating something enduring.",
    reversed: "Reversed, Ten of Pentacles becomes family conflict over money, inheritance problems, or legacy that doesn't hold. This reversal asks: Is family wealth creating conflict? Is something being passed down that shouldn't be?",
    love: "In love, this card signals family stability, marriage as partnership for life, or building legacy together. Reversed suggests family dysfunction.",
    career: "At work, this is industry legacy, building an institution, or career that outlasts you. Reversed suggests losing legacy or family business conflict.",
    spiritual: "Spiritually, this is spiritual legacy, teaching others, and enlightenment as an inheritance.",
    advice: "What you're building will outlast you. Build it with integrity. That's your legacy."
  },
  "pentacles-11": {
    upright: "Page of Pentacles is new financial opportunity, learning about money, and youthful enthusiasm for work. This person (or this part of you) is eager to learn trades, build skills, or make money. Fresh energy around material matters is entering your life.",
    reversed: "Reversed, Page of Pentacles becomes lack of focus on work, no follow-through on financial opportunity, or immaturity about money. This reversal asks: Are you being lazy about opportunity? Are you avoiding financial responsibility?",
    love: "In love, this card signals a younger person or someone enthusiastic about building together. Reversed suggests lack of financial responsibility.",
    career: "At work, this is a young employee, apprentice, or new opportunity to learn. Reversed suggests lack of engagement or immaturity.",
    spiritual: "Spiritually, this is beginning to understand spiritual principle of abundance and giving.",
    advice: "Pay attention to financial opportunities. This energy wants to teach you. Show up."
  },
  "pentacles-12": {
    upright: "Knight of Pentacles is discipline, reliable work, and steady progress toward financial goals. This knight is slow and methodical but unstoppable. They show up, do the work, and build real wealth. Stability comes from consistency.",
    reversed: "Reversed, Knight of Pentacles becomes slow progress turning to stagnation, rigidity, or boring work that's draining you. This reversal asks: Are you moving so slowly you're not moving at all? Is the work deadening you?",
    love: "In love, this card signals a reliable partner or stable relationship being built. Reversed suggests relationship feeling stagnant or partner being unengaged.",
    career: "At work, this is steady advancement, reliable performance, and building a solid career. Reversed suggests being stuck or bored.",
    spiritual: "Spiritually, this is steady spiritual practice, consistency in meditation, and slow soul growth.",
    advice: "Slow and steady does win the race. Keep showing up. Your consistency is creating real wealth."
  },
  "pentacles-13": {
    upright: "Queen of Pentacles is nurturing abundance, generosity, and the power to create a prosperous home. She's successful and warm. She shares her abundance freely and creates safety for those around her. Material success isn't cold to her; it's a form of love.",
    reversed: "Reversed, Queen of Pentacles becomes financial dependence, being spoiled, or using money as manipulation. This reversal asks: Are you dependent on someone's generosity? Are you being controlled through money?",
    love: "In love, this card signals a nurturing partner or building a comfortable home together. Reversed suggests financial manipulation or dependence.",
    career: "At work, this is successful woman, good leadership through care, or creating a pleasant work environment. Reversed suggests neglect or difficulty balancing work and personal.",
    spiritual: "Spiritually, this is sharing your spiritual gifts generously, nurturing others' growth.",
    advice: "Your abundance is a gift to share. Use it to create safety and warmth for those you love."
  },
  "pentacles-14": {
    upright: "King of Pentacles is material mastery, wealth built through expertise, and the authority that comes from financial success. He's built an empire and he knows how to manage it. This is leadership through wealth, power through resources, and respect earned through success.",
    reversed: "Reversed, King of Pentacles becomes greed, wealth used for control, or material obsession. This reversal asks: Has money become your god? Are you using wealth to dominate? Can you see beyond financial success?",
    love: "In love, this card signals a successful partner or stability through financial security. Reversed suggests materialism ruining relationship or wealth being weaponized.",
    career: "At work, this is CEO energy, financial success, or expertise in your field. Reversed suggests greed or success without ethics.",
    spiritual: "Spiritually, this is mastery of material plane while staying spiritually grounded.",
    advice: "Your wealth gives you power. Use it wisely. Material success means nothing without integrity and heart."
  }
} as const;
