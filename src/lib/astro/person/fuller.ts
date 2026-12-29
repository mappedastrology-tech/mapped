/**
 * The longer half of the Composite and Solar readings: what each sign and house
 * looks like from day to day, and what can wear on it. The first line and the
 * thing to try stay in together.ts and year.ts, so nothing is said twice.
 *
 * The same rules hold as there. The lines about two people suit partners,
 * relatives and friends alike, so none is about romance, and the lines about a
 * year describe themes and never predict an event. {n} is their first name.
 */
import type { SignKey } from "./signs";

type BySign = Record<SignKey, string>;
type ByHouse = Record<number, string>;

// ───────────────────────── The chart two people make together ─────────────────────────

export const TOGETHER_SUN_MORE: BySign = {
  Ari: "Plans get made fast here, and neither of you likes to sit still for long. You push each other to try things you might skip alone. The same drive can turn into a contest over who is right.",
  Tau: "You build things slowly, like savings, a garden or a set of habits, and you're loyal to them. Comfort matters to both of you. When one of you digs in, a small change can take a long time to agree on.",
  Gem: "There's always another subject, and you rarely run out of things to tell each other. You learn a lot from being together. The talk can also skip over a feeling that needed more time.",
  Can: "You remember each other's hard days and important dates. There's a private world here that other people don't always see. Moods pass easily between you, so one bad day can become two.",
  Leo: "There's a lot of warmth here, and you're proud of each other in public. You both like to make an occasion of things. Feelings get hurt when one of you is overlooked, even without meaning to.",
  Vir: "You notice what needs doing, and you often do it before being asked. Work, chores and plans go well when you share them. Helpful advice can start to sound like a list of faults.",
  Lib: "You think about what's fair, and you're good at finding a middle. You enjoy nice places and good company together. Because you both want peace, a real problem can stay hidden behind good manners.",
  Sco: "You want the truth from each other, and you can handle more of it than most people. Loyalty runs very deep. When trust slips, either of you may go quiet or start testing the other.",
  Sag: "You like trips, big questions and a good argument about ideas. You give each other room, and you forgive quickly. Promises can get made in a good mood and forgotten later.",
  Cap: "You make plans that take years, and you actually follow them. People can count on you as a pair. Duty can crowd out affection, so it may look colder than it feels.",
  Aqu: "You respect each other's independence, and you don't care much about how it's usually done. Friends and causes matter here. Either of you may explain a feeling when the other one only wanted a hug.",
  Pis: "You're kind to each other, and you share music, stories or faith. A lot goes unspoken and is still understood. It can be hard to tell whose worry is whose, or to say no.",
};
export const TOGETHER_MOON_MORE: BySign = {
  Ari: "Neither of you hides being annoyed, so the air clears fast. You also get excited together just as quickly.",
  Tau: "The same table, the same show and the same walk are a comfort here. Sudden changes of plan unsettle you both more than you may admit.",
  Gem: "You joke your way through a hard week, and that really does help. The deeper feeling sometimes needs a second question.",
  Can: "You both notice a change in the other one's voice. Family and home come first, and an old hurt can take a while to fade.",
  Leo: "A compliment goes a long way, and so does showing up for the big day. If one of you feels taken for granted, it shows.",
  Vir: "You show care by fixing, driving, cooking or remembering the appointment. Worry can come out as fussing.",
  Lib: "You both feel it when the mood in the room is off. You would sooner smooth it over than raise your voices.",
  Sco: "Feelings run strong here, even when you both look calm. Being left out of something important hurts more than an argument.",
  Sag: "You cheer each other up quickly, and a change of scenery helps you both. Heavy moods can get brushed aside too soon.",
  Cap: "You don't make a show of feelings, and you do keep your word. Affection tends to look like help with something real.",
  Aqu: "You give each other space to feel what you feel, without a fuss. From outside, that calm can look like distance.",
  Pis: "You pick up on each other's moods from across a room. Rest and time without plans keep you both steady.",
};
export const TOGETHER_RISING_MORE: BySign = {
  Ari: "You tend to arrive with a plan and a lot of energy, and you say what you think.",
  Tau: "You don't rush or show off, and people relax when you walk in.",
  Gem: "You finish each other's stories, and you know a little about everything.",
  Can: "People can tell that you look out for each other, and they feel looked after too.",
  Leo: "You bring some occasion to a room, and people remember that you were there.",
  Vir: "You turn up on time with the thing everyone else forgot.",
  Lib: "You're polite, well matched and easy to invite anywhere.",
  Sco: "People sense that there's more going on between you than you say.",
  Sag: "You laugh easily, and you'll talk to anyone.",
  Cap: "People trust you with a job, and they may be a little careful around you at first.",
  Aqu: "You don't follow the usual script, and you mix people who wouldn't meet otherwise.",
  Pis: "You seem calm and kind, and strangers tell you things.",
};
/** The Sun by house: what the two of you are about. Needs both birth times. */
export const TOGETHER_SUN_HOUSE: ByHouse = {
  1: "You're clearly a pair to everyone who knows you. Being yourselves in front of each other is a large part of the point.",
  2: "You're drawn to building something solid together, such as savings, a home full of good things or a shared skill.",
  3: "You're here to talk, learn and swap news. Messages, errands and short trips do a lot of the work of keeping you close.",
  4: "Home and family are at the center. You may be the ones who keep a tradition or a house going.",
  5: "You're here to have fun and make things. Games, hobbies and children often bring out the best in you.",
  6: "You're at your best in daily life, when you share chores, work, health habits or the care of an animal.",
  7: "You're learning to be equals. Taking turns and keeping agreements matter a great deal here.",
  8: "You go through big changes side by side. Money, trust and private subjects come up more than they do for most pairs.",
  9: "You're here to see more of the world. Travel, study and belief give you plenty to talk about.",
  10: "You have something to achieve together, and other people see it. Work or a role in the community may join you.",
  11: "Friendship is at the heart of this, along with groups, causes and hopes for later.",
  12: "A good part of this stays private. You may understand each other best in quiet places, away from other people.",
};
/** The Moon by house: where the two of you settle down. */
export const TOGETHER_MOON_HOUSE: ByHouse = {
  1: "You both relax when nobody has to put on a face.",
  2: "You both relax when the bills are paid and there's something good to eat.",
  3: "You both relax when you've caught up on each other's day.",
  4: "You both relax at home, among family or familiar things.",
  5: "You both relax when you're playing or making something.",
  6: "You both relax when the day has a routine and the small jobs are done.",
  7: "You both relax once things feel even between you.",
  8: "You both relax when you've been honest about something private.",
  9: "You both relax when you're out exploring or talking about what life means.",
  10: "You both relax when you're making progress on a shared goal.",
  11: "You both relax among friends who like you both.",
  12: "You both relax when you're alone together and nothing is planned.",
};
export const TOGETHER_VENUS: ByHouse = {
  1: "Your fondness for each other is easy to see, and other people enjoy it.",
  2: "You show care with gifts, good food and comfortable things.",
  3: "You show care with messages, nicknames and long talks.",
  4: "You show care at home, by cooking, hosting or making a room feel nice.",
  5: "You show care by having fun, and there's a playful side to nearly everything you do.",
  6: "You show care in small daily ways, like making the coffee or checking in.",
  7: "You show care by being considerate, and you both notice good manners.",
  8: "You show care in private, and it goes deeper than other people realize.",
  9: "You show care by exploring together, and you enjoy each other most somewhere new.",
  10: "You show care by being proud of each other's work, and people often admire you as a pair.",
  11: "You show care the way good friends do, and you like the same crowd.",
  12: "You show care quietly, and some of the kindest things you do are never mentioned.",
};
export const TOGETHER_MARS: ByHouse = {
  1: "You give each other energy, and you can also get on each other's nerves quickly.",
  2: "You work hard for things you both want, and spending is the likeliest thing to argue about.",
  3: "You debate a lot, and it's fun until someone raises their voice.",
  4: "You're protective of home and family, and most of your arguments happen there too.",
  5: "You play to win, and shared hobbies give all that energy somewhere to go.",
  6: "You get a lot done as a team, as long as one of you isn't managing the other.",
  7: "You're direct with each other, and there's a competitive edge to it.",
  8: "Strong feelings sit under the surface, and control over money or secrets can set them off.",
  9: "You push each other to travel, study and defend what you believe.",
  10: "You're ambitious together, and it helps to agree on whose goal comes first.",
  11: "You're a force in a group, and you'll stand up for friends and causes.",
  12: "Irritation tends to go unsaid here, so it helps to bring up small things early.",
};
export const TOGETHER_JUPITER: ByHouse = {
  1: "You feel more confident together than apart.",
  2: "You're generous with each other, and you may spend more freely together.",
  3: "You teach each other things, and the conversation keeps getting wider.",
  4: "There's room at the table, and home feels fuller with both of you in it.",
  5: "Fun comes easily here, and you encourage each other to be creative.",
  6: "Ordinary days go better when you share them, and good habits stick.",
  7: "You bring out each other's good side, and you find it easy to forgive.",
  8: "You help each other be brave about difficult subjects.",
  9: "Trips, books and big ideas are some of the best of what you share.",
  10: "You open doors for each other at work or in public life.",
  11: "You meet good people through each other.",
  12: "You look out for each other in ways that may only be noticed later.",
};

