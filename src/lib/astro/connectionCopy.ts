/**
 * What each link between two people's charts means for the two of them.
 *
 * The old copy had one stock sentence for any link it had no text for, which
 * covered every lunar node, Chiron, Vertex and Lilith contact, so two
 * different links printed the same line with the names swapped. Here every pair
 * has its own text for an easy angle, a hard angle and a conjunction, and the
 * text says which of the two people does what.
 *
 * Writing rules: full sentences, no astrology words in the meaning itself, no
 * fate or certainty, and nothing that only suits a couple outside
 * PARTNER_COPY, because the same lines are read about parents and children.
 *
 * Tokens. A is the person whose chart holds the first body named in the key,
 * B the person who holds the second. "you" is always the reader.
 *   {A}            you / Sam            {A's}          your / Sam's
 *   {A:want|wants} verb for that person {A:they}       you / they
 *   {A:them}       you / them           {A:their}      your / their
 *   {we}           you and Sam          {other}        Sam (either direction)
 */

/** Easy: trine or sextile. Hard: square or opposition. Meet: conjunction. */
export type LinkKind = "easy" | "hard" | "meet" | "south";

interface PairCopy {
  /** Lowercase noun phrase. Has to read after "around …" and work as a heading. */
  topic: string;
  easy: string;
  hard: string;
  meet: string;
  /** Lunar node pairs only: the body sits on the South Node. */
  south?: string;
}

// ───────────────────────── Planet to planet ─────────────────────────

