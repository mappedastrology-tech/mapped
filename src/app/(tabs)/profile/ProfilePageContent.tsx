"use client";

/**
 * Profile — the user's archetype. This file reads their chart and works out
 * the result; components/profile/ArchetypeReading draws it (Taylor's pick,
 * Dec 29 2026: the big name, then the tree of four matches).
 *
 * All of it derives from the deterministic resonance engine, so nothing here
 * regenerates or costs credits.
 */

import { canReadName, DEBT_INFO } from "@/lib/numerologyPage";
import ChartDidNotLoad from "@/components/ChartDidNotLoad";
import { chosenNameOf } from "@/lib/chosenName";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { fetchSetting, saveSetting } from "@/lib/syncedSettings";
import { resolveOwnBirthZone } from "@/lib/chartSystemSync";
import { computeNumerology } from "@/lib/numerology";
import { computeHumanDesign } from "@/lib/humanDesign/engine";
import { dollyChartFromRow } from "@/lib/dollyChart";
import type { MoonRange } from "@/lib/astro/moonRange";
import { computeArchetype } from "@/lib/archetype/engine";
import { ELEMENT_LABEL } from "@/lib/archetype/types";
import { computeResonance, systemShares, type Placement } from "@/lib/resonance/engine";
import { persistAllAssignments } from "@/lib/resonance/persist";
import { whyMatched } from "@/lib/resonance/shortText";
import ArchetypeReading, { type Fact, type Match, type Standout, type System } from "@/components/profile/ArchetypeReading";
import { computeAnimalGuide, TIER_LABEL } from "@/lib/resonance/animals";
import { computeDeity, DEITY_TIER_LABEL } from "@/lib/resonance/deities";
import { computeCharacter } from "@/lib/resonance/characters";
import { computeChineseZodiac, ZODIAC_ART } from "@/lib/chineseZodiac";
import { ANIMAL_GUIDE } from "@/lib/chineseZodiacGuide";
import ChineseZodiacSheet from "@/components/ChineseZodiacSheet";
import { masterLabel } from "@/lib/numerologyMeanings";
import AboutYouCard from "@/components/firstVisit/AboutYouCard";

const PHOTO_KEY = "mapped:profile-photo";
const NAME_KEY = "mapped:numerology-fullname";

interface ChartRow {
  moonRange: MoonRange | null;
  name: string;
  birthDate: string;
  birthTime: string;
  unknownTime: boolean;
  latitude: number | null;
  longitude: number | null;
  timezone?: string | null;
  bigThree: { sun?: string; moon?: string; rising?: string } | null;
  placements: Placement[];
}

/** Pull {name, sign, house} from stored planet/special-point rows (shape varies by source). */
function toPlacements(...groups: unknown[]): Placement[] {
  const out: Placement[] = [];
  for (const g of groups) {
    if (!Array.isArray(g)) continue;
    for (const item of g) {
      if (!item || typeof item !== "object") continue;
      const o = item as Record<string, unknown>;
      const name = typeof o.name === "string" ? o.name : null;
      if (!name) continue;
      const sign = typeof o.sign === "string" ? o.sign : null;
      const house = typeof o.house === "number" ? o.house : null;
      out.push({ name, sign, house });
    }
  }
  return out;
}

