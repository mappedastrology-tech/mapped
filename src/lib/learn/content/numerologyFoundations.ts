import type { Course } from "../types";

/** FLAGSHIP #4 — Numerology, taught as a symbolic system with both major schools. */
export const numerologyFoundations: Course = {
  id: "numerology-foundations",
  domain: "numerology",
  title: "Numerology Foundations",
  subtitle: "Your numbers and the two systems",
  level: "foundations",
  icon: "9",
  summary:
    "Calculate your core numbers, learn what 1–9 and the master numbers mean, and understand the difference between the Pythagorean and Chaldean systems.",
  estMinutes: 35,
  status: "published",
  passThreshold: 0.8,
  finalTestSize: 10,

  outline: [
    { module: "The Basics", lessons: ["What numerology is", "The numbers 1–9 and master numbers"] },
    { module: "Your Core Numbers", lessons: ["The Life Path number", "The Pythagorean letter chart", "Name numbers: Expression, Soul Urge, Personality", "Master numbers 11, 22, 33"] },
    { module: "The Two Systems", lessons: ["Pythagorean practice: a whole name", "Chaldean numerology", "Why Life Path matches but names differ", "Personal year cycles", "Compatibility basics", "Personal cycles & honest practice"] },
  ],

  modules: [
    {
      id: "m1",
      title: "The Basics",
      lessons: [
        {
          id: "l1-what-numerology-is",
          title: "What numerology is",
          objective: "Explain what numerology is and how to hold it honestly.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Numerology is the symbolic study of numbers — the idea that numbers derived from your birth date and name carry meaning about your character and life. It's a system of correspondences, not a branch of mathematics. The arithmetic is just the doorway; the interpretation is where the system lives." },
            { kind: "text", text: "At its heart, numerology makes one move over and over: take something (a date, a name, a year) and reduce it to a single digit between 1 and 9. Each of those nine digits is treated as an archetype with a personality. The reductions are real arithmetic; the meanings attached to each digit are tradition, not measurement." },
            { kind: "callout", tone: "history", title: "Where it comes from", text: "Number symbolism is ancient. The Western system is named after Pythagoras (who taught that numbers underlie reality), and the 'Chaldean' system is named for ancient Babylon. Modern numerology, though, is largely a 19th–20th century synthesis — popularized in the early 1900s by L. Dow Balliett and carried on through the mid-1900s by Juno Jordan." },
            { kind: "callout", tone: "history", title: "Gematria, a cousin", text: "Numerology overlaps with gematria — the Hebrew practice of assigning number values to letters and finding meaning in the totals — and with similar traditions in Greek (isopsephy) and Arabic. The instinct to read numbers in words is very old and very widespread." },
            { kind: "callout", tone: "tradition", title: "How to hold it", text: "Numerology is a symbolic language: a long tradition that treats each number as an archetype with a character of its own. It's a reflective lens — a way to look at a name, a date, or a year and ask what qualities it carries. Use it the way you'd use any rich symbolic system: as a prompt for self-understanding, not a forecast." },
            { kind: "keyfacts", items: [
              "Numerology = symbolic meaning assigned to numbers, a tradition of correspondences.",
              "The core operation is reduction: collapse any number to a single digit 1–9.",
              "Two main schools: Pythagorean (Western) and Chaldean (named for ancient Babylon).",
              "It's a reflective lens for self-understanding, held lightly.",
            ] },
            { kind: "callout", tone: "safety", title: "Hold it lightly", text: "Numerology is a tool for reflection and self-understanding — never a substitute for medical, legal, or financial advice, and never a reason to make a high-stakes decision. If a reading ever pressures you toward something risky, that's a red flag, not a revelation." },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Numerology is best described as…", options: [
              { id: "a", text: "Giving numbers a symbolic meaning", correct: true, explanation: "Each number gets a character, a bit like the figures in a story." },
              { id: "b", text: "A branch of everyday mathematics", correct: false, explanation: "It uses adding, and that is where the mathematics stops." },
              { id: "c", text: "A way to check on your health", correct: false, explanation: "Your health is a question for a doctor." },
            ] },
            { id: "q2", type: "mcq", prompt: "The Western numerology system is named after…", options: [
              { id: "a", text: "Pythagoras", correct: true, explanation: "He was a Greek thinker who taught that numbers are behind everything." },
              { id: "b", text: "Albert Einstein", correct: false, explanation: "He was a physicist, and he worked about 2,400 years later." },
              { id: "c", text: "Isaac Newton", correct: false, explanation: "He was fond of a few odd subjects, but this system isn't named after him." },
            ] },
            { id: "q3", type: "mcq", prompt: "The core operation repeated throughout numerology is…", options: [
              { id: "a", text: "Adding digits until one is left", correct: true, explanation: "You'll do this in almost every lesson. It is called reducing." },
              { id: "b", text: "Multiplying the digits together", correct: false, explanation: "Numerology only ever adds." },
              { id: "c", text: "Finding the average of the digits", correct: false, explanation: "There are no averages here, only adding." },
            ] },
            { id: "q4", type: "true-false", prompt: "Numerology is a symbolic tradition that treats each number as an archetype with its own character.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — it's a language of correspondences, each digit carrying its own qualities." },
              { id: "f", text: "False", correct: false, explanation: "That archetypal symbolism is exactly what numerology is built on." },
            ] },
            { id: "q5", type: "true-false", prompt: "Numerology is best used as a reflective lens for self-understanding, held lightly.", options: [
              { id: "t", text: "True", correct: true, explanation: "Yes — it's a prompt for reflection, not a high-stakes forecast." },
              { id: "f", text: "False", correct: false, explanation: "A reflective lens is precisely how the tradition is meant to be held." },
            ] },
          ],
        },
        {
          id: "l2-numbers-meanings",
          title: "The numbers 1–9 and master numbers",
          objective: "Recall the core meaning of each number 1–9 and the master numbers.",
          estMinutes: 6,
          blocks: [
            { kind: "explore", prompt: "The numbers 1–9", instructions: "Tap a number to meet its archetype", items: [
              { glyph: "1", name: "The Leader", meta: "Independent · pioneering", accent: "#c0392b", blurb: "Initiative, drive and originality. The number of beginnings and the self." },
              { glyph: "2", name: "The Peacemaker", meta: "Diplomatic · sensitive", accent: "#2e86c1", blurb: "Partnership, balance and intuition. Works best in harmony with others." },
              { glyph: "3", name: "The Communicator", meta: "Expressive · creative", accent: "#c9a227", blurb: "Joy, self-expression and imagination — a social, artistic vibration." },
              { glyph: "4", name: "The Builder", meta: "Practical · disciplined", accent: "#6a9a4a", blurb: "Structure, order and hard work. Lays solid, dependable foundations." },
              { glyph: "5", name: "The Adventurer", meta: "Free · curious", accent: "#d35400", blurb: "Change, freedom and the senses. Restless, versatile and bold." },
              { glyph: "6", name: "The Nurturer", meta: "Caring · responsible", accent: "#c0398a", blurb: "Home, love and service. Devoted to family and community." },
              { glyph: "7", name: "The Seeker", meta: "Analytical · spiritual", accent: "#6c5ce7", blurb: "Introspection, study and wisdom. Drawn to mystery and truth." },
              { glyph: "8", name: "The Powerhouse", meta: "Ambitious · capable", accent: "#a8842c", blurb: "Authority, money and achievement — the number of material mastery." },
              { glyph: "9", name: "The Humanitarian", meta: "Compassionate · wise", accent: "#9AA6C8", blurb: "Completion, idealism and giving. Holds a broad, selfless view." },
            ] },
            { kind: "sort", prompt: "Active vs receptive numbers", instructions: "In numerology, odd numbers are active and even numbers are receptive", groups: [
              { name: "Active (odd)", accent: "#c9881f", items: ["1", "3", "5", "7", "9"] },
              { name: "Receptive (even)", accent: "#5b6bb5", items: ["2", "4", "6", "8"] },
            ] },
            { kind: "text", text: "Almost everything in numerology reduces to a single digit, 1–9, each with a core theme. Three 'master numbers' (11, 22, 33; some older systems use only 11 and 22) are kept un-reduced because they're considered especially potent — a topic that gets its own lesson later." },
            { kind: "text", text: "A useful way to feel the sequence: the numbers tell a story. 1 begins alone, 2 finds a partner, 3 creates, 4 builds the structure, 5 breaks free of it, 6 returns to care for others, 7 turns inward to seek meaning, 8 masters the material world, and 9 lets go and gives back. Then the cycle resets." },
            { kind: "table", headers: ["Number", "Core theme", "Shadow side"], rows: [
              ["1", "Independence, leadership, initiative", "Domineering, isolated"],
              ["2", "Partnership, harmony, sensitivity", "Over-dependent, indecisive"],
              ["3", "Creativity, expression, joy", "Scattered, superficial"],
              ["4", "Stability, structure, hard work", "Rigid, stubborn"],
              ["5", "Freedom, change, adventure", "Restless, reckless"],
              ["6", "Nurturing, responsibility, home", "Meddling, self-sacrificing"],
              ["7", "Introspection, analysis, spirituality", "Aloof, distrustful"],
              ["8", "Power, ambition, material success", "Controlling, workaholic"],
              ["9", "Compassion, completion, idealism", "Aloof, martyr-like"],
            ] },
            { kind: "callout", tone: "tradition", title: "Why every shadow side?", text: "Traditional numerology insists each number has a 'high' and 'low' expression — its gifts and its excesses are two ends of the same trait. The 1's leadership tips into domination; the 6's devotion tips into martyrdom. The shadow side is what keeps the archetypes from being purely flattering, and it's part of why readings can feel even-handed." },
            { kind: "keyfacts", items: [
              "1–9 are the working alphabet of numerology; everything reduces into them.",
              "Odd = active/yang; even = receptive/yin.",
              "11 — the 'intuitive' master number (heightened 2).",
              "22 — the 'master builder' (heightened 4).",
              "33 — the 'master teacher' (heightened 6).",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Which number's core theme is independence and leadership?", options: [
              { id: "a", text: "1", correct: true, explanation: "Correct — 1 is the initiator." },
              { id: "b", text: "6", correct: false, explanation: "6 is nurturing/responsibility." },
              { id: "c", text: "9", correct: false, explanation: "9 is compassion/completion." },
            ] },
            { id: "q2", type: "mcq", prompt: "The 'master numbers' are…", options: [
              { id: "a", text: "11, 22, and 33", correct: true, explanation: "Yes — kept un-reduced. (Older systems use only 11 and 22; most modern numerologists, and Mapped, add 33.)" },
              { id: "b", text: "10, 20, and 30", correct: false, explanation: "Those aren't master numbers." },
              { id: "c", text: "1, 2, and 3", correct: false, explanation: "Those are single digits." },
            ] },
            { id: "q3", type: "mcq", prompt: "Which number is traditionally tied to home, family, and responsibility?", options: [
              { id: "a", text: "6", correct: true, explanation: "Correct — 6 is the Nurturer." },
              { id: "b", text: "5", correct: false, explanation: "5 is freedom and change." },
              { id: "c", text: "8", correct: false, explanation: "8 is material power and ambition." },
            ] },
            { id: "q4", type: "true-false", prompt: "Master numbers are usually reduced to a single digit like all others.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — they're kept un-reduced." },
              { id: "f", text: "False", correct: true, explanation: "Correct — 11/22/33 stay as they are." },
            ] },
            { id: "q5", type: "true-false", prompt: "In numerology, odd numbers are considered 'active' (yang).", options: [
              { id: "t", text: "True", correct: true, explanation: "Yes — odd numbers are active/yang, even are receptive/yin." },
              { id: "f", text: "False", correct: false, explanation: "Odd numbers are the active ones." },
            ] },
            { id: "q6", type: "recall", prompt: "Reduce the number 1990 to a single digit. (Add the digits, then reduce.)", options: [], answer: "1", accept: ["one"], explanation: "1+9+9+0 = 19 → 1+9 = 10 → 1+0 = 1." },
          ],
        },
      ],
    },
    {
      id: "m2",
      title: "Your Core Numbers",
      lessons: [
        {
          id: "l3-life-path",
          title: "The Life Path number",
          objective: "Calculate a Life Path number from a birth date.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "The Life Path is the headline number, taken from your full birth date. It's considered the single most important number in a chart — the broad theme of the journey you're walking. Because it comes purely from a date, it's the same number whichever system you use." },
            { kind: "text", text: "The method: reduce the month, the day, and the year each to a single digit (or master number), add those three results, then reduce again. Reducing each component first — rather than just adding every digit in a long string — is the standard approach and the one that correctly preserves master numbers." },
            { kind: "callout", tone: "tip", title: "Worked example — 23 July 1990", text: "Month: 7. Day: 23 → 2+3 = 5. Year: 1990 → 1+9+9+0 = 19 → 1+9 = 10 → 1. Now add: 7 + 5 + 1 = 13 → 1+3 = 4. Life Path = 4." },
            { kind: "callout", tone: "tip", title: "Second example — 4 November 1988", text: "Month: 11 (a master number — keep it). Day: 4. Year: 1988 → 1+9+8+8 = 26 → 2+6 = 8. Add: 11 + 4 + 8 = 23 → 2+3 = 5. Life Path = 5." },
            { kind: "callout", tone: "tradition", title: "Keep master numbers", text: "If any step lands on 11, 22, or 33, don't reduce it further — keep it. The same goes for the final total: a sum of 29 → 11 would stay 11, not collapse to 2." },
            { kind: "table", headers: ["Step", "What you do", "Example (23 Jul 1990)"], rows: [
              ["1", "Reduce the month", "07 → 7"],
              ["2", "Reduce the day", "23 → 5"],
              ["3", "Reduce the year", "1990 → 1"],
              ["4", "Add the three results", "7 + 5 + 1 = 13"],
              ["5", "Reduce the total", "13 → 4"],
            ] },
            { kind: "keyfacts", items: [
              "Reduce month, day, and year separately, then add and reduce.",
              "Stop at 11, 22, or 33 at any stage — they're master numbers.",
              "The Life Path uses no letters, so the letter chart you choose doesn't change it.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "To find a Life Path, you first…", options: [
              { id: "a", text: "Reduce the month, day and year", correct: true, explanation: "Do each one on its own, then add the three results and reduce again." },
              { id: "b", text: "Add up the letters in your name", correct: false, explanation: "That gives you a name number. The Life Path comes from your birthday." },
              { id: "c", text: "Use the year and skip the rest", correct: false, explanation: "You need the whole date: month, day and year." },
            ] },
            { id: "q2", type: "mcq", prompt: "Reduce the day '23' to a single digit:", options: [
              { id: "a", text: "5", correct: true, explanation: "2 + 3 = 5." },
              { id: "b", text: "6", correct: false, explanation: "2 + 3 = 5, not 6." },
              { id: "c", text: "23", correct: false, explanation: "You reduce it: 2 + 3 = 5." },
            ] },
            { id: "q3", type: "mcq", prompt: "Why is the Life Path the same in both numerology systems?", options: [
              { id: "a", text: "It comes from a date, not letters", correct: true, explanation: "The two systems only disagree about what letters are worth." },
              { id: "b", text: "Both systems use the same chart", correct: false, explanation: "Their letter charts are different, which is why names come out differently." },
              { id: "c", text: "It is the average of the two", correct: false, explanation: "Nobody averages anything. The date gives one answer." },
            ] },
            { id: "q4", type: "true-false", prompt: "If a step totals 22, you should reduce it to 4.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — 22 is a master number; keep it." },
              { id: "f", text: "False", correct: true, explanation: "Correct — master numbers aren't reduced." },
            ] },
            { id: "q5", type: "recall", prompt: "A birth date reduces to month 3, day 7, and year 1. Add them to get the Life Path number.", options: [], answer: "11", accept: ["eleven"], explanation: "3 + 7 + 1 = 11 — a master number, so you keep it. The Life Path is 11, not 2." },
          ],
        },
        {
          id: "l5-letter-chart",
          title: "The Pythagorean letter chart",
          objective: "Convert any name to numbers using the 1–9 Pythagorean letter chart.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "The Life Path comes from your birthday. The rest of your core numbers come from your name, and for those you need the letter chart: the table that turns each letter into a digit. The Pythagorean chart is the one most Western numerologists use, and it's simple enough to memorize a row at a time." },
            { kind: "table", headers: ["1", "2", "3", "4", "5", "6", "7", "8", "9"], rows: [
              ["A", "B", "C", "D", "E", "F", "G", "H", "I"],
              ["J", "K", "L", "M", "N", "O", "P", "Q", "R"],
              ["S", "T", "U", "V", "W", "X", "Y", "Z", ""],
            ] },
            { kind: "text", text: "Read it in columns: A, J, and S all equal 1; B, K, and T equal 2; and so on. Every letter from A to Z lands in one of the nine columns. There's no 0 — the chart only uses 1 through 9." },
            { kind: "sort", prompt: "What is each letter worth?", instructions: "Tap the number each letter is worth. Peek at the chart as much as you like", groups: [
              { name: "Worth 1", accent: "#c0392b", items: ["A", "J", "S"] },
              { name: "Worth 2", accent: "#2e86c1", items: ["B", "K", "T"] },
              { name: "Worth 5", accent: "#d35400", items: ["E", "N", "W"] },
              { name: "Worth 9", accent: "#6c5ce7", items: ["I", "R"] },
            ] },
            { kind: "callout", tone: "tip", title: "Try it with the name ANN", text: "Look up each letter: A is 1, N is 5, and the other N is 5. Add them up: 1 + 5 + 5 = 11. Remember the rule from the Life Path lesson, that you stop at 11, 22 and 33. So ANN stays at 11." },
            { kind: "callout", tone: "tip", title: "Now try LEO", text: "L is 3, E is 5 and O is 6. Add them up: 3 + 5 + 6 = 14. That isn't one of the special ones, so keep going: 1 + 4 = 5. LEO is a 5." },
            { kind: "callout", tone: "tip", title: "The Cornerstone and Capstone", text: "Two quick mini-readings: the first letter of your name (the 'Cornerstone') shows how you approach things; the last letter (the 'Capstone') shows how you finish them. For a name starting with S (= 1), that's a self-starting, leading approach." },
            { kind: "keyfacts", items: [
              "Column 1: A, J, S. Column 2: B, K, T. Column 3: C, L, U.",
              "Column 4: D, M, V. Column 5: E, N, W. Column 6: F, O, X.",
              "Column 7: G, P, Y. Column 8: H, Q, Z. Column 9: I, R.",
              "Only 1–9 are used — there is no letter worth 0.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "In the Pythagorean chart, which three letters all equal 1?", options: [
              { id: "a", text: "A, J, and S", correct: true, explanation: "Correct — they sit in the first column." },
              { id: "b", text: "A, B, and C", correct: false, explanation: "Those are 1, 2, and 3 respectively." },
              { id: "c", text: "I, R, and Z", correct: false, explanation: "I and R are 9; Z is 8." },
            ] },
            { id: "q2", type: "mcq", prompt: "What is the Pythagorean value of the letter N?", options: [
              { id: "a", text: "5", correct: true, explanation: "Right — N is in column 5 (E, N, W)." },
              { id: "b", text: "4", correct: false, explanation: "Column 4 is D, M, V." },
              { id: "c", text: "14", correct: false, explanation: "Values only run 1–9; N reduces to 5." },
            ] },
            { id: "q3", type: "mcq", prompt: "Which letter is the highest value (9) in the chart?", options: [
              { id: "a", text: "R", correct: true, explanation: "Correct — I and R are the only letters worth 9." },
              { id: "b", text: "Z", correct: false, explanation: "Z is 8." },
              { id: "c", text: "Y", correct: false, explanation: "Y is 7." },
            ] },
            { id: "q4", type: "true-false", prompt: "The Pythagorean letter chart includes a letter worth 0.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — the chart only uses 1 through 9." },
              { id: "f", text: "False", correct: true, explanation: "Correct — there is no 0 value." },
            ] },
            { id: "q5", type: "recall", prompt: "Using the Pythagorean chart (A=1, N=5), add the letters of the name ANN. What number do you get?", options: [], answer: "11", accept: ["eleven", "11/2", "2", "two"], explanation: "A=1, N=5, N=5, and 1+5+5 = 11. That is a master number, so it stays at 11. Reduced all the way it is 1+1 = 2, so either answer shows you know the sum." },
            { id: "q6", type: "recall", prompt: "What single digit do the letters A, J, and S all share in the Pythagorean chart?", options: [], answer: "1", accept: ["one"], explanation: "They form the first column, so all three equal 1." },
          ],
        },
        {
          id: "l4-name-numbers",
          title: "Name numbers: Expression, Soul Urge, Personality",
          objective: "Distinguish the three name-derived numbers.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "You can turn a name into numbers now. The three main name numbers differ only by which letters you use — so they're three readings of the same name, not three separate calculations." },
            { kind: "table", headers: ["Number", "From which letters", "Describes"], rows: [
              ["Expression / Destiny", "ALL letters of your full name", "Your talents and life direction"],
              ["Soul Urge / Heart's Desire", "The VOWELS only", "Your inner motivations and longings"],
              ["Personality", "The CONSONANTS only", "The 'you' others first perceive"],
            ] },
            { kind: "text", text: "You calculate each by converting the relevant letters to numbers, summing, and reducing — just like the Life Path. The letter chart from the last lesson gives you the value of each letter." },
            { kind: "sort", prompt: "Take HAZEL apart", instructions: "Tap the number each letter helps to make", groups: [
              { name: "Soul Urge (vowels)", accent: "#c0398a", items: ["A", "E"] },
              { name: "Personality (consonants)", accent: "#5b6bb5", items: ["H", "Z", "L"] },
            ] },
            { kind: "name", name: "HAZEL", prompt: "Three numbers in one name", views: [
              { tab: "Vowels", letters: "vowels", label: "Soul Urge", title: "Six, the Nurturer", text: "The vowels show what you want when nobody is looking. Hazel wants a full house and a full fridge." },
              { tab: "Consonants", letters: "consonants", label: "Personality", title: "One, the Leader", text: "The consonants are what people meet first. Hazel walks into a shop and somebody asks where the batteries are." },
              { tab: "Whole name", letters: "all", label: "Expression", title: "Seven, the Seeker", text: "All five letters show what you are good at. Hazel is good at finding things out, mostly at two in the morning." },
            ] },
            { kind: "text", text: "So people meet a leader, there's a homebody underneath, and the whole name likes to be left alone with a good book. Three numbers from one name can disagree like that. Most people do, too. In a real reading you'd use the full birth name." },
            { kind: "callout", tone: "tradition", title: "Which name?", text: "Most practitioners use the full name exactly as written on your birth certificate for the 'blueprint' numbers, then read a current or chosen name separately to show who you've grown into. A nickname, a married name, or a name you chose for yourself is treated as a layer on top, not a replacement." },
            { kind: "callout", tone: "tip", title: "Is Y a vowel?", text: "Y is the famous edge case. The common rule: count Y as a vowel when it makes a vowel sound and there's no other vowel in the syllable (as in 'Lynn' or 'Bryan'), and as a consonant when it glides (as in 'Yara'). Whichever rule you pick, apply it consistently so your Soul Urge and Personality numbers don't overlap or leave a letter out." },
            { kind: "keyfacts", items: [
              "Expression (Destiny) = all letters → talents and direction.",
              "Soul Urge (Heart's Desire) = vowels → inner motivation.",
              "Personality = consonants → the first impression you give.",
              "Together they're sometimes called the 'core' name numbers.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The Soul Urge number is calculated from…", options: [
              { id: "a", text: "The vowels in your name", correct: true, explanation: "Vowels are the open sounds, and they stand for what you want inside." },
              { id: "b", text: "The consonants in your name", correct: false, explanation: "Those give you the Personality number." },
              { id: "c", text: "The date you were born", correct: false, explanation: "That gives you the Life Path." },
            ] },
            { id: "q2", type: "mcq", prompt: "The Expression (Destiny) number uses…", options: [
              { id: "a", text: "All the letters of your full name", correct: true, explanation: "Every letter counts for this one." },
              { id: "b", text: "Only the first letter of your name", correct: false, explanation: "That letter is called the Cornerstone, and it gets its own small reading." },
              { id: "c", text: "Only the vowels in your full name", correct: false, explanation: "The vowels give you the Soul Urge." },
            ] },
            { id: "q3", type: "mcq", prompt: "The Personality number comes from the…", options: [
              { id: "a", text: "Consonants", correct: true, explanation: "Right — the outward-facing letters." },
              { id: "b", text: "Vowels", correct: false, explanation: "Vowels are the Soul Urge." },
              { id: "c", text: "Birth year", correct: false, explanation: "That's part of the Life Path." },
            ] },
            { id: "q4", type: "mcq", prompt: "Which name is traditionally used for the 'blueprint' name numbers?", options: [
              { id: "a", text: "The full name on your birth certificate", correct: true, explanation: "It is the name you started with. Names you took later are read as an extra layer." },
              { id: "b", text: "The nickname that everyone calls you now", correct: false, explanation: "A nickname is a nice extra to read on top." },
              { id: "c", text: "The name you use when you sign up online", correct: false, explanation: "People use all sorts of names online. The birth name stays put." },
            ] },
            { id: "q5", type: "true-false", prompt: "The Expression, Soul Urge, and Personality numbers all read the same name using different sets of letters.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — all letters, vowels only, and consonants only." },
              { id: "f", text: "False", correct: false, explanation: "They do use the same name, differing only by which letters." },
            ] },
          ],
        },
        {
          id: "l6-master-numbers",
          title: "Master numbers 11, 22, 33",
          objective: "Explain what the master numbers are and when to keep them un-reduced.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Three double-digit numbers — 11, 22, and 33 — are treated as special. They're the 'master numbers': when a calculation lands on one of them, you stop and keep it rather than reducing to a single digit. Each is read as an intensified, more demanding version of the digit it reduces to." },
            { kind: "table", headers: ["Master number", "Reduces to", "Traditional name", "Theme"], rows: [
              ["11", "2", "The Intuitive / Messenger", "Heightened intuition, inspiration, sensitivity"],
              ["22", "4", "The Master Builder", "Turning big visions into real structures"],
              ["33", "6", "The Master Teacher", "Selfless service, healing, compassion at scale"],
            ] },
            { kind: "text", text: "Notice the pattern: 11 is a heightened 2, 22 a heightened 4, 33 a heightened 6 — each one reduces to an even, receptive number. Tradition frames master numbers as carrying both the everyday meaning of the reduced digit and a higher 'calling' that's harder to live up to." },
            { kind: "callout", tone: "tradition", title: "High potential, high pressure", text: "Numerologists often describe master numbers as 'high-voltage': more potential, but also more tension. An 11 is said to feel the pull of a 2 (partnership, sensitivity) amplified to the point of nervous intensity until it's channeled. The doubled digit and its single-digit root are both 'on' at once." },
            { kind: "callout", tone: "tip", title: "When NOT to keep them", text: "Only keep 11, 22, or 33 when they appear as a stage's result or a final total in a real chart. If a quiz or exercise asks you to 'reduce fully to one digit,' then 11 → 2, 22 → 4, 33 → 6. Context decides." },
            { kind: "callout", tone: "history", title: "Not everyone counts 33", text: "The first numerologist credited with keeping totals unreduced, L. Dow Balliett, singled out only 11 and 22, and classic textbooks such as Matthew Goodwin's work with those two alone. 33 was added later, by writers such as Hans Decoz. Mapped keeps 11, 22 and 33; if you have a 33, it's worth reading it as 6 as well, since the 6 applies in every system." },
            { kind: "callout", tone: "evidence", title: "Modern extensions of the master numbers", text: "A few modern numerologists add 44, 55, and beyond as 'master numbers' too. There's no agreed-on tradition for this, and it's a good reminder that numerology is an evolving set of conventions, not a fixed law. Stick to 11/22/33 unless you have a reason not to." },
            { kind: "keyfacts", items: [
              "Master numbers are 11, 22, and 33 — kept un-reduced in a chart.",
              "11 → 2, 22 → 4, 33 → 6 when you do reduce them.",
              "They're framed as 'higher potential, higher pressure' versions of the root.",
              "44+ as master numbers is a modern, non-standard addition.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Which set lists the three standard master numbers?", options: [
              { id: "a", text: "11, 22, 33", correct: true, explanation: "Correct — the three classic master numbers." },
              { id: "b", text: "11, 13, 17", correct: false, explanation: "Those are just primes, not master numbers." },
              { id: "c", text: "2, 4, 6", correct: false, explanation: "Those are the single digits the masters reduce to." },
            ] },
            { id: "q2", type: "mcq", prompt: "The master number 22 is known as…", options: [
              { id: "a", text: "The Master Builder", correct: true, explanation: "Right — it's the visionary made practical." },
              { id: "b", text: "The Intuitive", correct: false, explanation: "That's 11." },
              { id: "c", text: "The Master Teacher", correct: false, explanation: "That's 33." },
            ] },
            { id: "q3", type: "mcq", prompt: "If you fully reduced the master number 33, you would get…", options: [
              { id: "a", text: "6", correct: true, explanation: "3 + 3 = 6 — the Nurturer root." },
              { id: "b", text: "9", correct: false, explanation: "3 + 3 = 6, not 9." },
              { id: "c", text: "3", correct: false, explanation: "You add the digits: 3 + 3 = 6." },
            ] },
            { id: "q4", type: "true-false", prompt: "In a real chart, a total of 11 should be kept rather than reduced to 2.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — 11 is a master number." },
              { id: "f", text: "False", correct: false, explanation: "It is kept un-reduced as 11." },
            ] },
            { id: "q5", type: "true-false", prompt: "44 and 55 are universally agreed-upon master numbers in traditional numerology.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — those are a modern, non-standard addition." },
              { id: "f", text: "False", correct: true, explanation: "Correct — the standard set is 11, 22, 33." },
            ] },
            { id: "q6", type: "recall", prompt: "The master number 22 reduces to which single digit?", options: [], answer: "4", accept: ["four"], explanation: "2 + 2 = 4 — the Builder, which 22 intensifies." },
          ],
        },
      ],
    },
    {
      id: "m3",
      title: "The Two Systems",
      lessons: [
        {
          id: "l7-pythagorean",
          title: "Pythagorean practice: a whole name",
          objective: "Work out the three name numbers for a full name, without looking up a single letter.",
          estMinutes: 6,
          blocks: [
            { kind: "text", text: "You have the letter chart and you know the three name numbers. Now you'll do a whole name from start to finish. We'll use somebody we made up, June Mae Holt, so nobody's secrets get out." },
            { kind: "callout", tone: "tip", title: "How to work without the chart", text: "The Pythagorean system counts A to I as 1 to 9, and then it starts again at J. So you can take any letter's place in the alphabet and reduce it. M is the 13th letter, and 1 + 3 = 4. T is the 20th, and 2 + 0 = 2." },
            { kind: "match", prompt: "Add up each part of June Mae Holt", instructions: "Work out the letters, then tap the name that makes each total", pairs: [
              { cue: "JUNE", match: "14 altogether" },
              { cue: "MAE", match: "10 altogether" },
              { cue: "HOLT", match: "19 altogether" },
            ] },
            { kind: "table", headers: ["Number", "Which letters", "Add and reduce"], rows: [
              ["Expression", "All of them", "14 + 10 + 19 = 43, then 4 + 3 = 7"],
              ["Soul Urge", "Vowels: U E, A E, O", "3 + 5 + 1 + 5 + 6 = 20, then 2 + 0 = 2"],
              ["Personality", "Consonants: J N, M, H L T", "1 + 5 + 4 + 8 + 3 + 2 = 23, then 2 + 3 = 5"],
            ] },
            { kind: "text", text: "There's an easy way to check your work. Every letter is a vowel or a consonant, so the vowel total and the consonant total have to add up to the whole name. June's are 20 and 23, and 20 + 23 = 43. If yours don't match, a letter has gone missing. It is usually a Y." },
            { kind: "match", prompt: "So what is June like?", instructions: "Tap the number behind each thing about June", pairs: [
              { cue: "Expression 7", match: "Good at digging into things and studying them" },
              { cue: "Soul Urge 2", match: "Secretly wants everybody to get along" },
              { cue: "Personality 5", match: "Comes across as up for anything" },
            ] },
            { kind: "callout", tone: "history", title: "Pythagoras didn't make the chart", text: "There's no evidence that Pythagoras ever turned letters into numbers this way. The letters in the chart aren't even the ones he used, since he wrote in Greek. Modern numerologists named it after him because he taught that numbers are behind everything." },
            { kind: "keyfacts", items: [
              "A letter's value is its place in the alphabet, reduced to one digit.",
              "Expression uses every letter, Soul Urge the vowels, and Personality the consonants.",
              "The vowel total and the consonant total add up to the total for the whole name.",
              "The system is named after Pythagoras. He didn't make the chart.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "M is the 13th letter of the alphabet. What is it worth?", options: [
              { id: "a", text: "4", correct: true, explanation: "Take its place and reduce it: 1 + 3 = 4." },
              { id: "b", text: "3", correct: false, explanation: "Add both digits of 13, and you get one more than that." },
              { id: "c", text: "13", correct: false, explanation: "13 is its place in the alphabet. Reduce it to one digit." },
            ] },
            { id: "q2", type: "mcq", prompt: "You want the Soul Urge number for OTTO. Which letters do you add?", options: [
              { id: "a", text: "The two O's", correct: true, explanation: "O is a vowel, and the Soul Urge uses the vowels: 6 + 6 = 12, then 1 + 2 = 3." },
              { id: "b", text: "The two T's", correct: false, explanation: "T is a consonant, so those two give you the Personality number." },
              { id: "c", text: "All of them", correct: false, explanation: "All four letters give you the Expression number." },
            ] },
            { id: "q3", type: "mcq", prompt: "A name's vowels add up to 20 and its consonants add up to 23. What should all the letters add up to?", options: [
              { id: "a", text: "43", correct: true, explanation: "Every letter is one or the other, so the two totals make the whole." },
              { id: "b", text: "33", correct: false, explanation: "Add the two totals: 20 + 23." },
              { id: "c", text: "23", correct: false, explanation: "That is only the consonants. The vowels count too." },
            ] },
            { id: "q4", type: "true-false", prompt: "Pythagoras made the letter chart that numerologists use today.", options: [
              { id: "t", text: "True", correct: false, explanation: "It is only named after him. The chart is modern." },
              { id: "f", text: "False", correct: true, explanation: "He wrote in Greek, and this chart uses our alphabet." },
            ] },
            { id: "q5", type: "recall", prompt: "Add the letters of the name MAE (M=4, A=1, E=5), then reduce to one digit.", options: [], answer: "1", accept: ["one"], explanation: "4 + 1 + 5 = 10, and 1 + 0 = 1." },
          ],
        },
        {
          id: "l8-chaldean",
          title: "Chaldean numerology",
          objective: "Describe how the Chaldean system differs from Pythagorean.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "The Chaldean system assigns numbers based on a letter's vibration/sound rather than alphabetical order — so the mapping isn't sequential and has to be looked up (for example F=8, G=3, H=5)." },
            { kind: "table", headers: ["Feature", "Pythagorean", "Chaldean"], rows: [
              ["Age", "Modern Western synthesis", "Claims ancient (Babylonian) roots; today's chart is 20th-century"],
              ["Letter values", "1–9, alphabetical sequence", "1–8, by sound/vibration"],
              ["Number 9", "Used for letters", "Held sacred — never assigned"],
              ["Ease of use", "Memorizable; do it by hand", "Must be looked up"],
              ["Name used", "Usually the birth name", "Often the name you go by"],
            ] },
            { kind: "callout", tone: "tradition", title: "The big difference: no 9", text: "Chaldean numerology uses only 1–8 for letters. The number 9 is held as 'sacred' and isn't assigned to any letter: Cheiro, who made the chart famous, said 9 stood for the nine-lettered name of God. A name's total can still reduce to 9 — it just never comes from a single letter." },
            { kind: "callout", tone: "history", title: "Older roots, harder to use", text: "The Chaldean system is named for ancient Mesopotamia and is traditionally called the older of the two. The letter chart itself can't be Babylonian, though: it maps the Latin alphabet, which the Babylonians never used, and a nearly identical chart first appears in print in 1911, in the English occultist Sepharial's Kabala of Numbers, before the palmist Cheiro made it famous in 1926. Its champions argue it's more 'accurate' because it follows sound; its critics note that the non-sequential chart varies between sources, so two practitioners can get different values for the same letter." },
            { kind: "callout", tone: "culture", title: "Which name it reads", text: "Chaldean practice often favors the name a person is actually known by — the working signature of a life — over the full birth-certificate name, on the logic that a name's vibration is what's spoken aloud day to day." },
            { kind: "keyfacts", items: [
              "Chaldean assigns values by sound, not alphabetical order.",
              "Only 1–8 are used for letters; 9 is reserved as sacred.",
              "The chart is non-sequential and must be looked up.",
              "It's traditionally called the older system; Pythagorean is the more common today.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Chaldean letter values are based on…", options: [
              { id: "a", text: "How a letter sounds", correct: true, explanation: "That is why you have to look the values up." },
              { id: "b", text: "Its place in the alphabet", correct: false, explanation: "That is the Pythagorean way." },
              { id: "c", text: "The date you were born", correct: false, explanation: "A birthday has no letters in it." },
            ] },
            { id: "q2", type: "mcq", prompt: "Which number is NOT assigned to any letter in the Chaldean system?", options: [
              { id: "a", text: "9", correct: true, explanation: "Right — 9 is held sacred and unassigned." },
              { id: "b", text: "1", correct: false, explanation: "1 is used." },
              { id: "c", text: "5", correct: false, explanation: "5 is used." },
            ] },
            { id: "q3", type: "mcq", prompt: "Which system is considered the older of the two?", options: [
              { id: "a", text: "Chaldean", correct: true, explanation: "Correct — tradition calls it the older system and names it for ancient Mesopotamia, though the letter chart in use today dates to the 20th century." },
              { id: "b", text: "Pythagorean", correct: false, explanation: "Pythagorean is the more modern Western synthesis." },
              { id: "c", text: "They were invented at the same time", correct: false, explanation: "Tradition treats Chaldean as the older of the two." },
            ] },
            { id: "q4", type: "true-false", prompt: "You can derive Chaldean letter values just from alphabetical position.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — the mapping is non-sequential and must be looked up." },
              { id: "f", text: "False", correct: true, explanation: "Correct — it's based on sound, not position." },
            ] },
            { id: "q5", type: "true-false", prompt: "The Chaldean system assigns values 1 through 9 to letters, just like Pythagorean.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — Chaldean only uses 1–8; 9 is reserved." },
              { id: "f", text: "False", correct: true, explanation: "Correct — letters get 1–8 only." },
            ] },
          ],
        },
        {
          id: "l9-systems-compared",
          title: "Why Life Path matches but names differ",
          objective: "Explain which numbers agree between the two systems and which don't.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "People often ask which system is 'right.' A useful fact resolves a lot of confusion:" },
            { kind: "keyfacts", items: [
              "Date-derived numbers (Life Path, Personal Year/Month/Day) use no letters, so when they're calculated the same way, the letter chart doesn't change them.",
              "Name-derived numbers (Expression, Soul Urge, Personality) DIFFER, because the two systems assign letters differently.",
            ] },
            { kind: "table", headers: ["Number", "Source", "Same in both systems?"], rows: [
              ["Life Path", "Birth date", "Yes, if worked out the same way"],
              ["Personal Year", "Birth date + current year", "Yes, if worked out the same way"],
              ["Expression", "All letters of name", "No — differs"],
              ["Soul Urge", "Vowels of name", "No — differs"],
              ["Personality", "Consonants of name", "No — differs"],
            ] },
            { kind: "callout", tone: "history", title: "Cheiro's own birth number", text: "Cheiro, who made the Chaldean chart famous, didn't use a Life Path at all: his main 'birth number' was simply the day of the month you were born. Calling the Life Path the same in both systems really means the same in Pythagorean practice and in modern Chaldean practice, which borrowed it." },
            { kind: "callout", tone: "tip", title: "Common practice", text: "Many practitioners use Pythagorean for the Life Path (it's date-based anyway) and Chaldean for name analysis. There's no objective 'correct' answer — pick what's meaningful to you and, crucially, stay consistent within a single reading." },
            { kind: "callout", tone: "evidence", title: "Why neither can be 'proven'", text: "Because the two systems disagree on name numbers and there's no external fact for either to match, no experiment can crown a winner. That's not a flaw to fix — it's a sign you're working with a symbolic language, where coherence and meaning matter more than correctness." },
            { kind: "keyfacts", items: [
              "Anything from a date is system-independent.",
              "Anything from letters depends on the chart you choose.",
              "Mixing systems is fine — just don't mix them mid-calculation.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Which number is the SAME in both Pythagorean and Chaldean numerology?", options: [
              { id: "a", text: "The Life Path", correct: true, explanation: "It comes from a birthday, and there are no letters in a birthday." },
              { id: "b", text: "The Expression number", correct: false, explanation: "That comes from your name, so it changes with the letter chart." },
              { id: "c", text: "The Soul Urge", correct: false, explanation: "That comes from the vowels in your name, so it changes too." },
            ] },
            { id: "q2", type: "mcq", prompt: "Name-derived numbers differ between the systems because…", options: [
              { id: "a", text: "Each system has its own letter chart", correct: true, explanation: "The same letter can be worth 8 in one system and 6 in the other." },
              { id: "b", text: "People change their names over time", correct: false, explanation: "Even one name that never changes gives two different answers." },
              { id: "c", text: "One of the systems rounds its totals", correct: false, explanation: "Neither one rounds. Both of them add and reduce." },
            ] },
            { id: "q3", type: "mcq", prompt: "Why can't an experiment prove one system 'correct'?", options: [
              { id: "a", text: "There is nothing to check them against", correct: true, explanation: "A meaning can't be weighed or measured, so no test can pick a winner." },
              { id: "b", text: "Nobody has ever thought of testing it", correct: false, explanation: "The trouble is that a test would need a right answer to compare with." },
              { id: "c", text: "The sums are too hard to do by hand", correct: false, explanation: "The sums are the easy part." },
            ] },
            { id: "q4", type: "true-false", prompt: "There is one objectively correct numerology system.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — it's a matter of preference, not fact." },
              { id: "f", text: "False", correct: true, explanation: "Correct — neither is objectively 'right.'" },
            ] },
            { id: "q5", type: "true-false", prompt: "The Personal Year number is identical whichever system you use.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — it's built from dates, which use no letters." },
              { id: "f", text: "False", correct: false, explanation: "It is the same; only name numbers differ between systems." },
            ] },
          ],
        },
        {
          id: "l10-personal-year",
          title: "Personal year cycles",
          objective: "Calculate a Personal Year number and describe the 1–9 cycle.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "Beyond the fixed numbers of your chart, numerology tracks moving cycles. The Personal Year is the most popular: a number from 1 to 9 said to set the theme of each calendar year for you, advancing one step every year and resetting after 9." },
            { kind: "text", text: "To calculate it, reduce your birth month, your birth day, and the current calendar year, then add and reduce. (Note you use the current year, not your birth year — that's what makes it move.)" },
            { kind: "callout", tone: "tip", title: "Worked example — born 15 March, year 2026", text: "Month: 3. Day: 15 → 1+5 = 6. Year: 2026 → 2+0+2+6 = 10 → 1. Add: 3 + 6 + 1 = 10 → 1+0 = 1. Personal Year = 1 — a year of fresh starts." },
            { kind: "callout", tone: "tip", title: "The same person, one year later — 2027", text: "Month 3, day 6 (from 15), year 2027 → 2+0+2+7 = 11 → 2. Add: 3 + 6 + 2 = 11 → 2. Personal Year = 2 — the cycle has advanced one step toward partnership and patience. (Personal Years run 1 to 9, so here a master number is reduced rather than kept.)" },
            { kind: "table", headers: ["Personal Year", "Traditional theme"], rows: [
              ["1", "New beginnings, initiative, planting seeds"],
              ["2", "Patience, partnership, slow growth"],
              ["3", "Creativity, expression, social life"],
              ["4", "Work, structure, building foundations"],
              ["5", "Change, freedom, the unexpected"],
              ["6", "Home, responsibility, relationships"],
              ["7", "Reflection, study, inner work"],
              ["8", "Ambition, achievement, material focus"],
              ["9", "Completion, release, letting go"],
            ] },
            { kind: "callout", tone: "tradition", title: "A story arc, not a forecast", text: "The nine-year cycle is meant to read like a narrative: you begin (1), build through the middle years, and clear the decks at 9 so a fresh 1 can start. Practitioners use it to choose where to put energy — bold moves in a 1 year, consolidation in a 4, rest and review in a 7." },
            { kind: "callout", tone: "evidence", title: "Useful framing, not prophecy", text: "There's nothing in a calendar year that makes a '5 year' chaotic or a '7 year' contemplative. The value, if any, is as a prompt for reflection and intention — a structure you place on the year, not one the year imposes on you." },
            { kind: "keyfacts", items: [
              "Personal Year = birth month + birth day + current year, reduced.",
              "It runs 1 through 9, then resets — a nine-year cycle.",
              "Use the current year, which is why it changes annually.",
              "1 = beginnings; 9 = completion and release.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "The Personal Year is calculated from…", options: [
              { id: "a", text: "Birth month, birth day and this year", correct: true, explanation: "Add the three, then reduce." },
              { id: "b", text: "Your Life Path number and your age", correct: false, explanation: "The Life Path never changes. This number changes every January." },
              { id: "c", text: "The letters in your full birth name", correct: false, explanation: "Name numbers use letters. This one only uses dates." },
            ] },
            { id: "q2", type: "mcq", prompt: "A Personal Year of '1' traditionally signals…", options: [
              { id: "a", text: "New beginnings", correct: true, explanation: "Yes — 1 starts the cycle." },
              { id: "b", text: "Completion and release", correct: false, explanation: "That's a 9 year." },
              { id: "c", text: "Nothing in particular", correct: false, explanation: "Each number carries a theme; 1 is beginnings." },
            ] },
            { id: "q3", type: "mcq", prompt: "Why does the Personal Year change every year?", options: [
              { id: "a", text: "It uses the current year", correct: true, explanation: "The new year goes into the sum, so the answer moves on by one." },
              { id: "b", text: "Your birthday moves each year", correct: false, explanation: "Your birth month and day stay the same." },
              { id: "c", text: "It doesn't. It's fixed for life", correct: false, explanation: "That is the Life Path. This one moves every January." },
            ] },
            { id: "q4", type: "true-false", prompt: "The Personal Year cycle runs from 1 to 9 and then repeats.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — a nine-year cycle." },
              { id: "f", text: "False", correct: false, explanation: "It does run 1–9 and reset." },
            ] },
            { id: "q5", type: "recall", prompt: "Born 15 March. For the year 2026, the components reduce to month 3, day 6, year 1. Add and reduce for the Personal Year.", options: [], answer: "1", accept: ["one"], explanation: "3 + 6 + 1 = 10 → 1+0 = 1 — a Personal Year of 1." },
          ],
        },
        {
          id: "l11-compatibility",
          title: "Compatibility basics",
          objective: "Describe how numerology compares two people's numbers — and its limits.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "A common use of numerology is 'compatibility' — comparing two people's core numbers (most often their Life Paths) to describe how their energies might mesh. It's one of the system's most popular and most over-claimed applications." },
            { kind: "text", text: "The usual approach: look at each person's Life Path archetype and ask how those temperaments interact. Numbers that share a quality (two creative 3s, a structured 4 and a structured 8) are read as easy; numbers that pull in opposite directions (a freedom-loving 5 and a home-bound 6) are read as challenging — but 'challenging' is framed as growth, not doom." },
            { kind: "table", headers: ["Pairing pattern", "Traditional read"], rows: [
              ["Same number (e.g. 1 & 1)", "Deep understanding, but can amplify each other's excess"],
              ["Both active/odd (e.g. 1 & 5)", "High energy, independence; risk of friction"],
              ["Both receptive/even (e.g. 2 & 6)", "Cooperative, nurturing, stable"],
              ["Active + receptive (e.g. 3 & 4)", "Complementary — one initiates, one steadies"],
              ["5 with a 4 or 6", "Freedom vs. structure — classic 'opposites' tension"],
            ] },
            { kind: "callout", tone: "tradition", title: "It's a conversation starter", text: "Used well, a compatibility reading is a prompt to talk: 'You're a freedom-seeking 5, I'm a home-loving 6 — how do we honor both?' The numbers don't decide the relationship; they give you vocabulary for differences you already feel." },
            { kind: "callout", tone: "evidence", title: "No predictive power — be careful here", text: "There is no evidence that birth-date or name numbers predict relationship success. Do not use a numerology reading to start, stay in, or end a relationship. Real compatibility comes from communication, values, and respect — things no number can measure." },
            { kind: "callout", tone: "safety", title: "A clear line", text: "If anyone tells you two people are 'numerologically incompatible' and must separate — or 'destined' and must commit — treat that as a misuse of the tool. Numerology describes archetypes; it does not have authority over real people's choices." },
            { kind: "keyfacts", items: [
              "Compatibility usually compares Life Path archetypes.",
              "Similar numbers read as easy; opposite ones as growth-oriented.",
              "'Challenging' pairings are framed as potential, not verdicts.",
              "It has no predictive validity — never use it to make relationship decisions.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "Numerology compatibility most often compares two people's…", options: [
              { id: "a", text: "Life Path numbers", correct: true, explanation: "The Life Path is the headline number, so people start there." },
              { id: "b", text: "Personal Day numbers", correct: false, explanation: "Those change every day, so you'd have to start over each morning." },
              { id: "c", text: "House numbers", correct: false, explanation: "Some people do read a house number, but it won't tell you about a couple." },
            ] },
            { id: "q2", type: "mcq", prompt: "In a compatibility reading, a 'challenging' pairing is traditionally framed as…", options: [
              { id: "a", text: "A chance to grow", correct: true, explanation: "It gives two people something to talk about." },
              { id: "b", text: "A sign it will fail", correct: false, explanation: "No number can tell you that." },
              { id: "c", text: "A reason to break up", correct: false, explanation: "That is a decision for two people. Numbers don't get a vote." },
            ] },
            { id: "q3", type: "mcq", prompt: "What actually drives real-world compatibility?", options: [
              { id: "a", text: "Talking, respect and shared values", correct: true, explanation: "No number can do those for you." },
              { id: "b", text: "Having the same Life Path number", correct: false, explanation: "Plenty of happy couples have different ones." },
              { id: "c", text: "Both having a master number, like 11", correct: false, explanation: "A master number doesn't make anyone easier to live with." },
            ] },
            { id: "q4", type: "true-false", prompt: "Numerology compatibility readings reliably predict whether a relationship will succeed.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — there's no predictive validity here." },
              { id: "f", text: "False", correct: true, explanation: "Correct — use it for conversation, not decisions." },
            ] },
            { id: "q5", type: "true-false", prompt: "It's appropriate to end a relationship because two people are 'numerologically incompatible.'", options: [
              { id: "t", text: "True", correct: false, explanation: "No — that's a misuse of a symbolic tool." },
              { id: "f", text: "False", correct: true, explanation: "Correct — numerology has no authority over real choices." },
            ] },
          ],
        },
        {
          id: "l12-cycles",
          title: "Personal cycles & honest practice",
          objective: "Summarize numerology's cycles and keep an honest, healthy perspective.",
          estMinutes: 5,
          blocks: [
            { kind: "text", text: "You've now met the Personal Year; numerology nests smaller cycles inside it too — a Personal Month (add the calendar month to your Personal Year and reduce) and even a Personal Day. Together they're meant to give a 'weather forecast' of themes at different zoom levels." },
            { kind: "table", headers: ["Cycle", "How it's built", "What it's said to color"], rows: [
              ["Personal Year", "Birth month + day + current year", "The year's overall theme"],
              ["Personal Month", "Personal Year + calendar month", "That month's flavor"],
              ["Personal Day", "Personal Month + calendar day", "The texture of a single day"],
            ] },
            { kind: "callout", tone: "tip", title: "How people actually use it", text: "The honest, healthy use is as a reflective ritual: a 1 year invites you to ask what you want to begin; a 9 month invites you to ask what you're ready to release. The questions are the value — the number is just the prompt that triggers them." },
            { kind: "callout", tone: "tip", title: "Hold it lightly", text: "These cycles make a rich framework for reflection and intention-setting — a way to give a year or a month a theme to work with. Keep it to that: numerology is for self-reflection, not a substitute for medical, legal, or financial advice." },
            { kind: "callout", tone: "safety", title: "Watch for these red flags", text: "Be wary of any reading that creates fear, demands money to 'fix' a number, discourages medical care, or pressures a major life decision. A trustworthy reading expands your options and self-understanding; it never narrows them or hands its authority to a stranger." },
            { kind: "keyfacts", items: [
              "Cycles nest: Year → Month → Day, each a finer-grained theme.",
              "The healthy use is reflection and intention-setting.",
              "Numerology never replaces medical, legal, or financial advice.",
              "Fear, urgency, or pressure to pay are red flags, not insight.",
            ] },
          ],
          quiz: [
            { id: "q1", type: "mcq", prompt: "To find your Personal Month, you add the calendar month number to your…", options: [
              { id: "a", text: "Personal Year number", correct: true, explanation: "A Personal Month nests inside the Personal Year: add the current calendar month to your Personal Year number, then reduce." },
              { id: "b", text: "Life Path number", correct: false, explanation: "The Life Path is fixed for life; the Personal Month is built from the Personal Year." },
              { id: "c", text: "Birth Day number", correct: false, explanation: "The Personal Month uses the Personal Year, not the birth day on its own." },
              { id: "d", text: "Destiny number", correct: false, explanation: "The Destiny (Expression) number comes from your name, not the monthly cycle." },
            ] },
            { id: "q2", type: "mcq", prompt: "The Personal cycles nest in which order, broadest to finest?", options: [
              { id: "a", text: "Year → Month → Day", correct: true, explanation: "Correct — each is a finer-grained theme inside the larger one." },
              { id: "b", text: "Day → Month → Year", correct: false, explanation: "That's reversed — the Year is the broadest." },
              { id: "c", text: "Month → Year → Day", correct: false, explanation: "The Year is the largest container." },
            ] },
            { id: "q3", type: "mcq", prompt: "Which is a red flag in a numerology reading?", options: [
              { id: "a", text: "Pressure to pay to 'fix' a number", correct: true, explanation: "A number can't break, so nobody needs paying to fix it." },
              { id: "b", text: "A question about what you want", correct: false, explanation: "That is a good use of a reading." },
              { id: "c", text: "An idea to set for the month ahead", correct: false, explanation: "That is a good use of a reading too, and it's free." },
            ] },
            { id: "q4", type: "true-false", prompt: "Numerology cycles are an appropriate substitute for financial or medical advice.", options: [
              { id: "t", text: "True", correct: false, explanation: "No — it's a reflective tool only." },
              { id: "f", text: "False", correct: true, explanation: "Correct — keep it to reflection." },
            ] },
            { id: "q5", type: "true-false", prompt: "A trustworthy reading expands your options rather than narrowing them with fear.", options: [
              { id: "t", text: "True", correct: true, explanation: "Correct — healthy practice broadens self-understanding." },
              { id: "f", text: "False", correct: false, explanation: "Fear-based, narrowing readings are a misuse." },
            ] },
          ],
        },
      ],
    },
  ],

  finalTest: [
    { id: "f1", type: "mcq", prompt: "Numerology is…", lessonId: "l1-what-numerology-is", options: [
      { id: "a", text: "A symbolic system", correct: true, explanation: "It gives each number a meaning, and you decide what fits." },
      { id: "b", text: "A branch of mathematics", correct: false, explanation: "It borrows adding from mathematics. The meanings come from tradition." },
      { id: "c", text: "A proven science", correct: false, explanation: "Nobody has shown that numbers shape a life." },
      { id: "d", text: "A type of astronomy", correct: false, explanation: "Astronomy studies the stars and planets." },
    ] },
    { id: "f2", type: "mcq", prompt: "The master numbers are…", lessonId: "l2-numbers-meanings", options: [
      { id: "a", text: "11, 22, 33", correct: true, explanation: "You keep these three as they are, because they're seen as extra strong." },
      { id: "b", text: "10, 20, 30", correct: false, explanation: "Those reduce to 1, 2 and 3 like any other number." },
      { id: "c", text: "3, 6, 9", correct: false, explanation: "Those are ordinary single digits." },
      { id: "d", text: "1, 11, 111", correct: false, explanation: "Of these, only 11 is a master number." },
    ] },
    { id: "f3", type: "mcq", prompt: "The number 1 represents…", lessonId: "l2-numbers-meanings", options: [
      { id: "a", text: "Independence", correct: true, explanation: "One goes first and goes alone. It is called the Leader." },
      { id: "b", text: "Nurturing and home", correct: false, explanation: "That is 6, the Nurturer." },
      { id: "c", text: "Completion", correct: false, explanation: "That is 9, at the end of the line." },
      { id: "d", text: "Partnership", correct: false, explanation: "That is 2, because it takes two." },
    ] },
    { id: "f4", type: "mcq", prompt: "The Life Path number is calculated from…", lessonId: "l3-life-path", options: [
      { id: "a", text: "Your full birth date", correct: true, explanation: "You reduce the month, the day and the year, then add them." },
      { id: "b", text: "The vowels in your name", correct: false, explanation: "That gives you the Soul Urge." },
      { id: "c", text: "The consonants in your name", correct: false, explanation: "That gives you the Personality number." },
      { id: "d", text: "Your favorite number", correct: false, explanation: "You're allowed to have one. It just isn't your Life Path." },
    ] },
    { id: "f5", type: "mcq", prompt: "Reduce '23' (a birth day) to a single digit:", lessonId: "l3-life-path", options: [
      { id: "a", text: "5", correct: true, explanation: "Add the two digits: 2 + 3 = 5." },
      { id: "b", text: "6", correct: false, explanation: "You'd get 6 by multiplying, and numerology adds." },
      { id: "c", text: "4", correct: false, explanation: "It's close. 2 + 3 is one more than that." },
      { id: "d", text: "23", correct: false, explanation: "It still has two digits. Only 11, 22 and 33 get to stay that way." },
    ] },
    { id: "f6", type: "mcq", prompt: "The Soul Urge number uses the…", lessonId: "l4-name-numbers", options: [
      { id: "a", text: "Vowels of your name", correct: true, explanation: "The vowels stand for what you want on the inside." },
      { id: "b", text: "Consonants of your name", correct: false, explanation: "Those give you the Personality number, which is what other people see." },
      { id: "c", text: "Year you were born", correct: false, explanation: "That is part of the Life Path." },
      { id: "d", text: "First letter of your name", correct: false, explanation: "That letter is the Cornerstone, which is a small reading of its own." },
    ] },
    { id: "f7", type: "mcq", prompt: "The Expression number uses…", lessonId: "l4-name-numbers", options: [
      { id: "a", text: "All the letters in your name", correct: true, explanation: "Every letter counts, so it is the fullest of the three name numbers." },
      { id: "b", text: "Only the vowels in your name", correct: false, explanation: "That is the Soul Urge." },
      { id: "c", text: "Only the date you were born", correct: false, explanation: "That is the Life Path." },
      { id: "d", text: "Only the consonants in your name", correct: false, explanation: "That is the Personality number." },
    ] },
    { id: "f8", type: "mcq", prompt: "In Pythagorean numerology, A equals…", lessonId: "l5-letter-chart", options: [
      { id: "a", text: "1", correct: true, explanation: "A is the first letter, so it is worth 1." },
      { id: "b", text: "9", correct: false, explanation: "9 is I and R." },
      { id: "c", text: "26", correct: false, explanation: "Letters are only ever worth 1 to 9." },
      { id: "d", text: "0", correct: false, explanation: "No letter is worth 0." },
    ] },
    { id: "f9", type: "mcq", prompt: "Chaldean letter values are based on…", lessonId: "l8-chaldean", options: [
      { id: "a", text: "How a letter sounds", correct: true, explanation: "That is why you have to look each letter up." },
      { id: "b", text: "Its place in the alphabet", correct: false, explanation: "That is the Pythagorean way." },
      { id: "c", text: "The date you were born", correct: false, explanation: "Birthdays don't have letters in them." },
      { id: "d", text: "Picking a number at random", correct: false, explanation: "The chart is fixed, even though it looks a bit random." },
    ] },
    { id: "f10", type: "mcq", prompt: "Which number is NOT assigned to letters in the Chaldean system?", lessonId: "l8-chaldean", options: [
      { id: "a", text: "9", correct: true, explanation: "9 is treated as sacred, so no single letter gets it. A whole name can still add up to 9." },
      { id: "b", text: "1", correct: false, explanation: "1 is used, for A and a few others." },
      { id: "c", text: "4", correct: false, explanation: "4 is used, for D, M and T." },
      { id: "d", text: "8", correct: false, explanation: "8 is used, for F and P." },
    ] },
    { id: "f11", type: "mcq", prompt: "Which number is identical in both systems?", lessonId: "l9-systems-compared", options: [
      { id: "a", text: "The Life Path", correct: true, explanation: "It comes from your birthday, so the letter chart never comes into it." },
      { id: "b", text: "The Expression number", correct: false, explanation: "That uses every letter of your name, and the two charts disagree about letters." },
      { id: "c", text: "The Soul Urge", correct: false, explanation: "That uses the vowels, and the two charts disagree about some of those." },
      { id: "d", text: "The Personality number", correct: false, explanation: "That uses the consonants, and the two charts disagree about many of those." },
    ] },
    { id: "f12", type: "mcq", prompt: "A Personal Year of 9 signals…", lessonId: "l10-personal-year", options: [
      { id: "a", text: "Letting go and finishing up", correct: true, explanation: "It is the last year of the nine, so it is a good time to clear things out." },
      { id: "b", text: "Starting something brand new", correct: false, explanation: "That is a 1 year, which comes right after." },
      { id: "c", text: "Settling down at home", correct: false, explanation: "That is closer to a 6 year." },
      { id: "d", text: "Working harder than ever", correct: false, explanation: "That is closer to a 4 year or an 8 year." },
    ] },
    { id: "f13", type: "mcq", prompt: "In the Pythagorean chart, which letters all equal 1?", lessonId: "l5-letter-chart", options: [
      { id: "a", text: "A, J, and S", correct: true, explanation: "They start the three rows of the chart, so they share the first column." },
      { id: "b", text: "A, B, and C", correct: false, explanation: "Those are worth 1, 2 and 3." },
      { id: "c", text: "I, R, and Z", correct: false, explanation: "I and R are worth 9, and Z is worth 8." },
      { id: "d", text: "X, Y, and Z", correct: false, explanation: "Those are worth 6, 7 and 8." },
    ] },
    { id: "f14", type: "mcq", prompt: "The master number 22 reduces to…", lessonId: "l6-master-numbers", options: [
      { id: "a", text: "4", correct: true, explanation: "2 + 2 = 4, so the Master Builder is a bigger version of the Builder." },
      { id: "b", text: "2", correct: false, explanation: "11 is the one that reduces to 2." },
      { id: "c", text: "6", correct: false, explanation: "33 is the one that reduces to 6." },
      { id: "d", text: "8", correct: false, explanation: "Add the two digits: 2 + 2 is 4." },
    ] },
    { id: "f15", type: "mcq", prompt: "The Personal Year is calculated from…", lessonId: "l10-personal-year", options: [
      { id: "a", text: "Birth month, birth day and this year", correct: true, explanation: "This year goes into the sum, and that is why it changes every January." },
      { id: "b", text: "The vowels in your full birth name", correct: false, explanation: "Those give you the Soul Urge." },
      { id: "c", text: "The year you were born, on its own", correct: false, explanation: "The birth year belongs to the Life Path. This one uses the year you're in now." },
      { id: "d", text: "Your Life Path number, times two", correct: false, explanation: "Numerology doesn't multiply, and the Life Path isn't part of this one." },
    ] },
    { id: "f16", type: "mcq", prompt: "The master number 11 is traditionally called…", lessonId: "l6-master-numbers", options: [
      { id: "a", text: "The Intuitive", correct: true, explanation: "11 is a stronger 2, so it feels a lot and notices a lot. It is also called the Messenger." },
      { id: "b", text: "The Master Builder", correct: false, explanation: "That is 22, the stronger 4." },
      { id: "c", text: "The Master Teacher", correct: false, explanation: "That is 33, the stronger 6." },
      { id: "d", text: "The Humanitarian", correct: false, explanation: "That is 9, and it isn't a master number." },
    ] },
    { id: "f17", type: "mcq", prompt: "R is the 18th letter of the alphabet. What is it worth in the Pythagorean system?", lessonId: "l7-pythagorean", options: [
      { id: "a", text: "9", correct: true, explanation: "Add the digits of its place: 1 + 8 = 9." },
      { id: "b", text: "1", correct: false, explanation: "1 is A, J and S." },
      { id: "c", text: "5", correct: false, explanation: "5 is E, N and W." },
      { id: "d", text: "18", correct: false, explanation: "18 is its place in the alphabet. Reduce it and you get 9." },
    ] },
    { id: "f18", type: "mcq", prompt: "A numerology compatibility reading can…", lessonId: "l11-compatibility", options: [
      { id: "a", text: "Give you something to talk about", correct: true, explanation: "That is the best thing it does. The talking is what helps." },
      { id: "b", text: "Predict if a couple will last", correct: false, explanation: "There's no evidence that any number can do that." },
      { id: "c", text: "Tell you who you should marry", correct: false, explanation: "That is a big decision, and a number shouldn't make it." },
      { id: "d", text: "Replace talking to each other", correct: false, explanation: "Nothing replaces that, including this." },
    ] },
    { id: "f19", type: "mcq", prompt: "The Personality number is derived from the…", lessonId: "l4-name-numbers", options: [
      { id: "a", text: "Consonants of your name", correct: true, explanation: "The consonants are the hard outer sounds, so they stand for what people meet first." },
      { id: "b", text: "Vowels of your name", correct: false, explanation: "Those give you the Soul Urge." },
      { id: "c", text: "Month you were born", correct: false, explanation: "That is part of the Life Path." },
      { id: "d", text: "First letter of your name", correct: false, explanation: "That letter is the Cornerstone, a small reading of its own." },
    ] },
    { id: "f20", type: "mcq", prompt: "The Chaldean system is best described as…", lessonId: "l8-chaldean", options: [
      { id: "a", text: "A chart based on sound, from 1 to 8", correct: true, explanation: "Letters that sound alike share a number, and 9 is kept back as sacred." },
      { id: "b", text: "A chart in alphabet order, 1 to 9", correct: false, explanation: "That is the Pythagorean system." },
      { id: "c", text: "Another name for the Pythagorean one", correct: false, explanation: "They are two different systems with two different letter charts." },
      { id: "d", text: "A system that only uses birth dates", correct: false, explanation: "It is mostly used for names." },
    ] },
    { id: "f21", type: "mcq", prompt: "Which is a red flag in a numerology reading?", lessonId: "l12-cycles", options: [
      { id: "a", text: "Pressure to pay to 'fix' a number", correct: true, explanation: "A number can't break. Someone who frightens you into paying is after your money." },
      { id: "b", text: "A question about what you want", correct: false, explanation: "That is a good use of a reading." },
      { id: "c", text: "An idea to set for the year ahead", correct: false, explanation: "That is a good use of a reading, and it costs nothing." },
      { id: "d", text: "A reading that leaves you more choices", correct: false, explanation: "That is what a good reading does." },
    ] },
    { id: "f22", type: "true-false", prompt: "Master numbers (11, 22, 33) are kept un-reduced.", lessonId: "l6-master-numbers", options: [
      { id: "t", text: "True", correct: true, explanation: "When you land on 11, 22 or 33 in a chart, you stop there." },
      { id: "f", text: "False", correct: false, explanation: "Other numbers get reduced. These three stay as they are." },
    ] },
    { id: "f23", type: "true-false", prompt: "There is one objectively correct numerology system.", lessonId: "l9-systems-compared", options: [
      { id: "t", text: "True", correct: false, explanation: "There's nothing to test them against, so neither one can win." },
      { id: "f", text: "False", correct: true, explanation: "Pick the one that makes sense to you, and use the same one all the way through." },
    ] },
    { id: "f24", type: "true-false", prompt: "Numerology can substitute for medical or financial advice.", lessonId: "l1-what-numerology-is", options: [
      { id: "t", text: "True", correct: false, explanation: "Your health belongs with a doctor, and your money belongs with someone trained to look after it." },
      { id: "f", text: "False", correct: true, explanation: "Numerology is good for thinking about yourself. The big decisions need real advice." },
    ] },
    { id: "f25", type: "true-false", prompt: "The Life Path number is the same whichever system you use, because it's built from a date.", lessonId: "l3-life-path", options: [
      { id: "t", text: "True", correct: true, explanation: "The two systems only disagree about letters, and a date has none." },
      { id: "f", text: "False", correct: false, explanation: "A date has no letters in it, so there's nothing for the systems to disagree about." },
    ] },
    { id: "f26", type: "true-false", prompt: "The Pythagorean letter chart includes a letter worth 0.", lessonId: "l5-letter-chart", options: [
      { id: "t", text: "True", correct: false, explanation: "Every letter is worth something between 1 and 9." },
      { id: "f", text: "False", correct: true, explanation: "The chart starts at 1 and stops at 9." },
    ] },
  ],
};
