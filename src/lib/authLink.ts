/**
 * What an email link brought back.
 *
 * Supabase sends an expired or used link back with `error` / `error_code` in
 * the query or after the "#", and no token. Nothing read those, so an expired
 * password link opened "Create an account" with no reason given.
 */

export type AuthLinkResult = "ok" | "expired" | "failed" | "one-more-step";

export function readAuthLink(search: string, hash: string): AuthLinkResult {
  const query = new URLSearchParams(search.replace(/^\?/, ""));
  const fragment = new URLSearchParams(hash.replace(/^#/, ""));
  const get = (key: string) => query.get(key) ?? fragment.get(key);

  const known = get("linkError");
  if (known === "expired" || known === "failed" || known === "one-more-step") return known;

  const code = get("error_code") ?? "";
  if (code || get("error") || get("error_description")) {
    return code === "otp_expired" || /expired/i.test(get("error_description") ?? "") ? "expired" : "failed";
  }
  // Changing an email address can take two links, one to each address. The
  // first comes back with a message and no session.
  if (/other email/i.test(get("message") ?? "")) return "one-more-step";
  return "ok";
}

/** What to tell the person, or null when the link worked. */
export function authLinkMessage(result: AuthLinkResult, kind: "reset" | "email" | "signup"): string | null {
  if (result === "ok") return null;
  if (result === "one-more-step") return "One more step: open the link we sent to your other email address.";
  const what = result === "expired" ? "That link has expired or was already used." : "That link didn’t work.";
  if (kind === "reset") return `${what} You can ask for a new one.`;
  if (kind === "email") return `${what} Your email address hasn’t changed. Save the new one again to get a fresh link.`;
  return `${what} Sign in with your email and password, or sign up again to get a new link.`;
}
