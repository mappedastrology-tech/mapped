"use client";

/**
 * You Tab — your birth chart, all placements, and interpretations.
 *
 * Loads chart data from sessionStorage (after first calculation)
 * or from Supabase (if the user is logged in and has a saved chart).
 * Placements expand inline as accordions showing Dolly's interpretations.
 *
 * Now includes: Chart Ruler section, Stellium detection, and
 * Contradiction warnings for conflicting placements.
 */

import { chosenNameOf } from "@/lib/chosenName";
import { useEffect, useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import ChartWheel, { SIGN_NAMES } from "@/components/ChartWheel";
import ChartWheelStar from "@/components/ChartWheelStar";
import SignPlate from "@/components/SignPlate";
// Interpretations removed — Big 3 section no longer shown
import PlacementAccordion from "@/components/PlacementAccordion";
import ExtraPlacementCard, { degreeAndHouse, type ExtraPointKey } from "@/components/ExtraPlacementCard";
import InfoTip from "@/components/InfoTip";
import ShareCard from "@/components/ShareCard";
import { getGlossaryEntry } from "@/lib/glossary";
import { supabase } from "@/lib/supabase";
import { calculateChart } from "@/lib/astro/calculateChart";
import { getMeanLilithData } from "@/lib/astro/lilithClient";
import { SIGN_FULL } from "@/lib/knowledge";
import { RISING_DESCRIPTIONS } from "@/lib/risingDescriptions";
import { getChartRuler } from "@/lib/chartRuler";
import { moonSignRange, moonPhaseRange } from "@/lib/astro/moonRange";
import { birthPhaseForAngle, birthPhaseLabel } from "@/lib/astro/birthMoonPhase";
import { getSectLight, getLordOfTheYear, type SectLightInfo, type LordOfTheYearInfo } from "@/lib/rulers";
import { detectContradictions, detectStelliums, type Contradiction, type Stellium } from "@/lib/contradictions";
import { analyzeChart, type ChartAnalysis } from "@/lib/chartAnalysis";
import ChartInsightsPanel from "@/components/ChartInsightsPanel";
import VedicChartPanel from "@/components/VedicChartPanel";
import type { VedicDetails } from "@/lib/astro/vedic/vedicChart";
import { chartCalcParams, chartSystemFromRow, chartSystemLabel, type ChartSystem } from "@/lib/astro/vedic/system";
import { HOUSE_SYSTEM_LABELS } from "@/lib/astro/vedic/houses";
import { applyBirthTimezone, chartColumns, fetchBirthTimezone, systemColumns, writeWithOptionalColumns } from "@/lib/chartSystemSync";
import { isResolvedZone, type BirthOffset } from "@/lib/astro/birthTimezone";
import BirthTimezoneLine from "@/components/BirthTimezoneLine";
import LocalDaylightNote from "@/components/LocalDaylightNote";
import { localDaylightNote } from "@/lib/astro/localDaylightTime";
import { useTheme } from "@/components/ThemeProvider";
import { degreeInSign } from "@/lib/astro/degrees";

interface Planet {
  name: string;
  sign: string;
  signNum: number;
  position: number;
  absPosition: number;
  house: string | null;
  retrograde: boolean;
}

interface House {
  number: number;
  sign: string;
  signNum: number;
  position: number;
  absPosition: number;
}

interface RisingCusp {
  current: string;
  alternate: string;
  position: number;
  message: string;
}

interface ChartData {
  name: string;
  birthDate: string;
  birthTime: string;
  unknownTime: boolean;
  cityName: string;
  latitude: number;
  longitude: number;
  timezone?: string | null;
  /** How the birth time was converted to UT (zone, offset, LMT, clock change). */
  timezoneInfo?: BirthOffset | null;
  /** Placidus can't be cast above the polar circles; the houses fell back to Porphyry. */
  polarFallback?: boolean;
  bigThree: { sun: string; moon: string; rising: string };
  planets: Planet[];
  houses: House[];
  aspects: Array<{
    p1Name: string;
    p2Name: string;
    aspect: string;
    orbit: number;
    aspectDegrees: number;
  }>;
  risingCusp?: RisingCusp | null;
  specialPoints?: Array<{
    name: string;
    sign: string;
    signNum: number;
    position: number;
    absPosition: number;
    house: string | null;
    retrograde: boolean;
  }>;
  midheaven?: {
    sign: string;
    signNum: number;
    position: number;
    absPosition: number;
  } | null;
  /** Exactly opposite the Ascendant and the Midheaven (time-dependent). */
  descendant?: { sign: string; signNum: number; position: number; absPosition: number; house?: number | null } | null;
  ic?: { sign: string; signNum: number; position: number; absPosition: number; house?: number | null } | null;
  vertex?: { sign: string; signNum: number; position: number; absPosition: number; house?: number | null } | null;
  partOfFortune?: { sign: string; signNum: number; position: number; absPosition: number; house: number | null; isDayChart: boolean } | null;
  /** Ceres, Pallas, Juno, Vesta (1900–2100). */
  asteroids?: Array<{ name: string; sign: string; signNum: number; position: number; absPosition: number; house: number | null; retrograde: boolean }>;
  /** Exact Ascendant (with whole-sign houses, house 1 starts at 0° of the sign instead). */
  ascendant?: { sign: string; signNum: number; position: number; absPosition: number } | null;
  /** Zodiac / ayanamsa / houses / nodes the positions are in. */
  system?: ChartSystem;
  /** Nakshatras, navamsa, dasha inputs — sidereal charts only. */
  vedic?: VedicDetails | null;
}

const PLANET_SYMBOLS: Record<string, string> = {
  Sun: "\u2609", Moon: "\u263D", Mercury: "\u263F", Venus: "\u2640",
  Mars: "\u2642", Jupiter: "\u2643", Saturn: "\u2644", Uranus: "\u2645",
  Neptune: "\u2646", Pluto: "\u2647",
};

// U+FE0E asks for the text glyph, not an emoji, where a font has both.
const ASTEROID_SYMBOLS: Record<string, string> = {
  Ceres: "\u26B3\uFE0E", Pallas: "\u26B4\uFE0E", Juno: "\u26B5\uFE0E", Vesta: "\u26B6\uFE0E",
};

const MC_DESCRIPTIONS: Record<string, { summary: string; career: string; shadow: string; advice: string }> = {
  Ari: { summary: "You're meant to be known for being first — a pioneer, an initiator, someone who starts things nobody else has the nerve to start. Your career thrives when you're leading, competing, or breaking new ground. Authority that tries to slow you down tends to feel suffocating.", career: "Entrepreneurship, athletics, emergency services, surgery, military leadership, any field where you're the one making the first call. You need autonomy or you wilt. Roles that let you start things from scratch are where you shine brightest.", shadow: "Burning bridges by moving too fast, alienating collaborators with your impatience, or job-hopping before anything has time to grow. Your reputation can swing from 'trailblazer' to 'loose cannon' if you don't learn when to slow down.", advice: "Build something you'd be proud to put your name on. Channel your competitive fire into one thing at a time. You don't need to fight everyone — just the battles that actually matter to your legacy." },
  Tau: { summary: "You're meant to be known for building things of lasting value. Your career thrives when it involves beauty, resources, or tangible results. People trust your reliability and taste. Slow, steady career growth suits you better than overnight success.", career: "Finance, real estate, food and hospitality, luxury goods, agriculture, music, interior design — anything where you can build something beautiful and enduring. You're the person who makes things feel substantial and worth investing in.", shadow: "Getting so comfortable in a role that you stop growing. Resisting necessary career pivots because the unknown terrifies you. Staying in a well-paying job you hate because it funds the lifestyle you need.", advice: "Your career isn't a sprint — it's a vineyard. Plant now, tend patiently, and trust that compounding effort always pays off. Don't let comfort become the ceiling on your ambition." },
  Gem: { summary: "You're meant to be known for your mind — communication, ideas, versatility. Your career thrives when it involves writing, speaking, teaching, or connecting people and ideas. You may have multiple career paths and that's by design.", career: "Journalism, teaching, marketing, social media, translation, sales, podcasting, consulting — anything that lets you use your voice and make connections. You're the bridge between people, ideas, and industries.", shadow: "Spreading yourself so thin that you become a jack of all trades and master of none. Starting projects you don't finish. Being perceived as flaky or unreliable when you're actually just bored.", advice: "Your versatility is a feature, not a bug. But pick two or three lanes and go deep. The world needs your ideas packaged into something tangible — not just floating in conversation." },
  Can: { summary: "You're meant to be known for nurturing and protecting. Your career thrives when it involves caring for others, creating safe spaces, or building something that feels like home. Your public reputation is warm, trustworthy, and emotionally intelligent.", career: "Healthcare, therapy, education, real estate, food service, childcare, social work, hospitality — anywhere people need to feel held and safe. You build loyalty that money can't buy.", shadow: "Taking on everyone's emotions at work until you're burned out. Struggling to separate personal feelings from professional decisions. Avoiding leadership because vulnerability feels too exposed in public.", advice: "Your emotional intelligence is a career superpower — not a weakness. Lead with it. Build teams that feel like family, and people will follow you anywhere." },
  Leo: { summary: "You're meant to be known for your creative vision and leadership. Your career thrives when you're visible, expressive, and in charge of something that matters. You need recognition to stay motivated — a behind-the-scenes role will drain you.", career: "Entertainment, fashion, teaching, politics, creative direction, public speaking, management, luxury brands — anywhere you can put your stamp on something and be seen doing it. You're a natural on stage, literal or figurative.", shadow: "Needing applause so badly that you can't handle criticism. Dominating collaborative environments. Burning out because you can't delegate — nobody does it as well as you, right?", advice: "Your light isn't diminished by sharing the spotlight. The best Leo MC legacy isn't being the star — it's being the one who made everyone else shine brighter too." },
  Vir: { summary: "You're meant to be known for excellence, precision, and genuine competence. Your career thrives when it involves problem-solving, analysis, health, or service. People respect your work ethic and your eye for detail.", career: "Healthcare, data analysis, editing, nutrition, veterinary science, quality assurance, accounting, research — any field that rewards doing things right instead of doing them loudly. You're the person they call when it actually has to work.", shadow: "Perfectionism that paralyzes you from shipping anything. Underselling your accomplishments because nothing feels good enough. Becoming the office workhorse while others take credit.", advice: "Your standards are a gift. But done is better than perfect, and you deserve to be recognized for the work you do. Stop waiting until it's flawless to put your name on it." },
  Lib: { summary: "You're meant to be known for bringing people together and creating beauty. Your career thrives in partnerships, diplomacy, design, or justice. Your public image is charming and balanced — people see you as fair and aesthetically minded.", career: "Law, mediation, interior design, fashion, event planning, public relations, couples therapy, art curation — anywhere that needs someone to make things beautiful and fair simultaneously.", shadow: "Avoiding necessary conflict until it explodes. Being so focused on what others want that you lose your own professional identity. Choosing the pretty option over the right one.", advice: "Your gift for harmony is rare. Use it strategically — the world needs people who can hold opposing sides together. Just don't lose yourself in the middle." },
  Sco: { summary: "You're meant to be known for depth, transformation, and fearless truth-telling. Your career thrives when it involves research, psychology, investigation, or anything that requires seeing what others can't. Your public presence is magnetic and intense.", career: "Psychology, forensics, surgery, investigative journalism, crisis management, finance, hospice care, sex therapy — anywhere that requires going into the dark places other people avoid.", shadow: "Power struggles at work that consume you. Being so intense that colleagues find you intimidating. Holding grudges that torpedo professional relationships.", advice: "You see what others refuse to look at — that's your edge. Channel your intensity into transformation, not control. The career that makes you confront death, power, or hidden truth is the one that makes you feel alive." },
  Sag: { summary: "You're meant to be known for your vision, wisdom, and expansive worldview. Your career thrives in education, travel, publishing, philosophy, or anything that broadens horizons. People see you as inspiring and optimistic.", career: "Higher education, publishing, travel industry, international business, coaching, motivational speaking, religion, outdoor adventure — anything that lets you teach, explore, or expand someone's world.", shadow: "Overpromising and underdelivering because you got excited about the next thing. Being perceived as preachy or know-it-all. Resisting the boring operational work that actually makes visions real.", advice: "Your optimism is contagious — but pair it with follow-through. The teacher who changes lives isn't the one with the most ideas; it's the one who shows up every day." },
  Cap: { summary: "You're meant to be known for building something substantial and lasting. Your career is the backbone of your identity — you take your professional reputation extremely seriously. Authority, structure, and long-term achievement define your public life. You were built for leadership that earns respect over time.", career: "Corporate leadership, law, architecture, government, banking, engineering, anything with a clear hierarchy where hard work is rewarded with increasing authority. You're built for institutions and legacies.", shadow: "Workaholism that destroys your personal life. Measuring your worth entirely by your title. Being so focused on climbing that you forget to enjoy the view.", advice: "You'll get to the top — that was never in question. The real question is whether you'll have anyone left beside you when you arrive. Build the career AND the life." },
  Aqu: { summary: "You're meant to be known for innovation and doing things differently. Your career thrives when it involves technology, social change, community building, or disrupting outdated systems. People see you as ahead of your time.", career: "Tech, nonprofit leadership, scientific research, activism, aerospace, UX design, community organizing — any field that lets you reimagine how things are done and build something the future needs.", shadow: "Being so unconventional that no one takes you seriously. Alienating the very people you're trying to help because you refuse to play the game. Intellectualizing problems instead of solving them.", advice: "You're here to change systems, not just critique them. Find the institution most in need of disruption and plant yourself there. Your weirdness is your resume." },
  Pis: { summary: "You're meant to be known for your compassion, creativity, and spiritual depth. Your career thrives in art, healing, music, film, or any field that requires imagination and empathy. Your public image has an ethereal, otherworldly quality.", career: "Music, film, therapy, spiritual work, photography, hospice care, poetry, dance, nonprofit work — anywhere the currency is feeling, not logic. You're the artist, the healer, the one who makes people cry in a good way.", shadow: "Escapism that looks like a career crisis. Difficulty with the business side of your art. Absorbing other people's energy until you can't function in professional settings.", advice: "Your sensitivity is your career superpower — but you need structure to support it. Find a container for your gifts. The world needs what you make, but it needs you to show up consistently to receive it." }
};

const CHIRON_DESCRIPTIONS: Record<string, { wound: string; patterns: string; healing: string; advice: string }> = {
  Ari: { wound: "Chiron in Aries points to a tender spot around asserting yourself and taking up space. Some people with this placement learned early that being bold or wanting things for themselves drew criticism, so they hesitate right when they want to act. Others push hard to prove they can. You may recognize one of these, both, or neither.", patterns: "This can show up as swinging between speaking up forcefully and staying quiet. You might find starting things harder than finishing them, even when you are good at both. Some people with this placement let others go first and then feel frustrated that they did.", healing: "People with Chiron in Aries often become good at encouraging others to act for themselves. Once you have worked through your own hesitation, you can recognize it in someone else and help them move past it.", advice: "Practice small acts of asking for what you want, and notice what actually happens. Each time you act without waiting for permission, you collect evidence that it is safe to do so." },
  Tau: { wound: "Chiron in Taurus points to a tender spot around self-worth and feeling secure. For some people with this placement, money or stability felt uncertain at some point, or they came to believe they had to earn their place by being useful. You may notice this most when you are deciding what you deserve.", patterns: "This can show up as working extra hard to feel safe, holding on to things or situations longer than you want to, or charging less than your work is worth. Some people with this placement find it hard to rest without feeling guilty.", healing: "People with Chiron in Taurus often help others feel steady and worthy just as they are. Your own search for security can make you patient, grounding company for someone who is struggling.", advice: "Practice receiving without earning it first, whether that is a compliment, a gift or an afternoon off. Your worth does not depend on what you produce, and small experiments with rest can help you feel that." },
  Gem: { wound: "Chiron in Gemini points to a tender spot around being heard and understood. Some people with this placement remember times when their questions or ideas were brushed aside, and they learned to doubt their own voice. You may notice it as a pause before you speak, or a worry that you will be misunderstood.", patterns: "This can show up as talking a lot to make sure you are understood, or going quiet in the moments that matter to you. Some people with this placement rewrite a message many times before sending it.", healing: "People with Chiron in Gemini often become thoughtful writers, teachers or listeners. Because you know what it feels like to go unheard, you tend to make room for other people's voices.", advice: "Say one thing this week that you would usually keep to yourself, and notice how it lands. Your words do not need to be perfect to be worth sharing." },
  Can: { wound: "Chiron in Cancer points to a tender spot around belonging and feeling emotionally safe. Some people with this placement grew up in homes that felt unpredictable, and others simply carry a longing for a sense of home that is hard to name. Your own story may look like either of these or like neither.", patterns: "This can show up as taking care of everyone else while finding it hard to accept care yourself. You might feel most comfortable in the helper role, or notice that you rarely ask for support even when you need it.", healing: "People with Chiron in Cancer often have a gift for making others feel welcome and looked after. Your sensitivity to what people need helps them feel at home with you.", advice: "Let someone take care of you in a small way and notice how it feels. You do not have to be the strong one all the time for people to value you." },
  Leo: { wound: "Chiron in Leo points to a tender spot around being seen and expressing yourself. Some people with this placement learned that wanting attention or praise was something to hide, and now they feel shy about sharing what they make. You may notice it when you hold back an idea or a piece of work you care about.", patterns: "This can show up as downplaying your talents, waiting for permission to share your work, or feeling unnoticed in a group. Some people with this placement swing between hiding and wanting very much to be recognized.", healing: "People with Chiron in Leo often become generous encouragers of other people's creativity. You know how much it means to be seen, so you tend to notice and celebrate others.", advice: "Make or share something small without waiting for it to be finished or approved. Enjoying your own creativity is reason enough to do it." },
  Vir: { wound: "Chiron in Virgo points to a tender spot around feeling good enough. Some people with this placement absorbed a lot of criticism at some point, or set themselves very high standards to feel safe. You may notice it in how you talk to yourself about your work.", patterns: "This can show up as being harder on yourself than on anyone else, apologizing often, or finding it hard to call something finished. Some people with this placement keep improving things long after they are good enough.", healing: "People with Chiron in Virgo often help others see their worth without needing to be perfect. Your eye for detail can become a gentle, practical kind of care.", advice: "Pick one task this week and call it done when it is good enough. Notice that the world keeps going and that you are still capable." },
  Lib: { wound: "Chiron in Libra points to a tender spot around relationships and balance. Some people with this placement learned that keeping the peace mattered more than saying what they needed. You may notice it when you agree to something before checking whether you want it.", patterns: "This can show up as giving more than you receive in relationships, avoiding conflict, or feeling uneasy when you are on your own. Some people with this placement find it hard to know their own preference until someone else has stated theirs.", healing: "People with Chiron in Libra often become wise about fairness in relationships. You can help others find a balance that respects both people.", advice: "Practice naming one small preference out loud, such as where to eat or what to watch. A relationship that is good for you has room for what you want too." },
  Sco: { wound: "Chiron in Scorpio points to a tender spot around trust and closeness. Some people with this placement have been through a loss or a breach of trust, and others simply feel a strong need to protect themselves before letting anyone in. You may notice it in how carefully you decide whom to trust.", patterns: "This can show up as testing people before relying on them, keeping your guard up, or feeling drawn to intense situations. Some people with this placement notice that control feels safer than openness.", healing: "People with Chiron in Scorpio are often steady company during hard times. You can stay present with grief, anger or fear without looking away, which helps others feel less alone.", advice: "Let one trustworthy person see a little more of you than usual, at a pace that feels safe. Trust can be built in small steps." },
  Sag: { wound: "Chiron in Sagittarius points to a tender spot around meaning and belief. Some people with this placement had their hopes or beliefs dismissed, or lost faith in something they once relied on. You may notice it as a hesitation to commit to any one set of beliefs, or a restless search for answers.", patterns: "This can show up as moving between big optimism and disappointment, or exploring many philosophies without settling on one. Some people with this placement feel like outsiders to the beliefs they grew up with.", healing: "People with Chiron in Sagittarius often help others find their own sense of meaning. Because you have questioned things deeply, you can be a respectful guide for someone else's search.", advice: "Write down three things you believe today, in your own words. Your sense of meaning can grow out of your own experience." },
  Cap: { wound: "Chiron in Capricorn points to a tender spot around achievement and responsibility. Some people with this placement took on a lot of responsibility early, or came to feel that their value depended on what they accomplished. You may notice it in how hard it is to stop working.", patterns: "This can show up as working harder than anyone while still feeling behind, having complicated feelings about authority, or finding rest uncomfortable. Some people with this placement feel they have to earn every bit of approval.", healing: "People with Chiron in Capricorn often become kind mentors. You can show others how to build something solid without losing themselves in it.", advice: "Schedule rest the way you would schedule work, and keep the appointment. Your worth was there before any of your accomplishments." },
  Aqu: { wound: "Chiron in Aquarius points to a tender spot around fitting in and being different. Some people with this placement felt like outsiders in groups and learned to hold back the parts of themselves that seemed unusual. You may notice it when you join a new group.", patterns: "This can show up as keeping people at a friendly distance, thinking through feelings instead of feeling them, or leaving groups before they can leave you. Some people with this placement feel most comfortable when they are slightly apart from the crowd.", healing: "People with Chiron in Aquarius often build the kind of community where different people feel welcome. Your outsider's view can help a group see what it has been missing.", advice: "Let one group see a little more of what makes you different. You may find you belong more easily than you expected." },
  Pis: { wound: "Chiron in Pisces points to a tender spot around sensitivity and boundaries. Some people with this placement were told they felt things too strongly, and they learned to hide how much they take in. You may notice it when other people's moods affect you more than you expect.", patterns: "This can show up as absorbing other people's feelings, finding boundaries hard to hold, or needing a lot of time alone to recover. Some people with this placement drift into daydreams or distraction when life feels overwhelming.", healing: "People with Chiron in Pisces often have deep compassion and a gift for art, care or spiritual work. Your sensitivity helps others feel understood.", advice: "Build small boundaries that protect your energy, like time alone after a busy day. Protecting your sensitivity is what lets you keep offering it." },
};

const NORTH_NODE_DESCRIPTIONS: Record<string, { direction: string; comfort: string; patterns: string; advice: string }> = {
  Ari: { direction: "With your North Node in Aries, the growth this axis describes is toward independence and courage. It suggests that making decisions on your own and saying plainly what you need can be very rewarding for you.", comfort: "Your South Node in Libra describes what comes easily to you: cooperation, keeping the peace and considering other people first. Those strengths stay with you. The North Node invites you to lean on them a little less and practice speaking for yourself.", patterns: "Some people with this axis notice that they ask for many opinions before deciding, or stay quiet to avoid conflict. You might find it hard to know what you want when the people around you have strong preferences.", advice: "Try making one small decision this week without checking with anyone first. Your gift for cooperation stays with you, and your own voice can grow beside it." },
  Tau: { direction: "With your North Node in Taurus, the growth this axis describes is toward steadiness, simple pleasures and self-worth. It suggests that calm and consistency can be deeply rewarding for you.", comfort: "Your South Node in Scorpio describes what comes easily: depth, intensity and the ability to get through hard times. That resilience is a real strength. The North Node invites you to practice the quieter skill of enjoying things when they are going well.", patterns: "Some people with this axis notice that calm periods feel unfamiliar or even suspicious, or that they are drawn to intense situations. You might find yourself bracing for change when nothing needs to change.", advice: "Spend time on something slow and pleasant, like cooking, gardening or a long walk, and let it be enough. Peace is something you can build on purpose." },
  Gem: { direction: "With your North Node in Gemini, the growth this axis describes is toward curiosity, listening and everyday conversation. It suggests that asking questions and staying open to new information can bring a lot into your life.", comfort: "Your South Node in Sagittarius describes what comes easily: big-picture thinking, strong beliefs and confidence in your view. Those are real gifts. The North Node invites you to pair them with more questions and closer attention to detail.", patterns: "Some people with this axis notice that they explain before they listen, or skip over details that later turn out to matter. You might feel impatient when a conversation moves slowly.", advice: "In your next conversation, ask one more question than you normally would. The words 'tell me more' can open a lot up for you." },
  Can: { direction: "With your North Node in Cancer, the growth this axis describes is toward emotional openness, home and close belonging. It suggests that letting yourself need people can be deeply rewarding for you.", comfort: "Your South Node in Capricorn describes what comes easily: responsibility, discipline and handling things on your own. Those skills will keep serving you. The North Node invites you to let others help and to give time to your feelings.", patterns: "Some people with this axis notice that they keep working when they are tired or sad, or keep people at arm's length to stay in control. You might find it easier to achieve something than to ask for comfort.", advice: "Share one feeling with someone you trust this week, even a small one. Your home life and close relationships deserve as much of your energy as your goals." },
  Leo: { direction: "With your North Node in Leo, the growth this axis describes is toward creativity, joy and letting yourself be seen. It suggests that sharing what you make and what you love can be very rewarding for you.", comfort: "Your South Node in Aquarius describes what comes easily: clear thinking, fitting into groups and working for a shared cause. Those strengths stay with you. The North Node invites you to step forward as yourself as well.", patterns: "Some people with this axis notice that they deflect compliments, stay in the background, or put a group's needs ahead of their own creative wishes.", advice: "Make something personal and show it to one person. Letting yourself enjoy being seen is part of the growth this axis describes." },
  Vir: { direction: "With your North Node in Virgo, the growth this axis describes is toward practical routines, useful skills and attention to detail. It suggests that small daily habits can make a big difference for you.", comfort: "Your South Node in Pisces describes what comes easily: intuition, compassion and imagination. Those gifts are real. The North Node invites you to give them a practical shape.", patterns: "Some people with this axis notice that routine feels dull, or that their ideas stay daydreams. You might feel a great deal and find it harder to organize what comes next.", advice: "Pick one dream and write down the first three practical steps toward it. Structure gives your imagination somewhere to land." },
  Lib: { direction: "With your North Node in Libra, the growth this axis describes is toward partnership, cooperation and fairness. It suggests that working closely with others can bring out your best.", comfort: "Your South Node in Aries describes what comes easily: independence, quick decisions and courage. Those qualities stay with you. The North Node invites you to slow down and include others in what you do.", patterns: "Some people with this axis notice that they decide alone and then wonder why others are not on board, or that closeness feels like a limit on their freedom.", advice: "Ask someone for their view before your next decision and take it seriously. Working with others can make your courage go further." },
  Sco: { direction: "With your North Node in Scorpio, the growth this axis describes is toward emotional depth, closeness and change. It suggests that letting go of what no longer fits can open space for what matters more to you.", comfort: "Your South Node in Taurus describes what comes easily: building stability, patience and enjoying what you have. Those are real strengths. The North Node invites you to let things change when they need to.", patterns: "Some people with this axis notice that they hold on to habits, belongings or situations after those have stopped fitting. You might feel uneasy around strong emotions or big changes.", advice: "Choose one thing you have outgrown and let it go gently. Change can feel like loss at first and still leave you better off." },
  Sag: { direction: "With your North Node in Sagittarius, the growth this axis describes is toward meaning, adventure and trusting the bigger picture. It suggests that committing to what you believe can be very rewarding for you.", comfort: "Your South Node in Gemini describes what comes easily: gathering information, making connections and talking things through. Those skills stay useful. The North Node invites you to choose a direction and follow it.", patterns: "Some people with this axis notice that they keep researching instead of deciding, or keep every option open for a long time.", advice: "Pick one thing you care about and take a real step toward it, even before you have every answer." },
  Cap: { direction: "With your North Node in Capricorn, the growth this axis describes is toward ambition, responsibility and building something lasting in the wider world. It suggests that stepping into a public role can be very rewarding for you.", comfort: "Your South Node in Cancer describes what comes easily: caring for others, creating belonging and making people feel at home. Those gifts stay with you. The North Node invites you to give your own goals the same care.", patterns: "Some people with this axis notice that they put family needs ahead of their own plans every time, or hold back from success because it might change their relationships.", advice: "Set one goal for yourself outside your home life and take the first step this week. The people who care about you can share in your success." },
  Aqu: { direction: "With your North Node in Aquarius, the growth this axis describes is toward community, friendship and working for something larger than yourself. It suggests that using your gifts for a group can be very rewarding for you.", comfort: "Your South Node in Leo describes what comes easily: warmth, creativity and confidence in front of others. Those gifts are real and stay with you. The North Node invites you to share the spotlight and put those gifts toward a shared purpose.", patterns: "Some people with this axis notice that they feel most at ease leading or performing, and less sure of themselves as one member of a team. You might find it a stretch to step back and let others shine.", advice: "Find a group or cause you care about and offer your talents to it. Your creativity can reach further when it serves people you believe in." },
  Pis: { direction: "With your North Node in Pisces, the growth this axis describes is toward compassion, imagination and trusting what you cannot fully explain. It suggests that rest, art or spiritual practice can be very rewarding for you.", comfort: "Your South Node in Virgo describes what comes easily: analysis, order and solving problems. Those skills stay useful. The North Node invites you to let some things stay unfinished or uncertain.", patterns: "Some people with this axis notice that they analyze feelings instead of feeling them, or try to fix people when listening would help more. You might feel uneasy when things cannot be planned.", advice: "Spend some time each week on something with no goal, like music, art or quiet reflection. Some of the best parts of life happen when you stop managing them." },
};

function elementColor(sign: string): string {
  if (["Ari", "Leo", "Sag"].includes(sign)) return "text-terracotta";
  if (["Tau", "Vir", "Cap"].includes(sign)) return "text-sage";
  if (["Gem", "Lib", "Aqu"].includes(sign)) return "text-amber";
  return "text-lavender";
}

// Maps Kerykeion house strings like "Fifth_House" to numbers
function houseToNum(house: string | number | null | undefined): number | null {
  if (house == null) return null;
  if (typeof house === "number") return house >= 1 && house <= 12 ? house : null;
  const map: Record<string, number> = {
    First: 1, Second: 2, Third: 3, Fourth: 4, Fifth: 5, Sixth: 6,
    Seventh: 7, Eighth: 8, Ninth: 9, Tenth: 10, Eleventh: 11, Twelfth: 12,
  };
  const word = String(house).split("_")[0];
  return map[word] || null;
}

const ORDINAL: Record<number, string> = {
  1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th", 6: "6th",
  7: "7th", 8: "8th", 9: "9th", 10: "10th", 11: "11th", 12: "12th",
};

const CHIRON_HOUSE: Record<number, string> = {
  1: "In the 1st house, this tender spot tends to show up in how you see yourself and how you present yourself to others. Some people with this placement feel self-conscious about being fully themselves. Growth can come from showing up as you are in small, everyday ways.",
  2: "In the 2nd house, it tends to show up around money, possessions and self-worth. Some people with this placement feel that security has to be earned again and again. Growth can come from treating your worth as something you already have.",
  3: "In the 3rd house, it tends to show up in everyday communication, in learning, and with siblings or neighbors. Some people with this placement worry about being misunderstood. Growth can come through writing, teaching or simply speaking up.",
  4: "In the 4th house, it tends to show up around home, family and your sense of emotional roots. Some people with this placement long for a feeling of home they did not always have. Growth can come from creating a home life that feels safe to you now.",
  5: "In the 5th house, it tends to show up around creativity, play, romance and children. Some people with this placement feel shy about expressing joy or sharing what they make. Growth can come from playing and creating without needing the result to be good.",
  6: "In the 6th house, it tends to show up in daily routines and work habits. Some people with this placement feel that however much they do, it is never quite enough. Growth can come from routines that support you instead of wearing you out.",
  7: "In the 7th house, it tends to show up in close one-to-one relationships, including partners, close friends and business partners. Some people with this placement notice imbalance or a fear of rejection in these bonds. Growth can come from being open with someone while keeping your own footing.",
  8: "In the 8th house, it tends to show up around intimacy, trust, shared money and big life changes. Some people with this placement find deep trust hard to give. Growth can come from letting someone close at a pace that feels safe.",
  9: "In the 9th house, it tends to show up around beliefs, travel and higher learning. Some people with this placement questioned or let go of the beliefs they were handed. Growth can come from building a philosophy of your own.",
  10: "In the 10th house, it tends to show up around career, public reputation and authority. Some people with this placement feel pressure to be someone else at work. Growth can come from defining success on your own terms.",
  11: "In the 11th house, it tends to show up around friendships, groups and community. Some people with this placement have felt like the outsider. Growth can come from finding or building a group where you fit.",
  12: "In the 12th house, it tends to show up in your private inner life, in feelings that are hard to put into words. Some people with this placement carry a quiet sensitivity they cannot easily explain. Growth can come from reflection, rest and creative work, or from talking things through with someone you trust, including a counselor.",
};

const NODE_HOUSE: Record<number, string> = {
  1: "In the 1st house, this growth plays out in how you see and present yourself. It suggests that defining yourself on your own terms is a big part of your path.",
  2: "In the 2nd house, this growth plays out around money, possessions and self-worth. It suggests that building your own stability and sense of value is a big part of your path.",
  3: "In the 3rd house, this growth plays out in everyday conversation, learning and your local world. It suggests that curiosity about what is close to home is a big part of your path.",
  4: "In the 4th house, this growth plays out around home, family and your inner life. It suggests that tending your private foundations is a big part of your path.",
  5: "In the 5th house, this growth plays out around creativity, play, romance and self-expression. It suggests that enjoying and sharing what you make is a big part of your path.",
  6: "In the 6th house, this growth plays out in daily work and routines. It suggests that steady, practical habits are a big part of your path.",
  7: "In the 7th house, this growth plays out in close partnerships. It suggests that sharing decisions and building things together is a big part of your path.",
  8: "In the 8th house, this growth plays out around intimacy, trust, shared resources and change. It suggests that opening up to deeper connection is a big part of your path.",
  9: "In the 9th house, this growth plays out around beliefs, travel and higher learning. It suggests that committing to a bigger vision is a big part of your path.",
  10: "In the 10th house, this growth plays out in career and public life. It suggests that stepping into responsibility and visible work is a big part of your path.",
  11: "In the 11th house, this growth plays out in friendships, groups and shared goals. It suggests that contributing to a community is a big part of your path.",
  12: "In the 12th house, this growth plays out in your inner and spiritual life. It suggests that rest, reflection and trusting what you cannot measure are a big part of your path.",
};

const LILITH_DESCRIPTIONS: Record<string, { shadow: string; power: string; reclamation: string }> = {
  Ari: {
    shadow: "Lilith in Aries points to your anger, your drive and your wish to put yourself first. Some people with this placement felt these qualities were unwelcome, and learned to hold them back or let them out all at once. You may notice it in how you handle your own anger.",
    power: "When you are comfortable with your drive, it gives you an energy and directness that others notice. Your anger can tell you clearly what matters to you.",
    reclamation: "Practice saying 'I want' in plain words. Healthy anger and healthy self-interest can both be part of who you are.",
  },
  Tau: {
    shadow: "Lilith in Taurus points to pleasure, comfort and your relationship with your body and belongings. Some people with this placement felt guilty for enjoying things or for wanting beautiful things. You may notice it when you hesitate to treat yourself.",
    power: "When you trust your senses, you have a grounded presence and a real gift for enjoying life without rushing.",
    reclamation: "Let yourself enjoy a good meal, a rest or something beautiful without needing to justify it. Pleasure can be part of a balanced life.",
  },
  Gem: {
    shadow: "Lilith in Gemini points to your voice, your curiosity and how freely you say what you think. Some people with this placement were told they talked too much or asked too many questions, and they learned to filter themselves. You may notice it as a habit of editing your words.",
    power: "When you trust your mind, you notice connections others miss and can put hard truths into words.",
    reclamation: "Say or write one thing you have been holding back. Your curiosity is a strength worth using.",
  },
  Can: {
    shadow: "Lilith in Cancer points to your emotional needs and your longing for closeness. Some people with this placement were called too sensitive or too needy, and learned to hide their needs or to care for others instead. You may notice it when you hold back from asking for support.",
    power: "When you accept your sensitivity, you can offer comfort that helps people feel truly understood.",
    reclamation: "Let yourself need people and let them help. Choose carefully whom you open up to, and keep your softness.",
  },
  Leo: {
    shadow: "Lilith in Leo points to your wish to be seen, admired and celebrated. Some people with this placement felt that wanting attention was something to be ashamed of. You may notice it when you hide your talents or feel you must perform to be noticed.",
    power: "When you create for your own joy, your warmth and presence draw people in naturally.",
    reclamation: "Share something you made and accept the praise that comes with it. Wanting to be seen is an ordinary human wish.",
  },
  Vir: {
    shadow: "Lilith in Virgo points to self-criticism and the pressure to be perfect. Some people with this placement were judged harshly and learned to judge themselves first. You may notice it as a critical inner voice.",
    power: "When you aim your careful eye at building things, your skill and devotion can make a real difference to people.",
    reclamation: "Let something be good enough and still call it good. Rest is part of doing things well.",
  },
  Lib: {
    shadow: "Lilith in Libra points to your own wants inside relationships. Some people with this placement learned that keeping others happy mattered more than having preferences of their own. You may notice it when you lose track of what you think while you are close to someone.",
    power: "When you choose yourself as well as others, your understanding of people becomes a real strength.",
    reclamation: "Disagree kindly when you disagree. The relationships that suit you will have room for your honest opinion.",
  },
  Sco: {
    shadow: "Lilith in Scorpio points to intensity, desire and the parts of you that run deep. Some people with this placement were told their feelings were too much, or felt they had to keep their desires hidden. You may notice it in how much of yourself you keep private.",
    power: "When you trust your depth, you can see what is really going on and help others face hard truths.",
    reclamation: "Let a trusted person see more of your intensity, and trust your instincts about people.",
  },
  Sag: {
    shadow: "Lilith in Sagittarius points to your need for freedom and your own beliefs. Some people with this placement found that their wildness or their questions were treated as irresponsible. You may notice a restless urge whenever life feels confined.",
    power: "When you stand by your beliefs, you can inspire others and imagine possibilities they had not considered.",
    reclamation: "Say what you really think about meaning and purpose, and make room for adventure in your life.",
  },
  Cap: {
    shadow: "Lilith in Capricorn points to responsibility, ambition and control. Some people with this placement took on grown-up responsibilities early, and some learned to rely only on themselves. You may notice it in how hard it is to stop being the one in charge.",
    power: "When you work from what you want and not only from duty, your persistence can build something that lasts.",
    reclamation: "Let yourself be unproductive sometimes and say so when you are tired. You deserve rest and respect without having to earn them.",
  },
  Aqu: {
    shadow: "Lilith in Aquarius points to the parts of you that feel different from everyone else. Some people with this placement were left out for being unusual, and learned to blend in or keep their distance. You may notice it in how you act in groups.",
    power: "When you stop hiding what makes you different, you can see new ways of doing things and help others see them too.",
    reclamation: "Let yourself be the unusual one in the room. If the groups around you don't fit, you can help build one that does.",
  },
  Pis: {
    shadow: "Lilith in Pisces points to sensitivity, imagination and your spiritual side. Some people with this placement found it hard to tell where their feelings ended and other people's began, or felt their intuition was dismissed. You may notice it when other people's moods overwhelm you.",
    power: "When you protect your sensitivity, it becomes a source of creativity, compassion and insight.",
    reclamation: "Treat your dreams and feelings as worth listening to, and set boundaries that keep you from being overwhelmed.",
  },
};

/* ═══════════════════════════════════════════
   Aspect interpretation data
   ═══════════════════════════════════════════ */

const ASPECT_SYMBOLS: Record<string, string> = {
  conjunction: "\u260C",
  opposition: "\u260D",
  trine: "\u25B3",
  square: "\u25A1",
  sextile: "\u2731",
  quintile: "Q",
  "bi-quintile": "bQ",
  "semi-sextile": "\u26BA",
  quincunx: "\u26BB",
  "semi-square": "\u2220",
  sesquiquadrate: "\u26BC",
};

const ASPECT_TYPE_INFO: Record<string, { label: string; nature: string; color: string; beginnerDesc: string }> = {
  conjunction: { label: "Conjunction", nature: "fusion", color: "text-amber", beginnerDesc: "These two planets are fused together — their energies blend into one. It's intense and amplified, like two voices singing the same note." },
  trine: { label: "Trine", nature: "harmony", color: "text-sage", beginnerDesc: "These two planets flow together effortlessly — a natural gift or talent area. Things here come easy, almost too easy to notice." },
  sextile: { label: "Sextile", nature: "opportunity", color: "text-sage/70", beginnerDesc: "These two planets get along well and create opportunities — but you have to reach for them. Think of it as an open door you still need to walk through." },
  square: { label: "Square", nature: "tension", color: "text-terracotta", beginnerDesc: "These two planets are in conflict — they want different things and create inner tension. It's uncomfortable, but this friction is what drives your biggest growth." },
  opposition: { label: "Opposition", nature: "polarity", color: "text-terracotta/70", beginnerDesc: "These two planets sit on opposite sides, creating a tug-of-war. You might swing between them or project one side onto other people. Balance is the lesson." },
  quintile: { label: "Quintile", nature: "talent", color: "text-lavender", beginnerDesc: "A creative, somewhat rare aspect. These two planets connect through talent and unique expression — something you do that doesn't fit neatly into any category but is distinctly yours." },
  "bi-quintile": { label: "Bi-Quintile", nature: "talent", color: "text-lavender", beginnerDesc: "Like the quintile but deeper — a refined creative gift. These two planets produce something original when they work together. Think of it as a skill nobody taught you." },
  "semi-sextile": { label: "Semi-Sextile", nature: "adjustment", color: "text-lavender-light", beginnerDesc: "These two planets are neighbors that don't quite speak the same language. There's a subtle friction that asks you to make small adjustments — nothing dramatic, but a constant nudge toward integration." },
  quincunx: { label: "Quincunx", nature: "adjustment", color: "text-lavender-light", beginnerDesc: "Also called an inconjunct. These two planets have nothing in common and struggle to relate. It creates a blind spot — something you keep having to recalibrate because it never quite resolves." },
  "semi-square": { label: "Semi-Square", nature: "irritation", color: "text-terracotta/40", beginnerDesc: "A low-grade tension between these two planets — not as dramatic as a square, but a persistent itch. It creates minor frustrations that push you to deal with things you'd rather ignore." },
  sesquiquadrate: { label: "Sesquiquadrate", nature: "irritation", color: "text-terracotta/40", beginnerDesc: "Like a semi-square's older sibling. Persistent agitation between these two planets that builds slowly. It creates situations where you have to confront patterns you've been avoiding." },
};

/** Plain-English descriptions of what each planet governs */
const PLANET_GOVERNS: Record<string, string> = {
  Sun: "your core identity — who you are at your center",
  Moon: "your emotions, instincts, and what makes you feel safe",
  Mercury: "how you think, communicate, and process information",
  Venus: "what you love, value, and find beautiful",
  Mars: "your drive, ambition, anger, and how you take action",
  Jupiter: "where you grow, what you believe, and what brings luck",
  Saturn: "your responsibilities, fears, and where you're tested",
  Uranus: "where you break rules, rebel, and need freedom",
  Neptune: "your imagination, spirituality, and where you might be deceived",
  Pluto: "your deepest transformations, power, and what you can't control",
  Chiron: "your deepest wound and your ability to heal others",
  "North Node": "your life purpose — the direction your soul is growing toward",
  "South Node": "your comfort zone — patterns from the past you're moving beyond",
  "Lilith": "your wild, untamed side — where you refuse to be controlled and won't apologize for it",
  "Medium Coeli": "your career, public reputation, and legacy",
  "Imum Coeli": "your roots, home life, and inner private world",
};

/** Classify an aspect as strong/medium/mild based on orb tightness and planet importance */
function classifyAspectStrength(
  orbit: number,
  p1: string,
  p2: string,
  aspect: string
): "strong" | "medium" | "mild" {
  // Luminaries and personal planets carry more weight
  const PERSONAL = ["Sun", "Moon", "Mercury", "Venus", "Mars"];
  const LUMINARY = ["Sun", "Moon"];
  const bothPersonal = PERSONAL.includes(p1) && PERSONAL.includes(p2);
  const hasLuminary = LUMINARY.includes(p1) || LUMINARY.includes(p2);

  // Tight orb = strong, regardless of planets
  if (orbit <= 2) return "strong";
  // Luminary-to-luminary or luminary-to-personal within moderate orb
  if (orbit <= 4 && hasLuminary && bothPersonal) return "strong";
  // Personal planet aspects within moderate orb
  if (orbit <= 4 && bothPersonal) return "medium";
  // Any aspect involving a luminary within wider orb
  if (orbit <= 5 && hasLuminary) return "medium";
  // Wider orbs or outer planet-to-outer planet
  if (orbit <= 3) return "medium";
  return "mild";
}

/** Generate a unique key for a planet pair */
function aspectKey(p1: string, p2: string): string {
  return [p1, p2].sort().join("-");
}

/** Natal aspect interpretations keyed by "Planet1-Planet2" (alphabetical) */
const ASPECT_INTERPRETATIONS: Record<string, Record<string, string>> = {
  "Moon-Sun": {
    conjunction: "Your ego and your emotions are fused — what you want and what you feel are nearly indistinguishable. You come across as authentic and whole, but you may struggle to see yourself objectively. You are deeply unified but can be blind to your own patterns.",
    trine: "Your inner world and outer identity flow naturally together. You feel comfortable in your own skin, and people sense your emotional groundedness. This is a gift of self-acceptance that makes others feel at ease around you.",
    sextile: "There's a gentle harmony between who you are and how you feel. You have the opportunity to integrate your emotional needs with your ambitions — it takes some effort but comes more easily than for most.",
    square: "What you want and what you need are at war. Your conscious identity pulls one direction while your emotional instincts pull another. This creates restlessness and inner tension, but also remarkable drive — you're never complacent because some part of you is always unsatisfied.",
    opposition: "You're pulled between your sense of self and your emotional needs, often feeling like two different people depending on who you're with. Relationships become mirrors where this split plays out. The growth is in honoring both sides without letting either dominate.",
  },
  "Mercury-Sun": {
    conjunction: "Your mind and your identity are one — you think, therefore you are. Communication is central to your sense of self. You're articulate and mentally sharp, but can over-identify with your ideas and take intellectual disagreements personally.",
    trine: "Your mind serves your identity beautifully. You communicate who you are with ease and clarity. Ideas come naturally and you express yourself without overthinking it.",
    sextile: "You have a natural talent for putting your thoughts into words. With a little effort, your communication skills become a real asset to your goals and self-expression.",
    square: "Your mind races ahead of your identity, or your ego gets in the way of clear thinking. Internal dialogue can be restless or self-critical. The tension pushes you to refine how you think and communicate.",
    opposition: "You may feel a disconnect between what you think and who you are. Others might reflect back ideas that challenge your self-concept. Growth comes through integrating external perspectives with your inner voice.",
  },
  "Mercury-Moon": {
    conjunction: "Your thoughts and feelings are intertwined — you think emotionally and feel intellectually. This gives you powerful emotional intelligence but can make it hard to separate rational analysis from gut reactions.",
    trine: "Your mind and heart communicate effortlessly. You can articulate your feelings with unusual clarity, and your thinking is enriched by emotional depth. People trust your words because they feel genuine.",
    sextile: "You have a gift for understanding emotional nuance through conversation. Journaling, therapy, or simply talking things through helps you process feelings productively.",
    square: "Your head and heart frequently disagree. You might rationalize away feelings or let emotions cloud your judgment. This tension creates anxiety but also pushes you toward deeper emotional honesty.",
    opposition: "You swing between pure logic and pure emotion, struggling to hold both at once. Others may experience you as either too heady or too reactive depending on the day. Integration is the lifetime project.",
  },
  "Moon-Venus": {
    conjunction: "Feeling loved and feeling safe are the same thing for you. You have a natural warmth that draws people in — affection, comfort, and beauty are emotional necessities, not luxuries. The shadow side: you may avoid conflict to keep the peace, even when the peace isn't real.",
    trine: "Your heart and your affections flow in the same direction. You love easily, comfort naturally, and people relax around you without knowing why. Home, food, beauty, and tenderness are languages you speak fluently.",
    sextile: "There's a gentle rapport between what you need and what you love. When you let yourself enjoy things — good meals, soft evenings, people you trust — your emotional tank actually refills. Pleasure is genuinely restorative for you.",
    square: "What soothes you and what you desire don't always agree. You might crave closeness but choose partners who unsettle you, or eat your feelings instead of naming them. The friction teaches you to want what's actually good for you — slowly, honestly.",
    opposition: "You look for emotional security in one place and pleasure in another, and the two rarely sit in the same room. Relationships can feel like choosing between comfort and desire. The growth is realizing you're allowed to ask for both from the same person — starting with yourself.",
  },
  "Sun-Venus": {
    conjunction: "Love, beauty, and pleasure are core to your identity. You're naturally charming and aesthetically attuned. Relationships and creative expression feel essential to who you are — not extras, but the main event.",
    trine: "You attract love and beauty naturally. There's an ease to your relationships and creative life that others envy. You know what you like, and what you like tends to like you back.",
    sextile: "You have a talent for making things beautiful and harmonious. With intention, your relationships and creative pursuits flourish. You bring grace to everything you touch.",
    square: "What you want in love and what your ego needs don't always align. You might choose partners who look good but don't feel right, or struggle with self-worth in relationships. The tension refines your values over time.",
    opposition: "You project your desires onto partners, expecting them to embody the beauty and love you struggle to claim for yourself. Growth means learning that what you're attracted to is actually a mirror of your own unlived qualities.",
  },
  "Mars-Sun": {
    conjunction: "Your will and your drive are unified — you're a force of nature when motivated. Energy, ambition, and assertiveness are central to who you are. You can be domineering or inspiring depending on how conscious you are of this power.",
    trine: "Your energy flows naturally toward your goals. You assert yourself with confidence and take action without overthinking. Physical vitality supports your ambitions.",
    sextile: "You have access to a healthy assertiveness that serves your identity well. With effort, you channel your drive productively. Competition motivates rather than overwhelms you.",
    square: "Your drive and your ego clash — you want to act but something holds you back, or you act impulsively and regret it. Anger management is a theme. This tension creates enormous energy when channeled consciously.",
    opposition: "You may attract conflict with others that mirrors an internal battle between what you want to do and who you think you should be. Partners and rivals teach you about your own relationship with power and anger.",
  },
  "Mars-Moon": {
    conjunction: "Your emotions are intense and physically felt — anger, passion, and protectiveness run hot. You react before you think, and your instincts are powerful. This placement creates fierce emotional honesty but can lead to volatile reactions.",
    trine: "You act on your feelings with natural confidence. Emotional energy fuels your productivity, and you protect the people you love fiercely. Your instincts are reliable guides for action.",
    sextile: "You have a healthy outlet for emotional energy through physical activity or productive action. When you're upset, doing something about it comes more naturally than stewing.",
    square: "Your emotions and actions are in constant friction. You might suppress anger until it explodes, or act aggressively when you're actually hurt. This is one of the most volatile aspects in a chart, but also one of the most powerful when mastered.",
    opposition: "You swing between emotional passivity and sudden aggression. Others may trigger your anger in ways that feel disproportionate because they're tapping into deeper emotional wells. Learning when to fight and when to feel is the lesson.",
  },
  "Mars-Venus": {
    conjunction: "Desire and attraction are fused in you — you radiate sexual magnetism and creative passion. You know what you want and you go after it with charm. The line between love and lust can blur, which is both your gift and your complication.",
    trine: "Your romantic and sexual energies flow together harmoniously. You attract what you desire with relative ease and bring both tenderness and passion to relationships. Creativity is a natural outlet for this balanced energy.",
    sextile: "You have a talent for blending assertiveness with charm. In relationships, you know how to pursue without overwhelming. Creative collaboration comes naturally and feels energizing.",
    square: "What you desire and how you pursue it don't match up. You might come on too strong or send mixed signals. Sexual tension is high but so is frustration. This creates passionate but complicated relationships and fierce creative energy.",
    opposition: "You project desire outward — attracting intense relationships where push-pull dynamics dominate. Partners may embody either the Mars or Venus side while you play the other. The growth is in owning both your softness and your fire.",
  },
  "Jupiter-Sun": {
    conjunction: "You were born to expand. Optimism, generosity, and a sense of purpose define your identity. You aim big and often hit big. The risk is overconfidence or excess — but the rewards of your faith in life tend to justify the gambles.",
    trine: "Luck and opportunity flow toward you naturally. Your optimism is grounded and your ambitions tend to work out. You inspire others simply by believing that good things are possible.",
    sextile: "You have access to growth and expansion when you seek it out. Opportunities appear when you're open to learning, traveling, or taking calculated risks.",
    square: "Your ambitions may outpace your resources or your judgment. You overcommit, overpromise, or overindulge. But this same tension drives you to achieve things others wouldn't dare attempt.",
    opposition: "Others may challenge your beliefs or your growth path. You might project your ideals onto partners or authority figures. The growth is in learning that your philosophy of life needs to accommodate other perspectives.",
  },
  "Jupiter-Moon": {
    conjunction: "You feel everything on a grand scale — your emotional life is big, generous, and expansive. Nurturing comes naturally and abundantly. You need emotional freedom and can feel suffocated by small, routine emotional environments.",
    trine: "Emotional generosity flows from you naturally. You create warmth and optimism wherever you go. Your instincts about people and situations tend to be positive — and usually right.",
    sextile: "You have the ability to grow emotionally through new experiences. Travel, education, and cultural exposure feed your soul in ways that domestic routine cannot.",
    square: "Your emotional needs are at odds with your need for growth and freedom. You might overeat, overspend, or overcommit emotionally. Restlessness masks deeper emotional needs that need addressing.",
    opposition: "You swing between emotional security and the urge to expand beyond it. Settling down feels suffocating but rootlessness feels empty. Finding home within the adventure is the lesson.",
  },
  "Saturn-Sun": {
    conjunction: "Responsibility, discipline, and a sense of heaviness were woven into your identity from the start. You may have been an old soul as a child. Achievement is important to you, but so is the fear that you'll never be enough. Life gets better with age — you were built for the long game.",
    trine: "Discipline comes naturally to you. You take responsibility for your life without resentment and build things that last. Authority sits well on you, and people trust your judgment.",
    sextile: "You have the ability to structure your ambitions effectively. Hard work pays off more consistently for you than for most, especially when you commit to long-term goals.",
    square: "Authority, limitation, and self-doubt are constant themes. You feel blocked or tested by life in ways that seem unfair. But this aspect builds character like nothing else — every achievement you earn is real because nothing was handed to you.",
    opposition: "You project authority outward, often clashing with bosses, institutions, or partners who represent the structure you resist. The lesson is learning to become your own authority rather than fighting everyone else's.",
  },
  "Saturn-Moon": {
    conjunction: "Your emotional life was shaped by restriction — feelings may have been suppressed, denied, or punished early on. You're emotionally resilient but can struggle with vulnerability. Warmth is hard-won but deeply genuine when it finally flows.",
    trine: "You handle emotions with maturity and stability. You don't overreact and people rely on your emotional steadiness. Your feelings have depth and endurance rather than flash and drama.",
    sextile: "You can structure your emotional life productively. Therapy, journaling, and emotional discipline come more naturally to you than to most. You build emotional resilience through intentional practice.",
    square: "Your emotional needs and your sense of duty are in constant conflict. You may feel guilty for having needs or depressed when you can't meet your own impossible standards. This is one of the harder natal aspects, but it builds extraordinary emotional depth over time.",
    opposition: "You project your need for structure onto partners or family, creating dynamics where one person is the caretaker and the other the dependent. True emotional maturity means learning to hold both roles yourself.",
  },
  "Mars-Mercury": {
    conjunction: "Your mind is sharp, quick, and combative. You argue to think and think to argue. Words are weapons and tools — you can cut with precision or build with conviction. Mental restlessness and impulsive speech are the shadow.",
    trine: "Your thoughts translate into action smoothly. You communicate with directness and conviction. Debates energize you and your mind is naturally strategic.",
    sextile: "You can channel mental energy into productive action when motivated. Writing, debating, and persuasion are skills you can develop with relative ease.",
    square: "Your mind and your impulses clash. You speak before thinking, argue when you should listen, or overthink when you should act. This creates friction but also sharpens your intellect enormously.",
    opposition: "You may attract intellectual adversaries who force you to refine your thinking. Others challenge your ideas in ways that feel personal. Growth comes through learning to fight fair with words.",
  },
  "Jupiter-Venus": {
    conjunction: "Love, pleasure, and abundance flow together beautifully. You attract good things — people, money, experiences — with almost magnetic ease. Generosity is your default, though excess and indulgence are the shadow.",
    trine: "Relationships and finances tend to work out well for you. You have natural good taste and attract partners who expand your world. Gratitude comes easily.",
    sextile: "You have opportunities for abundance in love and finances when you reach for them. Social connections open doors that effort alone cannot.",
    square: "Your desire for pleasure and growth can lead to overindulgence. You want too much, love too hard, or spend too freely. The tension creates a rich but sometimes chaotic romantic and financial life.",
    opposition: "You may project your need for abundance onto partners, expecting them to provide what you haven't cultivated in yourself. Growth means generating your own joy and prosperity rather than seeking it through others.",
  },
  "Saturn-Venus": {
    conjunction: "Love comes with conditions, lessons, and delays. You may feel unlovable or attract partners who are unavailable. But the love you eventually build is the most enduring kind — tested, real, and deeply loyal.",
    trine: "You approach love with maturity and realism. Your relationships are built on substance, not infatuation. Loyalty and commitment come naturally, and you age beautifully in partnership.",
    sextile: "You can build lasting relationships through patience and effort. Romantic partnerships improve over time rather than burning out. You value quality over intensity in love.",
    square: "Love and duty are in constant tension. You may feel you have to earn love or that it always comes with sacrifice. This is one of the loneliest aspects to carry, but it eventually produces the deepest, most authentic love — once you stop settling.",
    opposition: "You project your fear of rejection onto partners, creating dynamics where love feels conditional or withheld. The lesson is learning that you don't have to be perfect to be loved.",
  },
  "Saturn-Mars": {
    conjunction: "Your drive is disciplined but frustrated. You have enormous endurance and can work tirelessly, but the start is always slow. Anger may be suppressed until it erupts. When you finally move, nothing can stop you.",
    trine: "Discipline and drive work together effectively. You take sustained, strategic action toward your goals. Physical endurance is notable, and your ambition has stamina.",
    sextile: "You can channel your energy productively with structure. Goals that require patience and persistence suit you better than quick wins.",
    square: "Frustration, blocked energy, and anger management are lifelong themes. You feel like you're driving with the brakes on. This is an incredibly difficult aspect, but it builds an iron will that others can't match.",
    opposition: "You swing between impulsive action and paralytic caution. Authority figures may block or frustrate your ambitions. The lesson is learning to be your own disciplinarian without becoming your own oppressor.",
  },
  "Neptune-Sun": {
    conjunction: "Your identity is fluid, imaginative, and spiritually attuned — but it's hard to pin down who you actually are. You may lose yourself in fantasies, creative visions, or other people's expectations. When grounded, you're profoundly inspiring.",
    trine: "Creativity and spiritual sensitivity flow naturally through your identity. You inspire others without trying and have access to intuitive wisdom that guides your life path.",
    sextile: "You can tap into creative and spiritual gifts when you intentionally cultivate them. Art, music, and compassion are accessible channels for your imagination.",
    square: "Your identity is confused by illusions, escapism, or unrealistic expectations. You may struggle with substance use, savior complexes, or chronic uncertainty about who you are. The growth is in learning to dream without disappearing.",
    opposition: "Others may project their fantasies onto you, or you may idealize partners to avoid seeing them clearly. Disillusionment in relationships teaches you to love what's real rather than what you imagined.",
  },
  "Neptune-Moon": {
    conjunction: "Your emotional life is oceanic — boundless compassion, psychic sensitivity, and a tendency to absorb everyone's feelings. You may have had an absent or idealized mother figure. Boundaries are essential or you'll drown in empathy.",
    trine: "Your emotional intuition is remarkably accurate. You sense what others feel before they say it. Creative expression and spiritual practice are natural emotional outlets.",
    sextile: "You have access to deep empathy and creative imagination when you cultivate it. Artistic and spiritual pursuits feed your emotional wellbeing.",
    square: "Confusion between your feelings and other people's is a constant challenge. You may use escapism — substances, fantasy, codependency — to manage emotional overwhelm. Clarity comes through learning what's yours and what isn't.",
    opposition: "You project your need for transcendence onto others, idealizing partners or losing yourself in relationships. The lesson is finding your own spiritual center rather than merging with everyone else's.",
  },
  "Pluto-Sun": {
    conjunction: "Pluto sits on your Sun, so depth and intensity are part of how you see yourself. Some people with this aspect went through big changes early in life, and others simply feel things very deeply. You may find you are drawn to change and that others find you powerful.",
    trine: "You access your personal power with relative ease. Transformation is a natural part of your life and you handle crisis better than most. Your influence on others is quiet but profound.",
    sextile: "You can tap into transformative power when circumstances call for it. Crisis management and depth psychology come more naturally to you than to others.",
    square: "Power struggles, control issues, and forced transformations are lifelong themes. You may attract controlling people or become one yourself. This aspect demands you confront your relationship with power — or power will confront you.",
    opposition: "Others embody the intensity and power you haven't claimed. Partners and adversaries force you into transformations you didn't choose. The lesson is taking ownership of your own depth instead of encountering it through others.",
  },
  "Pluto-Moon": {
    conjunction: "Pluto sits on your Moon, so your feelings tend to run deep and strong. Some people with this aspect carried heavy feelings early in life, and others are simply wired for intensity. Many find that this depth makes them resilient and good company in hard times.",
    trine: "You process emotions at a depth that most people can't access. Emotional transformation comes naturally — you shed old patterns like skin. Your emotional honesty is magnetic.",
    sextile: "You can access emotional depth and transformation when needed. Therapy, shadow work, and honest self-examination are productive channels for your intensity.",
    square: "Emotional power struggles dominate your inner life. You may feel consumed by feelings you can't control, or you control them so tightly that you become emotionally armored. The tension creates extraordinary emotional strength once faced.",
    opposition: "Others trigger your deepest emotional patterns, especially around control and vulnerability. Intimate relationships become crucibles for transformation. The growth is in letting yourself be changed by love rather than hardened by it.",
  },
  "Pluto-Venus": {
    conjunction: "Your love life is intense, consuming, and transformative. You don't do casual — relationships are all or nothing. Obsession, jealousy, and profound bonding are all part of the package. Love literally transforms you every time.",
    trine: "You attract deep, transformative relationships naturally. Your love has a regenerative quality — people feel changed by knowing you. You handle emotional intensity in relationships with unusual grace.",
    sextile: "You have access to profound romantic and creative transformation when you open to it. Your capacity for deep love grows stronger each time you risk vulnerability.",
    square: "Love and power are tangled. You may attract obsessive relationships, jealous partners, or your own controlling tendencies. Healing comes through loving without possessing — which is the hardest thing this aspect asks of you.",
    opposition: "Partners embody the intensity you haven't claimed. You attract transformative, sometimes destructive relationships that force you to confront your relationship with love and power.",
  },
  "Uranus-Sun": {
    conjunction: "You're wired differently and you know it. Individuality, rebellion, and sudden change are central to your identity. You can't follow someone else's path — your life unfolds in unexpected lightning strikes that look chaotic from the outside but feel inevitable to you.",
    trine: "Your uniqueness flows naturally into your life path. Change and innovation come easily, and you adapt to new circumstances with excitement rather than fear.",
    sextile: "You can access innovation and original thinking when you seek it. Embracing change becomes easier over time and opens doors that conformity never could.",
    square: "Stability and freedom are at war inside you. You disrupt your own life when it gets too comfortable. Relationships, jobs, and identities can change suddenly. The tension creates originality but also chronic restlessness.",
    opposition: "Others represent the freedom or disruption you haven't claimed. Partners may be erratic or you may project your need for change onto them. The lesson is owning your unconventionality rather than encountering it through others.",
  },
  "Uranus-Moon": {
    conjunction: "Your emotional life is electric and unpredictable. You need freedom in your closest relationships and can't tolerate emotional claustrophobia. Your mother may have been unconventional or emotionally erratic. You process feelings through sudden insight rather than slow processing.",
    trine: "Emotional independence comes naturally. You handle change and instability with unusual resilience. Your intuitive flashes are often accurate and lead to creative breakthroughs.",
    sextile: "You can cultivate emotional freedom and independence with conscious effort. New emotional experiences energize rather than frighten you.",
    square: "Your need for emotional security and your need for freedom are in constant tension. You may sabotage comfortable relationships or feel trapped by domesticity. The tension creates emotional brilliance but also instability.",
    opposition: "Partners may represent the emotional freedom or instability you haven't integrated. Sudden changes in relationships force you to develop your own emotional independence rather than depending on others for stability.",
  },

  /* ─── Imum Coeli (IC) — 4th house cusp: home, roots, family, inner foundation ─── */

  "Imum Coeli-Sun": {
    conjunction: "Your identity is deeply tied to where you come from — family, home, and heritage shape who you are at the core. You find yourself through private life rather than public achievement. Creating a home that reflects your true self is essential.",
    trine: "Your sense of self is naturally supported by your roots and home life. You draw confidence from your family background and feel genuinely at ease in domestic spaces. Your inner foundation is solid.",
    sextile: "You can strengthen your identity by investing in your home life and exploring your family history. Roots give you grounding when the world feels chaotic.",
    square: "Your public ambitions and your need for a stable home life pull in opposite directions. You may feel torn between career success and family obligations, or struggle to feel settled no matter where you live.",
    opposition: "Your career and public life may overshadow your private needs. Others see your accomplishments but not the emptiness at home. The growth is in building an inner foundation that doesn't depend on external recognition.",
  },
  "Imum Coeli-Moon": {
    conjunction: "Your emotions are rooted in home and family in the deepest way. You feel most like yourself in private, and your inner world is rich and protected. The relationship with your mother or primary caretaker profoundly shapes your emotional patterns.",
    trine: "Home is where your heart literally heals. You have a natural gift for creating emotionally safe spaces, and your family connections — chosen or biological — nourish you deeply.",
    sextile: "You can build emotional security through intentional homemaking and family connection. Tending to your roots — cooking, decorating, visiting family — genuinely restores you.",
    square: "Your emotional needs and your home situation are frequently at odds. Family may have been a source of stress rather than comfort. You're learning to create the safety you didn't inherit.",
    opposition: "Your emotional life plays out publicly whether you want it to or not. You may struggle to keep your private feelings private, or feel exposed in career settings. Growth means building inner security that doesn't crumble under the spotlight.",
  },
  "Imum Coeli-Mercury": {
    conjunction: "Your thinking is shaped by your upbringing and family narratives. You may carry inherited beliefs or communication patterns from home. Your mind is most active and creative in private, familiar spaces.",
    trine: "Family conversations and stories from your past feed your intellect naturally. You communicate comfortably about personal and domestic matters and may have a talent for writing about home, memory, or family.",
    sextile: "You can develop your communication skills by exploring your family history or writing about your roots. Home is a productive space for intellectual work.",
    square: "The stories you were told growing up may conflict with what you actually think. Inherited family narratives — about money, love, or success — need to be examined and possibly rewritten.",
    opposition: "Your private thoughts and your public communications don't always match. You may say one thing professionally and think another at home. Integration means speaking the same truth in every room.",
  },
  "Imum Coeli-Venus": {
    conjunction: "Love and beauty are centered in your home life. You need your living space to be aesthetically pleasing and emotionally warm. Family relationships, especially with women, are central to your sense of love and belonging.",
    trine: "Your home life and relationships flow together beautifully. You attract love in domestic settings and your living space reflects your taste naturally. Family bonds are a source of joy.",
    sextile: "You can deepen your relationships by investing in your home and family life. Cooking for someone, redecorating together, or visiting family strengthens your romantic bonds.",
    square: "What you want in love and what you need at home don't easily align. Partners may clash with your family, or your domestic ideal may feel impossible to achieve. The tension refines what you truly value.",
    opposition: "You may prioritize how love looks publicly over how it feels privately. Relationships that impress others might not satisfy you at home. Growth means choosing partners who feel like home, not just look good beside you.",
  },
  "Imum Coeli-Mars": {
    conjunction: "Your drive and energy are rooted in your home and family — you may fight fiercely for your loved ones or experience conflict within the family itself. Home renovations, real estate, or protecting your private space may consume significant energy.",
    trine: "You channel your energy productively into home and family matters. You take action on behalf of your loved ones and have a natural drive to improve your living situation.",
    sextile: "You can build motivation from your roots — family legacy, childhood dreams, or a desire to create a better home than the one you grew up in.",
    square: "Home may have been a place of conflict, or your drive for independence clashes with family expectations. You might struggle with anger related to family dynamics that needs conscious processing.",
    opposition: "Your career ambition and your family needs compete for your energy. You may feel like you can never give enough to both. Success means finding a pace that honors your private life without abandoning your goals.",
  },
  "Imum Coeli-Jupiter": {
    conjunction: "Your roots are expansive — you may come from a large, multicultural, or well-traveled family. Home feels best when it's generous, open, and full of possibility. You need space, both physically and emotionally, in your private life.",
    trine: "Your home life is naturally abundant and growth-oriented. Family supports your expansion, and you feel lucky in matters related to home and property. Generosity flows easily in domestic settings.",
    sextile: "You can grow by investing in your home, exploring your heritage, or creating more spacious living conditions. Family connections open doors for expansion.",
    square: "Your desire for growth and adventure conflicts with your need for roots. You may feel restless at home or overextend yourself trying to create a bigger, better domestic life than is realistic.",
    opposition: "Your public philosophy or belief system may clash with your family's values. Growth means integrating where you came from with where you're going — honoring your roots while expanding beyond them.",
  },
  "Imum Coeli-Saturn": {
    conjunction: "Your home life and family carry a sense of heaviness or responsibility. You may have grown up fast, carried family burdens, or had a strict household. Building a solid home takes time, but what you build lasts. Home improves with age.",
    trine: "You approach home and family with maturity and responsibility. Your domestic life is structured and reliable. You may be the person your family depends on, and you handle that role with quiet strength.",
    sextile: "You can build lasting security through patient investment in your home and family relationships. Stability in your private life grows steadily when you commit to it.",
    square: "Family responsibilities feel crushing at times. You may feel trapped by domestic obligations or carry guilt about not doing enough for your family. The lesson is learning that duty and love aren't the same thing.",
    opposition: "Your career demands may feel like they come at the expense of your family life. Authority figures at work and family expectations at home create a squeeze. Growth means setting boundaries that protect both.",
  },
  "Imum Coeli-Uranus": {
    conjunction: "Your home life is unconventional or unpredictable. You may have moved frequently, had an unusual family structure, or need your living space to feel radically different from the norm. You redefine what 'home' means on your own terms.",
    trine: "You adapt to changes in your home life with natural ease. Unconventional living arrangements or family structures feel normal to you, and you innovate in domestic spaces instinctively.",
    sextile: "You can revitalize your home life by embracing change rather than resisting it. New living situations or fresh approaches to family dynamics energize you.",
    square: "Your need for emotional stability at home clashes with sudden disruptions — unexpected moves, family upheaval, or your own restlessness. You're learning to find inner security that doesn't depend on external consistency.",
    opposition: "Your public life may introduce sudden changes that uproot your private world. Career shifts, relocations, or social disruptions impact your home life dramatically. Stability comes from within, not from your address.",
  },
  "Imum Coeli-Neptune": {
    conjunction: "Your home and family life has a dreamlike, idealized quality — for better and worse. You may have felt emotionally lost in your family, or your home was a place of creativity, spirituality, and imagination. Boundaries at home need conscious effort.",
    trine: "Your private life is infused with creativity and spiritual sensitivity. Home feels like a sanctuary, and you have a natural gift for creating peaceful, beautiful domestic spaces.",
    sextile: "You can nurture your creative and spiritual gifts by cultivating a peaceful home environment. Your roots feed your imagination when you give them attention.",
    square: "Your sense of home and family may feel hard to see clearly, as if parts of it were blurred or idealized. Some people with this aspect find it helpful to look at their roots honestly, seeing both what was good and what was missing.",
    opposition: "Your public image may be at odds with the reality of your private life. You might project an idealized version of your home to the world while struggling behind closed doors. Growth means letting go of the fantasy and tending to what's real.",
  },
  "Imum Coeli-Pluto": {
    conjunction: "Your home and family history carries intensity — power dynamics, secrets, loss, or profound transformation. Where you come from fundamentally shaped who you became. Your private life is where your deepest healing and transformation happen.",
    trine: "You have a natural ability to transform your home life and heal family patterns. Your roots give you a quiet, profound power. You can renovate not just houses but entire family dynamics.",
    sextile: "You can access deep emotional healing by working through family patterns. Ancestral healing, therapy focused on childhood, and intentional home transformation are powerful paths for you.",
    square: "Power struggles within your family or around your home life are a major theme. You may feel controlled by family dynamics or attempt to control your domestic world too tightly. Liberation comes through facing what's buried.",
    opposition: "Your career or public role may involve confronting deep power dynamics that mirror your family patterns. What you experienced at home shows up in how you handle authority in the world. Growth means healing the root, not just managing the symptoms.",
  },

  /* ─── Medium Coeli (MC) — 10th house cusp: career, public reputation, life direction ─── */

  "Medium Coeli-Sun": {
    conjunction: "Your identity and your career are essentially the same thing — you're meant to be visible, recognized, and known for something. Professional achievement is deeply personal for you. You shine in public roles and leadership positions.",
    trine: "Your sense of self flows naturally into your career path. You don't have to pretend to be someone else at work — your professional life and your personality align. Success comes from being authentically you in public.",
    sextile: "You can strengthen your career by leaning into what makes you uniquely you. Opportunities for recognition come when you put your genuine personality into your professional work.",
    square: "Who you are and what the world expects of you are in tension. You may feel pressured to pursue a career that doesn't match your identity, or struggle to be seen accurately in professional settings. The friction pushes you to carve your own path.",
    opposition: "Your private needs and your career pull in opposite directions. Professional success may come at the cost of personal fulfillment, or you retreat into private life when the spotlight gets uncomfortable. Balance is the ongoing work.",
  },
  "Medium Coeli-Moon": {
    conjunction: "Your emotions are tied to your career and public reputation. You need to feel emotionally invested in your work or it drains you. The public sees your emotional nature — you can't hide how you feel in professional settings, which is either your superpower or your vulnerability.",
    trine: "Your emotional instincts guide your career naturally. You read the room well in professional settings and your public persona feels emotionally genuine. Work that involves caring for others suits you.",
    sextile: "You can advance your career by trusting your emotional intelligence. Work environments where empathy is valued bring out your best professional self.",
    square: "Your emotional needs and career demands frequently clash. You may feel emotionally exposed at work or choose jobs that provide security but no satisfaction. Finding work that honors your feelings and your ambitions is the challenge.",
    opposition: "Your home life and career compete for your emotional energy. You may pour everything into work and feel empty at home, or retreat into domestic comfort when professional pressure mounts. Integration means nurturing both.",
  },
  "Medium Coeli-Mercury": {
    conjunction: "Communication is central to your career and public identity. You're known for how you think and speak. Writing, teaching, media, or any field requiring intellectual agility could be your calling. Your ideas define your reputation.",
    trine: "Your intellect naturally supports your career trajectory. You communicate your professional vision with clarity and others respect your thinking. Ideas come easily in professional contexts.",
    sextile: "You can advance professionally by developing your communication skills. Writing, speaking, networking, and intellectual development open career doors.",
    square: "Your ideas and your career path don't easily align. You may have brilliant thoughts that don't fit your current field, or struggle to communicate your professional value clearly. The tension pushes you to find your true intellectual calling.",
    opposition: "Your private thinking and your public messaging may not match. You might say what the world wants to hear professionally while thinking differently at home. Growth means finding a career where you can speak your actual mind.",
  },
  "Medium Coeli-Venus": {
    conjunction: "Your career involves beauty, love, art, or making things pleasant. You're publicly charming and attract professional opportunities through likability and aesthetic sensibility. Your reputation is closely tied to your taste and your relationships.",
    trine: "Your social grace and aesthetic sense naturally support your career. Professional relationships come easily, and your work has an appealing quality that attracts opportunity and recognition.",
    sextile: "You can advance your career through creative work, social connections, and attention to beauty. Professional settings where art, design, or relationship-building matter suit you well.",
    square: "Your desire for a pleasant career and the reality of professional demands don't always match. You may avoid necessary conflict at work or choose charming but unfulfilling career paths. Growth means bringing beauty to hard work rather than avoiding the hard work.",
    opposition: "What you value privately may clash with your public career. Love life and professional life compete for attention. You might sacrifice relationships for career or vice versa. Balance means neither should always win.",
  },
  "Medium Coeli-Mars": {
    conjunction: "You bring fierce drive and energy to your career. You're known for your ambition, competitiveness, and willingness to fight for what you want professionally. You need a career that lets you take bold action — a desk job with no autonomy would suffocate you.",
    trine: "Your professional drive flows naturally and effectively. You take decisive action in your career and others respect your energy and initiative. Competition motivates rather than intimidates you.",
    sextile: "You can advance professionally through assertiveness and bold moves. Taking initiative at work pays off, and you have the energy to pursue ambitious career goals when you choose to.",
    square: "Your aggression and your career path clash. You may burn bridges professionally, fight with authority figures, or feel constantly frustrated at work. The tension creates extraordinary career drive when channeled into the right field.",
    opposition: "Your drive for action may conflict with your family life or private needs. You might bring work aggression home or feel that domestic responsibilities slow your career momentum. Balance means directing your energy without depleting every area of your life.",
  },
  "Medium Coeli-Jupiter": {
    conjunction: "Your career is expansive, optimistic, and growth-oriented. You aim high professionally and often achieve it. Fields involving education, travel, law, publishing, or philosophy suit you. Your public reputation is generous and inspiring.",
    trine: "Professional growth and opportunity come naturally to you. Your career benefits from lucky breaks, good timing, and a reputation for optimism. You inspire confidence in others through your work.",
    sextile: "You can expand your career through education, travel, or philosophical exploration. Professional opportunities grow when you invest in learning and broadening your horizons.",
    square: "Your ambitions may outpace your practical abilities, or you overcommit professionally. Saying yes to every opportunity leads to spreading yourself too thin. The tension pushes you to be strategic about which growth actually matters.",
    opposition: "Your belief system and your family values may pull your career in different directions. Public success might require compromising ideals you hold privately. Growth means finding a professional path that aligns with your deepest beliefs.",
  },
  "Medium Coeli-Saturn": {
    conjunction: "Your career is serious, structured, and slow-building. You may feel the weight of professional responsibility heavily. Success comes later in life but it's permanent — you build things that endure. People respect you for your discipline and reliability.",
    trine: "Professional discipline comes naturally. You build your career with patience and strategic planning, and your reputation for reliability is well-earned. Authority sits comfortably on you in work settings.",
    sextile: "You can build lasting professional success through consistent effort and long-term planning. Patience with your career trajectory pays off more for you than for most.",
    square: "Professional obstacles, delays, and authority conflicts are recurring themes. You may feel blocked or undervalued at work. This is one of the toughest career aspects to carry, but it builds the most enduring professional achievements.",
    opposition: "Your career demands and family responsibilities create a constant squeeze. You may feel like you're failing at both, or sacrifice one entirely for the other. The lesson is building a life structure that doesn't require choosing.",
  },
  "Medium Coeli-Uranus": {
    conjunction: "Your career path is unconventional, unpredictable, and uniquely yours. You may change fields suddenly or work in cutting-edge, unusual industries. You can't follow a traditional career path — and you shouldn't try. Your reputation is for being original.",
    trine: "Innovation and originality flow naturally into your career. You adapt to professional changes with excitement and your unconventional approach is an asset rather than a liability.",
    sextile: "You can advance professionally by embracing innovation and change. Careers in technology, social change, or any field that rewards original thinking suit you when you lean into them.",
    square: "Your career may involve sudden disruptions — unexpected job changes, industry upheaval, or your own restless need to start over. Stability in work is hard to maintain but each change brings you closer to your true calling.",
    opposition: "Your need for a stable home life clashes with a chaotic or unpredictable career. Professional changes may uproot your personal world. Growth means building inner stability that survives external career shifts.",
  },
  "Medium Coeli-Neptune": {
    conjunction: "Your career is infused with imagination, spirituality, or creative vision — but the path is foggy. You may struggle with professional direction or idealize careers that don't match reality. When you find your calling, your work inspires and heals others.",
    trine: "Creative and spiritual gifts flow naturally into your career. You work with intuition and your professional reputation has an ethereal, inspiring quality. Arts, healing, and service professions suit you.",
    sextile: "You can advance professionally by developing your creative or spiritual abilities. Careers that allow imagination and compassion to guide your work bring the most satisfaction.",
    square: "Confusion about your career direction is a persistent theme. You may chase idealized career fantasies, fall for professional illusions, or struggle to ground your creative visions into actual work. Clarity comes through experience, not daydreaming.",
    opposition: "Your private ideals and your public career may be in tension. The world sees a polished professional while you feel like a fraud, or your spiritual life and your career feel like separate worlds. Integration means doing work that reflects your inner truth.",
  },
  "Medium Coeli-Pluto": {
    conjunction: "Your career involves power, transformation, and depth. You're drawn to fields that deal with life's biggest forces — psychology, medicine, finance, politics, or crisis management. Your professional presence is intense and people feel it immediately.",
    trine: "You access professional power and influence naturally. Your career involves transformation, and you handle power dynamics at work with unusual skill. Your public impact is quiet but profound.",
    sextile: "You can develop professional influence by engaging with transformative work. Careers that involve helping others through crisis, managing resources, or uncovering hidden truths suit your strengths.",
    square: "Power struggles in your career are a lifelong theme. You may encounter controlling bosses, toxic workplaces, or your own compulsive ambition. The tension demands you develop a healthy relationship with professional power — or it will consume you.",
    opposition: "Family power dynamics replay in your career. Authority figures at work trigger deep patterns from home. Professional transformation requires facing personal demons. The growth is in using your intensity to create rather than control.",
  },

  /* ─── North Node aspects ─── */

  "Imum Coeli-North Node": {
    conjunction: "Your life purpose is deeply tied to home, family, and building inner security. You're meant to develop roots, not chase public recognition. Finding where you truly belong — emotionally and physically — is your soul's work.",
    trine: "Your life purpose naturally unfolds through cultivating home and family. Creating a safe foundation supports your growth path effortlessly.",
    sextile: "Investing in your home and family life moves you closer to your destiny. Roots and belonging are productive areas for soul growth.",
    square: "Your life purpose and your domestic life create tension. Family patterns may block your growth path, requiring you to consciously reshape your relationship with home.",
    opposition: "Your destiny pulls you toward public achievement, but your roots keep calling you back. Honoring both your ambitions and your need for home is the balancing act of your life.",
  },
  "Medium Coeli-North Node": {
    conjunction: "Your life purpose is tied to your career and public role. You're meant to step into visibility, leadership, and professional achievement. Hiding at home isn't an option — the world needs what you bring.",
    trine: "Your career naturally aligns with your soul's growth direction. Professional achievement and life purpose feel like the same path.",
    sextile: "Career development and professional visibility move you toward your destiny. Public roles and recognition are growth opportunities, not distractions.",
    square: "Your life purpose and career expectations are in tension. You may be called toward work that doesn't match society's definition of success. Trusting your own path over conventional career advice is the challenge.",
    opposition: "Your destiny pulls you toward home and inner life, but career obligations keep demanding attention. Your soul grows more through private reflection than public achievement — even if the world doesn't reward it.",
  },
  "Jupiter-Mercury": {
    conjunction: "Your mind thinks big. You're drawn to philosophy, the big picture, and grand ideas. You can be an incredible teacher or storyteller, but you might overpromise, exaggerate, or talk more than you listen. Details bore you — vision excites you.",
    trine: "Your thinking naturally gravitates toward wisdom, meaning, and the bigger picture. You're a natural teacher and communicator who makes complex ideas accessible. Learning comes easily and joyfully.",
    sextile: "You have a talent for connecting everyday thinking with larger meaning. Writing, teaching, and studying reward you more than most. Your curiosity has a philosophical bent.",
    square: "Your mind wants to go big but gets scattered. You might start a dozen books and finish none, or make promises your schedule can't keep. The tension between detail and vision is frustrating but pushes you to be both thorough and inspired.",
    opposition: "You swing between getting lost in details and getting lost in grand theories. Other people challenge your thinking in ways that sharpen it. The growth is in being both precise and expansive.",
  },
  "Jupiter-Mars": {
    conjunction: "You go big or go home — your energy, ambition, and drive are supercharged. You take risks that terrify others and often win. Overconfidence and burnout are real dangers, but so is the genuine heroism you're capable of.",
    trine: "Your drive and your sense of opportunity work together naturally. You take action at the right time, in the right amount. Competition and adventure energize rather than stress you. You're genuinely lucky when you're brave.",
    sextile: "You can channel your energy toward growth and expansion when you choose to. Physical challenges, entrepreneurial ventures, and calculated risks tend to pay off for you.",
    square: "Your ambition outpaces your judgment — or your judgment holds back your energy. You might push too hard, fight unnecessary battles, or take risks you shouldn't. The friction creates incredible drive once you learn when to charge and when to wait.",
    opposition: "You attract people who challenge your drive and ambition. Conflicts with others often teach you about your own relationship with risk, anger, and competition. Learning when to fight and when to grow is the lesson.",
  },
  "Jupiter-Saturn": {
    conjunction: "Expansion meets limitation in you. You dream big but plan carefully. This can feel like driving with one foot on the gas and one on the brake, but it actually gives you staying power that pure optimists lack. Your biggest achievements take time.",
    trine: "Your optimism and discipline work together naturally. You can dream big AND follow through. This is one of the best aspects for long-term success because you balance vision with patience.",
    sextile: "You can build structures that support your growth when you put in the effort. Long-term goals that combine ambition with realistic planning are your sweet spot.",
    square: "Hope and doubt alternate in your life like seasons. Just when things start expanding, limitation kicks in. Just when things feel stuck, a door opens. This cycle is frustrating but builds resilience and teaches you to trust your own timing.",
    opposition: "You swing between reckless optimism and paralyzing caution. Finding the middle ground — ambitious but realistic — is the work of your lifetime. Other people may represent whichever side you're currently ignoring.",
  },
  "Neptune-Venus": {
    conjunction: "You love with your whole imagination. Romance, art, and beauty move you to your core — but you might fall in love with fantasies rather than real people. You're an incredible artist or lover when you stay grounded, and a heartbroken idealist when you don't.",
    trine: "Your romantic and creative life is deeply inspired. You attract beauty and love naturally, and your artistic sensibilities are refined. You see the best in people — and usually bring it out of them.",
    sextile: "You have access to deep creative inspiration and romantic sensitivity when you open yourself to it. Music, art, and poetry nourish your soul in practical ways.",
    square: "You chase romantic and creative ideals that don't exist in the real world. Disillusionment in love is a recurring theme until you learn to love real people, not projections. Your creative vision is stunning but needs grounding to become real work.",
    opposition: "You project impossible romantic ideals onto partners, then feel betrayed when they turn out to be human. The growth is in finding the sacred in the ordinary — real love is messier and more beautiful than the fantasy.",
  },
  "Neptune-Mercury": {
    conjunction: "Your mind operates on intuition more than logic. You think in images, feelings, and poetry rather than facts and figures. You're incredibly creative but can struggle with details, deadlines, and telling the difference between imagination and reality.",
    trine: "Your intuition and intellect work together beautifully. You understand things without being told, pick up subtext effortlessly, and communicate with unusual sensitivity and creativity.",
    sextile: "You have access to creative, intuitive thinking when you slow down and listen to it. Journaling, meditation, and artistic expression help you think more clearly, not less.",
    square: "Your logical mind and your intuition confuse each other. You might second-guess clear facts because they don't feel right, or trust feelings that mislead you. Developing both sharp thinking AND intuitive sensitivity — rather than choosing one — is the work.",
    opposition: "You attract people who either think too rigidly or too dreamily. Conversations with others help you find the balance between hard facts and intuitive knowing. Neither pure logic nor pure imagination is enough on its own.",
  },
  "Pluto-Mars": {
    conjunction: "Your willpower is extraordinary — when you want something, you pursue it with obsessive intensity. This creates incredible power but also explosive anger and control issues. Learning to use this force constructively rather than destructively is your life challenge.",
    trine: "You have access to deep reserves of power and determination that you can channel constructively. When life gets hard, you dig deeper while others give up. Your strength is quiet but formidable.",
    sextile: "You can tap into intense focus and determination when the situation calls for it. Crisis brings out your best qualities — you become calm, decisive, and powerful under pressure.",
    square: "Power struggles dominate your life — with others, with circumstances, with yourself. You might suppress your anger until it erupts, or use force when diplomacy would work better. This aspect forges incredible strength through incredibly difficult experiences.",
    opposition: "You attract power struggles and intense confrontations with others. These aren't random — they mirror your internal relationship with control, anger, and vulnerability. Other people show you your own shadow.",
  },
  "Chiron-Sun": {
    conjunction: "Chiron sits on your Sun, so a tender spot is closely tied to how you see yourself. Some people with this aspect sometimes feel flawed or not quite enough, even when others see them very differently. That same sensitivity often makes you good at helping people who feel the same way.",
    trine: "Your sense of self and your tender spots work together easily. Many people with this aspect find that what they have been through gives them depth and compassion, and others tend to trust them with their own struggles.",
    sextile: "When you choose to, you can draw on what you have been through as a source of understanding. Helping others through similar experiences can also strengthen your own sense of who you are.",
    square: "Your sense of self and a tender spot rub against each other. This can show up as pushing hard to prove yourself, or as letting an old hurt shape how you see yourself. The growth lies in acknowledging that spot without letting it define you.",
    opposition: "Close relationships can bring your insecurities to the surface. Some people with this aspect notice that partners and friends show them where they still feel unsure of themselves, and that caring for others helps them care for themselves too.",
  },
  "Chiron-Moon": {
    conjunction: "Chiron sits on your Moon, so a tender spot is tied to your emotions and your need to feel safe. Some people with this aspect felt that comfort was hard to count on at some point, and some simply feel things very deeply. That sensitivity often makes you a comforting presence for others.",
    trine: "Your feelings and your tender spots work together easily. You may find that you understand other people's pain without needing it explained, and that caring for others comes naturally to you.",
    sextile: "You tend to feel better when you have safe places to process your feelings. Close friendships, caring for others, and support such as counseling can all help.",
    square: "Your feelings and a tender spot rub against each other. Some people with this aspect notice that a present situation stirs up an older feeling, so a reaction feels bigger than the moment. Noticing where a feeling comes from can make it easier to respond the way you want.",
    opposition: "The people closest to you can stir up your most tender feelings. Some people with this aspect find that family and partners show them where they still want more care, which can help them grow.",
  },
  "North Node-Sun": {
    conjunction: "Your identity IS your life purpose. Simply being yourself — fully, authentically — is your soul's work. The challenge is that becoming who you really are requires leaving behind comfortable old patterns.",
    trine: "Your sense of self naturally supports your life direction. Being authentic moves you toward your destiny without much struggle. Trust your instincts about who you're becoming.",
    sextile: "Self-expression and personal development move you toward your purpose. When you invest in becoming a stronger, more authentic version of yourself, your life path unfolds.",
    square: "Your sense of self and your life purpose create friction. Who you think you are may not match who you're becoming. This tension is uncomfortable but productive — it keeps pushing you to evolve.",
    opposition: "Your comfort zone (South Node) is where your identity feels safest. Growing into your purpose means stepping away from familiar patterns and comfortable self-definitions. The old you served its purpose — now it's time to grow.",
  },
  "North Node-Moon": {
    conjunction: "Your emotional instincts align with your destiny. Following your feelings — what nurtures you, what feels like home — leads you toward your purpose. Trust your gut about what's right for your future.",
    trine: "Your emotional life naturally supports your soul's growth. The relationships and environments that comfort you also push you in the right direction. Home and purpose aren't in conflict.",
    sextile: "Emotional growth and self-care move you toward your life purpose. When you nurture yourself properly, you're better able to walk your destined path.",
    square: "Your emotions and your life purpose pull in different directions. What feels safe may not be what's right for your growth. Learning to honor your feelings while still moving forward is the challenge.",
    opposition: "Your emotional comfort zone holds you back from your destiny. Old patterns of safety and nurturing feel good but keep you stuck. The growth is in finding new sources of emotional security that support who you're becoming.",
  },
  "Mars-North Node": {
    conjunction: "Your drive and ambition are directly tied to your life purpose. Taking bold, decisive action is how you fulfill your destiny. Passivity is the trap; courage is the path.",
    trine: "Your energy and initiative naturally support your life direction. When you take action, you tend to move in the right direction. Trust your drive.",
    sextile: "Assertive action and healthy competition move you toward your purpose. When you push yourself physically or take initiative, your path becomes clearer.",
    square: "Your drive and your destiny are at cross purposes — you might be fighting hard for the wrong things, or hesitating when courage is needed. Redirecting your energy toward what truly matters is the work.",
    opposition: "Your comfort zone involves being passive or letting things happen to you. Your destiny requires you to fight, compete, and take initiative. Courage is the lesson.",
  },
  "Venus-North Node": {
    conjunction: "Love, beauty, and relationships are central to your life purpose. Your destiny unfolds through connecting with others, creating beauty, and following what you value. Your heart is your compass.",
    trine: "Your values and relationships naturally support your soul's growth. Loving well and appreciating beauty move you toward your destiny effortlessly.",
    sextile: "Investing in relationships and creative pursuits moves you toward your life purpose. When you follow what you love, good things follow.",
    square: "What you love and where you're headed create tension. You might cling to comfortable relationships that hold you back, or your values may need updating to match who you're becoming.",
    opposition: "Your comfort zone is self-sufficiency and going it alone. Your destiny requires partnership, vulnerability, and letting yourself be loved. Opening your heart is the growth path.",
  },
  "Mercury-Venus": {
    conjunction: "You think beautifully. Your mind is drawn to harmony, art, and pleasant ideas. You're a natural diplomat — you know how to say the right thing. The risk is valuing niceness over truth.",
    trine: "Your thinking and your values are naturally aligned. You communicate with grace and charm, and your aesthetic sensibility enriches your intellect. People enjoy listening to you.",
    sextile: "You can blend logic with beauty when you try. Writing, design, and any creative communication are natural outlets. You make ideas attractive.",
    square: "What you think and what you value don't always agree. You might say yes when you mean no, or intellectualize your feelings instead of expressing them. The tension pushes you toward more honest communication.",
    opposition: "Others reflect back the balance between your head and your heart. Relationships teach you whether you're overthinking love or under-thinking your values.",
  },
  "Saturn-Mercury": {
    conjunction: "Your mind is disciplined, serious, and thorough. You think carefully before speaking and your words carry weight. You might struggle with mental anxiety or a fear that you're not smart enough, but your thinking is actually sharper than most.",
    trine: "Mental discipline comes naturally. You're organized, thorough, and good at long-term planning. Your thinking improves with age — you're a lifelong learner who retains what matters.",
    sextile: "You can apply structure to your thinking productively. Study, research, and careful analysis reward you. You build knowledge methodically.",
    square: "Your mind feels heavy — you overthink, worry, and doubt yourself intellectually. Tests and deadlines stress you more than they should. But this friction builds mental toughness that eventually becomes your greatest asset.",
    opposition: "Authority figures challenge your thinking, or your own internal critic won't let you speak freely. Learning to trust your own mind despite external pressure is the growth path.",
  },
  "Uranus-Venus": {
    conjunction: "You love unconventionally. Traditional relationships bore you — you need excitement, freedom, and surprise in love. Your taste is ahead of its time. You attract unusual people and create art that breaks rules.",
    trine: "Your love life and creative expression benefit from originality. You attract interesting, independent people naturally. Your unconventional taste works in your favor.",
    sextile: "You can bring freshness and novelty into relationships and creative work when you try. Breaking small routines keeps your love life alive.",
    square: "You want stability in love but also crave excitement — and you can't seem to have both. Relationships start with electric chemistry and crash when routine sets in. Learning to find freedom within commitment is the work.",
    opposition: "Partners represent the freedom or unpredictability you won't claim for yourself. You attract people who shake up your world. The lesson is being your own source of excitement.",
  },
  "Uranus-Mars": {
    conjunction: "Your energy is electric and unpredictable. You act on sudden impulses and hate being told what to do. You're brilliant in a crisis but terrible with routine. Channel this energy into innovation rather than rebellion for its own sake.",
    trine: "You take bold, original action naturally. Your instincts are quick and inventive. You thrive in environments that reward thinking on your feet and doing things differently.",
    sextile: "You can channel your energy into innovative action when inspired. Physical activities that involve variety and surprise energize you.",
    square: "Your need for freedom and your drive clash violently. You rebel against authority, quit things impulsively, and your anger can be explosive and surprising. Learning to direct this volatile energy productively is the challenge.",
    opposition: "You attract unpredictable conflicts and sudden disruptions to your plans. Others may act out the rebellion you're suppressing. The lesson is expressing your need for freedom directly.",
  },
  "Uranus-Mercury": {
    conjunction: "Your mind is lightning-fast and unconventional. You have brilliant flashes of insight but struggle with sustained focus. You think in leaps, not steps. Traditional education might bore you, but your original ideas are genuinely ahead of their time.",
    trine: "Original, innovative thinking comes naturally. You grasp new technology and abstract concepts faster than most. Your communication style is unique and refreshing.",
    sextile: "You can access innovative thinking when you need it. New ideas and unconventional perspectives come to you when you break from routine.",
    square: "Your mind is restless and scattered. You have brilliant ideas but struggle to finish what you start. Nervous energy and mental overstimulation are constant themes. Structure and focus don't come naturally but are essential.",
    opposition: "Others challenge your thinking in ways that spark innovation. Debates and disagreements are where your best ideas come from. You need intellectual opposition to sharpen your mind.",
  },
  "Neptune-Mars": {
    conjunction: "Your drive is idealistic and inspired — or confused and directionless. You fight for dreams and causes, not personal glory. Physical energy comes in waves. You're capable of incredible sacrifice but also passive aggression when you won't admit you're angry.",
    trine: "You channel your energy toward inspired, compassionate action naturally. You're motivated by meaning rather than competition. Creative and spiritual pursuits energize you.",
    sextile: "You can direct your energy toward creative and spiritual goals when you choose to. Physical activities that involve flow states — dance, swimming, yoga — suit you.",
    square: "Your drive and your dreams are at cross purposes. You might fight for the wrong causes, get scammed by people you believe in, or struggle to assert yourself clearly. Learning to be both compassionate AND direct is the work.",
    opposition: "Partners may embody either your idealism or your anger. Relationships involve projection and confusion about who wants what. Clarity about your own desires is essential.",
  },
  "Jupiter-Uranus": {
    conjunction: "You're drawn to revolutionary ideas, sudden breakthroughs, and big changes. Lucky breaks come out of nowhere. You believe deeply in freedom and progress, sometimes to the point of restlessness. When you combine vision with spontaneity, remarkable things happen.",
    trine: "Opportunities for growth arrive through unexpected channels. You're naturally open to new perspectives and your optimism embraces change rather than fearing it.",
    sextile: "You can find growth in unconventional paths when you stay open. Taking calculated risks on unusual opportunities tends to pay off.",
    square: "Your desire to expand and your need for freedom clash. You might rebel against your own growth path, or chase so many opportunities that you finish nothing. Focus your revolutionary energy.",
    opposition: "Others represent the breakthrough or freedom you need. Relationships with unconventional thinkers expand your worldview in ways you couldn't achieve alone.",
  },
  "Jupiter-Neptune": {
    conjunction: "Your imagination is vast and your faith is deep. You believe in magic, meaning, and the best in people — sometimes to a fault. You're incredibly creative and spiritually attuned, but can be gullible, overindulgent, or lost in fantasy.",
    trine: "Spiritual growth and creative inspiration flow naturally. You attract beauty and meaning into your life without forcing it. Your intuition about the bigger picture is usually right.",
    sextile: "You can access deep inspiration and spiritual insight when you open yourself to it. Creative and spiritual retreats nourish you profoundly.",
    square: "Your faith and your fantasies blur together. You might believe things that aren't true, spend money you don't have, or escape into substances, spirituality, or fantasy instead of dealing with reality. Discernment is your lifelong lesson.",
    opposition: "You project your ideals onto others and feel disillusioned when reality hits. Spiritual teachers and creative partners may disappoint you until you develop your own inner wisdom.",
  },
  "Jupiter-Pluto": {
    conjunction: "Your ambition is enormous and your willpower is formidable. You're drawn to power, influence, and transformation on a grand scale. You can move mountains when motivated — but watch for obsessiveness and the temptation to manipulate.",
    trine: "You access power and influence naturally. Growth comes through depth and transformation. You have a gift for seeing what's beneath the surface and using that insight to expand your impact.",
    sextile: "You can tap into deep reserves of power and ambition when opportunities call for it. Transformation and growth are linked — you grow by going deeper.",
    square: "Your hunger for growth and your need for control battle each other. You might pursue power at the expense of wisdom, or your intensity sabotages your expansion. Learning to grow with integrity is the challenge.",
    opposition: "Others represent the power or depth you need to integrate. Intense relationships become the arena for your most significant growth and transformation.",
  },
  "Saturn-Uranus": {
    conjunction: "Structure and rebellion coexist inside you. You want to break free AND build something lasting. This creates an unusual ability to revolutionize systems from within rather than just tearing them down.",
    trine: "You balance innovation with discipline naturally. You can introduce change in a way that people accept because it's grounded in practical reality. Reform comes easier to you than revolution.",
    sextile: "You can blend tradition with innovation productively. Working within systems to improve them comes naturally when you choose to engage.",
    square: "The status quo and the future are at war inside you. You alternate between clinging to security and blowing everything up. This tension is generational — it shapes how your entire age group relates to authority and change.",
    opposition: "You attract situations that force you to choose between security and freedom, tradition and innovation. Relationships mirror this internal tug-of-war.",
  },
  "Saturn-Neptune": {
    conjunction: "Your dreams meet reality head-on. You either give form to your ideals through hard work, or you feel crushed by the gap between how things are and how you wish they were. Building something meaningful from your imagination is your life project.",
    trine: "You can make dreams real through disciplined effort. Your spiritual or creative life benefits from structure, and your practical life benefits from imagination. This is the architect's aspect.",
    sextile: "You can ground your ideals in practical action when you choose to. Blending creativity with discipline produces your best work.",
    square: "Your reality and your dreams are in painful friction. You might feel like a failure for not achieving impossible ideals, or dismiss your dreams as impractical. Neither cynicism nor fantasy serves you — find the middle ground.",
    opposition: "Others represent either the harsh reality or the beautiful dream you're avoiding. Relationships oscillate between disillusionment and inspiration.",
  },
  "Saturn-Pluto": {
    conjunction: "You were built for hard things. This is one of the heaviest conjunctions — it brings encounters with power, loss, and the structures of control. You understand how systems work at a fundamental level and have the endurance to outlast almost anything.",
    trine: "You handle power and responsibility with unusual depth. Crisis doesn't break you — it reveals your strength. You build things that survive because you don't shy away from what's difficult.",
    sextile: "You can access deep resilience and structural thinking when challenges arise. Hard times reveal your capability rather than destroying you.",
    square: "Power, control, and limitation are constant themes. You may feel trapped by systems, authority, or circumstances beyond your control. This aspect breaks you down and rebuilds you stronger — but the process is not gentle.",
    opposition: "Confrontations with power structures and authority figures define your life. Others represent the control you resist or the depth you avoid. Transformation through relationship with power is the lesson.",
  },
  "Uranus-Neptune": {
    conjunction: "You're part of a generational wave that blends innovation with spirituality. Old boundaries between science and mysticism, technology and imagination dissolve for your age group. You feel this tension between rational progress and intuitive knowing personally.",
    trine: "Your generation bridges the practical and the mystical naturally. Innovation and imagination support each other in your life without much friction.",
    sextile: "You can access the creative space where technology meets imagination when you choose to. Innovation serves your spiritual or creative growth.",
    square: "Your generation experiences tension between technological progress and spiritual meaning. You personally may feel torn between the rational and the mystical, struggling to integrate both.",
    opposition: "Your generation navigates the polarity between the material and the spiritual. Others mirror whichever side you're neglecting.",
  },
  "Uranus-Pluto": {
    conjunction: "You belong to a generation of radical transformation. The urge to overthrow what's broken and rebuild from scratch runs deep. You personally may experience sudden, transformative upheavals that change your life's direction entirely.",
    trine: "Transformation and innovation work together naturally in your life. When things need to change, they change powerfully but not destructively. You adapt to revolutions rather than being overwhelmed by them.",
    sextile: "You can harness transformative energy for innovative purposes. Change doesn't scare you — you see it as opportunity.",
    square: "Your generation experiences explosive tension between the need for change and the forces of entrenched power. You personally may feel caught between revolutionary impulses and fear of losing control.",
    opposition: "Your generation navigates intense polarities around power, freedom, and control. You attract situations that force transformation through confrontation.",
  },
  "Neptune-Pluto": {
    conjunction: "This is a rare generational aspect — it shapes entire eras. Your generation carries a deep, unconscious transformation of spirituality, imagination, and power structures that unfolds over lifetimes.",
    trine: "Spiritual transformation works quietly and naturally in your life. You have access to deep, unconscious wisdom that surfaces when you need it most.",
    sextile: "Your generation bridges the invisible and the powerful. You can access transformative spiritual insight when you're ready for it. Dreams, intuition, and psychological depth are resources, not threats.",
    square: "Spiritual and psychological forces create deep, often unconscious friction. Your generation wrestles with the shadow side of faith, imagination, and power at a collective level.",
    opposition: "This is extremely rare and not active in any living generation. If present, it represents a cosmic-scale tension between dissolution and transformation.",
  },
  "Pluto-Mercury": {
    conjunction: "Your mind goes deep — you see through lies, hidden motives, and surface explanations. You're drawn to taboo subjects, psychology, and what's really going on beneath the surface. Your words have power and intensity. You can be paranoid or manipulative if you're not conscious of this gift.",
    trine: "Your thinking naturally penetrates to the core of things. You're an excellent researcher, psychologist, or investigator. People trust you with their secrets because you handle depth well.",
    sextile: "You can access penetrating insight and psychological depth when you need it. Deep conversations and research energize rather than drain you.",
    square: "Obsessive thinking, paranoia, and mental power struggles are themes. You might fixate on dark subjects or use words as weapons. Learning to use your mental intensity for understanding rather than control is the work.",
    opposition: "Others provoke your deepest thinking and challenge your assumptions. Conversations with intense, powerful people transform how you understand the world.",
  },
  "Chiron-Venus": {
    conjunction: "Chiron sits on your Venus, so a tender spot is tied to love and self-worth. Some people with this aspect sometimes doubt that they are easy to love, or notice painful patterns in relationships. That same sensitivity often gives you real compassion for anyone with a broken heart.",
    trine: "What you have learned about love has made you gentle and wise in relationships. You tend to love carefully because you know how much it matters.",
    sextile: "You can turn experiences of love and loss into art or into caring for others. Creative expression can help you work through feelings about love and self-worth.",
    square: "Love can bring up your insecurities about being lovable. Some people with this aspect find that relationships touch the same sore spot more than once. Over time this can lead you toward a steadier kind of love that asks less of you.",
    opposition: "Partners can reflect your feelings about love and self-worth back to you. Some people with this aspect are drawn to people who need looking after. Building your own sense of worth can change the kind of love you look for.",
  },
  "Chiron-Mars": {
    conjunction: "Chiron sits on your Mars, so a tender spot is tied to anger, drive and standing up for yourself. Some people with this aspect feel unsure whether their anger or ambition is acceptable. Learning to stand up for yourself without guilt can be a big part of your growth.",
    trine: "Your drive and your tender spots work together easily. You tend to stand up for things thoughtfully, with a strength that takes other people into account.",
    sextile: "You can turn what you have been through into action, especially on behalf of others. Standing up for other people may come more easily than standing up for yourself, and both are within reach.",
    square: "Anger and assertiveness can touch a tender spot. Some people with this aspect hold their strength back, and some find it comes out more sharply than they meant. Learning that your strength can be safe and fair helps a lot here.",
    opposition: "Conflicts with others can stir up your feelings about anger and power. Relationships may be where you work out how you want to use your own drive.",
  },
  "Chiron-Mercury": {
    conjunction: "Chiron sits on your Mercury, so a tender spot is tied to how you think and speak. Some people with this aspect felt misunderstood or talked over at some point and now doubt their own voice. Finding your voice can also help you help others find theirs.",
    trine: "You speak with care because you know how much words matter. Others often trust your advice.",
    sextile: "Writing, speaking or teaching can help you and others. Putting your experiences into words can be good for you and useful to the people who hear them.",
    square: "Speaking up can touch a tender spot. You might overthink your words, worry about being misunderstood, or hold back what you really think. Practicing honest expression in small, safe ways can make it easier.",
    opposition: "Other people can challenge how you think and speak in ways that touch a tender spot. Conversations may be where you build confidence in your own mind.",
  },
  "Lilith-Sun": {
    conjunction: "Your wild, untamed nature is central to your identity. You refuse to be diminished or controlled, and this can intimidate people. Your power lies in owning the parts of yourself that society tells you to hide.",
    trine: "Your authentic, unfiltered self-expression comes naturally. You embrace your shadow side without it consuming you, and this raw honesty is magnetic.",
    sextile: "You can access your wild, powerful side when you need it. Embracing what makes you different strengthens your sense of self.",
    square: "Your need to be authentic and your need to be accepted are at war. You might suppress your true nature to fit in, then erupt in ways that shock people. Learning to express your wildness without burning bridges is the work.",
    opposition: "Others embody the power and intensity you're afraid to own. Partners may be the 'wild ones' while you play it safe — until you reclaim that energy for yourself.",
  },
  "Lilith-Moon": {
    conjunction: "Your emotions run strong and close to the surface. Some people with this aspect were told their feelings or needs were too much. Giving yourself permission to feel fully can be a big part of your growth.",
    trine: "Your emotional intensity and your instincts work together powerfully. You trust your gut, even when it tells you uncomfortable truths. Your emotional honesty is striking.",
    sextile: "You can access deep emotional power when you need it. Honoring your instincts and your darker emotions makes you stronger, not weaker.",
    square: "Your emotions and your shadow side clash. You might suppress rage, jealousy, or desire out of shame, only to have them erupt in unhealthy ways. Accepting ALL your feelings — not just the pretty ones — is the work.",
    opposition: "Others trigger your deepest, most primal emotions. Relationships become arenas for confronting the feelings you've been taught to hide.",
  },
  "Lilith-Venus": {
    conjunction: "Your love nature is intense, magnetic, and unapologetic. You attract and repel with equal force. Conventional relationships may bore you — you need passion, depth, and authenticity. You refuse to be the 'nice' version of yourself in love.",
    trine: "Your raw authenticity in love is magnetic. You attract people who appreciate your depth and your refusal to play games. Your love style is powerful because it's genuine.",
    sextile: "You can bring depth and authenticity to relationships when you allow yourself to be vulnerable in your own fierce way.",
    square: "What you want in love may not match what you were taught to want. Some people with this aspect feel uneasy about their own desires. Getting honest with yourself about what you want, without shame, can be freeing.",
    opposition: "Partners embody the wildness or intensity you've suppressed in yourself. Relationships force you to confront your true desires rather than performing what's expected.",
  },
  "Lilith-Mars": {
    conjunction: "Your drive is raw, powerful, and refuses to be tamed. You fight for what you want without apology. This can be incredibly empowering or destructive depending on how conscious you are. Your anger is a signal, not a flaw.",
    trine: "You channel your fierce energy naturally. Your assertiveness comes with an authenticity that people respect even when it's uncomfortable. You don't fight fair — you fight real.",
    sextile: "You can access your raw power and fighting spirit when the situation calls for it. Standing up for yourself and others comes from a genuine place.",
    square: "Your anger and your shadow side create explosive energy. You might suppress your power then overreact, or use aggression to cover vulnerability. Learning to wield your intensity with awareness is the challenge.",
    opposition: "Others provoke your most primal fighting instincts. Conflicts in relationships force you to confront what you really want and how far you'll go to get it.",
  },
};

/** Ascendant/Descendant interpretations */
const ANGLE_INTERPRETATIONS: Record<string, Record<string, string>> = {
  "Ascendant-Jupiter": {
    conjunction: "You come across as generous, optimistic, and larger than life. People immediately sense your warmth and enthusiasm. You might gain weight easily or take up a lot of space — physically or energetically — but your presence is genuinely uplifting.",
    trine: "Your natural personality and your growth instincts work together beautifully. You come across as wise, open-minded, and adventurous without trying. Opportunities tend to find you because people like being around you.",
    sextile: "You have an approachable quality that invites good things into your life. When you lean into your natural optimism and generosity, doors open. Travel and learning enhance your sense of self.",
    square: "Your outward personality clashes with your need to grow and expand. You might overcommit, overpromise, or come across as more confident than you feel. The tension pushes you to back up your big energy with real substance.",
    opposition: "Other people — especially partners — embody the expansiveness and optimism you struggle to own yourself. You attract big personalities and teachers. The lesson is realizing that the growth you admire in others already lives in you.",
  },
  "Ascendant-Saturn": {
    conjunction: "You come across as serious, mature, and responsible — even as a child, people probably treated you like a little adult. There's a heaviness to your presence that earns trust but can feel isolating. You age beautifully in every sense.",
    trine: "Discipline and maturity come naturally to how you present yourself. People respect you instinctively because you carry yourself with quiet authority. You build credibility effortlessly over time.",
    sextile: "You have access to a grounded, responsible energy that serves you well in professional settings. With effort, your natural seriousness becomes an asset rather than a burden.",
    square: "You feel held back by your own self-image, or by authority figures who tell you who you should be. Self-doubt is a constant companion, but every time you push through it, you become stronger. Your confidence is hard-won but real.",
    opposition: "Partners and close others represent the structure and discipline you struggle with internally. You might attract controlling relationships or reject all authority. The lesson is becoming your own steady foundation.",
  },
  "Ascendant-Mars": {
    conjunction: "You radiate energy, assertiveness, and physical vitality. People notice you immediately — you have a competitive, action-oriented presence. You might come across as aggressive or intimidating even when you don't intend to.",
    trine: "Your assertiveness and physical energy express themselves naturally and attractively. You take initiative easily and people follow your lead without you having to push. Sports, fitness, and physical challenges energize rather than drain you.",
    sextile: "You have a healthy assertive streak that serves you well when you lean into it. Taking action comes more naturally than overthinking, and people respond well to your directness.",
    square: "Your energy and your self-image are in friction. You might come across as either too aggressive or too passive, struggling to find the right level of assertion. This tension creates a powerful drive once you learn to channel it.",
    opposition: "You attract bold, assertive, sometimes combative people into your life — especially as partners. They mirror the fighting spirit you may not express directly. The lesson is learning to assert yourself rather than outsourcing your fire.",
  },
  "Ascendant-Venus": {
    conjunction: "You're naturally charming, attractive, and socially graceful. Beauty and harmony are part of how you move through the world. People are drawn to you aesthetically and socially — you make things look easy even when they're not.",
    trine: "Charm and social grace come effortlessly to you. You attract positive attention and create harmony in your environment naturally. Your aesthetic sense is strong and people trust your taste.",
    sextile: "You have a gift for making good impressions and creating pleasant social experiences. When you lean into your natural warmth and appreciation for beauty, relationships flourish.",
    square: "What you value and how you present yourself don't always align. You might prioritize looking good over feeling good, or struggle with self-worth despite being attractive to others. The tension refines your relationship with beauty and love.",
    opposition: "Partners represent the beauty, charm, and social grace you struggle to own yourself. You attract artistic, attractive people and might put them on a pedestal. The lesson is recognizing your own lovability.",
  },
  "Ascendant-Uranus": {
    conjunction: "You come across as unconventional, unpredictable, and electrically alive. People either love your originality or find you unsettling. You need to be authentically yourself above all else — conformity feels physically painful.",
    trine: "Your uniqueness expresses itself naturally without alienating people. You're the interesting one in any group, and your unconventional ideas land well because they come packaged in authenticity.",
    sextile: "You have access to an innovative, original energy that makes you stand out when you lean into it. Change and novelty energize rather than stress you.",
    square: "Your need to be different clashes with how you're perceived. You might rebel just for rebellion's sake, or feel like you can never fit in no matter how hard you try. The growth is in being genuinely yourself, not just oppositionally different.",
    opposition: "You attract wild, unpredictable, freedom-loving people as partners. Relationships feel electric but unstable. The lesson is allowing space for both independence and intimacy.",
  },
  "Ascendant-Neptune": {
    conjunction: "You come across as dreamy, ethereal, and hard to pin down. People project their fantasies onto you — you might seem like a mystery even to yourself. Boundaries are a lifelong lesson, but your sensitivity is also your superpower.",
    trine: "Your intuition and creativity express themselves naturally through your personality. You pick up on atmospheres and emotions without trying, and your compassion draws people to you.",
    sextile: "You have access to deep empathy and creative inspiration when you open yourself to it. Artistic and spiritual pursuits enhance your sense of identity.",
    square: "Your self-image is foggy — you struggle to see yourself clearly, and others may misread you. You might escape into fantasy, substances, or people-pleasing to avoid facing who you really are. Clarity about your identity is the lifetime project.",
    opposition: "You attract dreamy, artistic, or escapist partners who embody the imagination you may not express directly. Be careful of savior dynamics — you can't rescue someone who mirrors your own avoidance.",
  },
  "Ascendant-Pluto": {
    conjunction: "You have an intense, magnetic presence that people can't ignore. You transform environments just by walking into them. Power dynamics follow you everywhere — learning to wield your intensity consciously rather than reactively is key.",
    trine: "Your personal power expresses itself naturally and persuasively. You're deeply perceptive about people and situations, and you handle crises with unusual calm because transformation doesn't scare you.",
    sextile: "You have access to a depth and intensity that serves you well in situations requiring courage and honesty. You can handle hard truths that others avoid.",
    square: "Power struggles color your self-image. You might feel powerless and overcompensate, or fear your own intensity and suppress it. This aspect creates a pressure-cooker dynamic that forges incredible personal strength once you stop fighting yourself.",
    opposition: "You attract powerful, intense, sometimes controlling partners. Relationships become the arena for your deepest transformations. The lesson is owning your own power rather than giving it to — or taking it from — others.",
  },
  "Ascendant-Moon": {
    conjunction: "Your emotions are written on your face — you can't hide how you feel, and your mood shapes how everyone around you experiences you. You're deeply attuned to the emotional temperature of any room. Vulnerability is your strength.",
    trine: "Your emotional life and your outward personality flow together naturally. People feel comfortable around you because your warmth is genuine. Your instincts about people and situations are reliable.",
    sextile: "You connect emotionally with others easily when you open up. Your intuition about social situations serves you well, and nurturing relationships come naturally.",
    square: "How you feel inside and how you come across to others don't match. You might seem calm when you're falling apart, or emotional when you intend to be composed. This gap creates misunderstandings but also emotional resilience.",
    opposition: "You look to partners for emotional security and nurturing. Close relationships become the place where you process your feelings — for better and worse. The lesson is learning to mother yourself rather than seeking it externally.",
  },
  "Ascendant-Sun": {
    conjunction: "Your identity and how you present yourself are perfectly aligned — what you see is what you get. You have strong presence and natural leadership, but you may struggle to see yourself from anyone else's perspective.",
    trine: "Who you are and who you appear to be match naturally. This creates confidence and consistency that people trust. You express your authentic self without effort.",
    sextile: "You can align your inner identity with your outward expression with a little conscious effort. When you do, people respond positively because you come across as genuine.",
    square: "There's friction between who you really are and how the world perceives you. You might feel misunderstood or like you're performing a version of yourself. The tension pushes you toward more authentic self-expression.",
    opposition: "You discover who you are through other people — partners, rivals, and close relationships mirror back parts of yourself you can't see directly. Identity is a collaborative project for you.",
  },
  "Ascendant-Mercury": {
    conjunction: "Communication defines how people experience you. You're quick-witted, talkative, and mentally alert — people know you by what you say and how you think. Your mind never stops, and everyone around you can tell.",
    trine: "You express your ideas naturally and people follow your thinking easily. Communication is a strength that enhances everything you do — writing, speaking, and connecting come effortlessly.",
    sextile: "You have a gift for making your thoughts accessible to others. With intention, your communication skills become a real asset in both personal and professional life.",
    square: "Your mind and your presentation don't align smoothly. You might talk too fast, say the wrong thing, or overthink how you come across. The friction creates a sharpness that improves your communication over time.",
    opposition: "You learn and communicate best through dialogue — bouncing ideas off others sharpens your thinking. Partners may challenge how you think, which frustrates you but ultimately makes you smarter.",
  },
};

/**
 * Some interpretation keys were hand-written out of alphabetical order
 * (e.g. "Saturn-Mercury", "Pluto-Moon"). aspectKey() always sorts, so
 * normalize every key once at module load — otherwise that copy silently
 * never matches and falls through to the generated fallback.
 */
function normalizeAspectKeys(
  table: Record<string, Record<string, string>>
): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  for (const [key, value] of Object.entries(table)) {
    // Planet names never contain "-" (spaces only, e.g. "North Node")
    const parts = key.split("-");
    out[parts.length === 2 ? aspectKey(parts[0], parts[1]) : key] = value;
  }
  return out;
}

