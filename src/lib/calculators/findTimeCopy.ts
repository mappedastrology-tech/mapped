/** Words for /find-birth-time. */
export const FIND_TIME_ANSWER = "Your birth time is the hour and minute you were born, and it decides your rising sign and your houses. Look for it first on your long birth certificate, in hospital records or in a baby book. If nobody wrote it down, astrologers can narrow it to a likely stretch of the day by working out which rising sign fits you. That’s called birth time rectification.";

/** Average minutes each sign spends rising in Chicago, checked by tests/skyPages.test.ts. */
export const RISING_MINUTES: Record<string, number> = {
  Aries: 69, Taurus: 85, Gemini: 114, Cancer: 143, Leo: 154, Virgo: 150, Libra: 153, Scorpio: 154, Sagittarius: 143, Capricorn: 111, Aquarius: 82, Pisces: 70,
};

/** Where to look, easiest first. */
export const WHERE: [place: string, how: string][] = [
  ["Your birth certificate", "Many short certificates leave the time off. Ask the vital records office of the state or country you were born in for the long version, and check that it includes the time before you pay."],
  ["Your family", "Ask your parents, grandparents, aunts and older siblings. “It was still dark” or “we’d missed lunch” is useful, too."],
  ["Baby things", "Look at the hospital bracelet, the crib card, the baby book, birth announcements and the backs of old photos."],
  ["The hospital", "Ask the medical records office for your mother’s delivery record. Hospitals don’t keep records forever, so older ones may be gone."],
  ["Church and town papers", "Baptism records and old newspaper announcements sometimes give the time."],
];

export const FIND_TIME_QUESTIONS: { q: string; a: string }[] = [
  { q: "Can I find my birth time online for free?", a: "Usually not. Birth records are private in most places, so a website that promises to look yours up from your name can’t really do it. You can ask your vital records office for a certificate that shows the time, and most offices charge a fee for it." },
  { q: "Can you calculate your exact birth time?", a: "Nobody can work out the exact minute from your personality or your life. What can be worked out exactly is which sign was rising at each hour of the day you were born. Matching those signs to you gives a likely stretch of an hour or two." },
  { q: "What is birth time rectification?", a: "It’s when an astrologer works backward from what you’re like, and from big events in your life, to a likely birth time. Two astrologers can come up with different answers, so treat the result as a good guess." },
  { q: "What can I use in my chart without a birth time?", a: "You can use the signs of your Sun, Mercury, Venus and every slower planet. Your Moon sign is right on most days, too. You’ll be missing your rising sign, your houses and your places map." },
  { q: "What time should I use if I don’t know my birth time?", a: "Many astrologers use noon, because it’s never more than twelve hours wrong. Then ignore the rising sign and the houses. If you put a made-up time into an app, it will show you a rising sign that’s probably not yours." },
  { q: "How accurate does a birth time need to be?", a: "Within about ten minutes is fine for most charts. If your rising sign changed close to your birth time, even a few minutes can matter. The table on this page shows how long each sign stays." },
  { q: "Is the time on my birth certificate exact?", a: "Often it’s rounded. Someone looked at a clock and wrote it down when things had calmed down, so times that end in 0 or 5 are very common. It’s still the best record you can get." },
];
