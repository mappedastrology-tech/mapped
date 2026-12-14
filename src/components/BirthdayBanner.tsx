"use client";

/**
 * Happy birthday banner, shown on Home (phone) and Today (desktop) on the
 * person's own birthday, under the greeting. The greeting itself stays as it
 * is; this sits with it for the day and can be closed.
 *
 * It reads the signed-in person's saved chart (birth date, time and place) and
 * names the solar return moment on the device's clock. See lib/birthday.ts for
 * the date and wording rules.
 */

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { chosenNameOf } from "@/lib/chosenName";
import { firstNameOf } from "@/lib/greeting";
import { loadChartSystemPreference } from "@/lib/chartSystemSync";
import { solarReturnInstant } from "@/lib/astro/calculateSolarReturn";
import { birthdayCopy, birthdayDismissKey, isBirthdayToday, type BirthdayCopy } from "@/lib/birthday";

export type BirthdayLook = "ribbon" | "night" | "plum";

interface Loaded {
  userId: string | null;
  copy: BirthdayCopy;
}

function useBirthday(): Loaded | null {
  const [state, setState] = useState<Loaded | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
        if (!user) return;
        const { data: row } = await supabase
          .from("charts")
          .select("name, birth_date, birth_time, unknown_time, latitude, longitude, timezone")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        const now = new Date();
        // ?birthday=preview shows the banner on any day, so it can be checked
        // before someone's real birthday. It changes nothing else.
        const preview = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("birthday") === "preview";
        if (!row?.birth_date) return;
        if (!preview && !isBirthdayToday(row.birth_date, now)) return;
        if (!preview) {
          try {
            if (localStorage.getItem(birthdayDismissKey(user.id, now)) === "1") return;
          } catch { /* storage unavailable: show it */ }
        }

        let instant: Date | null = null;
        try {
          const pref = await loadChartSystemPreference(user.id).catch(() => ({} as Record<string, string | null>));
          instant = solarReturnInstant({
            birthDate: row.birth_date,
            birthTime: row.birth_time,
            unknownTime: row.unknown_time,
            birthTimezone: row.timezone,
            birthLatitude: row.latitude,
            birthLongitude: row.longitude,
            year: now.getFullYear(),
            zodiacSystem: pref.zodiac_system ?? null,
            ayanamsa: pref.ayanamsa ?? null,
          });
        } catch { instant = null; }

        const name = firstNameOf(chosenNameOf(user)) ?? firstNameOf(row.name);
        if (!cancelled) setState({ userId: user.id, copy: birthdayCopy(name, instant, now) });
      } catch { /* offline: no banner */ }
    })();
    return () => { cancelled = true; };
  }, []);

  return state;
}

/** Fixed stars for the night look, the same twinkle the desktop sky banner uses. */
function nightStars(seed: number, count: number) {
  let s = seed;
  const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  return Array.from({ length: count }, () => ({
    position: "absolute" as const,
    left: `${(rand() * 100).toFixed(1)}%`,
    top: `${(rand() * 100).toFixed(1)}%`,
    width: rand() > 0.85 ? 2 : 1.4,
    height: rand() > 0.85 ? 2 : 1.4,
    borderRadius: "50%",
    background: "#f3ecd8",
    opacity: 0.6,
    animation: `mp-tw ${(rand() * 3 + 2).toFixed(1)}s ease-in-out infinite`,
  }));
}

function CloseButton({ onClick, color }: { onClick: () => void; color: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close the birthday note"
      className="w-8 h-8 min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-full shrink-0 active:scale-90 transition-transform"
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    </button>
  );
}