const PLANETS: Record<string, PairCopy> = {
  "Sun|Sun": {
    topic: "who you each are",
    easy: "{we} go after life in a similar way, so your choices rarely need much explaining to each other.",
    hard: "{we} each have a strong sense of how things should be done, and those two ways often differ. Taking turns with the lead keeps small choices from becoming contests.",
    meet: "{we} are a lot alike at the core, so you recognize yourselves in each other. You may share blind spots too, and a third opinion can help with big decisions.",
  },
  "Moon|Sun": {
    topic: "feeling understood",
    easy: "{B} {B:feel|feels} encouraged around {A}, and {A} {A:feel|feels} looked after in return. Much of the support between you happens without anyone having to ask.",
    hard: "What {B} {B:want|wants} to do and what {A} {A:need|needs} to feel settled can pull against each other, often over ordinary things like how to spend a free day. Saying the need out loud early helps.",
    meet: "Being around each other can feel like being at home, because {B's} way of being and {A's} feelings sit so close together. A bad mood on one side spreads quickly to the other.",
  },
  "Mercury|Sun": {
    topic: "being heard",
    easy: "{A} can put into words what {B} {B:are|is} trying to do, so {B} {B:feel|feels} heard. Planning something together usually goes quickly.",
    hard: "A passing comment from {A} can sound to {B} like a judgment. Asking \"did you mean that the way I heard it?\" clears up most of it.",
    meet: "{A} often {A:say|says} what {B} {B:are|is} already thinking, which makes talking easy. It can leave little room for a different opinion, so ask for one on purpose.",
  },
  "Sun|Venus": {
    topic: "appreciation",
    easy: "{B} {B:like|likes} who {A} {A:are|is} and {B:show|shows} it, through compliments, small gifts or time together. {A} can relax around that kind of welcome.",
    hard: "{A} {A:want|wants} to be admired while {B} {B:want|wants} things to stay pleasant, so a real complaint can go unsaid for a long time. Raising small ones early keeps them small.",
    meet: "{B} {B:enjoy|enjoys} {A's} company, and {A} can feel it, which makes this one of the warmest links two charts can have. It's tempting to skip a hard talk because things feel so nice.",
  },
  "Mars|Sun": {
    topic: "getting things done",
    easy: "{A} {A:give|gives} {B} a push at the right moment, and {B} {B:give|gives} {A} something worth working toward. You're a good pair for a project with a deadline.",
    hard: "{A} can come across as pushy to {B}, and {B} can come across as bossy to {A}. Deciding who is in charge of what, before you start, prevents most of the arguments.",
    meet: "{A's} energy goes straight to {B's} sense of purpose, so you spur each other on. It can turn competitive, and a shared goal gives that somewhere useful to go.",
  },
  "Jupiter|Sun": {
    topic: "confidence",
    easy: "{A} {A:believe|believes} in {B}, and {B} {B:take|takes} bigger chances because of it. Good news feels better when you share it with each other.",
    hard: "{A} {A:encourage|encourages} {B} to go bigger, sometimes past what the time or money allows. Agree on a limit first and the enthusiasm stays fun.",
    meet: "{A} {A:see|sees} what {B} could become and {A:say|says} so often. The encouragement is real, and so is the chance of promising more than either of you can do.",
  },
  "Saturn|Sun": {
    topic: "responsibility",
    easy: "{A} {A:help|helps} {B} stick with what matters, and {B} {B:trust|trusts} that help because it's steady. This is a link that tends to hold up over years.",
    hard: "{A's} advice can sound like disapproval, and {B} can start to feel tested. Pointing out what {B} {B:do|does} well, as often as what needs fixing, changes the tone.",
    meet: "{A} {A:take|takes} {B} seriously and {A:expect|expects} a lot in return. That can build real trust, and it can also feel heavy, so make room for praise and for time off.",
  },
  "Sun|Uranus": {
    topic: "trying new things",
    easy: "{B} {B:bring|brings} {A} new ideas and {B:make|makes} it feel safe to do something out of character. Time together rarely settles into a routine.",
    hard: "{B} {B:change|changes} plans in ways that leave {A} unsure where things stand. A short heads-up before a change goes a long way.",
    meet: "{B} {B:wake|wakes} up a less predictable side of {A}. It's exciting, and it can be tiring, so keep a few plans that never move.",
  },
  "Neptune|Sun": {
    topic: "seeing the best in each other",
    easy: "{A} {A:see|sees} the best in {B}, and {B} often {B:try|tries} to live up to it. Music, faith, art or helping someone together brings you closer.",
    hard: "{A} can picture a version of {B} that isn't quite real, which sets both of you up for disappointment. Asking direct questions helps more than guessing.",
    meet: "Kindness comes easily between you, because {A} {A:look|looks} at {B} with a lot of imagination. The facts can get blurry, so check what was actually said or agreed.",
  },
  "Pluto|Sun": {
    topic: "who has the final say",
    easy: "{A} {A:notice|notices} strengths in {B} that other people miss, and {A:push|pushes} {B} to use them. Over time it can change what {B} {B:think|thinks} is possible.",
    hard: "{A} can seem set on changing things about {B}, and {B} {B:push|pushes} back to stay in charge. Leaving each person the final say over their own life takes the pressure down.",
    meet: "{A} {A:have|has} a strong effect on {B}, for better and for worse. Keep an eye on who makes the decisions, and share them out on purpose.",
  },
  "Moon|Moon": {
    topic: "reading each other's moods",
    easy: "{we} calm down in similar ways, so each of you can usually tell what the other needs on a bad day.",
    hard: "What comforts one of you can wear on the other. Asking \"do you want company or quiet?\" saves a lot of hurt feelings.",
    meet: "{we} react to things in much the same way, so you feel understood quickly. When you're both low at once, plan on someone outside the two of you for support.",
  },
  "Mercury|Moon": {
    topic: "talking about feelings",
    easy: "{A} can find words for what {B} {B:are|is} feeling, so hard subjects get talked about. {B} can say something half-formed and still be understood.",
    hard: "{A} {A:look|looks} for a solution while {B} still {B:want|wants} to be heard, and both of you can walk away frustrated. Ask first whether it's time to listen or time to fix.",
    meet: "What {A} {A:think|thinks} and what {B} {B:feel|feels} run along the same lines, so talks go deep quickly. The same worry can get talked over many times, so decide together when you're done with it for the day.",
  },
  "Moon|Venus": {
    topic: "affection",
    easy: "The way {B} {B:show|shows} care, with a kind word, a favorite meal or a hug, is the way {A} {A:like|likes} to receive it. Small everyday kindnesses do a lot here.",
    hard: "{B} can show care in a way that {A} {A:miss|misses}, such as planning something fun when {A} {A:want|wants} a quiet night in. Tell each other which gestures count most.",
    meet: "{B's} warmth reaches {A} right away, and being cared for feels simple between you. You may both avoid upsetting each other, so say the awkward thing kindly and soon.",
  },
  "Mars|Moon": {
    topic: "handling strong feelings",
    easy: "{A} {A:stand|stands} up for {B}, and {B} {B:notice|notices} when {A} {A:are|is} running low. You look after each other in active, practical ways.",
    hard: "{A} {A:move|moves} fast and {A:speak|speaks} bluntly, and {B} can feel hurt before {A} {A:realize|realizes} it. A short pause before answering protects both of you.",
    meet: "{A} {A:stir|stirs} up strong feelings in {B}, both protective ones and angry ones. Arguments pass more quickly when {A} {A:slow|slows} down and {B} {B:say|says} what hurt.",
  },
  "Jupiter|Moon": {
    topic: "hope on hard days",
    easy: "{A} {A:lift|lifts} {B's} mood and {A:make|makes} problems look smaller. {B} {B:feel|feels} safe enough to hope for more.",
    hard: "{A} may try to cheer {B} up when {B} {B:want|wants} the problem taken seriously. Hearing the worry out first makes the encouragement easier to accept.",
    meet: "{A} {A:make|makes} {B's} feelings bigger, which is lovely on a good day and a lot on a bad one. Meals, treats and spending can run over, so set a loose budget together.",
  },
  "Moon|Saturn": {
    topic: "feeling safe",
    easy: "{B} {B:do|does} what {B:they} said {B:they} would, and that steadiness helps {A} relax. Trust grows slowly here and tends to last.",
    hard: "{B} can go quiet or practical just when {A} {A:need|needs} warmth, and {A} may stop asking. A clear request, like a hug or ten minutes of listening, is easier for {B} to answer.",
    meet: "{B} {B:bring|brings} structure to {A's} emotional life, which can feel like safety or like being held at arm's length. Kind words said out loud keep it on the warm side.",
  },
  "Moon|Uranus": {
    topic: "closeness and space",
    easy: "{B} {B:give|gives} {A} room to feel whatever comes up, without needing it to make sense. You can be apart for a while and pick up where you left off.",
    hard: "{A} {A:count|counts} on a regular rhythm, and {B} {B:break|breaks} it without meaning to. One fixed call or meal a week gives {A} something to rely on.",
    meet: "{B} {B:surprise|surprises} {A}, and feelings between you can change quickly. Tell each other when distance is only a need for space, so it isn't taken as rejection.",
  },
  "Moon|Neptune": {
    topic: "sensing how the other feels",
    easy: "{B} {B:pick|picks} up on {A's} mood before anything is said, and {A} {A:feel|feels} gently looked after. Quiet time together can be as good as talking.",
    hard: "{A} can assume {B} already {B:know|knows} what's wrong, while {B} {B:guess|guesses} at something else. Naming the feeling in one sentence clears up most of the confusion.",
    meet: "You take in each other's moods so easily that it can be hard to tell whose feeling is whose. Some time alone helps {A} sort it out.",
  },
  "Moon|Pluto": {
    topic: "deep trust",
    easy: "{A} can tell {B} things that are hard to say to anyone else, and {B} {B:keep|keeps} them safe. Going through something difficult tends to bring you closer.",
    hard: "{B} can want more reassurance or more detail than {A} {A:feel|feels} like giving, and old hurts get stirred up. Jealousy is easier to handle when it's named early.",
    meet: "The feelings between you run strong, and {A} may find it hard to be casual with {B}. Keep other friendships and interests going, so that neither of you has to be everything to the other.",
  },
  "Mercury|Mercury": {
    topic: "everyday conversation",
    easy: "{we} think at a similar pace, so jokes land and directions rarely need repeating.",
    hard: "{we} explain things differently, and one of you may want the whole story while the other wants the short version. Repeat back what you heard before you act on it.",
    meet: "{we} think so much alike that you finish each other's sentences. Write down who agreed to do what, because you may each assume the other one has it.",
  },
  "Mercury|Venus": {
    topic: "kind words",
    easy: "{A} {A:say|says} things in a way {B} {B:enjoy|enjoys} hearing, and {B} {B:make|makes} it easy for {A} to open up. Notes, texts and compliments go a long way.",
    hard: "{A} can sound blunter than {A:they} meant to, and {B} may say \"it's fine\" when it isn't. Ask once more, gently, when {B} {B:go|goes} quiet.",
    meet: "Talking is one of the nicest parts of this connection, because {A's} words and {B's} warmth go so well together. Be sure to cover the practical details too.",
  },
  "Mars|Mercury": {
    topic: "debate and decisions",
    easy: "{B} {B:come|comes} up with the idea and {A} {A:get|gets} it moving, so decisions don't drag on. You can disagree out loud and still be on good terms afterward.",
    hard: "{A} can turn a discussion into an argument by pushing for an answer, and {B} can keep it going by correcting the details. Take a break once voices rise.",
    meet: "Your talks are quick and lively, because {A} {A:act|acts} on what {B} {B:say|says} almost right away. Sharp words come out quickly too, so save big decisions for a calm moment.",
  },
  "Jupiter|Mercury": {
    topic: "learning together",
    easy: "{A} {A:see|sees} the bigger picture and {B} {B:fill|fills} in the details, so you teach each other a lot. Trips, classes and long talks suit you.",
    hard: "{A} can promise a lot in general terms while {B} {B:wait|waits} for the specifics. Put the dates and the costs in writing before you both say yes.",
    meet: "Ideas grow quickly when you talk, and you may plan three things in one evening. Pick one and finish it before starting the next.",
  },
  "Mercury|Saturn": {
    topic: "serious talks",
    easy: "{B} {B:help|helps} {A} turn a loose thought into a plan that works. You can talk about money, family or work without it becoming a fight.",
    hard: "{B} can shut an idea down before {A} {A:have|has} finished explaining it, and {A} may stop sharing. Try hearing the whole idea before naming the problems.",
    meet: "You talk carefully and mean what you say, which suits big decisions. Set aside time to be silly, because conversations can start to feel like meetings.",
  },
  "Mercury|Uranus": {
    topic: "new ideas",
    easy: "{B} {B:hand|hands} {A} ideas that {A:they} would never have found alone, and you both enjoy a conversation that wanders.",
    hard: "{B} {B:jump|jumps} to a new subject while {A} {A:are|is} still on the last one, so things get missed. Finish one topic before opening the next, especially for plans that involve other people.",
    meet: "Talking with each other is quick and full of surprises. {A} may need time alone afterward to decide which of the ideas to keep.",
  },
  "Mercury|Neptune": {
    topic: "hunches and hints",
    easy: "{A} can put {B's} vague hunches and daydreams into words. You're good company for anything creative, like writing, music or planning a space.",
    hard: "{B} {B:hint|hints} and {A} {A:take|takes} it literally, so you can leave the same talk with two versions of it. A quick text to confirm plans helps.",
    meet: "You often understand each other without finishing the thought, which is good for stories and less good for schedules. Confirm times, prices and promises in writing.",
  },
  "Mercury|Pluto": {
    topic: "honest talks",
    easy: "{B} {B:ask|asks} the question that gets to the point, and {A} {A:feel|feels} able to answer it truthfully. You can work through problems that other people avoid.",
    hard: "{B} can press for an answer until it feels like questioning, and {A} may respond by holding things back. It helps when {A} can come back to it later.",
    meet: "Small talk rarely lasts between you, because {B} {B:go|goes} straight to what's underneath. A quick \"is now a good time?\" helps before a heavy one.",
  },
  "Venus|Venus": {
    topic: "taste and fun",
    easy: "{we} like a lot of the same things, from food to how a home should feel, so free time together is easy to plan.",
    hard: "{we} enjoy different things and show care differently, so a gift or a plan can miss. Keep a running list of what each of you actually likes.",
    meet: "{we} share taste and ways of showing care, so being together is pleasant from the start. You may both put off money talks and chores, so set a time for them.",
  },
  "Mars|Venus": {
    topic: "doing things together",
    easy: "{A} {A:get|gets} things started and {B} {B:make|makes} them enjoyable, so doing something together usually beats talking about it.",
    hard: "{A} {A:push|pushes} ahead while {B} {B:want|wants} everyone to be comfortable first, so the timing gets awkward. Take turns choosing the pace.",
    meet: "{A's} energy and {B's} warmth bring out the best in each other, and you're rarely bored. Small irritations come up fast and pass fast.",
  },
  "Jupiter|Venus": {
    topic: "enjoying life",
    easy: "{A} {A:make|makes} ordinary plans feel like an occasion, and {B} {B:make|makes} sure everyone enjoys them. You're generous with each other and don't keep score.",
    hard: "You have fun together and can overdo it, with spending, food or promises. {B} may also say yes to {A} to keep the peace, so check that it's a real yes.",
    meet: "Treating each other comes naturally, and people like being around the two of you. Decide together what you can afford before the treats add up.",
  },
  "Saturn|Venus": {
    topic: "commitment",
    easy: "{A} {A:show|shows} care by staying and helping, and {B} {B:value|values} that more over time. Promises between you tend to be kept.",
    hard: "{A} can hold back affection or praise, and {B} may start to doubt where things stand. A few warm words from {A} matter more than {A:they} might think.",
    meet: "{A} {A:take|takes} this bond seriously, and {B} {B:feel|feels} it, sometimes as security and sometimes as duty. Keep doing things together that serve no purpose at all.",
  },
  "Uranus|Venus": {
    topic: "keeping things fresh",
    easy: "{A} {A:bring|brings} surprises that {B} {B:enjoy|enjoys}, and neither of you needs the other to follow a script.",
    hard: "{A} {A:come|comes} close and then {A:need|needs} distance, which leaves {B} guessing. Agreeing on what stays the same, like a weekly dinner, makes the changes easier.",
    meet: "{A} {A:bring|brings} excitement to how {B} {B:connect|connects} with people, and this bond may not look like anyone else's. Decide your own rules and say them out loud.",
  },
  "Neptune|Venus": {
    topic: "gentleness",
    easy: "{A} {A:forgive|forgives} easily and {B} {B:respond|responds} with warmth, so you're gentle with each other. Beauty, music or giving to others is a good thing to share.",
    hard: "You can each see what you hope to see, and {B} may overlook something that bothers {B:them}. Talk about money, time and expectations directly.",
    meet: "{A} {A:put|puts} {B} on a pedestal and {B} {B:enjoy|enjoys} it, which makes for a sweet, dreamy bond. Let each other have ordinary faults too.",
  },
  "Pluto|Venus": {
    topic: "loyalty",
    easy: "{A} {A:are|is} deeply loyal to {B}, and {B} {B:bring|brings} out {A's} softer side. This bond can change what each of you expects from the people close to you.",
    hard: "{A} can want more of {B's} time or attention than {B} {B:have|has} to give, and jealousy can follow. Clear agreements about time, money and other friendships help.",
    meet: "The pull between you is strong, and {B} may find it hard to keep {A} at a distance. Make sure each of you can say no without it costing anything.",
  },
  "Mars|Mars": {
    topic: "energy and pace",
    easy: "{we} work at a similar pace, so sharing a job, a workout or a move feels natural.",
    hard: "{we} get angry in different ways and want to do things in a different order. Splitting the work so each of you runs your own part prevents most fights.",
    meet: "{we} go after things in the same way, which makes you a strong team and stubborn opponents. Point the energy at a task when a fight is starting.",
  },
  "Jupiter|Mars": {
    topic: "taking chances",
    easy: "{A} {A:say|says} \"go for it\" and {B} {B:do|does}, so you get each other to try things you'd skip alone.",
    hard: "{B} {B:act|acts} on {A's} enthusiasm before anyone has checked the details. Sleep on anything expensive or hard to undo.",
    meet: "You make each other braver, and plans can go from idea to action in a day. Someone should be in charge of asking what it costs.",
  },
  "Mars|Saturn": {
    topic: "hard work",
    easy: "{B} {B:help|helps} {A} pace the effort, and {A} {A:get|gets} {B} moving. Long projects suit the two of you.",
    hard: "{A} {A:want|wants} to start and {B} {B:want|wants} to be sure, so {A} can feel blocked and {B} can feel rushed. Agree on a start date and a few conditions, then stick to both.",
    meet: "{B} {B:put|puts} limits on {A's} energy, which can sharpen it or frustrate it. It works best when you set the rules together.",
  },
  "Mars|Uranus": {
    topic: "spur-of-the-moment plans",
    easy: "{B} {B:suggest|suggests} something unusual and {A} {A:are|is} already putting shoes on. You handle sudden changes well together.",
    hard: "You set each other off quickly, and a small annoyance can become a loud one within minutes. Step away for ten minutes before answering.",
    meet: "There's a lot of restless energy between you, good for adventures and risky when either of you is angry. Sports, travel or building something gives it a place to go.",
  },
  "Mars|Neptune": {
    topic: "following through",
    easy: "{B} {B:have|has} the vision and {A} {A:take|takes} the first step, so a dream gets a real start. Helping a cause or making something together suits you.",
    hard: "{A} can feel like {A:their} effort disappears, because {B} {B:change|changes} the picture or {B:avoid|avoids} saying no. Agree on a clear yes or no before the work starts.",
    meet: "{A} {A:work|works} hard for what {B} {B:believe|believes} in. Check now and then that it's still something {A} {A:want|wants} too.",
  },
  "Mars|Pluto": {
    topic: "willpower",
    easy: "You both keep going after other people would quit, and you trust each other in a crisis.",
    hard: "Arguments can become about winning, and neither of you likes to give in. Agree on what's off limits in a fight while you're both calm.",
    meet: "Very little stops the two of you when you want the same thing. When you don't, slow down and give each other a way to back out with dignity.",
  },
  "Jupiter|Jupiter": {
    topic: "what you hope for",
    easy: "{we} hope for similar things, so it's easy to agree on a trip, a plan or a cause worth your time.",
    hard: "{we} have different ideas about what's worth believing in or spending on. Ask what the other person hopes for before deciding for both of you.",
    meet: "{we} are optimistic about the same things and talk each other into saying yes. Someone has to be the one who checks the calendar.",
  },
  "Jupiter|Saturn": {
    topic: "risk and caution",
    easy: "{A} {A:bring|brings} the hope and {B} {B:bring|brings} the plan, so your goals tend to be both big and realistic.",
    hard: "{A} {A:say|says} yes quickly while {B} {B:look|looks} for what could go wrong. Give each big decision a fixed time to think, so that both views get heard.",
    meet: "You balance hope with caution, and decisions can take a while. Set a deadline, because you could weigh the options for months.",
  },
  "Jupiter|Uranus": {
    topic: "freedom",
    easy: "You give each other permission to change course, and you both like a sudden opportunity.",
    hard: "You both resist being tied down, so plans stay open until the last minute. Choose the few commitments that other people depend on and keep those.",
    meet: "You both want to say yes when an unexpected chance comes up. Keep some savings aside so you can.",
  },
  "Jupiter|Neptune": {
    topic: "faith and meaning",
    easy: "You share a hopeful view of people, and you may enjoy faith, art or volunteering together.",
    hard: "You can talk each other into something that sounds wonderful and isn't practical. Ask someone down-to-earth to look it over.",
    meet: "You dream well together and can lose track of the details. Choose one shared hope and give it a budget and a date.",
  },
  "Jupiter|Pluto": {
    topic: "ambition",
    easy: "{B} {B:add|adds} determination to {A's} big goals, and you can accomplish a lot as a team.",
    hard: "You both have strong ideas about how to succeed, and it can turn into a contest over who's right. Agree on the goal first and let each person choose their own method.",
    meet: "You want big things and encourage each other to go after them. Make sure that rest and other people get a share of your time.",
  },
  "Saturn|Saturn": {
    topic: "long-term plans",
    easy: "{we} take the same things seriously, so shared responsibilities feel fairly divided.",
    hard: "{we} learned different rules about work, money and duty. Explain where a rule comes from before asking the other person to follow it.",
    meet: "{we} are facing similar lessons about work and responsibility, which makes you patient with each other. Take turns being the one who relaxes first.",
  },
  "Saturn|Uranus": {
    topic: "rules and change",
    easy: "{B} {B:see|sees} a better way and {A} {A:make|makes} it workable, so changes actually stick.",
    hard: "{A} {A:like|likes} to keep what works and {B} {B:want|wants} to change it. Try the new way for a month, then decide together.",
    meet: "You keep renegotiating which rules are worth having. It's a useful habit when you talk about it before anyone breaks one.",
  },
  "Neptune|Saturn": {
    topic: "dreams and reality",
    easy: "{B} {B:help|helps} {A} turn a daydream into steps, and {A} {A:remind|reminds} {B} why the work matters.",
    hard: "{B} {B:point|points} out problems before {A} {A:have|has} finished imagining, which can discourage both of you. Start with what you like about the idea.",
    meet: "{A's} hopes run straight into {B's} realism, so dreams get tested early. The ones that pass are worth building.",
  },
  "Pluto|Saturn": {
    topic: "endurance",
    easy: "You both stay when things get hard, and you can rebuild something together after a setback.",
    hard: "You can both dig in, and a standoff can last for days. Decide ahead of time who reaches out first, and take turns.",
    meet: "You have a great deal of staying power together. Be careful that sticking it out doesn't replace fixing what's wrong.",
  },
  "Uranus|Uranus": {
    topic: "how you see change",
    easy: "{we} both welcome change, even if you picked up the habit at different times in history.",
    hard: "{we} grew up with different ideas of what counts as freedom, so what feels normal to one of you can feel strange to the other.",
    meet: "{we} share an outlook on freedom and change that's common to people born when you were.",
  },
  "Neptune|Neptune": {
    topic: "ideals",
    easy: "{we} hold ideals from different generations, and those ideals get along well.",
    hard: "{we} were raised on different hopes about the world, and it shows in talk about faith, art or politics. Be curious about where the other person's ideals come from.",
    meet: "{we} share the music, ideals and worries of people born around the same time. Nearly everyone your age has this link.",
  },
  "Pluto|Pluto": {
    topic: "what your generations lived through",
    easy: "{we} belong to generations that deal with upheaval in compatible ways, which gives you common ground in a crisis.",
    hard: "Your generations learned different lessons about power and trust, so you may disagree about authority or privacy.",
    meet: "{we} faced the same big changes in the world at about the same age. It's true of most people in your generation, so give more weight to the other links.",
  },
  "Neptune|Uranus": {
    topic: "the future",
    easy: "You like imagining how things could be different, and {B's} unusual ideas give {A's} hopes somewhere to start.",
    hard: "Plans can shift or fade, because {A} {A:leave|leaves} things open and {B} {B:rethink|rethinks} them. Hold on to one firm date at a time.",
    meet: "You share a taste for the unusual and the idealistic. Many people your ages do, so it works in the background.",
  },
  "Neptune|Pluto": {
    topic: "unspoken beliefs",
    easy: "You tend to trust each other's instincts about people. Whole generations share this link, so it's a quiet one.",
    hard: "Each of you may sense that something is being left unsaid. Asking directly works better than watching for clues.",
    meet: "You share a curiosity about what lies beneath the surface, such as dreams, psychology or family secrets.",
  },
  "Pluto|Uranus": {
    topic: "big changes",
    easy: "You help each other through major changes, like a move or a new career, without trying to control how it turns out.",
    hard: "Change between you can arrive all at once, after a long buildup. Bring up what isn't working while it's still small.",
    meet: "You both want to clear out what isn't working and start over. Agree on what you're keeping before you begin.",
  },
};

