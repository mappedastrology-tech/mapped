/**
 * The words for the Past life tab, written for Mapped. None of them come from
 * another site, book or calculator.
 *
 * A past life is told as tradition, never as fact, and nothing here frightens:
 * no curses, no punishments, no early deaths. Every line is a whole sentence
 * for someone who has never seen a chart like this.
 */

export interface NumberWords {
  /** The number at its best, as a short name. */
  title: string;
  best: string;
  /** The same number as something still being worked out. */
  lesson: string;
  watch: string;
  tryThis: string;
  love: string;
  money: string;
  /** The number as something to live for, as a short name. */
  aim: string;
  purpose: string;
}

export const NUMBER_WORDS: Record<number, NumberWords> = {
  1: {
    title: "Good at getting started", best: "You can take an idea and turn it into something real. People come to you when they don't know where to begin.",
    lesson: "Believing you can do it", watch: "You may start a lot of things and doubt yourself halfway through. The doubt usually shows up right before it gets good.",
    tryThis: "Pick one thing you started this year and give it one more hour this week.",
    love: "You like to make the first move. Love lasts longer for you when the other person gets to lead sometimes.",
    money: "Money tends to follow what you make or start yourself. Your own ideas are worth more than you may be charging for them.",
    aim: "To begin", purpose: "You are here to begin things and to show other people that beginning is possible.",
  },
  2: {
    title: "A quiet kind of knowing", best: "You pick up on what people leave out. You often know how something will go before anybody explains it.",
    lesson: "Trusting what you already know", watch: "You may ask five people about something you knew the answer to on the first day.",
    tryThis: "Write down your first feeling about something this week, and check it again on Friday.",
    love: "You notice small changes in the people you love. Saying what you noticed out loud keeps you close.",
    money: "You do well in work where listening matters. A deal that feels wrong to you deserves a second look.",
    aim: "To listen", purpose: "You are here to listen closely and to help people hear themselves.",
  },
  3: {
    title: "Making things grow", best: "Things do well around you, whether they are plants, people or a home. You make a place feel looked after.",
    lesson: "Caring without running yourself down", watch: "You may take care of everybody and forget that you are on the list too.",
    tryThis: "Do one kind thing for yourself this week that you would normally do for somebody else.",
    love: "You love by feeding, fixing and making things nice. Let somebody do the same for you.",
    money: "Money comes through things you grow slowly, like a home, a craft or loyal customers. It does well with steady care.",
    aim: "To care", purpose: "You are here to care for things until they can stand on their own.",
  },
  4: {
    title: "Good at being in charge", best: "You see what needs doing and you put it in order. People feel safer when you have a plan.",
    lesson: "Loosening your grip", watch: "You may find it hard to let somebody else hold the list. Things can feel shaky to you when you aren't the one running them.",
    tryThis: "Hand one small job to someone else this week, and let them do it their way.",
    love: "You show love by being dependable. Tell them the soft part too, because they may not guess it.",
    money: "You do well when you run something of your own or have a clear role. A budget calms you down.",
    aim: "To build", purpose: "You are here to build something solid that other people can count on.",
  },
  5: {
    title: "A natural teacher", best: "You can explain a hard thing in a way that makes sense. People remember what you told them years ago.",
    lesson: "Letting people do it their own way", watch: "You may feel sure that there is one right way to do something. Other people may need to find their own.",
    tryThis: "Ask someone how they would do it before you tell them how you would.",
    love: "Shared values matter to you more than sparks do. You want somebody who keeps their word.",
    money: "People will pay for what you know. Teaching, advising and training all suit you.",
    aim: "To teach", purpose: "You are here to pass on what you have learned.",
  },
  6: {
    title: "Easy to love", best: "You bring people together and you make them feel wanted. Beauty matters to you, and it shows.",
    lesson: "Making up your mind", watch: "You may put off a choice because you don't want to let anybody down.",
    tryThis: "Make one small choice this week without asking anyone what they think.",
    love: "Love is close to the middle of your life. It goes best when you choose it every day instead of waiting to be sure.",
    money: "You earn more when you enjoy the people you work with. Work with beauty or hospitality in it fits you.",
    aim: "To choose love", purpose: "You are here to choose with your heart and to bring people together.",
  },
  7: {
    title: "Getting things moving", best: "You set a goal and you go. When everyone else is stuck, you are the one who gets it moving again.",
    lesson: "Slowing down before you have to", watch: "You may keep moving so that you don't have to feel something. Your body often asks for a break before you do.",
    tryThis: "Leave one evening empty this week, and don't fill it.",
    love: "You like a partner who can keep up with you. Slow time together is where you get close.",
    money: "Money comes when you move, travel or go after something. You do best with a clear target.",
    aim: "To go first", purpose: "You are here to go first and to show people that it can be done.",
  },
  8: {
    title: "Fair to everyone", best: "You can see both sides of an argument. People trust you to tell them the truth kindly.",
    lesson: "Forgiving what wasn't fair", watch: "You may keep count of who did what. Some things never come out even, and you can still put them down.",
    tryThis: "Let one small unfair thing go this week, and see how the day feels without it.",
    love: "You need love to feel equal. Ask for your half early, before it turns into a grudge.",
    money: "Contracts, records and clear terms work in your favor. Put it in writing.",
    aim: "To be fair", purpose: "You are here to be fair and to help other people be treated fairly.",
  },
  9: {
    title: "Wise on your own", best: "You do your best thinking alone. What you find out by yourself turns out to help other people too.",
    lesson: "Letting people in", watch: "You may pull away right when you need company the most.",
    tryThis: "Call one person this week when you would normally go quiet.",
    love: "You need some time alone even with somebody you adore. Tell them it is about rest, so they don't have to wonder.",
    money: "You earn through knowing one thing very well. Being an expert suits you more than being everywhere.",
    aim: "To look for answers", purpose: "You are here to look for real answers and to share what you find.",
  },
  10: {
    title: "Good timing", best: "Luck seems to find you when you stop pushing. You are often in the right place on the right day.",
    lesson: "Letting things run without you", watch: "You may try to control something that was going to work out anyway.",
    tryThis: "Leave one thing alone this week that you would normally check on.",
    love: "Love tends to arrive while you are busy with something else. It goes well when you don't force the pace.",
    money: "Money comes in waves for you. Put some away during the good months, and the slow ones won't scare you.",
    aim: "To trust the timing", purpose: "You are here to trust the timing of your own life.",
  },
  11: {
    title: "Quiet strength", best: "You can stay calm when other people can't. You have more energy than most people, and it lifts a room.",
    lesson: "Using your strength gently", watch: "You may push through when you are worn out, or push other people harder than you meant to.",
    tryThis: "Stop one task this week while you still have energy left.",
    love: "You are the steady one, and people lean on you. Let the person you love see you tired.",
    money: "You can do the work of two people. Charge for it, and leave some strength for yourself.",
    aim: "To be strong and kind", purpose: "You are here to be strong in a way that makes other people feel safe.",
  },
  12: {
    title: "Seeing it another way", best: "You notice the side of a story that everyone else missed. You are kind without needing credit for it.",
    lesson: "Helping without disappearing", watch: "You may give up what you wanted and then feel sad that nobody noticed.",
    tryThis: "Say no to one favor this week, and use the time for something you want.",
    love: "You give a lot in love. Ask for something back, and give them the chance to say yes.",
    money: "Creative work and helping work both fit you. Set your price before you start helping.",
    aim: "To see it differently", purpose: "You are here to look at life from a different side and to help other people see it too.",
  },
  13: {
    title: "Good at starting over", best: "You can close a chapter and begin again. Change that scares other people can feel like fresh air to you.",
    lesson: "Letting something end", watch: "You may hold on to a thing long after it stopped fitting, or walk away from it too fast.",
    tryThis: "Clear out one drawer, one inbox or one old plan this week.",
    love: "Your relationships change shape over time. The good ones get better each time you both grow.",
    money: "New directions pay off for you. An ending at work is often how the next thing gets room.",
    aim: "To change", purpose: "You are here to change, and to show people that change can be a good thing.",
  },
  14: {
    title: "Calm and even", best: "You know how to take your time. People feel their shoulders come down when they are near you.",
    lesson: "Finding the middle", watch: "You may swing between doing too much and doing nothing at all.",
    tryThis: "Do half of what you planned one day this week, and notice how it goes.",
    love: "You bring peace into a relationship. Speak up about small things so that they can stay small.",
    money: "Slow, steady money suits you. Small amounts put away often will add up to more than one big win.",
    aim: "To bring calm", purpose: "You are here to bring calm and to help opposite things get along.",
  },
  15: {
    title: "Hard to look away from", best: "You have a pull that people feel right away. You know what people want, and you know what you want.",
    lesson: "Wanting without being ruled by it", watch: "You may get stuck on something that feels good tonight and costs you tomorrow.",
    tryThis: "Name one habit that has started to run you, and skip it for one day.",
    love: "Attraction is strong for you. Look for someone who is also kind on an ordinary Tuesday.",
    money: "You can sell and you can persuade. Money comes fast to you, so decide where it goes before it gets here.",
    aim: "To be honest about wanting", purpose: "You are here to be honest about what people want, yourself included.",
  },
  16: {
    title: "Strong after a hard time", best: "You rebuild better than anyone. You can tell which walls are holding something up and which ones can go.",
    lesson: "Building on solid ground", watch: "You may keep patching something that needs to be taken down and built again.",
    tryThis: "Fix one thing at the root this week instead of patching it again.",
    love: "Honest talks bring you closer, even the hard ones. You don't need to keep everything smooth.",
    money: "You do well fixing what is broken, whether it is a house or a business. Keep some savings for surprises.",
    aim: "To build something true", purpose: "You are here to build something true, even if you have to start again to do it.",
  },
  17: {
    title: "A gift people notice", best: "You have a talent that people remember. You give them hope without trying to.",
    lesson: "Letting yourself be seen", watch: "You may play your talent down, or wait for somebody to discover you.",
    tryThis: "Show one person something you made this week.",
    love: "You love with a lot of hope. Look at how they treat you now, along with who they could be.",
    money: "Your creative side can earn for you. It starts working when people can actually see it.",
    aim: "To share your talent", purpose: "You are here to use your talent where people can see it.",
  },
  18: {
    title: "Strong instincts", best: "You feel things before you can explain them. Your imagination is wide, and your dreams stay with you.",
    lesson: "Telling a fear from a feeling", watch: "You may picture the worst and then treat it like it already happened.",
    tryThis: "Write down one worry this week, and next to it write what you actually know.",
    love: "You read moods well. Ask before you decide what a quiet evening means.",
    money: "You sense where things are going. Check the numbers too, because worry can sound a lot like instinct.",
    aim: "To use your imagination", purpose: "You are here to trust your imagination and to make something with it.",
  },
  19: {
    title: "Warm and easy to find", best: "People feel better after they have been around you. You bring light into a room without working at it.",
    lesson: "Sharing the light", watch: "You may feel hurt when you aren't noticed, or tired from always being the cheerful one.",
    tryThis: "Point out somebody else's good work this week, in front of other people.",
    love: "You are generous in love, and you like to be adored back. Tell them that, because it is a fair thing to want.",
    money: "Money tends to come when you are visible. Big projects and leading people both suit you.",
    aim: "To bring warmth", purpose: "You are here to bring warmth and to help other people grow in it.",
  },
  20: {
    title: "Work that feels like a calling", best: "You feel it when something is meant for you. You are also a strong link between the people in your family.",
    lesson: "Making peace with family", watch: "You may carry an old family hurt that started before you did.",
    tryThis: "Ask an older relative for one story you have never heard.",
    love: "Family is part of love for you, whether it is the one you came from or the one you make.",
    money: "A job may pay well and still feel wrong if you don't believe in it. You do your best work when you do.",
    aim: "To answer the call", purpose: "You are here to answer what calls you and to help a family heal.",
  },
  21: {
    title: "A big, open world", best: "You feel at home with all kinds of people. You think about the whole world when other people think about the street.",
    lesson: "Being at home where you are", watch: "You may believe that real life is going to start somewhere else.",
    tryThis: "Go somewhere within an hour of home that you have never been.",
    love: "You can love across distance and difference. You need room to move, and somebody who likes hearing about it.",
    money: "Money can come from far away, through travel, the internet or big groups of people.",
    aim: "To connect people", purpose: "You are here to connect people who might never have met.",
  },
  22: {
    title: "Free to be yourself", best: "You don't need much to feel alive. You try things, and you make other people braver.",
    lesson: "Being free and still showing up", watch: "You may leave when something gets heavy, even when it was worth staying for.",
    tryThis: "Keep one promise to yourself every day this week, even a tiny one.",
    love: "You need love with an open door. You stay the longest with people who don't try to hold you down.",
    money: "You earn best when nobody is watching the clock. Keep the bills simple so that your freedom stays cheap.",
    aim: "To live freely", purpose: "You are here to live freely and to remind people that they can too.",
  },
};

