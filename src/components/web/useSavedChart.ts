"use client";

/**
 * The signed-in person's own chart and name, for the desktop web screens.
 *
 * The desktop Today page used to read only sessionStorage, which is per tab, so
 * on any fresh desktop tab it fell back to the design prototype's sample chart
 * ("Sun Cancer · Moon Pisces · Leo rising") and showed it to real people. This
 * reads the saved `charts` row first, exactly as WebDolly and the mobile Home
 * do, and only falls back to a chart built in this tab before signing up.
 *
 * The state is explicit — loading / none / ready — so a screen can show an
 * honest "loading" or "no chart yet" instead of filling the gap with sample
 * values.
 */

import { SIGN_FULL } from "@/lib/knowledge";
import { dollyChartFromRow, type DollyChart } from "@/lib/dollyChart";
import { chosenNameOf } from "@/lib/chosenName";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { firstNameOf } from "@/lib/greeting";

export interface BigThree { sun: string; moon: string; rising: string }

export type SavedChart =
  | { status: "loading" }
  | { status: "none"; userId: string | null; firstName: string | null }
  | {
      status: "ready";
      userId: string | null;
      firstName: string | null;
      /** The name on the chart (used for numerology), not necessarily the account name. */
      chartName: string;
      bigThree: BigThree | null;
      /** "YYYY-MM-DD", when the chart has one. */
      birthDate: string | null;
    };

export function displayPlacements(b: unknown, unknownTime = false, range?: DollyChart["moonRange"]): BigThree | null {
  const v = b as Partial<BigThree> | null | undefined;
  if (!v?.sun || !v.moon) return null;
  const sign = (s: string) => SIGN_FULL[s] || s;
  const rising = !unknownTime && v.rising ? sign(v.rising) : "";
  const moon = rising ? sign(v.moon) : !range ? "Time needed"
    : range.changesSign ? `${sign(range.start)} or ${sign(range.end)}` : sign(range.start);
  return { sun: sign(v.sun), moon, rising };
}

export function useSavedChart(): SavedChart {
  const [state, setState] = useState<SavedChart>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let userId: string | null = null;
      let accountName: string | null = null;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        userId = session?.user?.id ?? null;
        accountName = chosenNameOf(session?.user);
        if (userId) {
          const { data: row } = await supabase
            .from("charts")
            .select("name, big_three, birth_date, unknown_time, latitude, longitude, zodiac_system, ayanamsa")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (row) {
            if (!cancelled) setState({
              status: "ready",
              userId,
              firstName: firstNameOf(accountName) ?? firstNameOf(row.name),
              chartName: row.name || accountName || "",
              bigThree: displayPlacements(row.big_three, row.unknown_time ?? false, dollyChartFromRow(row).moonRange),
              birthDate: row.birth_date ?? null,
            });
            return;
          }
        }
      } catch { /* unreachable — fall through to the tab's own chart, if any */ }

      // No saved chart: one built in this tab before signing up, if present.
      try {
        const raw = sessionStorage.getItem("chartResult");
        const p = raw ? JSON.parse(raw) : null;
        const bigThree = displayPlacements(p?.bigThree || p?.big_three, p?.unknownTime, p?.previewMoon);
        if (bigThree) {
          if (!cancelled) setState({
            status: "ready",
            userId,
            firstName: firstNameOf(accountName) ?? firstNameOf(p?.name),
            chartName: p?.name || accountName || "",
            bigThree,
            birthDate: p?.birthDate || p?.birth_date || null,
          });
          return;
        }
      } catch { /* ignore */ }

      if (!cancelled) setState({ status: "none", userId, firstName: firstNameOf(accountName) });
    })();
    return () => { cancelled = true; };
  }, []);

  return state;
}
