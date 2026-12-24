import { supabase } from "@/lib/supabase";

const SIGNS = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"];

/** What a lesson needs to draw the learner's own sky. */
export interface MySky {
  /** Zodiac degree of their sun. */
  sun: number;
  /** 0 = Aries. Null when their birth time isn't known. */
  rising: number | null;
}

interface SavedChart {
  big_three?: { sun?: string | null; rising?: string | null } | null;
  planets?: { name?: string; absPosition?: number }[] | null;
  unknown_time?: boolean | null;
}

const signOf = (name?: string | null) => (name ? SIGNS.indexOf(name.slice(0, 3)) : -1);

export function skyFromChart(chart: SavedChart | null | undefined): MySky | null {
  if (!chart) return null;
  const exact = chart.planets?.find((p) => p?.name === "Sun")?.absPosition;
  const sunSign = signOf(chart.big_three?.sun);
  const sun = typeof exact === "number" && isFinite(exact) ? exact : sunSign >= 0 ? sunSign * 30 + 15 : null;
  if (sun === null) return null;
  const rising = chart.unknown_time ? -1 : signOf(chart.big_three?.rising);
  return { sun, rising: rising >= 0 ? rising : null };
}

/** The signed-in learner's sun and rising, or null when there is no saved chart to use. */
export async function loadMySky(): Promise<MySky | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return null;
    const { data } = await supabase
      .from("charts")
      .select("big_three, planets, unknown_time")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return skyFromChart(data as SavedChart | null);
  } catch {
    return null;
  }
}
