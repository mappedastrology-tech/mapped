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
  big_three?: { sun?: string | null; moon?: string | null; rising?: string | null } | null;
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

const FULL = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

export interface MySign { sign: string; role: string }

/** Sun, Moon and rising signs by name, for the Library's "from your chart" row. */
export function signsFromChart(chart: SavedChart | null | undefined): MySign[] {
  const big = chart?.big_three;
  return ([["Your Sun sign", big?.sun], ["Your Moon sign", big?.moon], ["Your rising sign", chart?.unknown_time ? null : big?.rising]] as const)
    .map(([role, name]): MySign => ({ role, sign: FULL[signOf(name)] ?? "" }))
    .filter((x) => x.sign);
}

async function loadSavedChart(): Promise<SavedChart | null> {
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
    return data as SavedChart | null;
  } catch {
    return null;
  }
}

/** The signed-in learner's sun and rising, or null when there is no saved chart to use. */
export async function loadMySky(): Promise<MySky | null> {
  return skyFromChart(await loadSavedChart());
}

/** Their Sun, Moon and rising signs. Empty when signed out or without a chart. */
export async function loadMySigns(): Promise<MySign[]> {
  return signsFromChart(await loadSavedChart());
}
