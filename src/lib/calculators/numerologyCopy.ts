/**
 * The words on the free numerology calculator. Written for someone who has
 * never heard of a life path number. The names match the signed-in app.
 */
export interface LifePathCopy {
  name: string;
  /** What this number is, in one line. */
  line: string;
  /** What it means in an ordinary week. */
  means: string;
  doTitle: string;
  doText: string;
  watch: string;
  tryIt: string;
}

export const LIFE_PATHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33] as const;
export const isMasterNumber = (n: number) => n === 11 || n === 22 || n === 33;

export const LIFE_PATH_COPY: Record<number, LifePathCopy> = {
  1: {
    name: "The Leader",
    line: "You do your best work when you get to go first.",
    means: "You’d rather make the plan than wait for one. People often look to you to decide, even when nobody has put you in charge, and you lose interest fast when someone stands over you.",
    doTitle: "Start before you’re asked",
    doText: "Pick the thing you keep thinking about and take the first step yourself. Your ideas move when you own them from the beginning.",
    watch: "You may carry things alone for so long that people stop offering to help.",
    tryIt: "Choose one plan you’ve been waiting on someone else for, and make the first call yourself.",
  },
  2: {
    name: "The Peacemaker",
    line: "You notice how people feel before they say it.",
    means: "You pick up a change in someone’s voice from across the room. You’re often the one who keeps a friendship, a family or a team together, and most people never see how much work that takes.",
    doTitle: "Work beside someone",
    doText: "You get further with one good partner than you do alone. Look for a person whose strengths fill in the parts you don’t enjoy.",
    watch: "You may say “I don’t mind” so often that people forget to ask what you want.",
    tryIt: "The next time someone asks where to eat, name the place you actually want.",
  },
  3: {
    name: "The Communicator",
    line: "You make sense of life by talking, writing or making something.",
    means: "You’re quick with a story and people feel lighter around you. An idea isn’t real to you until you’ve said it out loud or put it on paper, and a week with no creative outlet leaves you flat.",
    doTitle: "Finish one thing",
    doText: "You have more ideas than hours. Choose one, share it when it’s done, and let the others wait their turn.",
    watch: "You may joke about something that hurt you when you’d feel better telling someone.",
    tryIt: "Spend twenty minutes finishing something creative that you already started.",
  },
  4: {
    name: "The Builder",
    line: "You turn a good idea into something that lasts.",
    means: "You like to know the steps, and you keep going after other people have lost interest. Friends trust you because you do what you said you would do.",
    doTitle: "Build it in small pieces",
    doText: "Set a routine you can keep on a bad day. Your results come from repeating simple things for a long time.",
    watch: "You may hold on to a plan after it has stopped working, because you’ve already put so much into it.",
    tryIt: "Write down one system at home or work that annoys you, and change a single step.",
  },
  5: {
    name: "The Adventurer",
    line: "You need change the way other people need a schedule.",
    means: "You learn by trying things, and you can walk into a new place and feel at home by the end of the day. The same week repeated ten times drains you, even when nothing is wrong with it.",
    doTitle: "Plan your variety",
    doText: "Put something new on the calendar every week, so you don’t have to quit something good to feel awake again.",
    watch: "You may leave right when something gets steady, and miss what comes after that.",
    tryIt: "Take a different route, order something new or talk to someone you don’t know yet.",
  },
  6: {
    name: "The Nurturer",
    line: "You take care of people, and they come to you for it.",
    means: "You remember who can’t eat dairy and who has a hard week coming. A comfortable home and people who get along matter to you more than being noticed.",
    doTitle: "Ask before you fix it",
    doText: "Find out whether someone wants help or wants company. Your care lands better when they’ve asked for it.",
    watch: "You may give so much that you end up resentful, and nobody knows why.",
    tryIt: "Block one hour this week that belongs only to you, and don’t explain it.",
  },
  7: {
    name: "The Seeker",
    line: "You want the real answer, and you’ll dig until you find it.",
    means: "You read the reviews, the footnotes and the comments. Time alone is how you think, so a loud weekend can leave you more tired than a work week.",
    doTitle: "Protect your quiet time",
    doText: "Give yourself regular hours with no one to answer. Your best ideas show up there.",
    watch: "You may keep researching when you already know enough to decide.",
    tryIt: "Pick one question you’ve been turning over and tell a friend where you’ve landed so far.",
  },
  8: {
    name: "The Powerhouse",
    line: "You’re good at running things and making them pay.",
    means: "You see what a project could earn and what it needs to get there. People may find you intense, and they still call you when something has to get done.",
    doTitle: "Ask for the number",
    doText: "Money and authority are where you learn the most. Say what your work is worth, and put it in writing.",
    watch: "You may measure a good day only by what you got done.",
    tryIt: "Look at one bill, rate or salary you’ve accepted without question, and ask for better.",
  },
  9: {
    name: "The Humanitarian",
    line: "You care about people you’ve never met.",
    means: "You see the bigger picture and you’re moved by stories far from your own life. People of all ages talk to you easily, and you’re generous with your time.",
    doTitle: "Let finished things be finished",
    doText: "You carry old friendships, clothes and worries for a long time. Clearing one of them gives you room for what you care about now.",
    watch: "You may help everyone else first and then wonder why nobody checks on you.",
    tryIt: "Give away one thing you’ve kept out of guilt.",
  },
  11: {
    name: "The Visionary",
    line: "You sense things early, and you’re often right.",
    means: "You get strong first impressions and pick up on moods quickly. Your ideas can inspire people, and the same sensitivity means your nerves need real rest.",
    doTitle: "Write your hunches down",
    doText: "Keep a note of what you sensed and when. After a few months you’ll see which feelings to trust.",
    watch: "You may talk yourself out of a good idea because you can’t explain where it came from.",
    tryIt: "Write down one hunch today with the date, and check it in a month.",
  },
  22: {
    name: "The Master Builder",
    line: "You think big, and you know how to get it built.",
    means: "You can picture something that would help a lot of people and also see the first ten steps. That’s rare, and it can feel like pressure when your daily life looks smaller than the plan.",
    doTitle: "Put the first piece on the calendar",
    doText: "Take the big idea and choose the one part you could finish this month. The size of the plan stops scaring you once a piece of it exists.",
    watch: "You may wait for the perfect moment and leave a good idea in a notebook for years.",
    tryIt: "Tell one person about the big idea and give them a date for the first piece.",
  },
  33: {
    name: "The Master Teacher",
    line: "You help people grow, often without meaning to.",
    means: "People tell you things they haven’t told anyone else, and they leave feeling steadier. You teach by how you treat people, and you feel other people’s pain as if it were yours.",
    doTitle: "Teach what you’ve lived",
    doText: "Share something you learned the hard way with someone who needs it now. That’s where your care does the most good.",
    watch: "You may feel responsible for people who haven’t asked you to be.",
    tryIt: "Say no to one request this week, kindly and without a long reason.",
  },
};