export interface SpotWords { title: string; text: string }

/** The first number of the karmic tail. Only these seven can be first. */
export const PAST_WORDS: Record<number, SpotWords> = {
  3: { title: "A life of caring for others", text: "You may have been a mother, a nurse or the one who fed the whole house. A lot of lives grew because you were there." },
  6: { title: "A life built around love", text: "Love may have decided most things in that life. You knew what it was to choose somebody, and to be chosen." },
  9: { title: "A quiet, private life", text: "You may have lived away from the crowd, as a scholar, a healer or a keeper of some lonely place. You knew a lot, and you said very little." },
  12: { title: "A life of giving things up", text: "You may have given up something you wanted so that other people could have what they needed. You did it without making a fuss." },
  15: { title: "A life of big wants", text: "You may have lived near money, power or beauty, and wanted more of it. You knew exactly how to get people to say yes." },
  18: { title: "A life of secrets and dreams", text: "You may have been the one people came to at night with questions they couldn't ask in daylight. You knew things that you kept to yourself." },
  21: { title: "A very big world", text: "You may have run a household, a business or a whole town. People came to you with everything, and you were proud of holding it all together." },
};

/** The middle number: what may still be showing up today. */
export const NOW_WORDS: Record<number, SpotWords> = {
  3: { title: "Looking after everyone", text: "You may notice what everybody needs before they say it. Your own needs can end up at the bottom of the list." },
  4: { title: "Always in charge", text: "You may take over before anyone asks you to. Resting can feel hard while something is still unfinished." },
  5: { title: "Wanting to get it right", text: "You may care a lot about rules and about doing things properly. It can be hard to relax when somebody else is doing it differently." },
  6: { title: "Wanting to be liked", text: "You may say yes to keep the peace. A choice can take you a long time when somebody might be disappointed." },
  7: { title: "Hard to slow down", text: "You may feel best when you are on your way somewhere. Sitting still can make you restless." },
  8: { title: "Keeping things fair", text: "You may notice right away when something isn't even. It can stay on your mind for days." },
  9: { title: "Handling it alone", text: "You may tell people you are fine and then go and work it out by yourself. Asking for help can feel strange." },
  10: { title: "Waiting for the right time", text: "You may feel that life happens in lucky and unlucky stretches. It can be hard to act when you aren't sure which one you are in." },
  12: { title: "Putting yourself last", text: "You may give your time away and then wonder where it went. Saying what you want can feel selfish, even when it's small." },
  13: { title: "Always ready for change", text: "You may expect things to end, so you keep one foot out the door. New starts feel easier to you than long middles." },
  14: { title: "All or nothing", text: "You may go all in for a while and then stop completely. The people close to you may never know which week it is." },
  15: { title: "Wanting a lot", text: "You may feel your wants very strongly. When something catches you, it can be hard to think about anything else." },
  16: { title: "Bracing for a surprise", text: "You may stay ready for something to go wrong. Good news can take a while to sink in." },
  17: { title: "Hiding your talent", text: "You may have a gift that you brush off when people bring it up. Compliments can make you want to leave the room." },
  18: { title: "Worrying ahead of time", text: "You may lie awake with things that haven't happened. Your imagination works hard, and it works late." },
  19: { title: "Being the bright one", text: "You may feel that people expect you to be cheerful. It can be lonely to have a bad day." },
  20: { title: "Carrying family things", text: "You may feel responsible for how your family gets along. Old stories at home can still get to you." },
  22: { title: "Needing room", text: "You may feel trapped sooner than other people do. A full calendar can make you want to disappear for a while." },
};

