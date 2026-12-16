/**
 * Newsletter settings, all from the environment so nothing private sits in
 * this public repository.
 *
 *   RESEND_API_KEY             Resend's key (already used by bug reports).
 *   NEWSLETTER_FROM            e.g. "Mapped <week@mappedastrology.com>". The
 *                              domain must be verified in Resend first.
 *   NEWSLETTER_POSTAL_ADDRESS  the mailing address every email must carry.
 *   NEWSLETTER_SENDING         "on" lets the Sunday job email real people.
 *                              Anything else and it only reports who it would
 *                              have emailed. Off until Taylor says yes.
 *   NEXT_PUBLIC_SITE_URL       the public site, e.g. https://mappedastrology.com
 */

export function siteOrigin(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://mapped-astrology.netlify.app").replace(/\/+$/, "");
}

export function newsletterConfig() {
  return {
    apiKey: process.env.RESEND_API_KEY || "",
    from: process.env.NEWSLETTER_FROM || "",
    postalAddress: process.env.NEWSLETTER_POSTAL_ADDRESS || "",
    sendingOn: process.env.NEWSLETTER_SENDING === "on",
  };
}

/** What is missing before any email can go out, in plain words for the admin page. */
export function missingForSending(): string[] {
  const c = newsletterConfig();
  const out: string[] = [];
  if (!c.apiKey) out.push("a Resend API key");
  if (!c.from) out.push("a verified sending address");
  if (!c.postalAddress) out.push("a mailing address for the email footer");
  return out;
}

export function tokenLinks(token: string) {
  const o = siteOrigin();
  const t = encodeURIComponent(token);
  return {
    confirm: `${o}/api/newsletter/confirm?token=${t}`,
    unsubscribe: `${o}/api/newsletter/unsubscribe?token=${t}`,
    manage: `${o}/newsletter?token=${t}`,
  };
}