/** The day you were born, brought down to one number. */
export const BIRTHDAY_COPY: Record<number, string> = {
  1: "You were born with the nerve to start. When a group is stuck, you’re usually the one who says something.",
  2: "You were born with tact. You can tell someone the truth and still be friends afterward.",
  3: "You were born with a way with words. You can make a dull story worth hearing.",
  4: "You were born with patience for details. You catch the mistake everyone else scrolled past.",
  5: "You were born adaptable. When the plan falls apart, you already have another one.",
  6: "You were born with a caring eye. You know how to make a room and the people in it feel comfortable.",
  7: "You were born with a sharp mind. You ask the question that changes the conversation.",
  8: "You were born with good judgment about money and work. You can tell which offers are worth taking.",
  9: "You were born with a generous heart. People from very different lives feel at ease with you.",
  11: "You were born with strong instincts. Your first read on a person is worth remembering.",
  22: "You were born able to organize big things. You can see how all the parts of a project fit together.",
};

export const PERSONAL_YEAR_COPY: Record<number, { theme: string; text: string }> = {
  1: { theme: "a year for starting", text: "Begin the thing you want to be known for later. What you start this year sets up the next nine, so choose it on purpose." },
  2: { theme: "a year for patience", text: "Things grow slowly and relationships matter more than speed. Give people time to answer you." },
  3: { theme: "a year for being seen", text: "Share your work, see your friends and say yes to invitations. Creative projects go well when you finish them." },
  4: { theme: "a year for building", text: "Put your money, your health and your home in order. The work feels ordinary, and you’ll be glad of it later." },
  5: { theme: "a year for change", text: "Expect plans to move. Leave space for a trip, a new job or a person you didn’t see coming." },
  6: { theme: "a year for home and family", text: "People will need you, and you’ll want your home to feel good. Say clearly what you can and can’t take on." },
  7: { theme: "a year for thinking", text: "Study something, rest more and be choosy about your plans. Answers come when you stop pushing for them." },
  8: { theme: "a year for results", text: "Work you’ve already done can pay off in money or recognition. Ask for the raise, the rate or the role." },
  9: { theme: "a year for finishing", text: "Close out what’s done and let some things go. You’re making room for a new nine-year cycle." },
};

export const LIFE_PATH_QUESTIONS: { q: string; a: string }[] = [
  { q: "What is a life path number?", a: "Your life path number is a single number worked out from your full birth date. In numerology it’s the most important number you have, and it describes your strengths and the kind of life that suits you." },
  { q: "How do you work out a life path number?", a: "Add the digits of your birth month, your birth day and your birth year separately until each one is a single digit, or 11, 22 or 33. Then add the three results together and bring the total down the same way." },
  { q: "Why did another website give me a different number?", a: "Some sites add every digit of the date in one go. That changes the answer for about 1 birthday in 7, and it only ever swaps 2 with 11, 4 with 22 or 6 with 33. Mapped brings the month, day and year down separately, which is the method taught by numerologist Hans Decoz." },
  { q: "What are 11, 22 and 33?", a: "They’re called master numbers. Numerology leaves them as they are and reads them as stronger versions of 2, 4 and 6, with more talent and more pressure." },
  { q: "Do I need my birth time or my full name?", a: "You only need your birth date for your life path, your birthday number and your personal year. Your full name at birth adds more numbers, and those are in the free Mapped account." },
  { q: "Is numerology scientific?", a: "Numerology is a spiritual tradition, and it hasn’t been proven by science. Many people use it to think about their habits and choices, and that is a good way to use it here too." },
];