/** The last number: what this life is traditionally read as teaching. */
export const LEARN_WORDS: Record<number, SpotWords> = {
  3: { title: "Being taken care of too", text: "You learn to receive care as easily as you give it. Rest and pleasure are part of a good life, and you get to have them." },
  4: { title: "Leading without gripping", text: "You learn to be in charge in a way that lets other people breathe. A good plan can have some room in it." },
  5: { title: "Finding your own beliefs", text: "You learn to keep the traditions that mean something to you and to let the others go. Then you pass on what is left." },
  6: { title: "Choosing love on purpose", text: "You learn to pick what you love, and to stand by it even if somebody doesn't agree." },
  7: { title: "Going after what you want", text: "You learn to choose a direction for yourself and to keep going. Winning feels different when the goal is your own." },
  8: { title: "Making things right", text: "You learn to be fair to yourself as well as to everyone else. Some old scores get to be finished." },
  9: { title: "Trusting your own wisdom", text: "You learn that you already know a lot, and that sharing it won't cost you your peace." },
  10: { title: "Letting things run without you", text: "You learn that some good things keep going without your hand on them, and that you can enjoy them when they do." },
  11: { title: "Being strong and gentle", text: "You learn to use your strength without wearing yourself out. A soft voice can carry a lot of weight." },
  12: { title: "Giving without losing yourself", text: "You learn to help because you want to, and to stop when you are empty. The people who love you will understand." },
  13: { title: "Letting things change", text: "You learn that an ending can make room for you. You don't have to carry every version of your life at once." },
  14: { title: "Taking your time", text: "You learn that slow is allowed. A little every day takes you further than one big push." },
  15: { title: "Enjoying it without needing it", text: "You learn to want things and still sleep well without them. That is when they get to be fun." },
  16: { title: "Starting over with less fear", text: "You learn that you can lose a plan and still be all right. What you build after that tends to last." },
  17: { title: "Letting people see your gift", text: "You learn to put your talent where people can find it. It was meant to be used." },
  18: { title: "Making friends with the dark", text: "You learn that a fear gets smaller once you look at it. Your imagination is a gift when you give it something to make." },
  19: { title: "Letting yourself be happy", text: "You learn that joy doesn't have to be earned first. You can be bright on the good days and still be loved on the others." },
  20: { title: "Making peace at home", text: "You learn to understand the people you came from, and to keep the parts of them that you love." },
  21: { title: "Belonging to the whole world", text: "You learn that there is room for you in it. The walls you grew up inside don't have to go with you." },
  22: { title: "Being free", text: "You learn that you are allowed to walk out into the open. Freedom gets easier when you don't have to explain it to anyone." },
};

