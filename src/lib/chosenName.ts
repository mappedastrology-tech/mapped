import type { User } from "@supabase/supabase-js";

/**
 * The name the person gave Mapped, or null if they never typed one.
 *
 * Pages used to read user_metadata.name / full_name first, which for a Google
 * or Apple sign-in is whatever that provider says ("Taylor"), not the name
 * typed into onboarding ("Testy"). So Home greeted one name and Dolly used
 * another. Supabase also rewrites name and full_name from the provider on
 * every sign-in, so the typed name lives in its own key, preferred_name,
 * written by onboarding and by Account → Name.
 *
 * Email sign-ups typed their name into our own form, so their `name` counts.
 * Callers fall back to the chart's name when this is null.
 */
export function chosenNameOf(user: Pick<User, "user_metadata" | "app_metadata"> | null | undefined): string | null {
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const preferred = typeof meta.preferred_name === "string" ? meta.preferred_name.trim() : "";
  if (preferred) return preferred;
  const provider = (user.app_metadata as Record<string, unknown> | undefined)?.provider;
  if (provider === "email" && typeof meta.name === "string" && meta.name.trim()) return meta.name.trim();
  return null;
}