/** Couples only: the few pairs astrologers read as attraction. */
const PARTNER_COPY: Record<string, PairCopy> = {
  "Mars|Venus": {
    topic: "attraction",
    easy: "The attraction between you comes easily. {A} {A:make|makes} the first move, {B} {B:enjoy|enjoys} it, and affection tends to stay playful over the years.",
    hard: "The attraction is strong and the timing is often off, with {A} ready to go when {B} {B:want|wants} tenderness first. Saying kindly what you're in the mood for helps both of you.",
    meet: "Attraction is one of the strongest parts of this bond, and it's a link astrologers look for in couples. {A's} directness and {B's} affection feed each other.",
  },
  "Pluto|Venus": {
    topic: "intensity in love",
    easy: "{A} {A:love|loves} {B} wholeheartedly, and {B} {B:bring|brings} out {A's} softer side. Being together can change what each of you wants from love.",
    hard: "{A} can want more of {B's} time or attention than {B} {B:have|has} to give, and jealousy can follow. Clear agreements about time, money and friendships outside the relationship help.",
    meet: "The attraction runs deep, and it can be hard for either of you to stay casual. Make sure each of you can say no without it costing anything.",
  },
  "Neptune|Venus": {
    topic: "romance",
    easy: "{A} {A:bring|brings} imagination to romance and {B} {B:respond|responds} with warmth. Music, candlelight and small surprises mean a lot to both of you.",
    hard: "You can each fall for what you hope to see, and {B} may overlook something that bothers {B:them}. Talk about money, time and expectations directly.",
    meet: "{A} {A:put|puts} {B} on a pedestal and {B} {B:enjoy|enjoys} it, which makes for a sweet, dreamy romance. Let each other have ordinary faults too.",
  },
};