/**
 * Theme fragments for composing pair-specific aspect copy.
 * `noun` is a possessive noun phrase; `wants` completes "the part of you that …".
 */
const PLANET_THEMES: Record<string, { noun: string; wants: string }> = {
  Sun: { noun: "your core identity", wants: "wants to be seen and taken seriously" },
  Moon: { noun: "your emotional needs", wants: "needs to feel safe before anything else" },
  Mercury: { noun: "your thinking", wants: "wants to name things and understand them" },
  Venus: { noun: "what you love and value", wants: "wants pleasure, beauty, and real connection" },
  Mars: { noun: "your drive", wants: "wants to act now and explain later" },
  Jupiter: { noun: "your appetite for growth", wants: "wants more room, more meaning, more yes" },
  Saturn: { noun: "your discipline", wants: "wants rules, proof, and a margin of safety" },
  Uranus: { noun: "your rebellious streak", wants: "wants to break whatever feels too settled" },
  Neptune: { noun: "your imagination", wants: "wants to soften the edges and drift past the literal" },
  Pluto: { noun: "your transformative intensity", wants: "wants to go all the way down or not at all" },
  Chiron: { noun: "your oldest wound", wants: "aches to be acknowledged so it can finally heal" },
  Lilith: { noun: "your untamed side", wants: "refuses to be managed or made polite" },
  "North Node": { noun: "your growth direction", wants: "keeps pulling you toward unfamiliar ground" },
  "South Node": { noun: "your old comfort zone", wants: "keeps offering the familiar way out" },
  Ascendant: { noun: "the way you come across", wants: "shapes every first impression you make" },
  Descendant: { noun: "what you look for in others", wants: "seeks completion through partnership" },
  "Medium Coeli": { noun: "your public direction", wants: "wants to be known for something that lasts" },
  "Imum Coeli": { noun: "your roots", wants: "needs somewhere safe to land" },
};

function capFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Compose an interpretation from both planets' themes so every
 * pair × aspect combination reads differently. Three sentence structures
 * per aspect nature (picked deterministically per pair) keep adjacent
 * list items from opening the same way.
 */
function composeAspectText(p1: string, p2: string, nature: string, aspect: string): string {
  const t1 = PLANET_THEMES[p1] || { noun: `your ${p1}`, wants: "moves to its own rhythm" };
  const t2 = PLANET_THEMES[p2] || { noun: `your ${p2}`, wants: "moves to its own rhythm" };
  const a = t1.noun;
  const b = t2.noun;
  const w1 = t1.wants;
  const w2 = t2.wants;

  const hash = (p1 + p2 + aspect).split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);

  const TEMPLATES: Record<string, string[]> = {
    fusion: [
      `${capFirst(a)} and ${b} are welded together in you. The part of you that ${w1} and the part that ${w2} fire at the same moment, every time — there's no doing one without the other coming along. That gives you a concentrated, unmistakable intensity here; the catch is that you don't get a dimmer switch.`,
      `In your chart, ${a} and ${b} run on a single circuit. Whatever touches one lights up the other — so the side of you that ${w1} is permanently tangled with the side that ${w2}. People feel this fusion in you even when they can't name it.`,
      `${capFirst(a)} and ${b} act as one force in you. Where most people keep these separate, yours merged early — and the combination is stronger than either piece alone. Your job isn't to untangle them; it's to point the whole thing somewhere worth the voltage.`,
    ],
    harmony: [
      `${capFirst(a)} and ${b} cooperate without being asked. The part of you that ${w1} genuinely feeds the part that ${w2} — a truce most people have to negotiate, handed to you at birth. Gifts this quiet are easy to overlook; use this one on purpose.`,
      `There's an easy current between ${a} and ${b}. When one moves, the other moves with it — no friction, no committee meeting. Because it's always been this smooth, you may not realize how rare it is. Lean on it deliberately and it gets even stronger.`,
      `Some planets argue; in your chart, ${a} and ${b} finish each other's sentences. The instinct that ${w1} and the instinct that ${w2} pull in the same direction here, which makes this one of the low-maintenance strengths you can build a life on.`,
    ],
    opportunity: [
      `${capFirst(a)} and ${b} are on friendly terms, but the connection isn't automatic — you have to make the introduction. When you consciously bring the part of you that ${w1} together with the part that ${w2}, the result is better than either alone. This is a door that opens every time you knock.`,
      `There's an open channel between ${a} and ${b} that rewards attention. Left alone, nothing happens; actively worked, the side of you that ${w2} becomes a real ally to the side that ${w1}. Think of it as a skill you were pre-approved for but still have to practice.`,
      `When you deliberately connect ${a} with ${b}, things click. It's not a freebie like a trine — it's a standing invitation. The more often you let these two work a problem together, the more natural the partnership becomes.`,
    ],
    tension: [
      `${capFirst(a)} and ${b} are in a standing argument. One side of you ${w1}; another side ${w2} — and satisfying one usually shortchanges the other. It's uncomfortable by design: the friction won't let you go numb in either area, and over the years it builds a depth here that easier charts never develop.`,
      `You can feel the grind between ${a} and ${b} — two parts of you that want different things and refuse to pretend otherwise. Most days you manage it; some days it manages you. The way through isn't picking a winner. It's building a life with room for the part that ${w1} and the part that ${w2}.`,
      `${capFirst(a)} works against ${b} in your chart, the way a whetstone works against a blade. The part of you that ${w1} keeps colliding with the part that ${w2}, and every collision sharpens both. People with this aspect tend to earn real mastery here — precisely because nothing about it came free.`,
    ],
    polarity: [
      `${capFirst(a)} and ${b} hold opposite ends of a rope in your chart. Lean too far into one and the other yanks back — often through other people, who show up embodying whichever end you've been ignoring. The point isn't a permanent balance; it's noticing which end you're gripping right now.`,
      `Your chart stretches a line between ${a} and ${b}, and you live somewhere along it. Seasons of your life favor the part that ${w1}; others favor the part that ${w2}. Partners and close friends tend to mirror whichever side you've disowned — that's the opposition doing its teaching.`,
      `${capFirst(a)} faces off against ${b} across your chart. You'll be tempted to pick a side and outsource the other to someone close to you, but the assignment is harder and better: own both. The part of you that ${w2} isn't the enemy of the part that ${w1} — it's the other half of the same question.`,
    ],
    talent: [
      `${capFirst(a)} and ${b} link up at an unusual angle — and it works. You do something instinctive with this combination that other people would need a manual for: the part of you that ${w1} borrows tricks from the part that ${w2} without asking permission. It comes so easily you probably undervalue it. Don't.`,
      `There's a streak of originality where ${a} meets ${b} in your chart. The blend doesn't follow anyone's standard recipe, which is exactly why it's yours — an offbeat skill or perspective that shows up when you stop trying to do things the official way.`,
      `${capFirst(a)} and ${b} make an odd couple that happens to be productive. What ${w1} and what ${w2} shouldn't combine this smoothly, but in you they do — a quiet creative signature that nobody taught you and nobody else can quite copy.`,
    ],
    adjustment: [
      `${capFirst(a)} and ${b} never quite settle into a rhythm. Give the part of you that ${w1} what it asks for, and the part that ${w2} feels shortchanged — then vice versa. This isn't something you fix once; it's a calibration you'll keep refining, and you genuinely get better at it with age.`,
      `There's a persistent mismatch between ${a} and ${b} — not a war, just two instincts speaking different dialects. Neither is wrong. You manage this one with small, frequent adjustments rather than grand resolutions, like tuning an instrument that drifts a little every week.`,
      `${capFirst(a)} and ${b} sit at an awkward angle to each other — close enough to interact, too different to merge. The result is a blind spot you keep rediscovering: just when one side feels handled, the other needs attention. Awareness, not perfection, is the win condition here.`,
    ],
    irritation: [
      `${capFirst(a)} and ${b} rub against each other quietly — not a crisis, an itch. Small mismatches between what ${w1} and what ${w2} pile up until you finally address the pattern underneath. Pay attention to what specifically bugs you here; it's more informative than it looks.`,
      `There's a low-grade static between ${a} and ${b}. It won't ruin your day, but it shapes your habits — you may catch yourself overcompensating toward one side without noticing. Naming the friction out loud is most of the cure.`,
      `${capFirst(a)} and ${b} nag at each other in the background of your chart. This aspect whispers instead of shouting, so it's easy to dismiss — but the recurring little frustrations are pointing at a real pattern worth a closer look.`,
    ],
  };

  const variants = TEMPLATES[nature] || TEMPLATES["polarity"];
  return variants[hash % variants.length];
}

