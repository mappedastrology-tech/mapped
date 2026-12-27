/**
 * The plan this account was last seen with, kept on the device.
 *
 * Read only when the account can't be reached. Without it a dropped connection
 * turned a paying person into a Free one: Dolly locked, and an offer to buy the
 * plan they already pay for. The server still checks the real plan on every
 * request, so this decides what a screen shows and nothing more.
 */
import type { TierLevel } from "@/lib/tier";

const KEY = "mapped:last-tier";

export function rememberTier(userId: string, tier: TierLevel): void {
  try { localStorage.setItem(KEY, JSON.stringify({ userId, tier })); } catch { /* private mode */ }
}

export function rememberedTier(userId: string): TierLevel | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const tier = saved?.userId === userId ? saved.tier : null;
    return tier === "free" || tier === "mid" || tier === "max" ? tier : null;
  } catch {
    return null;
  }
}