// ───────────────────────── Someone's year ─────────────────────────

export const YEAR_RISING_MORE: BySign = {
  Ari: "Waiting is likely to be the hard part. {n} may speak more bluntly, move faster and care less about permission.",
  Tau: "{n} may put effort into things that last, like a home, savings or a steady routine, and may dig in when rushed.",
  Gem: "There may be more messages, errands and new faces than usual. The risk is starting ten things and finishing three.",
  Can: "{n} may be more protective and easier to hurt. Old photos, old recipes and old stories may come out.",
  Leo: "{n} may dress, speak or create with more confidence. Being ignored may sting more than usual too.",
  Vir: "{n} may notice every loose end, and may be harder on {n:self} than anyone else is. Order at home helps.",
  Lib: "{n} may weigh every side before choosing, so decisions can take longer. Good company brings out {n}'s best.",
  Sco: "{n} may drop something that no longer fits and be very sure about it. Small talk may hold less interest.",
  Sag: "{n} may study, travel or argue about ideas. Being tied down is likely to be the main complaint.",
  Cap: "{n} may think in years instead of weeks. Rest can start to look like laziness to {n}, even when it's needed.",
  Aqu: "{n} may spend more time with friends or a group, and may have less patience for the usual way of doing things.",
  Pis: "{n} may be more creative and more easily tired. Boundaries can blur, so {n} may say yes and regret it.",
};
export const YEAR_MOON_MORE: BySign = {
  Ari: "Annoyance and excitement can both arrive without warning, and both pass.",
  Tau: "Food, nature and a slow morning may do more for {n} than advice.",
  Gem: "{n} may seem fine and still have five worries open at once.",
  Can: "Family news may land harder, and memories may come up more often.",
  Leo: "Being thanked may matter more to {n} than it usually does.",
  Vir: "Doing something useful is likely to calm {n} down.",
  Lib: "Tension in the room may bother {n}, even when it isn't about {n}.",
  Sco: "{n} may remember what people say this year, both the kind things and the careless ones.",
  Sag: "A change of scenery may lift {n}'s mood faster than a talk.",
  Cap: "{n} may look calm and be carrying a lot.",
  Aqu: "{n} may talk about a feeling as if it belonged to someone else.",
  Pis: "Crowds and bad news may wear {n} out sooner than usual.",
};
export const YEAR_SUN_MORE: ByHouse = {
  1: "{n} may change something visible, like a look, a habit or an introduction, and may want to be seen as {n} is now.",
  2: "{n} may think about what work is worth, what to buy and what to stop paying for.",
  3: "Writing, classes, siblings and neighbors may all play a bigger part.",
  4: "{n} may look back at childhood, or put real care into the place {n} lives.",
  5: "Hobbies, children and anything handmade may get more of {n}'s time.",
  6: "Sleep, food, pets and the shape of the working day may all come under review.",
  7: "{n} may learn a lot about {n:self} through other people, and may want clearer agreements.",
  8: "{n} may let go of something, or look honestly at what is shared and what is owed.",
  9: "{n} may question an old belief or want to see somewhere far from home.",
  10: "{n} may think about reputation, and about what to be known for.",
  11: "{n} may join something, lead something or rethink a long-term plan.",
  12: "{n} may do important thinking alone and only explain it afterward.",
};
/** The Moon by house: the part of life where the year's feelings show. */
export const YEAR_MOON_HOUSE: ByHouse = {
  1: "Whatever {n} feels this year is likely to show on {n}'s face.",
  2: "Feeling secure may depend on money and belongings more than usual.",
  3: "{n} may work feelings out by talking, texting or writing them down.",
  4: "Home and family are where the year's strongest feelings may show.",
  5: "Playing, making things and time with children may be what lifts {n}.",
  6: "{n}'s mood may follow {n}'s routine, so a skipped meal or a bad night can count for a lot.",
  7: "{n}'s mood may depend on how things are with the people closest to {n}.",
  8: "{n} may feel things deeply and mention only part of it.",
  9: "{n} may feel best when learning something or going somewhere.",
  10: "Praise or criticism at work may land harder than usual.",
  11: "Friends may matter a great deal to how the year feels.",
  12: "{n} may need time alone to work out what {n} is feeling.",
};
export const YEAR_VENUS: ByHouse = {
  1: "{n} may like {n:self} a little better this year, and it may show.",
  2: "{n} may enjoy nice things and think about which ones are worth it.",
  3: "Everyday talks may be warmer, and a message from you may make {n}'s day.",
  4: "{n} may enjoy making home more beautiful or having people over.",
  5: "{n} may make things and have fun for its own sake.",
  6: "Small pleasures may turn up in ordinary days, like a better lunch or a nicer walk.",
  7: "{n} may find it easier to say what {n} wants from the people closest to {n}.",
  8: "{n} may open up more to one or two people.",
  9: "{n} may be drawn to other places, languages or ideas.",
  10: "{n} may get further with charm than with force at work.",
  11: "Friends may be one of the best parts of {n}'s year.",
  12: "{n} may enjoy quiet things alone, like music, reading or a garden.",
};
export const YEAR_MARS: ByHouse = {
  1: "{n} may be more direct, quicker to act and quicker to argue.",
  2: "{n} may work hard for something {n} wants to own, and may be tempted to buy it in a hurry.",
  3: "{n} may think fast and speak sharply, above all with siblings and neighbors.",
  4: "{n} may put a lot of energy into the house, and disagreements at home may need airing.",
  5: "{n} may throw {n:self} into a hobby, a sport or something creative.",
  6: "{n} may get a great deal done, and may need reminding to stop.",
  7: "{n} may speak up more in close relationships, so expect some honest talks.",
  8: "{n} may feel strongly about shared money, privacy or who gets to decide.",
  9: "{n} may want to travel, study hard or stand up for a belief.",
  10: "{n} may push for a goal at work and clash with whoever is in charge.",
  11: "{n} may lead a group, or disagree with a friend about how it's run.",
  12: "{n} may be annoyed about something without saying so, and exercise may help.",
};

