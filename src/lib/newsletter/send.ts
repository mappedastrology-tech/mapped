/**
 * Sending one email through Resend's REST API (no SDK, as in
 * api/bug-report-notify). Server only.
 */

import { newsletterConfig } from "@/lib/newsletter/config";

export interface Outgoing {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** For the one-click unsubscribe headers Gmail and Yahoo require of bulk senders. */
  unsubscribeUrl?: string;
  /**
   * Names this one email. Resend sends a given name once in 24 hours, so a
   * retry after a lost answer can't reach someone twice.
   */
  idempotencyKey?: string;
}

export async function sendEmail(m: Outgoing): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const c = newsletterConfig();
  if (!c.apiKey || !c.from) return { ok: false, error: "Email is not set up yet" };
  const headers: Record<string, string> = {};
  if (m.unsubscribeUrl) {
    headers["List-Unsubscribe"] = `<${m.unsubscribeUrl}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${c.apiKey}`, "Content-Type": "application/json",
        ...(m.idempotencyKey ? { "Idempotency-Key": m.idempotencyKey } : {}),
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({ from: c.from, to: [m.to], subject: m.subject, html: m.html, text: m.text, headers }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: `Resend ${res.status}: ${JSON.stringify(body).slice(0, 300)}` };
    return { ok: true, id: String((body as { id?: string }).id ?? "") };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
