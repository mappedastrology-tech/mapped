/**
 * Whether the Mapped app is open to the public yet.
 *
 * Until NEXT_PUBLIC_APP_LAUNCHED is "1", the website markets the weekly
 * outlook and the glossary, and keeps the app's own sections (features,
 * pricing, "Start free") built but out of sight. Flip the variable on Netlify
 * and redeploy on launch day; nothing else has to change.
 */
export function appLaunched(): boolean {
  return process.env.NEXT_PUBLIC_APP_LAUNCHED === "1";
}
