/**
 * The solar return, read as one person's year from birthday to birthday.
 * {n} is their first name. These describe themes and never predict events.
 */
import type { SignKey } from "./signs";

type Line = [lead: string, more: string];

export const YEAR_TITLE: Record<SignKey, string> = {
  Ari: "A year for fresh starts", Tau: "A year to slow down", Gem: "A year for learning", Can: "A year close to home",
  Leo: "A year to be seen", Vir: "A year for better habits", Lib: "A year for close relationships", Sco: "A year of deeper changes",
  Sag: "A year to explore", Cap: "A year for steady work", Aqu: "A year to try things differently", Pis: "A year to rest and dream",
};

export const YEAR_RISING: Record<SignKey, Line> = {
  Ari: ["{n} may feel ready to start something and less patient than usual.", "Cheer on the first step, and help with the second."],
  Tau: ["{n} may want a slower pace and more comfort this year.", "Quiet plans are likely to go over better than busy ones."],
  Gem: ["{n} may be busier, chattier and more curious than usual.", "It's a good year to take a class or a short trip together."],
  Can: ["{n} may turn toward home, family and old friends.", "An evening in may mean more to {n} than a night out."],
  Leo: ["{n} may want to be noticed for something this year.", "Go to the show, read the draft or say what you admire."],
  Vir: ["{n} may focus on getting life in better order.", "Offer to help with one real task."],
  Lib: ["{n} will likely care more than usual about fairness and good company.", "It's a good year to make decisions together and to talk about what feels even."],
  Sco: ["{n} may keep more private and think hard about what matters.", "Give {n} time, and don't press for the whole story."],
  Sag: ["{n} may want more space, travel or new ideas.", "Say yes to one adventure, even a small one."],
  Cap: ["{n} may take on more responsibility this year.", "Notice the effort out loud, because {n} may not mention it."],
  Aqu: ["{n} may change something people were used to.", "Ask what {n} is hoping for before you give an opinion."],
  Pis: ["{n} may need more rest and time alone than usual.", "Keep plans loose, and don't take a quiet week personally."],
};

export const YEAR_MOON: Record<SignKey, Line> = {
  Ari: ["{n}'s moods may move faster this year.", "A walk or some exercise together can help."],
  Tau: ["{n} may feel best with routines and small comforts.", "Regular plans will likely mean more than surprises."],
  Gem: ["{n} may need to talk things over more than usual.", "Being a good listener is the best thing you can offer."],
  Can: ["{n} may feel things more strongly this year.", "Small signs of care will be noticed."],
  Leo: ["{n} may want more warmth and attention.", "Say the kind thing you were only thinking."],
  Vir: ["{n} may worry over details this year.", "Help {n} see what's already going well."],
  Lib: ["{n} may be happier in company than alone.", "Ask {n} along, even to ordinary things."],
  Sco: ["{n} may carry a strong feeling without saying so.", "Let {n} know that you're there, and leave the door open."],
  Sag: ["{n} may feel restless and hopeful at once.", "Plan something for {n} to look forward to."],
  Cap: ["{n} may hold feelings in and keep working.", "Check in on how {n} is, as well as how the work is."],
  Aqu: ["{n} may need some distance to think.", "Space now can make it easier to be close later."],
  Pis: ["{n} may be more sensitive to other people's moods.", "Quiet time together can do a lot of good."],
};

/** Short answer for the list, and what it means. By house, so it needs a birth time. */
export const YEAR_SUN: Record<number, [word: string, ...line: Line]> = {
  1: ["Starting fresh", "This year is about {n} and what {n} wants.", "Some choices may look selfish from outside, and they may be overdue."],
  2: ["Money", "This year is about money, belongings and feeling secure.", "Talk about costs early, before you both make plans."],
  3: ["Talking", "This year is about learning, talking and people nearby.", "Send the message or make the call, because it's likely to be welcome."],
  4: ["Home", "This year is about home and family.", "A move, a repair or a family talk may take up more of {n}'s time."],
  5: ["Fun", "This year is about fun, creativity and love.", "Say yes when {n} asks you to come and play."],
  6: ["Routines", "This year is about daily routines and work.", "Offer to share a habit, like a weekly walk."],
  7: ["Partnership", "This year is about the people closest to {n}.", "Your own relationship is likely to get more of {n}'s attention."],
  8: ["Trust", "This year is about trust and what {n} shares with others.", "Talks about money, plans and private feelings may matter more than usual."],
  9: ["Exploring", "This year is about travel, study and big questions.", "Ask {n} what's worth learning next."],
  10: ["Career", "This year is about work and being known for something.", "Expect a busier schedule, and celebrate the results."],
  11: ["Friends", "This year is about friends, groups and hopes.", "Meet the new people in {n}'s life."],
  12: ["Rest", "This year is about rest and things {n} keeps private.", "Let {n} have a slower year without needing a reason."],
};

export const YEAR_JUPITER: Record<number, [word: string, ...line: Line]> = {
  1: ["Confidence", "{n} may feel more confident than last year.", "Encourage {n} to ask for a little more."],
  2: ["Money", "{n} may feel better about money, and freer with it.", "A loose budget keeps the good feeling going."],
  3: ["Ideas", "Learning and talking may come easily to {n}.", "Trade books, shows or stories with each other."],
  4: ["Home", "Home may start to feel roomier or happier.", "Help with a project there, or simply come over."],
  5: ["Joy", "{n} may have more fun and more to show for it.", "Join in, and take pictures."],
  6: ["Daily life", "Ordinary days may get easier for {n}.", "Notice the small habits that are working."],
  7: ["Relationships", "{n}'s close relationships may get warmer.", "It's a good time to be generous with each other."],
  8: ["Closeness", "{n} may find it easier to trust people.", "Honest talks have a good chance of going well."],
  9: ["Travel", "Trips and new ideas may be good for {n}.", "Suggest somewhere neither of you has been."],
  10: ["Career", "{n}'s work may start to get noticed.", "Encourage {n} to aim a little higher, and celebrate the small steps."],
  11: ["Friends", "{n} may make friends more easily this year.", "Let your own circles mix."],
  12: ["Peace", "{n} may find comfort in quiet things.", "Good news may come privately, so ask how {n} is doing."],
};

export const YEAR_SATURN: Record<number, [word: string, ...line: Line]> = {
  1: ["Self", "{n} may be more self-critical than usual.", "Point out what {n} does well."],
  2: ["Money", "{n} may need to be careful with money.", "Suggest plans that cost little."],
  3: ["Talking", "Some conversations may feel harder for {n}.", "Give {n} time to find the words."],
  4: ["Family", "Home or family may ask more of {n}.", "Offer practical help before advice."],
  5: ["Play", "Fun may take more effort than it used to.", "Make it easy for {n} to say yes to something light."],
  6: ["Routines", "Daily routines may feel heavy until {n} changes a few.", "One small change that sticks is worth more than a full reset."],
  7: ["Relationships", "{n} may take close relationships more seriously this year.", "Be clear about what {n} can count on you for."],
  8: ["Trust", "Trust may take more time this year.", "Keep your promises, even the small ones."],
  9: ["Beliefs", "{n} may question an old belief.", "Listen before you agree or disagree."],
  10: ["Work", "Work may ask more of {n} this year.", "Protect some time when nobody talks about it."],
  11: ["Friends", "{n} may see fewer people and choose them carefully.", "Being chosen is a compliment, so make time."],
  12: ["Rest", "{n} may need more time alone to think.", "Check in gently, and don't take the quiet personally."],
};