/** The 26 karmic tails a birthday can have. `line` finishes the sentence "Your numbers read your past life as one where ...". */
export const TAIL_WORDS: Record<string, { line: string; story: string }> = {
  "3-7-22": { line: "you couldn't leave", story: "You took care of what was in front of you while the road went by outside. You promised yourself that next time you would go." },
  "3-13-10": { line: "a door closed too soon", story: "Something you had cared for ended before you were ready. You never got to see how the rest of it would have gone." },
  "3-22-19": { line: "you waited for joy", story: "You looked after other people's happiness and hoped that yours would come later. This time it gets to come now." },
  "6-5-17": { line: "you hid your talent", story: "You had a real gift, and people around you had firm ideas about how you should live. You kept the peace, and you kept the gift to yourself." },
  "6-8-20": { line: "love split a family", story: "You chose someone or something that your family couldn't accept. Both sides thought they were right, and nobody said sorry." },
  "6-14-8": { line: "you kept the peace", story: "You stood between two people who couldn't agree, and you loved both of them. You did what you could to keep it even." },
  "6-17-11": { line: "you gave up a dream for love", story: "You had the talent and the energy for something big. You put it down for somebody, and you wondered about it for years." },
  "6-20-14": { line: "you were torn between two homes", story: "One family raised you and another one needed you. You spent that life going back and forth between them." },
  "9-3-21": { line: "your world was very small", story: "You lived inside a few walls and a lot of rules, and you kept them for other people as well. You always wondered what was past the hill." },
  "9-9-18": { line: "you kept other people's secrets", story: "People trusted you with things they told nobody else. You carried them so carefully that nobody knew how heavy they were." },
  "9-12-3": { line: "you waited for someone", story: "You kept a light on for a person who was gone a long time. You learned to live by yourself, and you were good at it." },
  "9-15-6": { line: "love stayed a daydream", story: "You had a lovely picture of love in your head, and real people never quite matched it. You held on to the picture." },
  "9-18-9": { line: "you lived with your thoughts", story: "You went looking for answers a long way from everybody else. You found some of them, and there was nobody there to tell." },
  "12-16-4": { line: "you lost your place", story: "You had a position, a home or a name that people knew, and then it was gone. You gave up more than anybody saw." },
  "12-19-7": { line: "you fought for other people", story: "You went where you were sent and you were brave about it. The cause belonged to somebody else, and so did the credit." },
  "15-5-8": { line: "you broke the rules for love", story: "You wanted something that the people around you said you couldn't have. You went after it anyway, and you had to answer for it." },
  "15-8-11": { line: "you had to fight to be heard", story: "You were strong and you had a temper, and people learned to be careful around you. Most of the time you were protecting something." },
  "15-20-5": { line: "you were the rebel", story: "You questioned your family, your teachers and everybody else in charge. Some of what you said turned out to be right." },
  "18-3-12": { line: "you carried a private sadness", story: "You looked after people while something hurt that you never talked about. They thought you were fine." },
  "18-6-6": { line: "you loved somebody too much", story: "You would have done almost anything to keep one person close. It was hard to tell where they ended and you began." },
  "18-6-15": { line: "you knew how to get your way", story: "You understood what people wanted, and you used it. It worked, and you were never quite sure who loved you for yourself." },
  "18-9-9": { line: "you knew more than you said", story: "You were a healer, a reader of signs or someone who people whispered about. You learned to keep it quiet to stay safe." },
  "21-4-10": { line: "everybody leaned on you", story: "You answered for a lot of people, and you rarely got to put them down. You were tired, and you didn't tell anyone." },
  "21-7-13": { line: "you were always moving on", story: "You crossed a lot of ground and left a lot of places. You got very good at saying goodbye." },
  "21-10-7": { line: "you went where life took you", story: "The world was wide and you let it carry you from one place to the next. You saw a lot, and you rarely picked the road yourself." },
  "21-10-16": { line: "you gave your life to a belief", story: "You belonged to something bigger than you, and you followed it a long way from home. When it changed, you had to find out who you were without it." },
};