export default function BirthdayBanner({ look = "night", web = false }: { look?: BirthdayLook; web?: boolean }) {
  const loaded = useBirthday();
  const [hidden, setHidden] = useState(false);
  const stars = useMemo(() => nightStars(20261112, web ? 40 : 26), [web]);

  if (!loaded || hidden) return null;
  const { copy } = loaded;
  const dismiss = () => {
    setHidden(true);
    try { localStorage.setItem(birthdayDismissKey(loaded.userId), "1"); } catch { /* ignore */ }
  };

  const brass = "#c9a961";
  const cream = "#f3ecd8";
  const creamSoft = "#cdc1a8";

  // ── Ribbon: a brass line of spaced capitals and one quiet sentence, no box. ──
  if (look === "ribbon") {
    return (
      <section aria-label="Happy birthday" className={`text-center ${web ? "mb-6" : "-mt-4 mb-8 px-2"}`}>
        <div className="flex items-center justify-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 max-w-[64px]" style={{ background: `linear-gradient(90deg, transparent, ${brass})` }} />
          <span className="text-[11px]" style={{ color: brass }}>✦</span>
          <span className="h-px flex-1 max-w-[64px]" style={{ background: `linear-gradient(270deg, transparent, ${brass})` }} />
        </div>
        <p
          className="text-[20px] tracking-[0.22em] uppercase mt-2"
          style={{ fontFamily: "var(--font-greeting)", color: brass }}
        >
          Happy birthday
        </p>
        <p className="text-[13px] leading-relaxed mt-2 mx-auto max-w-[34ch]" style={{ fontFamily: "var(--font-greeting-line)", color: "var(--foreground)", opacity: 0.78 }}>
          {copy.body}
        </p>
        <button type="button" onClick={dismiss} className="text-[11px] mt-2 min-h-[44px] px-3" style={{ color: "var(--foreground-muted)" }}>
          Close
        </button>
      </section>
    );
  }

  // ── Plum: the same card family as "New here?" (plum fill, brass hairline). ──
  if (look === "plum") {
    return (
      <section
        aria-label="Happy birthday"
        className="rounded-2xl px-5 py-5 mb-8"
        style={{ backgroundColor: "var(--plum)", border: "1px solid rgba(201,169,97,0.35)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className="text-[16px] w-9 h-9 flex items-center justify-center rounded-full shrink-0"
              style={{ background: "rgba(201,169,97,0.16)", color: brass }}
              aria-hidden="true"
            >
              ☉
            </span>
            <div className="min-w-0">
              <p className="text-[9px] tracking-[0.25em] uppercase font-medium" style={{ color: brass }}>{copy.eyebrow}</p>
              <p className="text-[18px] mt-1" style={{ fontFamily: "var(--font-heading)", color: "#f0e6d2" }}>{copy.title}</p>
            </div>
          </div>
          <CloseButton onClick={dismiss} color="#f0e6d2" />
        </div>
        <p className="text-[13px] leading-relaxed mt-3" style={{ color: "rgba(240,230,210,0.78)" }}>{copy.body}</p>
        <p className="text-[12px] italic mt-2" style={{ color: brass }}>{copy.signoff}</p>
      </section>
    );
  }

  // ── Night (default): the night-sky card from the desktop Today banner. ──
  return (
    <section
      aria-label="Happy birthday"
      className={`mp-night relative overflow-hidden ${web ? "" : "rounded-2xl mb-8"}`}
      style={{
        borderRadius: web ? 22 : undefined,
        marginBottom: web ? 22 : undefined,
        border: "1px solid rgba(201,169,97,0.35)",
        background: "radial-gradient(120% 100% at 82% 0%, #24304A 0%, #1A1612 62%)",
        boxShadow: "0 12px 40px rgba(0,0,0,0.35)",
        padding: web ? "26px 30px" : "22px 20px 20px",
      }}
    >
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {stars.map((st, i) => <span key={i} style={st} />)}
      </div>
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.2em] uppercase font-bold" style={{ fontFamily: "var(--font-ui)", color: "#d8c285" }}>
            ✦ {copy.eyebrow} ✦
          </p>
          <p
            className="mt-1.5 leading-[1.15]"
            style={{ fontFamily: "var(--font-script)", color: brass, fontSize: web ? 40 : 34 }}
          >
            {copy.title}
          </p>
        </div>
        <CloseButton onClick={dismiss} color={cream} />
      </div>
      <p className="relative text-[13.5px] leading-[1.55] mt-2" style={{ color: creamSoft, maxWidth: 640 }}>{copy.body}</p>
      <p className="relative text-[12px] italic mt-2" style={{ fontFamily: "var(--font-greeting-line)", color: "#d8c285" }}>{copy.signoff}</p>
    </section>
  );
}
