/**
 * What a planet in a sign says about one person, for the pages of someone in
 * Connections. Read by people who have never opened a birth chart, so every
 * line is a full sentence with no astrology in it.
 *
 * TRAIT is read side by side for both people. Its tokens are the ones in
 * connectionCopy (fillNames): {A} is the person, {A:show|shows} the verb.
 * SELF is about the other person only: {n} is their first name.
 */

export type SignKey = "Ari" | "Tau" | "Gem" | "Can" | "Leo" | "Vir" | "Lib" | "Sco" | "Sag" | "Cap" | "Aqu" | "Pis";
type BySign = Record<SignKey, string>;

export const SIGN_KEYS: SignKey[] = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"];

export const TRAIT: Record<"Venus" | "Moon" | "Mercury" | "Sun" | "Mars", BySign> = {
  Venus: {
    Ari: "{A} {A:say|says} so right away when {A:they} {A:like|like} someone.",
    Tau: "{A} {A:show|shows} love with good food and plenty of time.",
    Gem: "{A} {A:show|shows} love by talking and joking around.",
    Can: "{A} {A:show|shows} love by taking care of people.",
    Leo: "{A} {A:show|shows} love with big, warm gestures.",
    Vir: "{A} {A:show|shows} love by helping with small things.",
    Lib: "{A} {A:show|shows} love by being thoughtful and fair.",
    Sco: "{A} {A:love|loves} deeply and {A:stay|stays} loyal.",
    Sag: "{A} {A:show|shows} love by sharing adventures.",
    Cap: "{A} {A:show|shows} love by being someone to count on.",
    Aqu: "{A} {A:show|shows} love by being a good friend first.",
    Pis: "{A} {A:show|shows} love by being gentle and giving.",
  },
  Moon: {
    Ari: "{A} {A:feel|feels} things fast and {A:get|gets} over them fast.",
    Tau: "{A} {A:like|likes} calm, comfort and a steady routine.",
    Gem: "{A} {A:sort|sorts} out feelings by talking about them.",
    Can: "{A} {A:feel|feels} things quickly and {A:let|lets} them show.",
    Leo: "{A} {A:want|wants} to feel noticed and appreciated.",
    Vir: "{A} {A:feel|feels} better when there is something useful to do.",
    Lib: "{A} {A:relax|relaxes} when everyone is getting along.",
    Sco: "{A} {A:feel|feels} things deeply and {A:keep|keeps} them private.",
    Sag: "{A} {A:look|looks} for the bright side and some open space.",
    Cap: "{A} {A:keep|keeps} feelings under control and {A:carry|carries} on.",
    Aqu: "{A} {A:step|steps} back to think before showing a feeling.",
    Pis: "{A} {A:pick|picks} up on everyone's mood, and {A:need|needs} quiet after.",
  },
  Mercury: {
    Ari: "{A} {A:say|says} what {A:they} {A:think|think} and {A:move|moves} on.",
    Tau: "{A} {A:like|likes} to take time and be sure.",
    Gem: "{A} {A:think|thinks} fast and {A:love|loves} to talk.",
    Can: "{A} {A:listen|listens} for the feeling behind the words.",
    Leo: "{A} {A:tell|tells} a story in a way people remember.",
    Vir: "{A} {A:notice|notices} details and {A:like|likes} them to be right.",
    Lib: "{A} {A:look|looks} at both sides before answering.",
    Sco: "{A} {A:ask|asks} the question under the question.",
    Sag: "{A} {A:talk|talks} about the big picture and {A:get|gets} to the point.",
    Cap: "{A} {A:choose|chooses} words carefully and {A:mean|means} them.",
    Aqu: "{A} {A:come|comes} at things from an unusual angle.",
    Pis: "{A} {A:think|thinks} in pictures and feelings more than lists.",
  },
  Sun: {
    Ari: "{A} {A:like|likes} to start things and go first.",
    Tau: "{A} {A:build|builds} a life around comfort and calm.",
    Gem: "{A} {A:stay|stays} curious and {A:like|likes} variety.",
    Can: "{A} {A:build|builds} a life around {A:their} people.",
    Leo: "{A} {A:put|puts} heart into things and {A:enjoy|enjoys} being seen.",
    Vir: "{A} {A:like|likes} to be useful and do things well.",
    Lib: "{A} {A:like|likes} company, fairness and nice surroundings.",
    Sco: "{A} {A:go|goes} all in or {A:stay|stays} out.",
    Sag: "{A} {A:want|wants} freedom and something to look forward to.",
    Cap: "{A} {A:work|works} steadily toward long goals.",
    Aqu: "{A} {A:do|does} things {A:their} own way.",
    Pis: "{A} {A:follow|follows} feelings and imagination.",
  },
  Mars: {
    Ari: "{A} {A:act|acts} first and {A:talk|talks} about it later.",
    Tau: "{A} {A:take|takes} a while to get angry, and longer to let go.",
    Gem: "{A} {A:argue|argues} with words and {A:change|changes} course quickly.",
    Can: "{A} {A:go|goes} quiet when hurt and {A:protect|protects} {A:their} people.",
    Leo: "{A} {A:push|pushes} hard for what matters and {A:hate|hates} being ignored.",
    Vir: "{A} {A:fix|fixes} the problem and {A:point|points} out what's wrong.",
    Lib: "{A} {A:slow|slows} down and {A:look|looks} for what is fair.",
    Sco: "{A} {A:hold|holds} a lot back, and {A:do|does} not give up.",
    Sag: "{A} {A:say|says} it bluntly and {A:get|gets} over it.",
    Cap: "{A} {A:stay|stays} cool and {A:work|works} on a plan.",
    Aqu: "{A} {A:step|steps} away from a fight to think.",
    Pis: "{A} {A:avoid|avoids} a fight and {A:drift|drifts} away from it.",
  },
};