// ───────────────────────── Lunar nodes ─────────────────────────
// A holds the planet, B holds the nodes. "meet" is the planet on B's North
// Node, "south" is the planet on B's South Node.

const NODE: Record<string, PairCopy> = {
  Sun: {
    topic: "growing in confidence",
    easy: "Being around {A} makes it easier for {B} to grow into something new. {A's} example does a lot of the work.",
    hard: "{A's} way of doing things and the direction {B} {B:are|is} growing in don't line up, so {B} may feel torn between pleasing {A} and moving ahead. It's worth talking about before {B} {B:choose|chooses}.",
    meet: "{A} already {A:live|lives} some of what {B} {B:are|is} learning to do. Watching {A} can show {B} what the next step looks like.",
    south: "{A} {A:remind|reminds} {B} of who {B:they} used to be, which is comforting and very familiar. Try something new together now and then so that old roles don't take over.",
  },
  Moon: {
    topic: "growing through care",
    easy: "{A} {A:make|makes} {B} feel safe enough to take a step {B:they} would otherwise put off.",
    hard: "What {A} {A:need|needs} to feel settled can ask {B} to stay put, just as {B} {B:are|is} ready for a change. Small steps, announced ahead of time, are easier on {A}.",
    meet: "{A's} care helps {B} become more of who {B:they} {B:want|want} to be, and {A} may notice the change first.",
    south: "{A} can feel familiar to {B} in a way that's hard to explain. It's a comfort, and it can pull {B} back into old habits when life gets hard.",
  },
  Mercury: {
    topic: "growing through conversation",
    easy: "Talking with {A} helps {B} work out what to do next, and the advice usually fits.",
    hard: "{A's} questions and opinions can make {B} doubt a new direction. It helps when {A} {A:listen|listens} first and {A:comment|comments} later.",
    meet: "{A} {A:say|says} things that point {B} toward what's next, sometimes in an offhand remark.",
    south: "The two of you fall into conversation easily, as if you'd been having the same one for years. Ask each other something new.",
  },
  Venus: {
    topic: "growing through affection",
    easy: "{A's} affection gives {B} the confidence to grow, and {A} {A:enjoy|enjoys} seeing it happen.",
    hard: "{B} may hold back from a change to keep {A} happy. {A} can help by saying that a change of plans won't cost the relationship.",
    meet: "{A} {A:teach|teaches} {B} something about being valued, mostly by being kind at the right times.",
    south: "Affection between you feels comfortable and old, like a favorite coat. New experiences together keep it from getting stale.",
  },
  Mars: {
    topic: "growing through action",
    easy: "{A} {A:get|gets} {B} moving on goals that have been sitting for a while.",
    hard: "{A} can push {B} in a direction {B:they} didn't choose, and {B} {B:push|pushes} back. The help works better after a question about where {B} {B:want|wants} to go.",
    meet: "{A} {A:dare|dares} {B} to act, and it tends to be about something that matters to {B}.",
    south: "Old patterns of arguing or competing can come back between you. Notice when a fight sounds like one you've had before.",
  },
  Jupiter: {
    topic: "growing through encouragement",
    easy: "{A} {A:believe|believes} {B} can do it, and {A's} encouragement often comes with a practical opportunity.",
    hard: "{A} {A:offer|offers} {B} more options than anyone could use. Choosing one is a better use of {A's} help than trying them all.",
    meet: "{A} {A:open|opens} doors for {B}, through an introduction, a trip or a vote of confidence.",
    south: "{A's} generosity feels natural to {B}, and it can make staying comfortable a little too easy.",
  },
  Saturn: {
    topic: "growing through patience",
    easy: "{A} {A:help|helps} {B} grow in steps that last, by asking for follow-through.",
    hard: "{A's} caution can slow {B} down just when {B:they} {B:feel|feel} ready. Ask what the worry is, because part of it may be useful.",
    meet: "{A} {A:hold|holds} {B} to a higher standard, and {B} can grow because of it. Patience on both sides makes it go better.",
    south: "There's a sense of duty between you, as if you owe each other something. Check now and then whether it's still a choice.",
  },
  Uranus: {
    topic: "growing through change",
    easy: "{A} {A:shake|shakes} up {B's} routine in ways that turn out to help.",
    hard: "{A's} sudden changes can knock {B} off course. A little warning keeps {B} steady.",
    meet: "{A} {A:introduce|introduces} {B} to a way of living {B:they} hadn't considered, often quite suddenly.",
    south: "You're used to giving each other freedom, and {B} may drift when nobody asks {B:them} to commit.",
  },
  Neptune: {
    topic: "growing through imagination",
    easy: "{A} {A:help|helps} {B} trust {B:their} instincts about what comes next.",
    hard: "{A's} hopes for {B} can blur what {B} actually {B:want|wants}. It helps when {B} {B:describe|describes} the goal first.",
    meet: "{A} {A:inspire|inspires} {B} to aim for something more meaningful, maybe without realizing it.",
    south: "You share a dreamy, nostalgic feeling that's easy to get lost in. Enjoy the old photos and stories, and make new plans too.",
  },
  Pluto: {
    topic: "growing through honesty",
    easy: "{A} {A:give|gives} {B} the nerve to change something that has needed changing for years.",
    hard: "{A} can pressure {B} to change faster than {B:they} {B:want|want} to. {B} {B:get|gets} to set the pace.",
    meet: "{A} {A:bring|brings} out a stronger version of {B}, and some of those lessons are uncomfortable. {B} still {B:choose|chooses} what to keep.",
    south: "The same subject tends to come back between you, with strong feelings attached. Talk about what keeps repeating so that it can change.",
  },
};