const NORMALIZED_ASPECT_INTERPRETATIONS = normalizeAspectKeys(ASPECT_INTERPRETATIONS);
const NORMALIZED_ANGLE_INTERPRETATIONS = normalizeAspectKeys(ANGLE_INTERPRETATIONS);

/** Get interpretation for an aspect, with composed pair-specific fallback */
function getAspectInterpretation(p1: string, p2: string, aspect: string): string {
  const key = aspectKey(p1, p2);
  const entry = NORMALIZED_ASPECT_INTERPRETATIONS[key];
  if (entry && entry[aspect]) return entry[aspect];

  // Check angle interpretations (Ascendant/Descendant)
  // Descendant is opposite Ascendant, so Descendant conjunction = Ascendant opposition, etc.
  const ASPECT_FLIP: Record<string, string> = { conjunction: "opposition", opposition: "conjunction", trine: "sextile", sextile: "trine", square: "square" };
  const other1 = p1 === "Ascendant" || p1 === "Descendant" ? p2 : p1;
  const angle1 = p1 === "Ascendant" || p1 === "Descendant" ? p1 : (p2 === "Ascendant" || p2 === "Descendant" ? p2 : null);
  if (angle1) {
    const ascKey = aspectKey("Ascendant", other1);
    const angleEntry = NORMALIZED_ANGLE_INTERPRETATIONS[ascKey];
    if (angleEntry) {
      const lookupAspect = angle1 === "Descendant" ? (ASPECT_FLIP[aspect] || aspect) : aspect;
      if (angleEntry[lookupAspect]) return angleEntry[lookupAspect];
    }
  }

  // Composed fallback — blend both planets' themes into aspect-specific prose
  // so every uncovered pair × aspect combination reads differently.
  const typeInfo = ASPECT_TYPE_INFO[aspect];
  if (!typeInfo) return "";
  return composeAspectText(p1, p2, typeInfo.nature, aspect);
}