export const SELF: Record<"Sun" | "Moon" | "Rising", BySign> = {
  Sun: {
    Ari: "{n} likes a challenge and would rather try than wait. {n} may lose interest once something stops being new.",
    Tau: "{n} likes comfort, good food and things that last. {n} takes time to decide, and then rarely goes back on it.",
    Gem: "{n} is curious about nearly everything and gets bored without variety. A good talk is one of the best ways to spend time with {n}.",
    Can: "{n} looks after people and remembers how things made them feel. Home and family matter a great deal here.",
    Leo: "{n} is warm, proud and happiest when something creative is going on. Sincere praise means a lot to {n}.",
    Vir: "{n} notices what needs doing and quietly does it. {n} can be self-critical, so kind words help.",
    Lib: "{n} cares about fairness and enjoys good company. Choosing between two good things can take {n} a while.",
    Sco: "{n} is private, loyal and not interested in small talk. Once {n} trusts someone, that trust runs deep.",
    Sag: "{n} wants room to roam and something to look forward to. Honesty comes easily, and so does a big laugh.",
    Cap: "{n} takes promises seriously and keeps going when others stop. It can take {n} some time to relax.",
    Aqu: "{n} has an independent mind and doesn't mind being the odd one out. Friends and causes are important here.",
    Pis: "{n} is gentle and imaginative, and feels for other people easily. {n} may need quiet time to recover from a busy day.",
  },
  Moon: {
    Ari: "{n} reacts quickly, and the feeling usually passes quickly too. Moving around helps {n} feel better.",
    Tau: "{n} settles down with familiar places, good meals and a slow pace. Sudden changes are the hard part.",
    Gem: "{n} feels better after talking it through. Silence can worry {n} more than a disagreement does.",
    Can: "{n} feels things strongly and wants to know that home is safe. Being cared for in small ways goes a long way.",
    Leo: "{n} needs to feel special to the people close by. Attention and affection put {n} in a good mood.",
    Vir: "{n} worries about the details and calms down by putting things in order. Practical help feels like love.",
    Lib: "{n} feels best when the people around are at peace. {n} may hide being upset to keep it that way.",
    Sco: "{n} feels more than {n} says. Trust takes time, and once it's there {n} opens up.",
    Sag: "{n} cheers up with fresh air, a plan or a joke. {n} may try to skip past a sad feeling.",
    Cap: "{n} holds feelings in and gets on with things. Asking twice, kindly, can help {n} share.",
    Aqu: "{n} steps back from strong feelings to make sense of them. Giving {n} space is a way of showing care.",
    Pis: "{n} soaks up the mood of a room. Music, water or time alone helps {n} feel rested again.",
  },
  Rising: {
    Ari: "{n} comes across as direct and full of energy. People often see {n} as the one who gets things going.",
    Tau: "{n} comes across as calm and easy to be around. People tend to trust {n} quickly.",
    Gem: "{n} comes across as friendly, quick and full of questions. New people usually find {n} easy to talk to.",
    Can: "{n} comes across as kind and a little shy. People often tell {n} their troubles.",
    Leo: "{n} comes across as warm and confident. People tend to notice when {n} walks in.",
    Vir: "{n} comes across as careful and modest. People see someone who has it together.",
    Lib: "{n} comes across as charming and polite. {n} is good at making other people comfortable.",
    Sco: "{n} comes across as quiet and hard to read. People can tell there is more going on underneath.",
    Sag: "{n} comes across as open and cheerful. People expect a good story from {n}.",
    Cap: "{n} comes across as serious and capable. People may take a while to see the funny side.",
    Aqu: "{n} comes across as friendly and a bit different. People remember {n}.",
    Pis: "{n} comes across as soft and dreamy. People feel at ease and may lean on {n}.",
  },
};