// ───────────────────────── Chiron, Vertex, Lilith ─────────────────────────
// A holds the planet, B holds the point.

const CHIRON: Record<string, PairCopy> = {
  Sun: {
    topic: "an old insecurity",
    easy: "{A} {A:show|shows} {B} that an old insecurity doesn't have to run things, mostly by treating {B} as capable.",
    hard: "{A's} confidence can touch a place where {B} {B:feel|feels} not good enough. {A} may not notice, so {B} may need to say it.",
    meet: "{A} {A:see|sees} a part of {B} that was overlooked before, and being seen there can hurt and help at the same time.",
  },
  Moon: {
    topic: "comfort that was missing",
    easy: "{A} {A:comfort|comforts} {B} in a place where comfort was missing before.",
    hard: "{A's} moods can remind {B} of an old hurt. It helps when {A} {A:say|says} that {B} didn't cause them.",
    meet: "Tender feelings come up quickly here, and {A} may end up looking after a part of {B} that rarely gets any care.",
  },
  Mercury: {
    topic: "hard things to say",
    easy: "{A} {A:find|finds} gentle words for something {B} {B:have|has} trouble talking about.",
    hard: "An offhand comment from {A} can hit {B's} sorest spot. A quick apology does more good than an explanation.",
    meet: "You end up talking about things {B} usually {B:keep|keeps} private, and each talk makes the next one easier.",
  },
  Venus: {
    topic: "feeling lovable",
    easy: "{A's} kindness helps {B} feel worth caring about, including on bad days.",
    hard: "{B} may doubt that {A's} affection is real, because of how someone else acted before. Steady, ordinary kindness is the best answer.",
    meet: "{A} {A:care|cares} for {B} right where {B:they} {B:feel|feel} hardest to like, which can bring up tears and relief.",
  },
  Mars: {
    topic: "standing up for yourselves",
    easy: "{A} {A:back|backs} {B} up, and that makes it easier for {B} to speak up next time.",
    hard: "{A's} temper or hurry can hurt {B} more than {A} {A:expect|expects}. Lower the volume first and finish the talk after.",
    meet: "{A} {A:push|pushes} on a spot where {B} once felt powerless. Handled gently, it can help {B} feel strong there.",
  },
  Jupiter: {
    topic: "hope after a hurt",
    easy: "{A} {A:help|helps} {B} see an old hurt as something {B:they} learned from.",
    hard: "{A} can make light of something that still hurts {B}. Listening comes first here, and looking on the bright side can wait.",
    meet: "{A} {A:bring|brings} hope to something {B} had given up on.",
  },
  Saturn: {
    topic: "criticism and praise",
    easy: "{A} {A:give|gives} {B} the time and steadiness that healing takes.",
    hard: "{A's} criticism can sound to {B} like one {B:they} {B:have|have} heard many times before. Praise needs to come first, and more often.",
    meet: "{A} can help {B} face something hard, patiently and in stages. It can also feel strict, so keep checking how it's going.",
  },
  Uranus: {
    topic: "a new look at an old problem",
    easy: "{A} {A:offer|offers} {B} a different way to look at an old problem.",
    hard: "{A's} sudden exits or changes can stir up a fear of being left. A sentence like \"I'll be back at six\" helps {B}.",
    meet: "{A} can jolt {B} out of an old story about what's wrong with {B:them}.",
  },
  Neptune: {
    topic: "compassion",
    easy: "{A} {A:bring|brings} {B} compassion without asking for the whole story.",
    hard: "{A} may miss that {B} {B:are|is} hurting, or try to rescue {B} when {B:they} only {B:want|want} company.",
    meet: "{A} {A:feel|feels} {B's} old hurts almost as if they were shared. Both of you need time apart to recover.",
  },
  Pluto: {
    topic: "painful history",
    easy: "{A} {A:are|is} not afraid of the hard parts of {B's} past, and that helps {B} face them.",
    hard: "{A} may dig into a painful subject before {B} {B:are|is} ready. {B} can say \"not yet\" and mean it.",
    meet: "Old pain can come to the surface between you, and talking about it can change how {B} {B:carry|carries} it. A counselor is good company for the hardest parts.",
  },
};