// ───────────────────────── The sky right now ─────────────────────────

/** What a visit from each planet is like, and how long it lasts. */
export const SKY_MEANS: Record<string, string> = {
  Sun: "It shows where the attention goes, and it moves on after about a month.",
  Moon: "It sets the mood for a day or two.",
  Mercury: "It stirs up talk, plans and errands for a few weeks.",
  Venus: "It brings warmth and a wish for nice things for a few weeks.",
  Mars: "It brings energy and some impatience for about six weeks.",
  Jupiter: "It brings growth and optimism, and it stays for about a year.",
  Saturn: "It asks for patience and effort, and it stays for two or three years.",
  Uranus: "It brings change and restlessness, and it stays for about seven years.",
  Neptune: "It brings dreams and some confusion, and it stays for many years.",
  Pluto: "It brings slow, deep change, and it stays for many years.",
};
/** Where a visit through each house tends to show. */
export const HOUSE_SHOWS: ByHouse = {
  1: "how {n} looks, acts and starts things", 2: "money, belongings and what {n} feels sure of",
  3: "messages, siblings, neighbors and short trips", 4: "home, family and where {n} lives",
  5: "fun, hobbies and children", 6: "work, chores, pets and daily habits",
  7: "close relationships and agreements", 8: "trust, shared money and private matters",
  9: "travel, study and beliefs", 10: "work, goals and reputation",
  11: "friends, groups and hopes", 12: "rest, privacy and time alone",
};

