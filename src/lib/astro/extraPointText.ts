/**
 * Reading text for the extra chart points shown on the chart page:
 * Descendant, IC, Part of Fortune, Vertex and the four main asteroids.
 *
 * Written for a reader who has never opened a birth chart. Possibilities, not
 * predictions (context/safety.md, "The determinism line").
 *
 * Conventions this text assumes:
 * - Part of Fortune uses the day/night formula (day: Asc + Moon - Sun,
 *   night: Asc + Sun - Moon).
 * - Descendant and IC are exactly opposite the Ascendant and Midheaven, so
 *   bySign here is keyed by the sign of the point itself, not of its opposite.
 * - whatItIs and HOUSE_LINE say what a point means for the reader, not how
 *   it is worked out, and point only to Mapped's own chart wheel.
 */

import { HOUSE_AREA } from "@/lib/emptyHouses";

export type SignAbbr = "Ari"|"Tau"|"Gem"|"Can"|"Leo"|"Vir"|"Lib"|"Sco"|"Sag"|"Cap"|"Aqu"|"Pis";

export interface ExtraPointText {
  /** Short label under the title, 2-5 words, e.g. "Who you're drawn to partner with" */
  kicker: string;
  /** 2 sentences for someone who has never opened a birth chart: what this point means for them (never how it is calculated), then where it is on Mapped's chart wheel and what its mark looks like. */
  whatItIs: string;
  /** 2 sentences per sign: what this placement in this sign can mean for the reader. */
  bySign: Record<SignAbbr, string>;
}

/** Ordinal words for house numbers. */
const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];

/**
 * Second sentence of the house line for points whose house varies. The
 * Descendant and IC are left out: in Mapped's chart they always start the 7th
 * and 4th houses, so a house line would only repeat what they mean.
 */
const HOUSE_MEANING: Partial<Record<keyof typeof EXTRA_POINT_TEXT, string>> = {
  "Part of Fortune": "That part of your life is where things often go your way.",
  Vertex: "Turning points and meetings that change your direction often come through that part of your life.",
  Ceres: "Caring for others and being cared for often shows up in that part of your life.",
  Pallas: "That part of your life is often where your knack for solving problems shows.",
  Juno: "What you need from a long-term partner often ties into that part of your life.",
  Vesta: "That part of your life is often where you put your deepest focus.",
};

/**
 * What the point's house means for the reader, e.g. "Your Part of Fortune is in
 * your 12th house, the part of your chart about rest, time alone and your inner
 * life. That part of your life is where things often go your way." Null when
 * the house is unknown or the point has no house line.
 */
export function houseLine(point: keyof typeof EXTRA_POINT_TEXT, house: number | string | null | undefined): string | null {
  const meaning = HOUSE_MEANING[point];
  const n = typeof house === "number" ? house : house != null ? parseInt(String(house), 10) : NaN;
  if (!meaning || !(n >= 1 && n <= 12)) return null;
  const name = point === "Part of Fortune" || point === "Vertex" ? `Your ${point}` : point;
  return `${name} is in your ${ORD[n]} house, the part of your chart about ${HOUSE_AREA[n]}. ${meaning}`;
}