const VERTEX: Record<string, PairCopy> = {
  Sun: {
    topic: "changes of direction",
    easy: "{A} {A:turn|turns} up at useful moments in {B's} life.",
    hard: "Knowing {A} asks {B} to rethink parts of {B:their} direction, and the timing isn't always convenient.",
    meet: "Knowing {A} may mark a before and an after in {B's} life.",
  },
  Moon: {
    topic: "being there for big moments",
    easy: "{B} {B:remember|remembers} how {A} made {B:them} feel at important times.",
    hard: "Big moments in {B's} life can stir up {A's} feelings too, and you may need different kinds of support.",
    meet: "{A} {A:are|is} often nearby when something important happens to {B}, and {A's} care is part of the memory.",
  },
  Mercury: {
    topic: "words that stay with you",
    easy: "A conversation with {A} can set {B} on a new track.",
    hard: "News or advice from {A} may arrive before {B} {B:are|is} ready to hear it.",
    meet: "Something {A} {A:say|says} may stay with {B} for years.",
  },
  Venus: {
    topic: "what each of you values",
    easy: "{A} {A:bring|brings} people, places or pleasures into {B's} life that turn out to matter.",
    hard: "This bond may ask {B} to sort out what {B:they} {B:value|value} most.",
    meet: "{B} may feel drawn to {A} for reasons that are hard to explain.",
  },
  Mars: {
    topic: "decisions that can't wait",
    easy: "{A} {A:nudge|nudges} {B} to act when a chance comes up.",
    hard: "{A} can force a decision {B} would have put off.",
    meet: "{A} {A:set|sets} things in motion for {B}, sometimes without meaning to.",
  },
  Jupiter: {
    topic: "open doors",
    easy: "Good opportunities can reach {B} through {A}.",
    hard: "{A} may open a door for {B} that comes with more than either of you expected.",
    meet: "{A} {A:widen|widens} {B's} world, through travel, study or new people.",
  },
  Saturn: {
    topic: "serious choices",
    easy: "{A} {A:are|is} steady company for {B} during big changes.",
    hard: "Major steps in {B's} life can come with {A's} doubts attached.",
    meet: "This bond tends to bring {B} a serious choice or a long commitment.",
  },
  Uranus: {
    topic: "surprises",
    easy: "{A} {A:bring|brings} {B} welcome surprises.",
    hard: "Life can change quickly for {B} around {A}, and it may take a while to catch up.",
    meet: "{A} {A:are|is} linked with sudden turns in {B's} life.",
  },
  Neptune: {
    topic: "coincidences",
    easy: "{A} {A:help|helps} {B} notice coincidences and follow a hunch.",
    hard: "{B} may have trouble telling what's real about a big moment that involves {A}.",
    meet: "There's something dreamlike for {B} about knowing {A}.",
  },
  Pluto: {
    topic: "changes that last",
    easy: "{A} {A:help|helps} {B} through changes that go deep.",
    hard: "This bond can bring up a change {B} {B:have|has} been resisting.",
    meet: "Knowing {A} may change {B} in ways that last.",
  },
};