// ───────────────────────── What the whole chart leans toward ─────────────────────────

export const ELEMENT_LEAD: Record<string, string> = {
  fire: "Fire leads {n}'s chart, so {n} tends to act first, show enthusiasm and get bored by waiting.",
  earth: "Earth leads {n}'s chart, so {n} tends to be practical, patient and more convinced by results than by promises.",
  air: "Air leads {n}'s chart, so {n} tends to think things through by talking, and likes company and new ideas.",
  water: "Water leads {n}'s chart, so {n} tends to go by feeling, remember how things felt and notice other people's moods.",
};
export const ELEMENT_NONE: Record<string, string> = {
  fire: "There are no planets in fire signs, so {n} may need a push to begin, or may borrow it from livelier people.",
  earth: "There are no planets in earth signs, so {n} may be glad of help with practical details.",
  air: "There are no planets in air signs, so {n} may show what {n} means more easily than explain it.",
  water: "There are no planets in water signs, so {n} may need extra time to put a feeling into words.",
};
export const MODE_LEAD: Record<string, string> = {
  Cardinal: "Most of the planets are in signs that start things, so {n} is often the one who gets a plan moving.",
  Fixed: "Most of the planets are in signs that hold steady, so {n} sticks with people and plans, and changes slowly.",
  Mutable: "Most of the planets are in signs that adapt, so {n} adjusts quickly and may change a plan halfway.",
};
export const ELEMENT_SHARED: Record<string, string> = {
  Fire: "You both have a lot of fire in your charts. Together you decide quickly and keep each other's spirits up, and it helps to plan some rest.",
  Earth: "You both have a lot of earth in your charts. You value showing up and finishing things, and you may need a nudge to try something new.",
  Air: "You both have a lot of air in your charts. You click through talk, ideas and jokes, and it helps to ask how the other one feels as well.",
  Water: "You both have a lot of water in your charts. You sense each other's moods without being told, and it helps to check whose mood it is.",
};
export const ALL_FULLER_COPY = {
  TOGETHER_SUN_MORE, TOGETHER_MOON_MORE, TOGETHER_RISING_MORE, TOGETHER_SUN_HOUSE, TOGETHER_MOON_HOUSE, TOGETHER_VENUS, TOGETHER_MARS, TOGETHER_JUPITER,
  YEAR_RISING_MORE, YEAR_MOON_MORE, YEAR_SUN_MORE, YEAR_MOON_HOUSE, YEAR_VENUS, YEAR_MARS, SKY_MEANS, HOUSE_SHOWS, ELEMENT_LEAD, ELEMENT_NONE, MODE_LEAD, ELEMENT_SHARED,
};