export const EXTRA_POINT_TEXT: Record<"Descendant"|"IC"|"Part of Fortune"|"Vertex"|"Ceres"|"Pallas"|"Juno"|"Vesta", ExtraPointText> = {
  Descendant: {
    kicker: "What you seek in partners",
    whatItIs:
      "Your Descendant shows the kind of people you're drawn to as partners and close friends, and what you tend to find in them. On your chart wheel, it's on the right side, marked DSC.",
    bySign: {
      Ari: "You may be drawn to partners who are direct, energetic and quick to act, people who say plainly what they want. Close relationships can teach you to speak up for yourself, since the people across from you often show the boldness you hold back.",
      Tau: "You may look for partners who feel steady, patient and physically present, people you can count on to show up the same way every day. Relationships often work best for you when they move at an unhurried pace and include simple comforts you share.",
      Gem: "You may be drawn to partners who are curious, talkative and quick, people who keep you thinking and laughing. Conversation often carries your closest relationships, and you can feel most connected to someone when the two of you never run out of things to say.",
      Can: "You may look for partners who are caring, protective and attached to home and family. Close relationships can bring out your softer side, and you often feel most at ease with someone who makes a private life together feel safe.",
      Leo: "You may be drawn to partners who are warm, confident and a little dramatic, people who light up a room. Relationships can encourage you to enjoy being seen and appreciated, and you often want a partner who is openly proud of you.",
      Vir: "You may look for partners who are thoughtful, capable and attentive to details, people who show love by helping in practical ways. You often feel cared for when someone remembers the small things, fixes what is broken and keeps daily life running smoothly.",
      Lib: "You may be drawn to partners who are gracious, fair and easy to be around, people who care about balance. Close relationships can show you how to cooperate and compromise, and you often value a partner who treats the relationship as a true team.",
      Sco: "You may look for partners with emotional depth and intensity, people who want honesty and real closeness. Relationships can feel all-in for you, and trust often matters more than anything else once someone has earned it.",
      Sag: "You may be drawn to partners who are adventurous, funny and full of opinions, people who widen your world. Relationships often help you grow by bringing new places, beliefs and ideas into your life, and you may need a partner who gives you room.",
      Cap: "You may look for partners who are mature, dependable and serious about their goals, people who follow through. Close relationships can feel like building something together over years, and you often respect a partner who takes responsibility without being asked.",
      Aqu: "You may be drawn to partners who are independent, original and a bit unconventional, people who are also good friends. You often need room to be yourself inside a relationship, and friendship can be the base that a closer bond grows from.",
      Pis: "You may look for partners who are gentle, imaginative and emotionally open, people who understand you without many words. Relationships can bring compassion and creativity into your life, and clear boundaries can help each of you stay yourselves.",
    },
  },

  IC: {
    kicker: "Home, roots and private life",
    whatItIs:
      "Your IC shows what home means to you, from the family you grew up in to what you need to feel settled in private. On your chart wheel, it's at the bottom, marked IC.",
    bySign: {
      Ari: "You may need a home where you can move freely, make decisions and start new projects without waiting for permission. Your private life can carry a lot of energy, and you often feel settled when you have room to be independent under your own roof.",
      Tau: "You may feel most settled in a home that is comfortable, stable and full of things you love to touch, eat and look at. Roots matter to you, and you often recharge through quiet routines, good food and a space that stays the same.",
      Gem: "You may have grown up around a lot of talk, reading or coming and going, and you may want a home with the same lively feel. You often feel settled when your private life includes conversation, books and room for more than one interest.",
      Can: "Home and family can sit at the center of your emotional life, and you may care deeply about traditions, memories and the people you count as yours. You often feel settled when your home is a soft, safe place where feelings are welcome.",
      Leo: "You may want a home that feels warm and generous, a place where people like to gather. Your private life can be where you are most playful, and you often feel settled when the people at home make you feel appreciated.",
      Vir: "You may feel most settled in a home that is orderly, useful and kept with care. Your private life often runs on small routines, and you may show love to your family through practical help and attention to what needs doing.",
      Lib: "You may need a home that feels calm, pleasant and balanced, with as little open conflict as possible. Beauty and good company in your private space can matter a lot to you, and you often feel settled when home life feels fair to everyone.",
      Sco: "You may keep your private life very private, and home can be where your deepest feelings live. Family ties often run strong for you, and you may feel most settled in a space where you can be honest with the few people you let in.",
      Sag: "You may feel at home in more than one place, and your roots can include travel, other cultures or a family that valued big ideas. You often feel settled when your home life leaves room for freedom, learning and plenty of open space.",
      Cap: "You may take family responsibilities seriously, and your sense of home can be tied to structure, duty and things built to last. You often feel settled once you have a stable base that you built yourself, even if it takes time.",
      Aqu: "You may feel at home in a household that does things its own way, and friends can feel like family to you. You often feel settled when home gives you independence and room to be different, with people who accept you as you are.",
      Pis: "You may need a home that feels like a quiet refuge, where you can rest, dream and step away from a noisy world. Your private life can be rich with imagination or spiritual practice, and you often feel settled near water, music or peaceful surroundings.",
    },
  },

  "Part of Fortune": {
    kicker: "Where life goes your way",
    whatItIs:
      "Your Part of Fortune shows where things tend to come easily for you and where you feel most at home in yourself. On your chart wheel, it's the small circle with an X through it.",
    bySign: {
      Ari: "Things often go your way when you act on your own initiative and move first instead of waiting. You may feel most at ease and most like yourself when you have a challenge to take on and the freedom to do it your way.",
      Tau: "Ease often shows up for you through steady effort, simple pleasures and taking your time. You may feel your best when your days include good food, comfortable surroundings and work you can see adding up slowly.",
      Gem: "Things often go your way through conversation, writing, learning and the people you meet in everyday life. You may feel most at ease when your mind is busy, and a well-timed message or chat can open doors for you.",
      Can: "Ease often shows up for you through home, family and the people you take care of. You may feel your best when you have a safe place to come back to and when you let your feelings help guide your choices.",
      Leo: "Things often go your way when you let yourself be seen, make something of your own or lead with warmth. You may feel most at ease when you are doing something you love in front of people who enjoy it with you.",
      Vir: "Ease often shows up for you through useful work, good routines and getting the details right. You may feel your best when you are helping someone, improving something or simply working from a clear plan for the day.",
      Lib: "Things often go your way through partnership, cooperation and treating people fairly. You may feel most at ease when you are working alongside someone you like or spending time in beautiful, peaceful places.",
      Sco: "Ease often shows up for you when you go deep, whether through honest conversations, research or closeness with people you trust. You may feel your best after clearing out what no longer fits your life, which can leave room for what does.",
      Sag: "Things often go your way through travel, study and saying yes to experiences that widen your view. You may feel most at ease when you have something to look forward to and room to explore new ideas or places.",
      Cap: "Ease often shows up for you through patience, structure and goals you work toward over time. You may feel your best when you are building something lasting and can see your effort earning steady respect.",
      Aqu: "Things often go your way through friends, groups and ideas that are a little ahead of their time. You may feel most at ease when you can be fully yourself among people who share your values or your causes.",
      Pis: "Ease often shows up for you through imagination, kindness and quiet time alone. You may feel your best when you follow your intuition, make art or music, or spend time near water.",
    },
  },

  Vertex: {
    kicker: "Meetings that change your course",
    whatItIs:
      "Your Vertex shows the kind of people and events that tend to change your direction, like a meeting that feels as if it happened for a reason. On your chart wheel, it's marked Vx.",
    bySign: {
      Ari: "Turning points may come through people who are bold, direct or in a hurry, and who push you to act sooner than you planned. These meetings can show you how much courage you have once someone else gets you moving.",
      Tau: "Turning points may come through people who are steady and grounded, often around comfort, things you build with your hands or a place you settle into. These meetings can help you slow down and notice what you truly value.",
      Gem: "Turning points may come through conversations, messages, classes, or a neighbor or sibling who introduces you to someone new. These meetings can change your mind about something, and a chance exchange of words can start a whole new chapter.",
      Can: "Turning points may come through family, home or people who make you feel looked after. These meetings can stir up strong feelings and can change your idea of where, and with whom, you belong.",
      Leo: "Turning points may come through romance, creative projects, children or people who encourage you to step into the spotlight. These meetings can help you feel braver about being seen and doing what you love.",
      Vir: "Turning points may come through work, daily routines or someone you meet while helping out or learning a skill. These meetings can change how you spend your days and what kind of work feels worth doing.",
      Lib: "Turning points may come through partnerships, one-on-one meetings or people who seem to mirror you back to yourself. These meetings can show you what you want from close relationships and how you handle give and take.",
      Sco: "Turning points may come through intense, private encounters with people who see past your surface. These meetings can bring up deep feelings and questions of trust, and they often ask you to be more honest about what you want.",
      Sag: "Turning points may come through travel, study, teachers or people from a very different background than yours. These meetings can widen your beliefs and point you toward places or ideas you had never considered.",
      Cap: "Turning points may come through mentors, bosses or people with real responsibility and experience. These meetings can shape your goals, your sense of direction or your public role, often in ways that unfold slowly.",
      Aqu: "Turning points may come through friends, groups, online communities or people who think very differently from you. These meetings can change your hopes for the future and connect you with others who share your ideals.",
      Pis: "Turning points may come through quiet, almost dreamlike encounters, or through people you meet while helping, creating or taking time away from daily life. These meetings can feel hard to explain at the time and often make more sense later.",
    },
  },

  Ceres: {
    kicker: "Giving and receiving care",
    whatItIs:
      "Ceres shows how you take care of the people you love and what helps you feel cared for, including the comforts you reach for, like food, home and routine. On your chart wheel, it's the small hook sitting on top of a cross.",
    bySign: {
      Ari: "You may show care through quick action, encouragement and helping people stand on their own. You often feel cared for when someone respects your independence and backs you up without fussing over you.",
      Tau: "You may show care through food, physical comfort and a steady presence, the kind of person who shows up with a meal. You often feel cared for through touch, reliable routines and someone making your surroundings cozy and calm.",
      Gem: "You may show care through conversation, teaching and keeping people informed and connected. You often feel cared for when someone listens, checks in with a message or takes real interest in what you are thinking.",
      Can: "You may show care in classic nurturing ways, through cooking, remembering birthdays and making people feel at home. You often feel cared for when someone tends to your feelings and gives you a sense of family.",
      Leo: "You may show care through warmth, praise and making the people you love feel special. You often feel cared for when someone celebrates you, enjoys your creativity and gives you their full attention.",
      Vir: "You may show care through practical help, like running errands, organizing or keeping track of what someone needs. You often feel cared for when someone handles a task for you or pays attention to the small details of your day.",
      Lib: "You may show care by being a good companion, keeping things fair and making shared time pleasant. You often feel cared for when someone treats you as an equal and brings beauty or kindness into your everyday life.",
      Sco: "You may show care through loyalty, privacy and staying close when things get hard. You often feel cared for when someone trusts you with their real feelings and stays near through change and loss.",
      Sag: "You may show care by encouraging people, sharing what you know and helping them see a bigger picture. You often feel cared for when someone gives you freedom, makes you laugh and joins you in trying something new.",
      Cap: "You may show care through responsibility and steady, practical support, and you are often the one who makes the plan. You often feel cared for when someone is dependable, keeps their promises and respects your hard work.",
      Aqu: "You may show care by accepting people as they are and supporting their independence, often through friendship or community. You often feel cared for when someone gives you space and treats you as a friend first.",
      Pis: "You may show care through compassion, gentleness and simply being there without judgment. You often feel cared for through quiet comfort, shared creativity or someone who understands your moods without needing an explanation.",
    },
  },

  Pallas: {
    kicker: "How you solve problems",
    whatItIs:
      "Pallas shows how your mind works through problems, like spotting patterns, making a plan or finding a smart way around something. On your chart wheel, it's the small diamond sitting on top of a cross.",
    bySign: {
      Ari: "You may solve problems fast, trusting your first instinct and acting before others have finished talking it over. Your strategic strength often lies in seeing the quickest route to a goal and being willing to take it.",
      Tau: "You may solve problems in a practical, hands-on way, working through them patiently until something solid comes of it. Your intelligence often shows in craft, design or any work where you turn good ideas into something real and lasting.",
      Gem: "You may see patterns in words, information and the links between ideas, and you may think best out loud. You often solve problems by asking questions, comparing options and explaining things clearly to others.",
      Can: "You may read situations through feeling, noticing the emotional patterns in a family, team or room before anyone says them out loud. Your problem solving often centers on protecting people and making sure everyone is looked after.",
      Leo: "You may solve problems with creativity and confidence, often by taking the lead and inspiring others to follow your plan. Your intelligence can shine in performance, design or any project where vision and heart both matter.",
      Vir: "You may notice details and flaws that others miss, and you can be very good at analysis and improving systems. You often solve problems step by step, with careful methods and a clear sense of what works.",
      Lib: "You may see patterns in relationships and fairness, and you can be skilled at finding the middle ground in a disagreement. Your strategic sense often shows up in negotiation, design and bringing people together around a shared plan.",
      Sco: "You may see beneath the surface quickly, noticing motives and hidden patterns that others overlook. You often solve problems through research, persistence and a willingness to look directly at the uncomfortable parts.",
      Sag: "You may think in big pictures, connecting ideas across subjects, cultures or belief systems. You often solve problems by stepping back to ask what the larger purpose is and then finding a path toward it.",
      Cap: "You may be a natural long-range planner who sees how structures, rules and timelines fit together. You often solve problems by organizing resources, setting clear goals and working steadily until the plan is done.",
      Aqu: "You may see patterns in groups, systems and technology, and your ideas can come from unexpected angles. You often solve problems by questioning how things have always been done and working out a better way.",
      Pis: "You may solve problems through intuition, imagination and pictures in your mind more than step-by-step logic. Your intelligence often shows in art, music or helping others, where you can sense the whole picture at once.",
    },
  },

  Juno: {
    kicker: "What you need long term",
    whatItIs:
      "Juno shows what you need from a long-term partner to feel secure, like loyalty, fairness or a certain kind of attention. On your chart wheel, it's the cross with a small star at the top.",
    bySign: {
      Ari: "In a committed partnership, you may need a partner who is honest, direct and energetic, someone who can handle disagreement and keep things moving. You often feel secure when each of you keeps your independence inside the relationship.",
      Tau: "In a committed partnership, you may need steadiness, physical affection and a partner who shows up reliably over the long term. You often feel secure when the two of you are building a comfortable, shared life at an unhurried pace.",
      Gem: "In a committed partnership, you may need a partner who is curious and fun to talk to, someone who is also a good friend to think out loud with. You often feel secure when you can share ideas freely and keep learning things together.",
      Can: "In a committed partnership, you may need emotional safety, tenderness and a strong sense of home and family together. You often feel secure when your partner is protective of you and treats your feelings with care.",
      Leo: "In a committed partnership, you may need a partner who is warm, generous and openly proud to be with you. You often feel secure when there is romance, play and plenty of appreciation going both ways.",
      Vir: "In a committed partnership, you may need a partner who shows love through practical help and shared everyday routines. You often feel secure when the two of you work as a capable team and take care of the details together.",
      Lib: "In a committed partnership, you may need fairness, good manners and a true sense of equal partnership. You often feel secure when decisions are shared, conflicts are talked through calmly and both of you feel heard.",
      Sco: "In a committed partnership, you may need deep trust, emotional honesty and a bond that goes all the way down. You often feel secure when loyalty is clear on both sides and you can share your most private self without holding back.",
      Sag: "In a committed partnership, you may need freedom, adventure and a partner who shares or respects your beliefs. You often feel secure when the relationship feels like a journey, with room to grow, travel and keep learning.",
      Cap: "In a committed partnership, you may need steadiness, maturity and a partner who takes the commitment as seriously as you do. You often feel secure when you share long-term goals, respect each other's ambitions and build something together over many years.",
      Aqu: "In a committed partnership, you may need friendship, independence and room for each of you to be your own person. You often feel secure in a relationship that does things its own way and treats you as an equal.",
      Pis: "In a committed partnership, you may need compassion, tenderness and a shared sense of something larger than the two of you. You often feel secure when your partner understands your sensitivity and you can be gentle with each other.",
    },
  },

  Vesta: {
    kicker: "What you keep sacred",
    whatItIs:
      "Vesta shows what you give your full focus to and protect as your own, like a craft, a practice or a private part of your life. On your chart wheel, it's the small symbol shaped like a flame.",
    bySign: {
      Ari: "You may devote yourself most fully to personal goals, challenges and things you started on your own. You often focus best in short, intense bursts, and you may guard your independence as something sacred.",
      Tau: "You may devote yourself to steady, patient work, especially anything you build, grow or make with care. You often treat your comforts and quiet daily rituals as something private and protected.",
      Gem: "You may devote yourself to learning, writing or a subject you never tire of reading about. You often focus best when your mind is fully engaged, and you may treat your ideas and your words as something precious.",
      Can: "You may devote yourself to home, family and the people you think of as yours. You often keep your home life and your inner feelings as something sacred, tending them carefully and sharing them with only a few.",
      Leo: "You may devote yourself to creative work, a performance or a cause you can put your whole heart into. You often focus best when you care deeply about what you are making, and you may treat self-expression as sacred.",
      Vir: "You may devote yourself to service, craft and doing a job thoroughly and well. You often focus best on detailed, meaningful work, and you may find something sacred in daily routines done with care.",
      Lib: "You may devote yourself to a partnership, to fairness or to making something beautiful. You often focus best with someone working beside you, and you may treat close relationships as something to protect and tend.",
      Sco: "You may devote yourself completely to the few people, projects or questions that truly matter to you. You often focus with great intensity, and you may keep your deepest commitments and feelings very private.",
      Sag: "You may devote yourself to a belief, a philosophy or a search for meaning that keeps you growing. You often focus best when you are studying or exploring, and you may treat your freedom and your search for truth as sacred.",
      Cap: "You may devote yourself to your work, your responsibilities and goals that take years to reach. You often focus best with structure and clear standards, and you may treat your sense of duty as something sacred.",
      Aqu: "You may devote yourself to a cause, a community or an idea about how the world could be better. You often focus best on projects that serve a group, and you may treat your freedom of thought as sacred.",
      Pis: "You may devote yourself to spiritual practice, art, music or caring for others in quiet ways. You often focus best in solitude, and you may keep a private inner world that feels sacred to you.",
    },
  },
};