const LILITH: Record<string, PairCopy> = {
  Sun: {
    topic: "being too much for other people",
    easy: "{A} {A:like|likes} the parts of {B} that other people called too much.",
    hard: "{B's} refusal to play along can feel like a challenge to {A}. It's usually about old rules, and seldom about {A}.",
    meet: "{B} {B:bring|brings} out a bolder side of {A}, and {A} {A:give|gives} {B} permission to be blunt.",
  },
  Moon: {
    topic: "raw feelings",
    easy: "{B} can show {A} anger or sadness without being told to calm down.",
    hard: "{B's} strong reactions can unsettle {A}. A few minutes apart helps more than trying to talk it through right away.",
    meet: "Raw feelings come out between you, and neither of you has to tidy them up.",
  },
  Mercury: {
    topic: "subjects other people avoid",
    easy: "You can talk about subjects most people avoid.",
    hard: "{A} {A:try|tries} to explain {B's} reactions, and {B} {B:hear|hears} it as being managed. A question works better than a theory.",
    meet: "{B} {B:say|says} out loud what {A} {A:were|was} only thinking.",
  },
  Venus: {
    topic: "being accepted as you are",
    easy: "{A} {A:accept|accepts} {B's} unusual tastes and opinions, and {B} can relax.",
    hard: "{B} may test whether {A's} affection holds up on bad days. {A} can answer by being consistent.",
    meet: "{A} {A:are|is} fascinated by the side of {B} that doesn't try to please anyone.",
  },
  Mars: {
    topic: "the right to say no",
    easy: "{A} {A:defend|defends} {B's} right to say no.",
    hard: "{A} {A:push|pushes} and {B} {B:refuse|refuses}, and neither of you backs down easily. Drop the subject for a day.",
    meet: "You give each other nerve, and you can also provoke each other on purpose.",
  },
  Jupiter: {
    topic: "breaking the rules",
    easy: "{A} {A:find|finds} {B's} rebellious streak funny and {A:encourage|encourages} it.",
    hard: "{A} may cheer {B} on past the point where it's wise.",
    meet: "You make each other bolder about breaking rules that never made sense.",
  },
  Saturn: {
    topic: "independence and rules",
    easy: "{A} {A:give|gives} {B's} independence some structure without trying to tame it.",
    hard: "{A's} rules can make {B} feel controlled. Explain the reason for a rule, or let it go.",
    meet: "{B} {B:question|questions} {A's} rules, and some of them deserve it.",
  },
  Uranus: {
    topic: "refusing to fit in",
    easy: "You both dislike being told who to be, and that makes each other's company restful.",
    hard: "You can egg each other on until something breaks.",
    meet: "You share an independent streak, and ordinary expectations don't hold much weight with either of you.",
  },
  Neptune: {
    topic: "a hidden side",
    easy: "{A} {A:treat|treats} {B's} hidden side with gentleness.",
    hard: "{A} may imagine motives for {B} that aren't there. {B} {B:get|gets} to explain them.",
    meet: "{A} {A:sense|senses} what {B} usually {B:hide|hides}.",
  },
  Pluto: {
    topic: "anger and power",
    easy: "You can talk about power, anger and shame without flinching.",
    hard: "You may both hold on to a grudge. Say what would make it right.",
    meet: "Strong, private feelings come up between you. Go slowly, and stop when either of you asks.",
  },
};

/** Point to point. Keys use "Node" for the lunar nodes and are sorted A to Z. */
const POINTS: Record<string, PairCopy> = {
  "Node|Node": {
    topic: "the direction you're growing in",
    easy: "You're growing in directions that support each other, so progress for one of you tends to help the other.",
    hard: "You're growing in different directions, and the timing of big changes may not match. Plan ahead for who needs support when.",
    meet: "You're working on similar life lessons, which makes you good company for each other.",
    south: "What comes naturally to one of you is what the other is trying to learn, so you have a lot to teach each other.",
  },
  "Chiron|Node": {
    topic: "what an old hurt taught you",
    easy: "What {A} learned from an old hurt helps {B} move forward.",
    hard: "{A's} old hurt and {B's} next step can get in each other's way. Give each one its own conversation.",
    meet: "{A} {A:have|has} been through something that shows {B} where to go next.",
    south: "You recognize an old hurt in each other. Being understood helps, and so does talking about what's better now.",
  },
  "Lilith|Node": {
    topic: "outgrowing expectations",
    easy: "{A's} honesty gives {B} room to outgrow other people's expectations.",
    hard: "{A's} refusals can feel like roadblocks to {B}. Ask what {A} {A:are|is} protecting.",
    meet: "{A} {A:show|shows} {B} that growing sometimes means disappointing people.",
    south: "{A} {A:stir|stirs} up an old, rebellious part of {B}. Enjoy it, and notice if it leads back to old trouble.",
  },
  "Node|Vertex": {
    topic: "good timing",
    easy: "Big moments in {B's} life tend to help {A} grow too.",
    hard: "A turning point for one of you can come at an awkward time for the other.",
    meet: "You may feel that you grew close at just the right time for both of you.",
    south: "Knowing each other can feel like picking up where you left off.",
  },
  "Chiron|Chiron": {
    topic: "sore spots",
    easy: "{we} recover from hurts in similar ways, so you know how to help each other.",
    hard: "{we} protect your sore spots differently, and one of you may go quiet when the other wants to talk.",
    meet: "{we} carry a similar kind of hurt, and you rarely have to explain it.",
  },
  "Chiron|Lilith": {
    topic: "saying the unsayable",
    easy: "{B's} honesty makes it easier for {A} to stop hiding an old hurt.",
    hard: "{B's} bluntness can touch {A's} sore spot. Check in before joking about it.",
    meet: "Things you were each once shamed for can be said out loud here.",
  },
  "Chiron|Vertex": {
    topic: "going gently around big dates",
    easy: "Important moments in {B's} life give {A} a chance to heal something old.",
    hard: "A big change for {B} may bring up an old worry for {A}.",
    meet: "{B's} turning points and {A's} old hurts are tied together, so be extra kind around big dates.",
  },
  "Lilith|Lilith": {
    topic: "lines that shouldn't be crossed",
    easy: "{we} respect each other's limits without much discussion.",
    hard: "{we} each have a line that shouldn't be crossed, and they're in different places. Tell each other where yours is.",
    meet: "{we} may have been told off for the same things, and you can laugh about it together.",
  },
  "Lilith|Vertex": {
    topic: "brave choices",
    easy: "{A} {A:help|helps} {B} make a brave choice when it counts.",
    hard: "{A's} strong opinions can complicate a big decision for {B}.",
    meet: "{A} {A:bring|brings} out {B's} braver side at turning points.",
  },
  "Vertex|Vertex": {
    topic: "shared turning points",
    easy: "Good timing seems to favor the two of you.",
    hard: "Your big moments tend to come at different times, so one of you may be celebrating while the other is struggling.",
    meet: "{we} may hit turning points at about the same time.",
  },
};

/** For a pair whose theme card scores under 50: the link is there, loosely. */
const LIGHT: Record<string, string> = {
  "Moon|Sun": "There's some natural understanding between you. It shows up now and then, more than every day.",
  "Venus|Venus": "Your tastes overlap in places. You'll find a few things you both love and plenty to introduce each other to.",
  "Moon|Moon": "You care about each other's moods, and reading them takes a little practice. Asking works better than guessing.",
  "Sun|Sun": "You recognize a few of your own habits in each other, and you're different enough to keep learning.",
  "Mars|Venus": "There's attraction between you, and it builds with time and attention.",
  "Mercury|Mercury": "You can talk things through well enough, and it helps to double-check that you mean the same thing.",
};