/** Plain words for the chart-settings line (the glossary has no entries for these). */
function chartSettingsExplanation(sys: ChartSystem): string {
  const zodiac = sys.zodiacSystem === "sidereal"
    ? "Sidereal means the signs are measured against the stars, as in Vedic astrology."
    : "Tropical means the signs are measured from the seasons, which is the standard in Western astrology.";
  const houses = `${HOUSE_SYSTEM_LABELS[sys.houseSystem]} is the method used to divide your chart into its 12 houses.`;
  const nodes = sys.nodeType === "true"
    ? "True node means the Moon's nodes are shown at their exact daily position."
    : "Mean node means the Moon's nodes are shown at their average position, which moves smoothly.";
  return `${zodiac} ${houses} ${nodes} You can change these in your account settings.`;
}

function elementBg(sign: string): string {
  if (["Ari", "Leo", "Sag"].includes(sign)) return "bg-terracotta/15 border-terracotta/25";
  if (["Tau", "Vir", "Cap"].includes(sign)) return "bg-sage/15 border-sage/25";
  if (["Gem", "Lib", "Aqu"].includes(sign)) return "bg-amber/15 border-amber/25";
  return "bg-lavender/15 border-lavender/25";
}

export default function YouTab() {
  const router = useRouter();
  const { theme } = useTheme();
  // Aspect-line hues: the wheel's pastels sit on the plum disc in both themes,
  // but the legend sits on the page background, so day mode needs darker inks.
  const aspectLegend = theme === "light"
    ? { harmonious: "#3a6ea8", challenging: "#b0503a", conjunction: "#9a7a2a" }
    : { harmonious: "#79aee0", challenging: "#e08c7a", conjunction: "#e6cf8c" };
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [openPlanet, setOpenPlanet] = useState<string | null>(null);
  const [openRuler, setOpenRuler] = useState<string | null>(null);
  const [risingOverride, setRisingOverride] = useState<string | null>(null);
  const [cuspDismissed, setCuspDismissed] = useState(false);
  const [openAspect, setOpenAspect] = useState<string | null>(null);
  const [aspectTab, setAspectTab] = useState<"strong" | "medium" | "mild">("strong");
  const [pageTab, setPageTab] = useState<"placements" | "aspects" | "insights" | "vedic">("placements");
  const [accountName, setAccountName] = useState<string | null>(null);
  const [ownerId, setOwnerId] = useState<string | null>(null);

  useEffect(() => {
    async function loadChart() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        // Grab the user's actual name from their account
        const metaName = chosenNameOf(session.user);
        if (metaName) setAccountName(metaName);

        const { data } = await supabase
          .from("charts")
          .select("*")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (data) {
          setOwnerId(session.user.id);
          // Recalculate client-side — no API call, no serverless dependency.
          // This runs the exact same calculateChart() in the browser.
          const system = chartSystemFromRow(data);
          try {
            const recalc = calculateChart({
              name: data.name,
              birthDate: data.birth_date,
              birthTime: data.birth_time,
              unknownTime: data.unknown_time,
              latitude: data.latitude,
              longitude: data.longitude,
              cityName: data.city_name,
              // Unresolved ("UTC"/null) → estimated here, then resolved below.
              timezone: data.timezone,
              ...chartCalcParams(system),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            }) as any;

            // Sidereal charts saved before the ayanamsa was computed per date
            // (it was a frozen 24.17°) or before whole-sign houses became the
            // sidereal default hold stale positions — and the horoscope, Dolly
            // and pushes read the stored row, not this recalculation. Re-save
            // the user's own row once so everything agrees with this screen.
            if (system.zodiacSystem === "sidereal") {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const storedMoon = (data.planets || []).find((p: any) => p.name === "Moon")?.absPosition;
              const drift = typeof storedMoon === "number" ? Math.abs(storedMoon - recalc.planets[1].absPosition) : 999;
              const housesMoved = (data.houses?.[0]?.absPosition ?? null) !== (recalc.houses?.[0]?.absPosition ?? null);
              if (drift > 0.05 || housesMoved) {
                const cols = systemColumns(system);
                void writeWithOptionalColumns(
                  (payload) => supabase.from("charts").update(payload).eq("id", data.id),
                  { ...chartColumns(recalc), ...cols.required },
                  { ...cols.optional, ascendant: recalc.ascendant || null },
                );
              }
            }

            setChartData({
              name: metaName || data.name,
              birthDate: data.birth_date,
              birthTime: data.birth_time,
              unknownTime: data.unknown_time,
              cityName: data.city_name,
              latitude: data.latitude,
              longitude: data.longitude,
              timezone: data.timezone,
              timezoneInfo: recalc.timezoneInfo || null,
              polarFallback: !!recalc.polarFallback,
              bigThree: recalc.bigThree,
              planets: recalc.planets,
              houses: recalc.houses,
              aspects: recalc.aspects,
              specialPoints: recalc.specialPoints || [],
              midheaven: recalc.midheaven || null,
              ascendant: recalc.ascendant || null,
              descendant: recalc.descendant || null,
              ic: recalc.ic || null,
              vertex: recalc.vertex || null,
              partOfFortune: recalc.partOfFortune || null,
              asteroids: recalc.asteroids || [],
              system,
              vedic: recalc.vedic || null,
            });
          } catch (err) {
            console.error("[recalc] Client-side calculation failed:", err);
            // Fall back to stored data
            setChartData({
              name: metaName || data.name,
              birthDate: data.birth_date,
              birthTime: data.birth_time,
              unknownTime: data.unknown_time,
              cityName: data.city_name,
              latitude: data.latitude,
              longitude: data.longitude,
              timezone: data.timezone,
              bigThree: data.big_three,
              planets: data.planets,
              houses: data.houses,
              aspects: data.aspects,
              specialPoints: data.special_points || [],
              midheaven: data.midheaven || null,
              system,
            });
          }
          setIsLoading(false);
          return;
        }
      }

      const stored = sessionStorage.getItem("chartResult");
      if (stored) {
        setChartData(JSON.parse(stored));
        setIsLoading(false);
        return;
      }

      setIsLoading(false);
    }

    loadChart();
  }, []);

  // Backfill specialPoints (including Lilith) + midheaven for older saved charts
  const [backfillDone, setBackfillDone] = useState(false);
  useEffect(() => {
    if (!chartData || backfillDone) return;
    const hasLilith = chartData.specialPoints?.some((p) => p.name === "Lilith");
    // An untimed chart never has a Midheaven, so its absence is not a reason
    // to refetch (that ran the backfill on every visit).
    if (hasLilith && (chartData.midheaven || chartData.unknownTime)) return;
    if (!chartData.birthDate || !chartData.birthTime) return;
    if (!chartData.latitude || !chartData.longitude) return;

    setBackfillDone(true);
    let cancelled = false;
    console.log("[You] Backfilling chart data (Lilith missing or midheaven missing)...");
    fetch("/api/chart/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: chartData.name,
        birthDate: chartData.birthDate,
        birthTime: chartData.birthTime,
        latitude: chartData.latitude,
        longitude: chartData.longitude,
        timezone: chartData.timezone || "UTC",
        // Same system as the chart, or the backfilled points would be tropical.
        ...chartCalcParams(chartData.system ?? chartSystemFromRow(null)),
      }),
    })
      .then((r) => {
        if (!r.ok) { console.error("[You] Backfill API returned", r.status); return null; }
        return r.json();
      })
      .then((fresh) => {
        if (cancelled || !fresh) return;
        console.log("[You] Backfill succeeded, specialPoints:", fresh.specialPoints?.map((p: { name: string }) => p.name));
        setChartData((prev) =>
          prev ? { ...prev, specialPoints: fresh.specialPoints || prev.specialPoints, midheaven: fresh.midheaven || prev.midheaven } : prev
        );
      })
      .catch((err) => { console.error("[You] Backfill failed:", err); });

    return () => { cancelled = true; };
  }, [chartData, backfillDone]);

  /** The chart recalculated with a different birth time zone. */
  function withZone(prev: ChartData, zone: string): ChartData {
    const r = calculateChart({
      name: prev.name,
      birthDate: prev.birthDate,
      birthTime: prev.birthTime,
      unknownTime: prev.unknownTime,
      latitude: prev.latitude,
      longitude: prev.longitude,
      cityName: prev.cityName,
      timezone: zone,
      ...chartCalcParams(prev.system ?? chartSystemFromRow(null)),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }) as any;
    return {
      ...prev,
      timezone: r.timezone ?? zone,
      timezoneInfo: r.timezoneInfo || null,
      polarFallback: !!r.polarFallback,
      bigThree: r.bigThree,
      planets: r.planets,
      houses: r.houses,
      aspects: r.aspects,
      specialPoints: r.specialPoints || [],
      midheaven: r.midheaven || null,
      ascendant: r.ascendant || null,
      descendant: r.descendant || null,
      ic: r.ic || null,
      vertex: r.vertex || null,
      partOfFortune: r.partOfFortune || null,
      asteroids: r.asteroids || [],
      vedic: r.vedic || null,
    };
  }

  /**
   * Use `zone` for the birth time (null = look the birthplace's zone up), save
   * it on the chart row and rebuild everything that reads the row.
   */
  async function changeBirthZone(zone: string | null) {
    if (!chartData) return;
    const next = zone ?? await fetchBirthTimezone(chartData.latitude, chartData.longitude);
    if (!next) throw new Error("Couldn't reach the time zone lookup. Check your connection, or enter the zone yourself.");
    if (ownerId) {
      const res = await applyBirthTimezone(ownerId, next);
      if (res.charts === 0) throw new Error("Couldn't save the time zone. Try again.");
    }
    setChartData((prev) => (prev ? withZone(prev, next) : prev));
  }

  // Charts saved before zones were stored hold "UTC" (a placeholder) or null,
  // and were calculated on an estimated zone. Resolve the real one once and
  // keep it on the row, so every later recalculation — and every feature that
  // reads the stored positions — uses it. If the lookup can't be reached the
  // estimate stays, labelled as one by BirthTimezoneLine.
  // A ref, not state: flipping state would re-run this effect, and other
  // effects update chartData too — neither may abandon a lookup in flight.
  const zoneResolveTried = useRef(false);
  useEffect(() => {
    if (!chartData || !ownerId || zoneResolveTried.current || isResolvedZone(chartData.timezone)) return;
    zoneResolveTried.current = true;
    const estimate = chartData.timezoneInfo?.offsetHours;
    (async () => {
      const zone = await fetchBirthTimezone(chartData.latitude, chartData.longitude);
      if (!zone) return;
      if (withZone(chartData, zone).timezoneInfo?.offsetHours === estimate) {
        // The estimate was right: record the zone, nothing else moves.
        await supabase.from("charts").update({ timezone: zone }).eq("user_id", ownerId);
      } else {
        await applyBirthTimezone(ownerId, zone);
      }
      setChartData((prev) => (prev ? withZone(prev, zone) : prev));
    })().catch((err) => console.warn("[You] Time zone resolution failed:", err));
  }, [chartData, ownerId]);

  // Compute effective houses/bigThree with cusp override BEFORE useMemo that needs them
  const effectiveHouses = useMemo(() => {
    if (!chartData) return [];
    return risingOverride
      ? chartData.houses.map((h, i) => i === 0 ? { ...h, sign: risingOverride } : h)
      : chartData.houses;
  }, [chartData, risingOverride]);

  const effectiveBigThree = useMemo(() => {
    if (!chartData) return { sun: "", moon: "", rising: "" };
    return risingOverride
      ? { ...chartData.bigThree, rising: risingOverride }
      : chartData.bigThree;
  }, [chartData, risingOverride]);

  // Compute chart ruler, contradictions, and stelliums
  const chartRuler = useMemo(() => {
    if (!chartData) return null;
    return getChartRuler(chartData.planets, effectiveHouses, effectiveBigThree?.rising);
  }, [chartData, effectiveHouses, effectiveBigThree]);

  // Compute Sect Light (day/night chart)
  const sectLight = useMemo<SectLightInfo | null>(() => {
    if (!chartData) return null;
    return getSectLight(chartData.planets, effectiveHouses);
  }, [chartData, effectiveHouses]);

  // Compute Lord of the Year (annual profection)
  const lordOfTheYear = useMemo<LordOfTheYearInfo | null>(() => {
    if (!chartData?.birthDate) return null;
    return getLordOfTheYear(chartData.birthDate, chartData.planets, effectiveHouses);
  }, [chartData, effectiveHouses]);

  const contradictions = useMemo<Contradiction[]>(() => {
    if (!chartData) return [];
    return detectContradictions(chartData.planets);
  }, [chartData]);

  const stelliums = useMemo<Stellium[]>(() => {
    if (!chartData) return [];
    return detectStelliums(chartData.planets);
  }, [chartData]);

  // Ensure Lilith is always present — calculate client-side if missing from saved data
  const lilithFallback = useMemo(() => {
    if (!chartData) return null;
    const sp = chartData.specialPoints || [];
    const hasLilith = sp.some((p: { name: string }) => p.name === "Lilith");
    if (hasLilith) return null; // already have it
    if (!chartData.birthDate) return null;
    try {
      return getMeanLilithData(chartData.birthDate, chartData.birthTime || undefined);
    } catch {
      return null;
    }
  }, [chartData]);

  // Comprehensive chart analysis (patterns, dignities, balance, etc.)
  const chartAnalysis = useMemo<ChartAnalysis | null>(() => {
    if (!chartData) return null;
    const noTime = chartData.unknownTime;
    const sp = chartData.specialPoints || [];
    const allPointsRaw = lilithFallback
      ? [...sp, { ...lilithFallback, house: lilithFallback.house != null ? String(lilithFallback.house) : null }]
      : sp;
    // With no accurate birth time, houses and angles are unreliable — strip them
    // so house-emphasis / angular / sect insights don't surface (consistent with
    // the rest of the chart hiding houses for unknown-time charts).
    const allPoints = noTime ? allPointsRaw.map((p) => ({ ...p, house: null })) : allPointsRaw;
    const planetsForAnalysis = noTime ? chartData.planets.map((p) => ({ ...p, house: null })) : chartData.planets;
    const housesForAnalysis = noTime ? [] : chartData.houses;
    const mhAbsPos = noTime ? undefined : (chartData.midheaven?.absPosition ?? undefined);
    return analyzeChart(planetsForAnalysis, housesForAnalysis, chartData.aspects, allPoints, mhAbsPos);
  }, [chartData, lilithFallback]);

  // Unknown birth time: the Moon can change sign during the day, so check both
  // ends of the birth date rather than trusting the placeholder-time Moon.
  const moonRange = useMemo(() => {
    if (!chartData?.unknownTime) return null;
    try {
      return moonSignRange({
        birthDate: chartData.birthDate,
        latitude: chartData.latitude,
        longitude: chartData.longitude,
        zodiacSystem: chartData.system?.zodiacSystem,
        ayanamsa: chartData.system?.ayanamsa,
      });
    } catch {
      return null;
    }
  }, [chartData]);

  // The Moon's phase at birth, for the line under the birth details. Uses the
  // same 45° phases as the Insights tab's "Your birth moon" card. With no birth
  // time the phase can change during the day, so both ends of the date are
  // checked and both phases named when they differ.
  const birthMoon = useMemo(() => {
    if (!chartData) return null;
    if (chartData.unknownTime) {
      try {
        const r = moonPhaseRange({
          birthDate: chartData.birthDate,
          latitude: chartData.latitude,
          longitude: chartData.longitude,
        });
        if (r) return { phases: r.changesPhase ? [r.start, r.end] : [r.start] };
      } catch {
        /* fall through to the chart's own Sun and Moon */
      }
    }
    const sun = chartData.planets?.find((p: { name: string }) => p.name === "Sun");
    const moon = chartData.planets?.find((p: { name: string }) => p.name === "Moon");
    if (!sun || !moon || typeof sun.absPosition !== "number" || typeof moon.absPosition !== "number") return null;
    return { phases: [birthPhaseForAngle(moon.absPosition - sun.absPosition)] };
  }, [chartData]);

  if (isLoading) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    );
  }

  if (!chartData) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <p className="text-secondary text-lg mb-6">You haven&apos;t calculated your chart yet.</p>
        <button
          onClick={() => router.push("/chart/new")}
          className="px-8 py-3 rounded-full bg-terracotta text-cream font-semibold text-sm
                     tracking-wide hover:bg-terracotta-light active:scale-[0.98] transition-all"
        >
          Calculate my chart
        </button>
      </main>
    );
  }

  const { name, bigThree, planets, houses, unknownTime, risingCusp, specialPoints: rawSpecialPoints = [], midheaven } = chartData;
  const specialPointsBuilt = lilithFallback ? [...rawSpecialPoints, lilithFallback] : rawSpecialPoints;
  // Without an accurate birth time, the Ascendant, houses, and angles can't be
  // calculated reliably. We strip house data from points so the UI never
  // asserts an unreliable house placement as fact for unknown-time charts.
  const specialPoints = unknownTime
    ? specialPointsBuilt.map((p) => ({ ...p, house: null }))
    : specialPointsBuilt;

  return (
    <main className="flex-1 flex flex-col lg:flex-row lg:gap-8 lg:items-start px-5 py-6 lg:pt-8 max-w-lg lg:max-w-6xl mx-auto w-full">
      {/* ── Desktop left column: chart hero (wheel + Big 3) ── */}
      <div className="w-full lg:w-[380px] lg:shrink-0 lg:sticky lg:top-8">
      {/* Header */}
      <div className="text-center mb-1 pt-1">
        <p className="text-[9px] tracking-[0.28em] uppercase font-bold mb-1.5" style={{ color: "var(--brass)" }}>
          Your chart
        </p>
        <h1
          style={{ fontFamily: "var(--font-script)", fontSize: 50, lineHeight: 1, fontWeight: 400, color: "var(--foreground)" }}
        >
          {name.split(" ")[0]}
        </h1>
        <p className="text-[11.5px] mt-2" style={{ color: "var(--foreground-muted)" }}>
          {chartData.birthDate} · {unknownTime ? "Time unknown" : chartData.birthTime}
          {chartData.cityName ? ` · ${chartData.cityName}` : ""}
        </p>
        {chartData.timezoneInfo && (
          <BirthTimezoneLine
            info={chartData.timezoneInfo}
            birthTime={chartData.birthTime}
            unknownTime={unknownTime}
            onChange={changeBirthZone}
          />
        )}
        {/* Pre-1970 births read on the nearest big city's daylight time. */}
        {(() => {
          const note = unknownTime ? null : localDaylightNote({
            timezone: chartData.timezone,
            latitude: chartData.latitude,
            longitude: chartData.longitude,
            birthDate: chartData.birthDate,
            birthTime: chartData.birthTime,
          });
          return note ? <LocalDaylightNote note={note} onSwitch={changeBirthZone} className="mt-2 mx-auto max-w-sm" /> : null;
        })()}
        {birthMoon && (
          <p
            className="text-[11.5px] mt-1.5 inline-flex items-center justify-center gap-1.5 w-full"
            style={{ color: "var(--foreground-muted)" }}
            data-testid="birth-moon-phase"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/moons/${birthMoon.phases[0].image}.webp`}
              alt=""
              aria-hidden="true"
              width={16}
              height={16}
              className="rounded-full"
              style={{ width: 16, height: 16, objectFit: "cover" }}
            />
            <span>
              Born under {birthMoon.phases.map((ph) => `a ${birthPhaseLabel(ph)}`).join(" or ")}
            </span>
          </p>
        )}
        {chartData.polarFallback && !unknownTime && (
          <p className="text-[10.5px] mt-0.5 leading-snug" style={{ color: "var(--foreground-faint)" }}>
            Placidus houses can&rsquo;t be drawn this far north or south, so your houses use Porphyry.
          </p>
        )}
        <button
          onClick={() => router.push("/chart/new?edit=true")}
          className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full
                     text-[10px] tracking-[0.15em] uppercase font-medium
                     active:scale-[0.98] transition-all"
          style={{
            border: "0.5px solid rgba(201, 169, 97, 0.3)",
            color: "var(--brass)",
          }}
        >
          Edit chart
        </button>
      </div>

      {/* Chart Wheel — plum star-map */}
      <div className="mt-4 mb-2">
        <ChartWheelStar
          planets={planets}
          points={[
            ...specialPoints,
            ...(chartData.asteroids || []),
            ...(!unknownTime && chartData.partOfFortune ? [{ ...chartData.partOfFortune, name: "Part of Fortune", retrograde: false }] : []),
            ...(!unknownTime && chartData.vertex ? [{ ...chartData.vertex, name: "Vertex", retrograde: false }] : []),
          ]}
          houses={unknownTime ? [] : effectiveHouses}
          aspects={chartData.aspects || []}
          // Whole-sign cusps sit at 0° of each sign, so orient on the real angles.
          ascendant={chartData.system?.houseSystem === "whole_sign" && !unknownTime ? chartData.ascendant?.absPosition : null}
          midheaven={chartData.system?.houseSystem === "whole_sign" && !unknownTime ? midheaven?.absPosition : null}
        />
      </div>

      {/* Aspect legend */}
      <div className="flex justify-center items-center flex-wrap gap-4 mt-2.5 mb-1">
        <span className="inline-flex items-center gap-1.5 text-[9px] tracking-[0.14em] uppercase" style={{ color: "var(--foreground-faint)" }}>
          <span style={{ width: 16, borderTop: `2px solid ${aspectLegend.harmonious}` }} />Harmonious
        </span>
        <span className="inline-flex items-center gap-1.5 text-[9px] tracking-[0.14em] uppercase" style={{ color: "var(--foreground-faint)" }}>
          <span style={{ width: 16, borderTop: `2px dashed ${aspectLegend.challenging}` }} />Challenging
        </span>
        <span className="inline-flex items-center gap-1.5 text-[9px] tracking-[0.14em] uppercase" style={{ color: "var(--foreground-faint)" }}>
          <span style={{ width: 16, borderTop: `2px solid ${aspectLegend.conjunction}` }} />Conjunction
        </span>
      </div>

      {/* Big 3 — Sun / Moon / Rising (Rising hidden when birth time is unknown) */}
      <div className="flex justify-center mt-3.5 mb-4">
        {[
          { label: "Sun", sign: effectiveBigThree.sun, glyph: "☉\uFE0E" },
          { label: "Moon", sign: effectiveBigThree.moon, glyph: "☽\uFE0E" },
          ...(unknownTime ? [] : [{ label: "Rising", sign: effectiveBigThree.rising, glyph: "↑\uFE0E" }]),
        ].map(({ label, sign, glyph }, i) => (
          <div
            key={label}
            className="flex-1 text-center px-1.5"
            style={{ borderLeft: i === 0 ? "none" : "1px solid var(--border-card)", maxWidth: 130 }}
          >
            <SignPlate sign={sign} size={64} tile className="mx-auto" />
            <span className="block leading-none mt-0.5" style={{ fontSize: 15, color: "var(--brass)" }}>{glyph}</span>
            <span className="block mt-1" style={{ fontFamily: "var(--font-heading)", fontSize: 19, letterSpacing: "0.03em", color: "var(--foreground)" }}>{SIGN_NAMES[sign] || sign}</span>
            <span className="block mt-1 text-[8.5px] tracking-[0.2em] uppercase font-semibold" style={{ color: "var(--foreground-faint)" }}>{label}</span>
          </div>
        ))}
      </div>

      {/* Birth time unknown — explain what can't be shown */}
      {unknownTime && (
        <div
          className="rounded-xl px-4 py-3 mb-4 text-center"
          style={{ backgroundColor: "var(--plum)", border: "0.5px solid rgba(201, 169, 97, 0.25)" }}
        >
          <p className="text-[11px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>
            Your birth time is unknown, so your rising sign, houses, and angles
            (like the Midheaven) can&apos;t be calculated — they&apos;re hidden here.
            {moonRange?.changesSign
              ? <> The Moon changed signs on the day you were born, so your Moon is in{" "}
                  {SIGN_FULL[moonRange.start] || moonRange.start} or {SIGN_FULL[moonRange.end] || moonRange.end}.
                  Your birth time decides which.</>
              : moonRange
                ? <> Your Moon stayed in {SIGN_FULL[moonRange.start] || moonRange.start} all day, so that&apos;s certain.</>
                : <> The Moon changes sign every two to three days, so on some birth dates its sign depends on the time.</>}
            {" "}Your Sun and other planetary signs hold unless one changed sign that day, which is rare.
          </p>
          <button
            onClick={() => router.push("/chart/new?edit=true")}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[10px] tracking-[0.15em] uppercase font-medium active:scale-[0.98] transition-all"
            style={{ border: "0.5px solid rgba(201, 169, 97, 0.4)", color: "var(--brass)" }}
          >
            Add your birth time
          </button>
        </div>
      )}

      {/* Share as branded image */}
      <div className="flex justify-center mb-4">
        <ShareCard
          type="natal"
          name={name}
          subtitle={unknownTime
            ? `${SIGN_FULL[effectiveBigThree.sun] || effectiveBigThree.sun} Sun · ${SIGN_FULL[effectiveBigThree.moon] || effectiveBigThree.moon} Moon`
            : `${SIGN_FULL[effectiveBigThree.sun] || effectiveBigThree.sun} Sun · ${SIGN_FULL[effectiveBigThree.moon] || effectiveBigThree.moon} Moon · ${SIGN_FULL[effectiveBigThree.rising] || effectiveBigThree.rising} Rising`}
          highlights={planets?.slice(0, 6).map((p: any) => ({
            label: p.name,
            value: `${SIGN_FULL[p.sign] || p.sign}`,
          }))}
        />
      </div>

      </div>{/* ── end desktop left column ── */}

      {/* ── Desktop right column: tabs + content ── */}
      <div className="w-full lg:flex-1 lg:min-w-0">
      {/* ═══ PAGE TAB SWITCHER ═══ */}
      <div className="sticky top-0 z-[5] py-2 mb-4" style={{ background: "var(--background)" }}>
        <div className="flex gap-[5px] p-1 rounded-[13px]" style={{ background: "var(--background-card)" }}>
          {([
            { key: "placements" as const, label: "Placements" },
            { key: "aspects" as const, label: "Aspects" },
            { key: "insights" as const, label: "Insights" },
            // Sidereal charts get the Jyotish view: nakshatras, D9, dashas.
            ...(chartData.vedic ? [{ key: "vedic" as const, label: "Vedic" }] : []),
          ]).map((tab) => {
            const active = pageTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setPageTab(tab.key)}
                className="flex-1 py-[11px] rounded-[10px] text-[10px] tracking-[0.1em] uppercase font-bold transition-colors"
                style={{ background: active ? "var(--brass)" : "transparent", color: active ? "var(--on-brass)" : "var(--foreground-muted)" }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ═══ INSIGHTS TAB ═══ */}
      {pageTab === "insights" && chartAnalysis && (
        <ChartInsightsPanel analysis={chartAnalysis} planets={[...chartData.planets, ...(chartData.specialPoints || []).map(sp => ({ ...sp, house: sp.house != null ? String(sp.house) : null }))]} houses={unknownTime ? [] : effectiveHouses} />
      )}

      {/* ═══ VEDIC TAB (sidereal charts) ═══ */}
      {pageTab === "vedic" && chartData.vedic && <VedicChartPanel vedic={chartData.vedic} />}

      {/* ═══ PLACEMENTS TAB ═══ */}
      {pageTab === "placements" && (<>

      {/* ═══ CHART RULER (needs an accurate birth time) ═══ */}
      {!unknownTime && chartRuler && (
        <div className="rounded-xl px-4 py-4 mb-8" style={{ backgroundColor: "var(--plum)", border: "0.5px solid rgba(201, 169, 97, 0.2)" }}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg" style={{ fontFamily: "var(--font-heading)", color: "var(--gold-on-dark)" }}>
              {PLANET_SYMBOLS[chartRuler.planet] || "?"}
            </span>
            <span className="text-[9px] tracking-[0.25em] uppercase font-medium" style={{ color: "var(--gold-on-dark)" }}>
              Your chart is ruled by {chartRuler.planet}
            </span>
            <InfoTip
              term="Chart Ruler"
              explanation="The planet that rules your Rising sign. It's the single most important planet in your chart — it colors how you approach everything in life. Whatever this planet touches in your chart, amplify it. It's more true for you than for most people."
            />
          </div>
          <h3
            className="text-lg mb-2"
            style={{ fontFamily: "var(--font-heading)", color: "#f0e6d2" }}
          >
            {chartRuler.planet} in {SIGN_FULL[chartRuler.rulerSign] || chartRuler.rulerSign}
            {chartRuler.coRuler && (
              <span className="text-sm font-normal ml-2" style={{ color: "rgba(240, 230, 210, 0.6)" }}>
                + {chartRuler.coRuler}
              </span>
            )}
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: "rgba(240, 230, 210, 0.75)" }}>
            {chartRuler.summary}
          </p>
        </div>
      )}

      {/* ═══ STELLIUMS ═══ */}
      {stelliums.length > 0 && (
        <div className="flex flex-col gap-2 mb-8">
          {stelliums.map((s) => (
            <div
              key={s.sign}
              className={`rounded-xl border px-4 py-3 ${elementBg(s.sign).replace("border-", "border-").replace("/25", "/15")}`}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span className={`text-[10px] uppercase tracking-widest font-bold ${elementColor(s.sign)}`}>
                  {SIGN_FULL[s.sign] || s.sign} Stellium · {s.planets.length} planets
                </span>
                <InfoTip
                  term="Stellium"
                  explanation={getGlossaryEntry("Stellium")?.short || "Three or more planets in the same sign — a massive concentration of energy."}
                />
              </div>
              <p className="text-secondary text-sm leading-relaxed">
                {s.summary}
              </p>
            </div>
          ))}
        </div>
      )}


      {/* ═══ SECT LIGHT (collapsible) ═══ */}
      {!unknownTime && sectLight && (
        <div className="placement-card transition-colors duration-200 mb-3">
          <button
            onClick={() => setOpenRuler(openRuler === "sect" ? null : "sect")}
            className="flex items-center justify-between py-3 px-4 w-full text-left active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-3">
              <span className="text-amber text-lg" style={{ fontFamily: "var(--font-heading)" }}>
                {sectLight.sectLight === "Sun" ? "☉" : "☽"}
              </span>
              <div>
                <span className="placement-card-text text-sm font-medium">
                  Your sect light
                </span>
                <span className="placement-card-text-secondary text-xs ml-2">
                  {sectLight.sect === "day" ? "Day" : "Night"} chart · {sectLight.sectLight}
                </span>
              </div>
              <InfoTip
                term="Sect Light"
                explanation="Sect divides charts into day and night teams. Your sect light is the leader of your team — the Sun for day charts, the Moon for night charts. It's the planet with the most natural authority in your chart. Most apps ignore sect entirely, but it changes how every other planet performs."
              />
            </div>
            <svg aria-hidden="true" className={`w-4 h-4 placement-card-text-muted flex-shrink-0 transition-transform duration-200 ${openRuler === "sect" ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <div className={`overflow-hidden transition-all duration-300 ease-out ${openRuler === "sect" ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0"}`}>
            <div className="px-4 pb-4 border-t" style={{ borderColor: "var(--border-card)" }}>
              <h3
                className="text-lg placement-card-text mt-3 mb-2"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {sectLight.sect === "day" ? "Day" : "Night"} chart · {sectLight.sectLight} in {SIGN_FULL[sectLight.sectLightSign] || sectLight.sectLightSign}
              </h3>
              <p className="placement-card-text-secondary text-sm leading-relaxed">
                {sectLight.summary}
              </p>
              <div className="mt-3 flex gap-3 text-xs placement-card-text-secondary">
                <span>Benefic: <span className="placement-card-text">{sectLight.benefic}</span></span>
                <span>Malefic: <span className="placement-card-text">{sectLight.malefic}</span></span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ LORD OF THE YEAR (collapsible) ═══ */}
      {!unknownTime && lordOfTheYear && (
        <div className="placement-card transition-colors duration-200 mb-8">
          <button
            onClick={() => setOpenRuler(openRuler === "loy" ? null : "loy")}
            className="flex items-center justify-between py-3 px-4 w-full text-left active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-3">
              <span className="text-lavender text-lg" style={{ fontFamily: "var(--font-heading)" }}>
                {PLANET_SYMBOLS[lordOfTheYear.lordPlanet] || "★"}
              </span>
              <div>
                <span className="placement-card-text text-sm font-medium">
                  Lord of the Year
                </span>
                <span className="placement-card-text-secondary text-xs ml-2">
                  {lordOfTheYear.lordPlanet} · {ORDINAL[lordOfTheYear.profectionHouse] || lordOfTheYear.profectionHouse + "th"} house
                </span>
              </div>
              <InfoTip
                term="Lord of the Year"
                explanation="Every birthday, your chart 'profects' — advancing one house. The planet that rules the sign on that house becomes your Lord of the Year. It's the planet running the show for the next 12 months. Transits to this planet hit harder, returns of this planet mark turning points, and its natal condition describes your year's flavor."
              />
            </div>
            <svg aria-hidden="true" className={`w-4 h-4 placement-card-text-muted flex-shrink-0 transition-transform duration-200 ${openRuler === "loy" ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <div className={`overflow-hidden transition-all duration-300 ease-out ${openRuler === "loy" ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0"}`}>
            <div className="px-4 pb-4 border-t" style={{ borderColor: "var(--border-card)" }}>
              <h3
                className="text-lg placement-card-text mt-3 mb-2"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {lordOfTheYear.lordPlanet} · {ORDINAL[lordOfTheYear.profectionHouse] || lordOfTheYear.profectionHouse + "th"} house year
              </h3>
              <p className="placement-card-text-secondary text-sm leading-relaxed">
                {lordOfTheYear.summary}
              </p>
              <p className="mt-2 text-xs placement-card-text-secondary">
                Changes on your next birthday · {lordOfTheYear.nextBirthday}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Divider */}
      <div className="flex items-center gap-3 mb-8">
        <div className="flex-1 h-px bg-foreground/10" />
        <span className="text-lavender/40 text-lg">&#x2609;</span>
        <div className="flex-1 h-px bg-foreground/10" />
      </div>

      {/* Planetary placements — accordion style */}
      <h2
        className="text-xl text-foreground mb-1"
        style={{ fontFamily: "var(--font-heading)" }}
      >
        Your placements
      </h2>
      <p className="text-secondary text-sm mb-4">
        These are possibilities to consider. Keep what fits you and leave the rest.
      </p>

      <div className="flex flex-col gap-2 mb-8">
        {planets.map((planet) => {
          const rulerTags: string[] = [];
          if (chartRuler && planet.name === chartRuler.planet) rulerTags.push("CHART RULER");
          if (sectLight && planet.name === sectLight.sectLight) rulerTags.push("SECT LIGHT");
          if (lordOfTheYear && planet.name === lordOfTheYear.lordPlanet) rulerTags.push("LORD OF THE YEAR");
          return (
            <PlacementAccordion
              key={planet.name}
              planetName={planet.name}
              planetSymbol={PLANET_SYMBOLS[planet.name] || "?"}
              sign={planet.sign}
              position={planet.position}
              house={unknownTime ? null : planet.house}
              retrograde={planet.retrograde}
              isOpen={openPlanet === planet.name}
              onToggle={() =>
                setOpenPlanet(openPlanet === planet.name ? null : planet.name)
              }
              tags={rulerTags.length > 0 ? rulerTags : undefined}
            />
          );
        })}

        {/* ═══ RISING SIGN ═══ */}
        {!unknownTime && effectiveBigThree.rising && (
          <div className="placement-card transition-colors duration-200">
            <button
              onClick={(e) => {
                const opening = openPlanet !== "_Rising";
                setOpenPlanet(opening ? "_Rising" : null);
                if (opening) { const el = e.currentTarget; setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block: "start" }), 100); }
              }}
              className="flex items-center justify-between py-3 px-4 w-full text-left active:scale-[0.99] transition-all"
            >
              <div className="flex items-center gap-3">
                <span className={`text-lg ${elementColor(effectiveBigThree.rising)}`} style={{ fontFamily: "var(--font-heading)" }}>ASC</span>
                <span className="placement-card-text text-sm font-medium">Rising Sign</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <span className={`text-sm font-medium ${elementColor(effectiveBigThree.rising)}`}>
                    {SIGN_NAMES[effectiveBigThree.rising] || effectiveBigThree.rising}
                  </span>
                  {chartData.ascendant && chartData.ascendant.sign === effectiveBigThree.rising && (
                    <span className="placement-card-text-secondary text-xs ml-2">{degreeAndHouse(chartData.ascendant.position, 1)}</span>
                  )}
                </div>
                <svg aria-hidden="true" className={`w-4 h-4 placement-card-text-muted flex-shrink-0 transition-transform duration-200 ${openPlanet === "_Rising" ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
            <div className={`overflow-hidden transition-all duration-300 ease-out ${openPlanet === "_Rising" ? "max-h-[5000px] opacity-100" : "max-h-0 opacity-0"}`}>
              <div className="px-4 pb-5 pt-1">
                <div className="h-px bg-lavender/15 mb-5" />
                {(() => {
                  const r = RISING_DESCRIPTIONS[effectiveBigThree.rising];
                  const color = elementColor(effectiveBigThree.rising);
                  if (!r) return <p className="placement-card-text-secondary text-sm">No interpretation available.</p>;
                  return (
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="placement-card-text-secondary text-[10px] uppercase tracking-widest">Your Rising Sign</span>
                        <InfoTip term="Rising Sign" explanation="Your Rising sign (or Ascendant) is the sign that was on the eastern horizon when you were born. It's your first impression, your physical energy, and the lens through which you experience life. It's arguably the most personal point in your chart." />
                      </div>
                      <h3 className={`text-xl ${color} mb-3`} style={{ fontFamily: "var(--font-heading)" }}>
                        {SIGN_FULL[effectiveBigThree.rising] || effectiveBigThree.rising} Rising
                      </h3>
                      <p className="placement-card-text text-[15px] leading-relaxed mb-5">{r.summary}</p>
                      <div className="mb-4">
                        <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>How you look and move</p>
                        <p className="placement-card-text-secondary text-sm leading-relaxed">{r.appearance}</p>
                      </div>
                      <div className="mb-4">
                        <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>In relationships</p>
                        <p className="placement-card-text-secondary text-sm leading-relaxed">{r.relationships}</p>
                      </div>
                      <div className="grid grid-cols-1 gap-3">
                        <div>
                          <p className="placement-card-text-secondary text-[11px] uppercase tracking-widest mb-1.5 font-semibold">The shadow</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{r.shadow}</p>
                        </div>
                        <div>
                          <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>Where you grow</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{r.advice}</p>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* ═══ DESCENDANT (opposite the Ascendant) ═══ */}
        {!unknownTime && chartData.descendant && (
          <ExtraPlacementCard
            pointKey="Descendant" title="Descendant" symbol="DSC"
            sign={chartData.descendant.sign} position={chartData.descendant.position} house={chartData.descendant.house ?? null}
            isOpen={openPlanet === "_Descendant"}
            onToggle={() => setOpenPlanet(openPlanet === "_Descendant" ? null : "_Descendant")}
          />
        )}

        {/* ═══ MIDHEAVEN ═══ */}
        {!unknownTime && midheaven && (
          <div className="placement-card transition-colors duration-200">
            <button
              onClick={(e) => { const o = openPlanet !== "_MC"; setOpenPlanet(o ? "_MC" : null); if (o) { const el = e.currentTarget; setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block: "start" }), 100); } }}
              className="flex items-center justify-between py-3 px-4 w-full text-left active:scale-[0.99] transition-all"
            >
              <div className="flex items-center gap-3">
                <span className={`text-lg ${elementColor(midheaven.sign)}`} style={{ fontFamily: "var(--font-heading)" }}>MC</span>
                <span className="placement-card-text text-sm font-medium">Midheaven</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <span className={`text-sm font-medium ${elementColor(midheaven.sign)}`}>
                    {SIGN_NAMES[midheaven.sign] || midheaven.sign}
                  </span>
                  <span className="placement-card-text-secondary text-xs ml-2">{degreeAndHouse(midheaven.position, (midheaven as { house?: number }).house ?? null)}</span>
                </div>
                <svg aria-hidden="true" className={`w-4 h-4 placement-card-text-muted flex-shrink-0 transition-transform duration-200 ${openPlanet === "_MC" ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
            <div className={`overflow-hidden transition-all duration-300 ease-out ${openPlanet === "_MC" ? "max-h-[5000px] opacity-100" : "max-h-0 opacity-0"}`}>
              <div className="px-4 pb-5 pt-1">
                <div className="h-px bg-lavender/15 mb-5" />
                {(() => {
                  const mc = MC_DESCRIPTIONS[midheaven.sign];
                  const color = elementColor(midheaven.sign);
                  if (!mc) return <p className="placement-card-text-secondary text-sm">No interpretation available.</p>;
                  return (
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="placement-card-text-secondary text-[10px] uppercase tracking-widest">Your Midheaven</span>
                        <InfoTip term="Midheaven" explanation="Your Midheaven (MC) is the highest point in your chart — it represents your career path, public reputation, and what you're known for in the world." />
                      </div>
                      <h3 className={`text-xl ${color} mb-3`} style={{ fontFamily: "var(--font-heading)" }}>
                        Midheaven in {SIGN_FULL[midheaven.sign] || midheaven.sign}
                      </h3>
                      <p className="placement-card-text text-[15px] leading-relaxed mb-5">{mc.summary}</p>
                      <div className="mb-4">
                        <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>Career paths</p>
                        <p className="placement-card-text-secondary text-sm leading-relaxed">{mc.career}</p>
                      </div>
                      <div className="grid grid-cols-1 gap-3">
                        <div>
                          <p className="placement-card-text-secondary text-[11px] uppercase tracking-widest mb-1.5 font-semibold">The shadow</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{mc.shadow}</p>
                        </div>
                        <div>
                          <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>Where you grow</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{mc.advice}</p>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* ═══ IC (opposite the Midheaven) ═══ */}
        {!unknownTime && chartData.ic && (
          <ExtraPlacementCard
            pointKey="IC" title="IC" symbol="IC"
            sign={chartData.ic.sign} position={chartData.ic.position} house={chartData.ic.house ?? null}
            isOpen={openPlanet === "_IC"}
            onToggle={() => setOpenPlanet(openPlanet === "_IC" ? null : "_IC")}
          />
        )}

        {/* ═══ CHIRON ═══ */}
        {(() => {
          const chiron = specialPoints.find((p) => p.name === "Chiron");
          if (!chiron) return null;
          return (
            <div className="placement-card transition-colors duration-200">
              <button
                onClick={(e) => { const o = openPlanet !== "_Chiron"; setOpenPlanet(o ? "_Chiron" : null); if (o) { const el = e.currentTarget; setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block: "start" }), 100); } }}
                className="flex items-center justify-between py-3 px-4 w-full text-left active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3">
                  <span className={`text-lg ${elementColor(chiron.sign)}`} style={{ fontFamily: "var(--font-heading)" }}>{"\u26B7"}</span>
                  <span className="placement-card-text text-sm font-medium">Chiron</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <span className={`text-sm font-medium ${elementColor(chiron.sign)}`}>
                      {SIGN_NAMES[chiron.sign] || chiron.sign}
                    </span>
                    <span className="placement-card-text-secondary text-xs ml-2">
                      {degreeAndHouse(chiron.position, houseToNum(chiron.house))}
                    </span>
                  </div>
                  <svg aria-hidden="true" className={`w-4 h-4 placement-card-text-muted flex-shrink-0 transition-transform duration-200 ${openPlanet === "_Chiron" ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>
              <div className={`overflow-hidden transition-all duration-300 ease-out ${openPlanet === "_Chiron" ? "max-h-[5000px] opacity-100" : "max-h-0 opacity-0"}`}>
                <div className="px-4 pb-5 pt-1">
                  <div className="h-px bg-lavender/15 mb-5" />
                  {(() => {
                    const ch = CHIRON_DESCRIPTIONS[chiron.sign];
                    const color = elementColor(chiron.sign);
                    if (!ch) return <p className="placement-card-text-secondary text-sm">No interpretation available.</p>;
                    return (
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="placement-card-text-secondary text-[10px] uppercase tracking-widest">The Wounded Healer</span>
                          <InfoTip term="Chiron" explanation="Chiron is a small body between Saturn and Uranus that astrologers call the wounded healer. Its sign and house point to a tender spot in your life and to the care you can offer others because of it. It describes a possibility to explore and does not mean that something bad happened to you." />
                        </div>
                        <h3 className={`text-xl ${color} mb-3`} style={{ fontFamily: "var(--font-heading)" }}>
                          Chiron in {SIGN_FULL[chiron.sign] || chiron.sign}
                        </h3>
                        <p className="placement-card-text text-[15px] leading-relaxed mb-5">{ch.wound}</p>
                        <div className="mb-4">
                          <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>Life patterns</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{ch.patterns}</p>
                        </div>
                        <div className="mb-4">
                          <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>Your healing gift</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{ch.healing}</p>
                        </div>
                        <div className="mb-4">
                          <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>Working with it</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{ch.advice}</p>
                        </div>
                        {(() => {
                          const hNum = houseToNum(chiron.house);
                          if (!hNum || !CHIRON_HOUSE[hNum]) return null;
                          return (
                            <div className="mt-2 pt-5 border-t border-lavender/15">
                              <span className="placement-card-text-secondary text-[10px] uppercase tracking-widest mb-2 block">
                                Where it plays out · {ORDINAL[hNum]} house
                              </span>
                              <p className="placement-card-text-secondary text-sm leading-relaxed">{CHIRON_HOUSE[hNum]}</p>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ═══ NORTH/SOUTH NODE ═══ */}
        {(() => {
          const northNode = specialPoints.find((p) => p.name === "North Node");
          const southNode = specialPoints.find((p) => p.name === "South Node");
          if (!northNode) return null;
          return (
            <div className="placement-card transition-colors duration-200">
              <button
                onClick={(e) => { const o = openPlanet !== "_Nodes"; setOpenPlanet(o ? "_Nodes" : null); if (o) { const el = e.currentTarget; setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block: "start" }), 100); } }}
                className="flex items-center justify-between py-3 px-4 w-full text-left active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3">
                  <span className={`text-lg ${elementColor(northNode.sign)}`} style={{ fontFamily: "var(--font-heading)" }}>{"\u260A"}</span>
                  <span className="placement-card-text text-sm font-medium">Nodal Axis</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <span className={`text-sm font-medium ${elementColor(northNode.sign)}`}>
                      {SIGN_NAMES[northNode.sign] || northNode.sign}
                    </span>
                    <span className="placement-card-text-secondary text-xs ml-1">{degreeAndHouse(northNode.position, houseToNum(northNode.house))}</span>
                    <span className="placement-card-text-secondary text-xs mx-1">/</span>
                    <span className={`text-sm font-medium ${elementColor(southNode?.sign || "")}`}>
                      {southNode ? SIGN_NAMES[southNode.sign] || southNode.sign : ""}
                    </span>
                    {southNode && <span className="placement-card-text-secondary text-xs ml-1">{degreeAndHouse(southNode.position, houseToNum(southNode.house))}</span>}
                  </div>
                  <svg aria-hidden="true" className={`w-4 h-4 placement-card-text-muted flex-shrink-0 transition-transform duration-200 ${openPlanet === "_Nodes" ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>
              <div className={`overflow-hidden transition-all duration-300 ease-out ${openPlanet === "_Nodes" ? "max-h-[5000px] opacity-100" : "max-h-0 opacity-0"}`}>
                <div className="px-4 pb-5 pt-1">
                  <div className="h-px bg-lavender/15 mb-5" />
                  {(() => {
                    const nd = NORTH_NODE_DESCRIPTIONS[northNode.sign];
                    const color = elementColor(northNode.sign);
                    if (!nd) return <p className="placement-card-text-secondary text-sm">No interpretation available.</p>;
                    return (
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="placement-card-text-secondary text-[10px] uppercase tracking-widest">Your Nodal Axis</span>
                          <InfoTip term="Nodal Axis" explanation="The North Node and South Node are two opposite points where the Moon's path crosses the Sun's. Astrologers read the South Node as skills that come easily to you and the North Node as a direction you can grow toward. Both describe possibilities for you to consider." />
                        </div>
                        <div className="flex items-center gap-2 mb-4 mt-2">
                          <div className="flex-1">
                            <p className="placement-card-text-secondary text-[10px] uppercase tracking-widest font-semibold mb-1">Growing Toward</p>
                            <p className={`text-sm font-semibold ${color}`}>
                              {SIGN_FULL[northNode.sign] || northNode.sign}
                            </p>
                          </div>
                          <div className="w-px h-12 bg-foreground/10" />
                          <div className="flex-1">
                            <p className="placement-card-text-secondary text-[10px] uppercase tracking-widest font-semibold mb-1">Coming From</p>
                            <p className={`text-sm font-semibold ${elementColor(southNode?.sign || "")}`}>
                              {southNode ? SIGN_FULL[southNode.sign] || southNode.sign : "\u2014"}
                            </p>
                          </div>
                        </div>
                        <p className="placement-card-text text-[15px] leading-relaxed mb-5">{nd.direction}</p>
                        <div className="mb-4">
                          <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>Your comfort zone</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{nd.comfort}</p>
                        </div>
                        <div className="mb-4">
                          <p className="placement-card-text-secondary text-[11px] uppercase tracking-widest mb-1.5 font-semibold">Patterns to notice</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{nd.patterns}</p>
                        </div>
                        <div className="mb-4">
                          <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>The lesson</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{nd.advice}</p>
                        </div>
                        {(() => {
                          const hNum = houseToNum(northNode.house);
                          if (!hNum || !NODE_HOUSE[hNum]) return null;
                          return (
                            <div className="mt-2 pt-5 border-t border-lavender/15">
                              <span className="placement-card-text-secondary text-[10px] uppercase tracking-widest mb-2 block">
                                Where it plays out · {ORDINAL[hNum]} house
                              </span>
                              <p className="placement-card-text-secondary text-sm leading-relaxed">{NODE_HOUSE[hNum]}</p>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ═══ BLACK MOON LILITH ═══ */}
        {(() => {
          const lilith = specialPoints.find((p) => p.name === "Lilith");
          if (!lilith) return null;
          return (
            <div className="placement-card transition-colors duration-200">
              <button
                onClick={(e) => { const o = openPlanet !== "_Lilith"; setOpenPlanet(o ? "_Lilith" : null); if (o) { const el = e.currentTarget; setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block: "start" }), 100); } }}
                className="flex items-center justify-between py-3 px-4 w-full text-left active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3">
                  <span className={`text-lg ${elementColor(lilith.sign)}`} style={{ fontFamily: "var(--font-heading)" }}>{"⚸"}</span>
                  <span className="placement-card-text text-sm font-medium">Black Moon Lilith</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <span className={`text-sm font-medium ${elementColor(lilith.sign)}`}>
                      {SIGN_NAMES[lilith.sign] || lilith.sign}
                    </span>
                    <span className="placement-card-text-secondary text-xs ml-2">{degreeAndHouse(lilith.position, houseToNum(lilith.house))}</span>
                  </div>
                  <svg aria-hidden="true" className={`w-4 h-4 placement-card-text-muted flex-shrink-0 transition-transform duration-200 ${openPlanet === "_Lilith" ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>
              <div className={`overflow-hidden transition-all duration-300 ease-out ${openPlanet === "_Lilith" ? "max-h-[5000px] opacity-100" : "max-h-0 opacity-0"}`}>
                <div className="px-4 pb-5 pt-1">
                  <div className="h-px bg-lavender/15 mb-5" />
                  {(() => {
                    const li = LILITH_DESCRIPTIONS[lilith.sign];
                    const color = elementColor(lilith.sign);
                    if (!li) return <p className="placement-card-text-secondary text-sm">No interpretation available.</p>;
                    return (
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="placement-card-text-secondary text-[10px] uppercase tracking-widest">The Dark Feminine</span>
                          <InfoTip term="Black Moon Lilith" explanation="Black Moon Lilith is a calculated point tied to the Moon's orbit. Astrologers read it as the part of you that may have felt unwelcome or hard to express, and the strength that can come from accepting it." />
                        </div>
                        <h3 className={`text-xl ${color} mb-3`} style={{ fontFamily: "var(--font-heading)" }}>
                          Lilith in {SIGN_FULL[lilith.sign] || lilith.sign}
                        </h3>
                        <p className="placement-card-text text-[15px] leading-relaxed mb-5">{li.shadow}</p>
                        <div className="mb-4">
                          <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>Your raw power</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{li.power}</p>
                        </div>
                        <div className="mb-4">
                          <p className={`${color} text-[11px] uppercase tracking-widest mb-1.5 font-semibold opacity-80`}>Reclaiming it</p>
                          <p className="placement-card-text-secondary text-sm leading-relaxed">{li.reclamation}</p>
                        </div>
                        {(() => {
                          const hNum = houseToNum(lilith.house);
                          if (!hNum) return null;
                          return (
                            <div className="mt-2 pt-5 border-t border-lavender/15">
                              <span className="placement-card-text-secondary text-[10px] uppercase tracking-widest mb-2 block">
                                Where it plays out · {ORDINAL[hNum]} house
                              </span>
                              <p className="placement-card-text-secondary text-sm leading-relaxed">
                                Lilith in the {ORDINAL[hNum]} house suggests this shows up most in your {
                                  hNum === 1 ? "identity and first impressions" :
                                  hNum === 2 ? "finances, self-worth, and values" :
                                  hNum === 3 ? "communication and daily interactions" :
                                  hNum === 4 ? "home, family, and inner world" :
                                  hNum === 5 ? "creativity, romance, and self-expression" :
                                  hNum === 6 ? "daily routines, health, and work" :
                                  hNum === 7 ? "partnerships and close relationships" :
                                  hNum === 8 ? "intimacy, shared resources, and transformation" :
                                  hNum === 9 ? "beliefs, travel, and higher learning" :
                                  hNum === 10 ? "career, public image, and authority" :
                                  hNum === 11 ? "friendships, community, and future vision" :
                                  "spirituality, solitude, and the unconscious"
                                }.
                              </p>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ═══ PART OF FORTUNE + VERTEX (need the birth time) ═══ */}
        {!unknownTime && chartData.partOfFortune && (
          <ExtraPlacementCard
            pointKey="Part of Fortune" title="Part of Fortune" symbol="⊗"
            sign={chartData.partOfFortune.sign} position={chartData.partOfFortune.position} house={chartData.partOfFortune.house}
            isOpen={openPlanet === "_Part of Fortune"}
            onToggle={() => setOpenPlanet(openPlanet === "_Part of Fortune" ? null : "_Part of Fortune")}
          />
        )}
        {!unknownTime && chartData.vertex && (
          <ExtraPlacementCard
            pointKey="Vertex" title="Vertex" symbol="Vx"
            sign={chartData.vertex.sign} position={chartData.vertex.position} house={chartData.vertex.house ?? null}
            isOpen={openPlanet === "_Vertex"}
            onToggle={() => setOpenPlanet(openPlanet === "_Vertex" ? null : "_Vertex")}
          />
        )}

        {/* ═══ ASTEROIDS (Ceres, Pallas, Juno, Vesta) ═══ */}
        {(chartData.asteroids || []).map((a) => (
          <ExtraPlacementCard
            key={a.name}
            pointKey={a.name as ExtraPointKey}
            title={a.name}
            symbol={ASTEROID_SYMBOLS[a.name] || "?"}
            sign={a.sign}
            position={a.position}
            house={unknownTime ? null : a.house}
            retrograde={a.retrograde}
            isOpen={openPlanet === `_${a.name}`}
            onToggle={() => setOpenPlanet(openPlanet === `_${a.name}` ? null : `_${a.name}`)}
          />
        ))}
      </div>
      </>)}

      {/* ═══ ASPECTS TAB (tensions + aspects) ═══ */}
      {pageTab === "aspects" && (<>

      {/* ═══ TENSIONS ═══ */}
      {contradictions.length > 0 && (
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-2">
            <h2
              className="text-xl text-foreground"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Your tensions
            </h2>
            <InfoTip
              term="Tensions"
              explanation="Contradictions between your placements aren't mistakes — they're where your complexity lives. These tensions create inner friction, but they also create depth. Most interesting people have at least a few."
            />
          </div>
          <p className="text-secondary text-sm mb-6">
            Your chart has placements that pull in opposite directions. That&apos;s not a flaw — it&apos;s complexity.
          </p>

          <div className="flex flex-col gap-4">
            {contradictions.map((c, i) => (
              <div
                key={i}
                className="rounded-xl border border-foreground/15 bg-surface/60 overflow-hidden"
              >
                {/* Theme banner */}
                <div className="px-4 py-3 bg-foreground/[0.03] border-b border-foreground/15">
                  <p
                    className="text-foreground text-base font-medium"
                    style={{ fontFamily: "var(--font-heading)" }}
                  >
                    {c.theme}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs font-semibold ${elementColor(c.sign1)}`}>
                      {c.planet1} in {SIGN_FULL[c.sign1]}
                    </span>
                    <span className="text-secondary text-[10px]">vs</span>
                    <span className={`text-xs font-semibold ${elementColor(c.sign2)}`}>
                      {c.planet2} in {SIGN_FULL[c.sign2]}
                    </span>
                  </div>
                </div>
                {/* Body */}
                <div className="px-4 py-4">
                  <p className="text-secondary text-sm leading-relaxed">
                    {c.summary}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ ASPECTS ═══ */}
      {chartData.aspects && chartData.aspects.length > 0 && (() => {
        const classified = chartData.aspects.map((a) => ({
          ...a,
          strength: classifyAspectStrength(a.orbit, a.p1Name, a.p2Name, a.aspect),
          interpretation: getAspectInterpretation(a.p1Name, a.p2Name, a.aspect),
        }));

        const tabs: { key: "strong" | "medium" | "mild"; label: string; items: typeof classified; description: string }[] = [
          { key: "strong", label: "Strong", items: classified.filter((a) => a.strength === "strong"), description: "The dominant forces in your chart — tight orbs between personal planets that shape your core personality. You feel these every day." },
          { key: "medium", label: "Medium", items: classified.filter((a) => a.strength === "medium"), description: "Clear but less intense influences. They color your personality and show up in recurring patterns, especially under stress or growth." },
          { key: "mild", label: "Mild", items: classified.filter((a) => a.strength === "mild"), description: "Background hums — subtle influences you might only notice in specific situations or over long periods. They add texture but don't dominate." },
        ];

        const active = tabs.find((t) => t.key === aspectTab) || tabs[0];

        return (
          <div className="mb-10">
            <div className="flex items-center gap-3 mb-2">
              <h2
                className="text-xl text-foreground"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                Your aspects
              </h2>
              <InfoTip
                term="Aspects"
                explanation="Aspects are angles between planets in your chart. They describe how different parts of your personality interact — whether they flow together (trines, sextiles), create friction (squares, oppositions), or fuse into one force (conjunctions). The tighter the angle, the stronger the effect."
              />
            </div>
            <p className="text-secondary text-sm mb-5">
              How the planets in your chart talk to each other.
            </p>

            {/* Tabs */}
            <div className="flex gap-1 p-1 rounded-xl bg-lavender/[0.06] mb-4">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => { setAspectTab(tab.key); setOpenAspect(null); }}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                    aspectTab === tab.key
                      ? "placement-card shadow-sm"
                      : "text-secondary hover:text-foreground"
                  }`}
                >
                  {tab.label}
                  <span className={`ml-1.5 ${aspectTab === tab.key ? "placement-card-text-secondary" : "text-muted"}`}>
                    {tab.items.length}
                  </span>
                </button>
              ))}
            </div>

            {/* Tab description */}
            <p className="text-secondary text-xs leading-relaxed mb-4">
              {active.description}
            </p>

            {/* Aspect list */}
            {active.items.length === 0 ? (
              <p className="text-secondary text-sm text-center py-6">No {active.key} aspects in your chart.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {active.items.map((a, i) => {
                  const typeInfo = ASPECT_TYPE_INFO[a.aspect] || { label: a.aspect, nature: "", color: "text-secondary" };
                  const uid = `${active.key}-${i}`;
                  const isOpen = openAspect === uid;

                  return (
                    <div key={uid} className="placement-card overflow-hidden">
                      <button
                        onClick={(e) => { const el = e.currentTarget; setOpenAspect(isOpen ? null : uid); if (!isOpen) setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block: "start" }), 100); }}
                        className="w-full flex items-center gap-3 px-4 py-3.5 text-left active:bg-lavender/[0.04] transition-colors"
                      >
                        <span className={`text-base ${typeInfo.color}`}>
                          {ASPECT_SYMBOLS[a.aspect] || "·"}
                        </span>
                        <div className="flex-1 min-w-0">
                          <span className="placement-card-text text-sm font-medium">
                            {a.p1Name}
                          </span>
                          <span className={`text-xs mx-1.5 ${typeInfo.color}`}>
                            {typeInfo.label.toLowerCase()}
                          </span>
                          <span className="placement-card-text text-sm font-medium">
                            {a.p2Name}
                          </span>
                        </div>
                        <span className="placement-card-text-secondary text-[10px]">
                          {a.orbit}&deg;
                        </span>
                        <svg aria-hidden="true"
                          width="14" height="14" viewBox="0 0 24 24" fill="none"
                          stroke="currentColor" strokeWidth="2"
                          className={`placement-card-text-muted transition-transform duration-200 flex-shrink-0 ${isOpen ? "rotate-180" : ""}`}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      {isOpen && (
                        <div className="placement-card-expanded px-4 pb-4 pt-1 border-t border-lavender/15 space-y-3 mx-1 mb-1">
                          {/* What this aspect type means */}
                          <div className="rounded-lg bg-lavender/[0.06] px-3 py-2.5">
                            <p className="placement-card-text-secondary text-[9px] uppercase tracking-widest mb-1">
                              What&apos;s a {typeInfo.label.toLowerCase()}?
                            </p>
                            <p className="placement-card-text-secondary text-[12px] leading-relaxed">
                              {typeInfo.beginnerDesc}
                            </p>
                          </div>

                          {/* What each planet does */}
                          <div className="flex flex-col gap-1.5">
                            {PLANET_GOVERNS[a.p1Name] && (
                              <p className="placement-card-text-secondary text-[11px] leading-relaxed">
                                <span className="placement-card-text font-medium">{a.p1Name}</span> governs {PLANET_GOVERNS[a.p1Name]}.
                              </p>
                            )}
                            {PLANET_GOVERNS[a.p2Name] && (
                              <p className="placement-card-text-secondary text-[11px] leading-relaxed">
                                <span className="placement-card-text font-medium">{a.p2Name}</span> governs {PLANET_GOVERNS[a.p2Name]}.
                              </p>
                            )}
                          </div>

                          {/* The actual interpretation */}
                          {a.interpretation && (
                            <div>
                              <p className="placement-card-text-secondary text-[9px] uppercase tracking-widest mb-1">
                                What this means for you
                              </p>
                              <p className="placement-card-text text-sm leading-relaxed">
                                {a.interpretation}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      </>)}

      {/* Chart settings — kept quiet at the foot of the page. The terms mean
          little to someone new, so the tip explains each one. */}
      {chartData.system && (
        <div className="flex items-center justify-center gap-1.5 mt-2 text-[11px]" style={{ color: "var(--foreground-faint)" }}>
          <span>Chart settings: {chartSystemLabel(chartData.system)}</span>
          <InfoTip term="Chart settings" explanation={chartSettingsExplanation(chartData.system)} />
        </div>
      )}

      <div className="h-8" />
      </div>{/* ── end desktop right column ── */}
    </main>
  );
}