function formatBirth(dateStr: string, timeStr: string, unknownTime: boolean): string {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!dm) return dateStr;
  const [, y, mo, d] = dm;
  const datePart = `${Number(mo)}/${Number(d)}/${y}`;
  if (unknownTime || !/^\d{1,2}:\d{2}$/.test(timeStr)) return datePart;
  const [h, min] = timeStr.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${datePart} · ${h12}:${String(min).padStart(2, "0")} ${ampm}`;
}

export default function ProfilePageContent() {
  const [isLoading, setIsLoading] = useState(true);
  const [chartFailed, setChartFailed] = useState(false);
  const [row, setRow] = useState<ChartRow | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [fullName, setFullName] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  /** The Chinese zodiac pop-up (opened from its match or from Why). */
  const [zodiacOpen, setZodiacOpen] = useState(false);

  useEffect(() => {
    try {
      const p = localStorage.getItem(PHOTO_KEY);
      if (p) setPhoto(p);
    } catch { /* ignore */ }

    async function load() {
      let storedFull = "";
      try { storedFull = localStorage.getItem(NAME_KEY) || ""; } catch { /* ignore */ }

      const { data: { session } } = await supabase.auth.getSession();
      let metaName = "";
      if (session?.user) {
        setUserId(session.user.id);
        // Account-synced profile photo wins over the local copy.
        const acctPhoto = await fetchSetting(session.user.id, "profile-photo");
        if (acctPhoto) {
          setPhoto(acctPhoto);
          try { localStorage.setItem(PHOTO_KEY, acctPhoto); } catch { /* ignore */ }
        }
        metaName =
          chosenNameOf(session.user) || "";
        const { data, error } = await supabase
          .from("charts")
          .select("name, birth_date, birth_time, latitude, longitude, unknown_time, timezone, zodiac_system, ayanamsa, big_three, planets, special_points")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error) setChartFailed(true);
        if (data) {
          const timezone = await resolveOwnBirthZone(session.user.id, data);
          setRow({
            name: data.name,
            birthDate: data.birth_date,
            birthTime: data.birth_time || "12:00",
            unknownTime: !!data.unknown_time,
            moonRange: dollyChartFromRow(data).moonRange,
            latitude: data.latitude,
            longitude: data.longitude,
            timezone,
            bigThree: (data.big_three as ChartRow["bigThree"]) ?? null,
            placements: toPlacements(data.planets, data.special_points),
          });
          setDisplayName(metaName || data.name || "");
          setFullName(storedFull);
          setIsLoading(false);
          return;
        }
      }
      try {
        const stored = sessionStorage.getItem("chartResult");
        if (stored) {
          const parsed = JSON.parse(stored);
          setRow({
            name: parsed.name,
            birthDate: parsed.birthDate,
            birthTime: parsed.birthTime || "12:00",
            unknownTime: !!parsed.unknownTime,
            moonRange: parsed.previewMoon ?? parsed.moonRange ?? null,
            latitude: parsed.latitude,
            longitude: parsed.longitude,
            timezone: parsed.timezone,
            bigThree: parsed.bigThree ?? null,
            placements: toPlacements(parsed.planets, parsed.specialPoints, parsed.special_points),
          });
          setDisplayName(metaName || parsed.name || "");
          setFullName(storedFull);
        }
      } catch { /* ignore */ }
      setIsLoading(false);
    }
    load().catch(() => { setChartFailed(true); setIsLoading(false); });
  }, []);

  // Expression, Soul Urge and Personality need every letter of the birth name.
  // The account's name is often only a first name, and gave wrong ones here
  // while the Numerology page (rightly) asked for the whole name first.
  const hasFullName = !!fullName.trim() && canReadName(fullName);
  const numerology = useMemo(() => {
    if (!row) return null;
    return computeNumerology(hasFullName ? fullName : "", row.birthDate);
  }, [row, fullName, hasFullName]);

  const hd = useMemo(() => {
    if (!row || row.unknownTime || row.latitude == null || row.longitude == null) return null;
    return computeHumanDesign({
      birthDate: row.birthDate,
      birthTime: row.birthTime,
      latitude: row.latitude,
      longitude: row.longitude,
      timezone: row.timezone,
    });
  }, [row]);

  // Keep both possibilities visible, but only score a confirmed Moon.
  const range = row?.moonRange;
  const moon = row?.unknownTime
    ? range && !range.changesSign ? range.start : undefined
    : row?.bigThree?.moon;
  const moonLabel = moon ? SIGN_FULL[moon] ?? moon
    : range?.changesSign ? `${SIGN_FULL[range.start] ?? range.start} or ${SIGN_FULL[range.end] ?? range.end}`
    : row?.unknownTime ? "Birth time needed" : null;

  const result = useMemo(() => {
    if (!row) return null;
    return computeArchetype({
      sunSign: row.bigThree?.sun,
      moonSign: moon,
      risingSign: row.unknownTime ? undefined : row.bigThree?.rising,
      lifePath: numerology?.lifePath.value ?? null,
      hdType: hd?.type ?? null,
    });
  }, [row, numerology, hd, moon]);

  // The exact input the engine matches on — shared so the "weighted N%" labels
  // are computed from the same features that produced the archetype.
  const resonanceInput = useMemo(() => {
    if (!row?.bigThree) return null;
    const nums = [
      numerology?.lifePath, numerology?.birthday,
      ...(hasFullName ? [numerology?.expression, numerology?.soulUrge, numerology?.personality, numerology?.maturity] : []),
    ];
    const masters: number[] = [];
    const karmics: number[] = [];
    for (const n of nums) {
      if (!n) continue;
      if ([11, 22, 33].includes(n.value) && !masters.includes(n.value)) masters.push(n.value);
      const kd = (n as { karmicDebt?: number | null }).karmicDebt;
      if (kd && !karmics.includes(kd)) karmics.push(kd);
    }
    return {
      sun: row.bigThree.sun,
      moon,
      rising: row.unknownTime ? null : row.bigThree.rising,
      lifePath: numerology?.lifePath.value ?? null,
      expression: numerology?.expression.value || null,
      soulUrge: numerology?.soulUrge.value || null,
      hdType: hd?.type ?? null,
      hdAuthority: hd?.authority ?? null,
      hdLines: hd?.profileLines ?? null,
      hdDefinition: hd?.definitionName ?? null,
      masters,
      karmics,
      // When the birth time is unknown, house placements are unreliable — feed
      // sign features only (drop house data) so we don't invent a life-area layer.
      placements: row.unknownTime
        ? row.placements.filter(p => moon || p.name.toLowerCase() !== "moon").map((p) => ({ name: p.name, sign: p.sign, house: null }))
        : row.placements,
    };
  }, [row, numerology, hasFullName, hd, moon]);

  // Resonance engine — the 96-archetype / 6-facet result. Deterministic and
  // computed from the fixed chart, so it never regenerates or costs credits.
  const resonance = useMemo(
    () => (resonanceInput ? computeResonance(resonanceInput) : null),
    [resonanceInput],
  );

  /** Real per-system contribution shares (sum 100) — not decorative numbers. */
  const shares = useMemo(
    () => (resonanceInput ? systemShares(resonanceInput) : []),
    [resonanceInput],
  );

  // Secondary libraries — same engine, deterministic, free (no regeneration).
  const animal = useMemo(() => (resonance ? computeAnimalGuide(resonance.traits) : null), [resonance]);
  const deity = useMemo(() => (resonance ? computeDeity(resonance.traits) : null), [resonance]);
  const character = useMemo(() => (resonance ? computeCharacter(resonance.traits) : null), [resonance]);

  // Chinese zodiac — real lunisolar calculation (year from Chinese New Year,
  // month from the solar terms, hour from the double-hours).
  const zodiac = useMemo(
    () => (row ? computeChineseZodiac(row.birthDate, row.unknownTime ? null : row.birthTime) : null),
    [row],
  );

  // Store all four assignments once (immutable snapshots, one current row per
  // library). Fire-and-forget — the page already renders from the deterministic
  // compute above.
  useEffect(() => {
    if (!resonance || !userId) return;
    persistAllAssignments(supabase, userId, resonance, { animal, deity, character }, {
      mode: row?.unknownTime ? "no-birth-time" : "full",
      confidence: row?.unknownTime ? 0.74 : 1.0,
    });
  }, [resonance, animal, deity, character, userId, row?.unknownTime]);

  function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const min = Math.min(img.width, img.height);
        const sx = (img.width - min) / 2;
        const sy = (img.height - min) / 2;
        ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        setPhoto(dataUrl);
        try { localStorage.setItem(PHOTO_KEY, dataUrl); } catch { /* ignore */ }
        window.dispatchEvent(new CustomEvent("mapped:profile-photo"));
        if (userId) saveSetting(userId, "profile-photo", dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  if (isLoading) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div
          className="w-6 h-6 border-2 rounded-full animate-spin"
          style={{ borderColor: "rgba(201,169,97,0.3)", borderTopColor: "var(--brass)" }}
          role="status"
          aria-label="Loading"
        />
      </main>
    );
  }

  if (!row && chartFailed) return <ChartDidNotLoad />;

  const initials = (displayName || "You")
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const element = result?.element ?? null;

  const sign = (s?: string | null) => (s ? SIGN_FULL[s] ?? s : null);
  const fact = (label: string, value: string | null | undefined, hint?: string): Fact[] => (value ? [[label, value, hint]] : []);
  const share = (key: string) => shares.find((x) => x.system === key)?.pct ?? null;

  // Why they got it: one panel per system, with its real weight and its facts.
  const systems: System[] = [];
  if (row?.bigThree && (row.bigThree.sun || row.bigThree.moon)) {
    systems.push({
      key: "astrology", label: "Astrology", pct: share("astrology"), href: "/you", link: "Open your chart",
      about: "This is where your energy goes on its own, and how you come across.",
      facts: [
        ...fact("Sun", sign(row.bigThree.sun), "Who you are at heart"),
        ...fact("Moon", moonLabel, "What you feel and need"),
        ...fact("Rising", row.unknownTime ? "Birth time needed" : sign(row.bigThree.rising), "How you come across"),
        ...fact("Strongest element", element && ELEMENT_LABEL[element], "What most of your chart is"),
      ],
    });
  }
  if (hd) {
    systems.push({
      key: "humanDesign", label: "Human Design", pct: share("humanDesign"), href: "/human-design", link: "Open Human Design",
      about: "This is how you are built to make decisions, and what to wait for.",
      facts: [["Type", hd.type, "How your energy works"], ["Strategy", hd.strategy, "How to start things"], ["Authority", hd.authorityName.split(" — ")[0], "What to trust when you decide"], ["Profile", `${hd.profile} · ${hd.profileName}`, "The role you play"]],
    });
  }
  if (numerology) {
    systems.push({
      key: "numerology", label: "Numerology", pct: share("numerology"), href: "/numerology",
      link: hasFullName ? "Open your numbers" : "Add your full birth name",
      about: hasFullName ? `This is the pattern in your birthday and your name. Your name numbers come from ${fullName.trim()}.` : "This is the pattern in your birthday. Your full birth name adds your Expression, Soul Urge and Personality.",
      facts: [
        ["Life Path", masterLabel(numerology.lifePath.value), "What your life keeps teaching you"],
        ...(hasFullName
          ? ([["Expression", masterLabel(numerology.expression.value), "What you are good at"], ["Soul Urge", masterLabel(numerology.soulUrge.value), "What you want most"], ["Personality", masterLabel(numerology.personality.value), "What people see first"]] as Fact[])
          : ([["Birthday", masterLabel(numerology.birthday.value), "A gift you were born with"]] as Fact[])),
      ],
    });
  }
  if (zodiac) {
    systems.push({
      key: "chineseZodiac", label: "Chinese zodiac", pct: null, onOpen: () => setZodiacOpen(true), link: "Read about your animals",
      about: "This comes from the year, month and hour you were born. It is one of your four matches, and it doesn't change your archetype.",
      // No birth time means no hour animal: don't show the noon placeholder as if it were real.
      facts: [["Animals", row?.unknownTime
        ? `${zodiac.yearName} \u00B7 ${zodiac.innerAnimal} month`
        : `${zodiac.yearName} \u00B7 ${zodiac.innerAnimal} month \u00B7 ${zodiac.secretAnimal} hour`]],
    });
  }

  // The four matches that branch down from the name.
  const LIVING = "It is shown as a comparison and not a claim, out of respect for a living tradition.";
  const matches: Match[] = [];
  if (resonance && animal) {
    const g = animal.guide;
    matches.push({
      key: "animal", kind: "Animal", img: `/animals/${g.id}.webp`, name: g.name, tagline: g.tagline, essence: g.essence, shadow: g.shadow,
      why: whyMatched(resonance.traits, g.traits),
      meta: [["Where it comes from", g.tradition], ["Source", TIER_LABEL[g.tier]], ...fact("Also close", animal.alt?.name)],
      sources: g.sources, note: g.status === "living-open" ? LIVING : null,
    });
  }
  if (resonance && deity) {
    const g = deity.guide;
    matches.push({
      key: "deity", kind: "Deity", img: `/deities/${g.id}.webp`, name: g.name, tagline: g.tagline, essence: g.essence, shadow: g.shadow,
      why: whyMatched(resonance.traits, g.traits),
      meta: [["Pantheon", g.pantheon], ["Source", DEITY_TIER_LABEL[g.tier]], ...fact("Also close", deity.alt?.name)],
      sources: g.sources, note: g.tier === "living-open" ? LIVING : null,
    });
  }
  if (resonance && character) {
    const g = character.guide;
    matches.push({
      key: "character", kind: "Character", img: `/characters/${g.id}.webp`, name: g.name, tagline: g.tagline, essence: g.essence, shadow: g.shadow,
      why: whyMatched(resonance.traits, g.traits),
      meta: [["From", g.work], ["Author", g.author], ...fact("Also close", character.alt?.name)],
      sources: g.sources, note: null,
    });
  }
  if (zodiac) {
    matches.push({
      key: "zodiac", kind: "Zodiac", fullKind: "Chinese zodiac", img: ZODIAC_ART[zodiac.animal], name: `${zodiac.element} ${zodiac.animal}`, tagline: ANIMAL_GUIDE[zodiac.animal].summary,
      why: "This one comes from the year you were born, counted from Chinese New Year.",
      meta: [["Year", zodiac.yearName], ["Element", zodiac.element]],
      sources: [], note: null, onOpen: () => setZodiacOpen(true),
    });
  }

  // What stands out: only markers actually present, with a frequency only
  // where it can be worked out (a Life Path is date maths; a name number is not).
  const standouts: Standout[] = [];
  if (numerology) {
    const lp = numerology.lifePath.value;
    if (LIFE_PATH_FREQ[lp]) {
      standouts.push({
        mark: String(lp), title: `Your Life Path is ${masterLabel(lp)}`,
        text: `About ${LIFE_PATH_FREQ[lp]}% of birth dates have this one.${[11, 22, 33].includes(lp) ? " It is a master number, which asks more of you than a single digit does." : ""}`,
      });
    }
    for (const kd of numerology.karmicDebts ?? []) {
      standouts.push({ mark: String(kd.debt), title: `${kd.debt} in your ${kd.position}`, text: `This is a karmic debt, something numerology says is left to finish. ${DEBT_INFO[kd.debt]?.line ?? ""}`.trim() });
    }
  }
  if (hd?.profile) {
    standouts.push({ mark: hd.profile, title: hd.profileName ?? hd.profile, text: "This is your Human Design profile, the role you tend to play with other people." });
  }

  const photoButton = (size: number) => (
    <button onClick={() => fileRef.current?.click()} className="relative shrink-0 rounded-full overflow-hidden mx-auto block"
      style={{ width: size, height: size, border: "2px solid var(--brass)", backgroundColor: "var(--background-card)" }} aria-label={photo ? "Change profile photo" : "Add a profile photo"}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="w-full h-full object-cover" />
      ) : (
        <span className="w-full h-full flex items-center justify-center" style={{ fontFamily: "var(--font-display)", fontSize: size * 0.32, color: "var(--foreground)" }}>{initials}</span>
      )}
    </button>
  );

  return (
    <>
      <input ref={fileRef} type="file" accept="image/*" onChange={onPickPhoto} className="hidden" />
      {resonance && row ? (
        <ArchetypeReading
          firstName={(displayName || "").split(/\s+/)[0]}
          photo={photoButton(50)}
          resonance={resonance}
          matches={matches}
          systems={systems}
          standouts={standouts}
          now={numerology && { year: numerology.personalYear, month: numerology.personalMonth, day: numerology.personalDay }}
          birthLine={formatBirth(row.birthDate, row.birthTime, row.unknownTime)}
          unknownTime={row.unknownTime}
        >
          {/* The optional "about you" questions, moved here from onboarding. */}
          <AboutYouCard />
        </ArchetypeReading>
      ) : (
        <main className="flex-1 flex flex-col max-w-lg mx-auto w-full pb-10">
          <section className="px-[22px] pt-[30px] text-center">
            {photoButton(96)}
            <h1 className="text-[24px] tracking-[0.06em] mt-4" style={{ fontFamily: "var(--font-display)", fontWeight: 400, color: "var(--foreground)" }}>
              {displayName || "Your Profile"}
            </h1>
            <p className="text-[14px] mt-3 mx-auto" style={{ color: "var(--foreground-secondary)", maxWidth: 300 }}>
              Add your birth details to see your archetype.
            </p>
            {/* Without a chart the sentence above is a dead end, so it leads to
                the same place as the empty states on Chart, Human Design and
                Numerology. */}
            <Link
              href="/chart/new"
              className="inline-flex items-center justify-center mt-6 active:scale-[0.98] transition-transform"
              style={{ fontSize: 14, fontWeight: 700, letterSpacing: "0.01em", padding: "13px 26px", borderRadius: 999, background: "var(--brass)", color: "var(--btn-ink)" }}
            >
              Add your birth details
            </Link>
          </section>
          <div className="px-[22px] pt-8 pb-4">
            <AboutYouCard />
          </div>
        </main>
      )}
      {zodiacOpen && zodiac && (
        <ChineseZodiacSheet zodiac={zodiac} unknownTime={Boolean(row?.unknownTime)} birthDate={row?.birthDate} onClose={() => setZodiacOpen(false)} />
      )}
    </>
  );
}

/** Life Path frequency across every real date 1930–2029 (N=36,525). */
const LIFE_PATH_FREQ: Record<number, string> = {
  2: "4.7", 4: "8.0", 11: "6.4", 22: "3.1", 33: "0.8",
};

const SIGN_FULL: Record<string, string> = {
  Ari: "Aries", Tau: "Taurus", Gem: "Gemini", Can: "Cancer", Leo: "Leo", Vir: "Virgo",
  Lib: "Libra", Sco: "Scorpio", Sag: "Sagittarius", Cap: "Capricorn", Aqu: "Aquarius", Pis: "Pisces",
};