// ───────────────────────── Lookup ─────────────────────────

export interface Link {
  p1Name: string;
  p2Name: string;
  aspect: string;
}

const NODES = new Set(["North Node", "South Node"]);
const POINT_COPY: Record<string, Record<string, PairCopy>> = { Node: NODE, Chiron: CHIRON, Vertex: VERTEX, Lilith: LILITH };

/** The aspect the North Node makes when the South Node makes this one. */
const MIRROR: Record<string, string> = {
  conjunction: "opposition", opposition: "conjunction",
  trine: "sextile", sextile: "trine", square: "square",
};

/**
 * The two lunar nodes are exactly opposite each other, so a planet that
 * touches one touches the other by the same amount. Rewriting every South Node
 * link as the North Node link it mirrors makes the two print once.
 */
export function mirrorToNorthNode<T extends Link>(link: T): T {
  const flips = (link.p1Name === "South Node" ? 1 : 0) + (link.p2Name === "South Node" ? 1 : 0);
  if (flips === 0) return link;
  return {
    ...link,
    p1Name: link.p1Name === "South Node" ? "North Node" : link.p1Name,
    p2Name: link.p2Name === "South Node" ? "North Node" : link.p2Name,
    aspect: flips === 1 ? MIRROR[link.aspect] ?? link.aspect : link.aspect,
  };
}

/** Same two bodies in either direction. */
export function pairKey(link: Link): string {
  return [link.p1Name, link.p2Name].map((n) => (NODES.has(n) ? "Node" : n)).sort().join("|");
}

interface Found { copy: PairCopy; kind: LinkKind; aIsReader: boolean }

function find(raw: Link, isPartner: boolean): Found | null {
  const link = mirrorToNorthNode(raw);
  const one = NODES.has(link.p1Name) ? "Node" : link.p1Name;
  const two = NODES.has(link.p2Name) ? "Node" : link.p2Name;
  const key = pairKey(link);

  let kind: LinkKind;
  if (link.aspect === "conjunction") kind = "meet";
  else if (link.aspect === "trine" || link.aspect === "sextile") kind = "easy";
  else if (link.aspect === "opposition" && (one === "Node" || two === "Node")) kind = "south";
  else kind = "hard";

  if (isPartner && PARTNER_COPY[key]) return { copy: PARTNER_COPY[key], kind, aIsReader: one === key.split("|")[0] };
  const listed = PLANETS[key] ?? POINTS[key];
  if (listed) return { copy: listed, kind, aIsReader: one === key.split("|")[0] };
  // Planet to point: the planet's holder is always A.
  if (POINT_COPY[two]?.[one]) return { copy: POINT_COPY[two][one], kind, aIsReader: true };
  if (POINT_COPY[one]?.[two]) return { copy: POINT_COPY[one][two], kind, aIsReader: false };
  return null;
}

/** Fill the tokens in and capitalize each sentence. */
export function fillNames(template: string, other: string, aIsReader: boolean): string {
  const word = (reader: boolean, form: string): string => {
    if (form === "") return reader ? "you" : other;
    if (form === "'s") return reader ? "your" : `${other}'s`;
    if (form === ":they") return reader ? "you" : "they";
    if (form === ":them") return reader ? "you" : "them";
    if (form === ":their") return reader ? "your" : "their";
    const [you, they] = form.slice(1).split("|");
    return reader ? you : they;
  };
  const text = template
    .replace(/\{we\}/g, `you and ${other}`)
    .replace(/\{other\}/g, other)
    .replace(/\{([AB])([^}]*)\}/g, (_, who: string, form: string) => word((who === "A") === aIsReader, form));
  return text.replace(/(^|[.?!]\s+)([a-z])/g, (_, lead: string, c: string) => lead + c.toUpperCase());
}

export function hasCopy(link: Link): boolean {
  return find(link, false) !== null;
}

/** What this one link means for the two people, in one to two sentences. */
export function linkMeaning(link: Link, other: string, isPartner: boolean): string {
  const f = find(link, isPartner);
  if (!f) return "";
  const template = f.kind === "south" ? f.copy.south ?? f.copy.hard : f.copy[f.kind];
  return fillNames(template, other, f.aIsReader);
}

/** What the link is about, as a lowercase phrase ("talking about feelings"). */
export function linkTopic(link: Link, isPartner: boolean): string {
  return find(link, isPartner)?.copy.topic ?? "";
}

/** The softer line for a theme card that scores under 50, where there is one. */
export function lightMeaning(link: Link): string | null {
  return LIGHT[pairKey(link)] ?? null;
}

// ───────────────────────── The astrology behind a line ─────────────────────────

export const BODY_MEANS: Record<string, string> = {
  Sun: "who a person is at the core",
  Moon: "what a person needs to feel safe",
  Mercury: "how a person thinks and talks",
  Venus: "what a person enjoys and how they show affection",
  Mars: "how a person takes action and gets angry",
  Jupiter: "where a person is hopeful and generous",
  Saturn: "where a person is careful and responsible",
  Uranus: "where a person wants freedom and change",
  Neptune: "a person's imagination and ideals",
  Pluto: "a person's strongest feelings about power and trust",
  "North Node": "the direction a person is growing in",
  "South Node": "what a person already knows well",
  Chiron: "an old hurt and how it heals",
  Lilith: "the side of a person that others have called too much",
  Vertex: "meetings and moments that change a person's path",
};

const THE = new Set(["Sun", "Moon", "North Node", "South Node", "Vertex"]);
const named = (body: string) => (THE.has(body) ? `the ${body}` : body);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const ANGLE: Record<string, string> = {
  conjunction: "are in nearly the same spot in the zodiac, which is called a conjunction. They act as one, so you both notice it",
  trine: "are about a third of the zodiac apart, which is called a trine. It's the easiest angle two charts can make",
  sextile: "are about a sixth of the zodiac apart, which is called a sextile. It's a helpful angle that grows when you both put in a little effort",
  square: "are about a quarter of the zodiac apart, which is called a square. It's a tense angle that asks both of you to adjust",
  opposition: "are on opposite sides of the zodiac, which is called an opposition. It can feel like a tug of war until you find the middle",
};

/** "Your Moon trine Sam's Venus" */
export function linkName(link: Link, other: string): string {
  return `Your ${link.p1Name} ${link.aspect} ${other}'s ${link.p2Name}`;
}

/** Why the line says what it says, for someone who has never read a chart. */
export function linkAstrology(link: Link, other: string): string {
  const { p1Name: a, p2Name: b } = link;
  const what = a === b
    ? `${cap(named(a))} stands for ${BODY_MEANS[a] ?? "one part of a chart"}.`
    : `${cap(named(a))} stands for ${BODY_MEANS[a] ?? "one part of a chart"}, and ${named(b)} stands for ${BODY_MEANS[b] ?? "another"}.`;
  const angle = ANGLE[link.aspect];
  return angle ? `${what} Your ${a} and ${other}'s ${b} ${angle}.` : what;
}

/** For the tests, which read every line there is. */
export const ALL_COPY = { PLANETS, PARTNER_COPY, NODE, CHIRON, VERTEX, LILITH, POINTS };
