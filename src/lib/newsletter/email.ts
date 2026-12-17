/**
 * The weekly email and the confirm email, as HTML and plain text.
 *
 * Email clients ignore most CSS, so this is table layout with inline styles,
 * web-safe fallbacks for the fonts, and images by absolute URL. Every value
 * that came from a person or from the post is escaped.
 *
 * The footer must carry a working unsubscribe link and a postal address
 * (CAN-SPAM). The address comes from NEWSLETTER_POSTAL_ADDRESS; the sender
 * refuses to send without it.
 */

import { appLaunched } from "@/lib/launch";
import { signCards, signsLine, type Subscriber } from "@/lib/newsletter/personalize";
import { siteOrigin } from "@/lib/newsletter/config";

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

export interface PostForEmail {
  slug: string;
  title: string;
  intro: string;
  signs: Record<string, string>;
  dates_to_know: string[];
  week_label: string;
}

const INK = "#1a1815", MUTED = "#655e4e", BRASS = "#7e6526", PAPER = "#fbf8f1", NIGHT = "#14110E", CREAM = "#EDE6D6";
const SERIF = "'Instrument Serif', Georgia, 'Times New Roman', serif";
const SANS = "'DM Sans', -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

function signImg(sign: string): string {
  return `${siteOrigin()}/signs/sign.${sign.toLowerCase()}.webp`;
}

export function weeklySubject(sub: Subscriber, post: PostForEmail): string {
  const name = sub.first_name?.trim();
  return name ? `Your week ahead, ${name}: ${post.week_label}` : `Your week ahead: ${post.week_label}`;
}

export function weeklyEmail(sub: Subscriber, post: PostForEmail, links: { unsubscribe: string; manage: string }, postalAddress: string) {
  const origin = siteOrigin();
  const postUrl = `${origin}/blog/${encodeURIComponent(post.slug)}`;
  const name = sub.first_name?.trim();
  const cards = signCards(sub, post.signs);
  const line = signsLine(sub);

  const cardHtml = cards.map((c) => `
    <tr><td style="padding:0 0 12px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e2dacb;border-radius:14px">
        <tr><td style="padding:14px 16px 4px">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td width="56" valign="middle"><img src="${esc(signImg(c.sign))}" width="48" height="48" alt="" style="display:block"></td>
            <td valign="middle" style="padding-left:10px">
              <div style="font:600 11px ${SANS};letter-spacing:.08em;text-transform:uppercase;color:${BRASS}">${esc(c.heading)}</div>
              <div style="font:400 22px ${SERIF};color:${INK}">${esc(c.sign)}</div>
            </td></tr></table>
        </td></tr>
        <tr><td style="padding:4px 16px 16px;font:15px/1.55 ${SANS};color:#3a3528">${esc(c.body)}${c.moonNote ? `<br><br>${esc(c.moonNote)}` : ""}</td></tr>
      </table>
    </td></tr>`).join("");

  const dates = post.dates_to_know.map((d) => `<tr><td style="padding:8px 0;border-top:1px solid #e2dacb;font:14.5px/1.5 ${SANS};color:#3a3528">${esc(d)}</td></tr>`).join("");

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(post.title)}</title></head>
<body style="margin:0;background:#e4dcc9">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e4dcc9"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${PAPER};border-radius:16px;overflow:hidden">
  <tr><td style="background:${NIGHT};padding:26px 24px 22px;text-align:center">
    <div style="font:italic 400 26px ${SERIF};color:${CREAM}">mapped.</div>
    <div style="font:400 34px/1.1 ${SERIF};color:${CREAM};margin-top:12px">${name ? `Your week, ${esc(name)}` : "Your week ahead"}</div>
    <div style="font:14px ${SANS};color:#c4b8a0;margin-top:6px">${esc(post.week_label)}${line ? ` · ${esc(line)}` : ""}</div>
  </td></tr>
  <tr><td style="padding:22px 24px 6px;font:15.5px/1.6 ${SANS};color:#3a3528">${esc(post.intro)}</td></tr>
  ${cards.length ? `<tr><td style="padding:10px 24px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${cardHtml}</table></td></tr>`
    : `<tr><td style="padding:10px 24px 0;font:14.5px/1.55 ${SANS};color:#3a3528">Add your Sun, Moon and Rising and part of this email will be written for your signs. <a href="${esc(links.manage)}" style="color:${BRASS};font-weight:600">Add my signs</a></td></tr>`}
  ${dates ? `<tr><td style="padding:10px 24px 0"><div style="font:400 22px ${SERIF};color:${INK};margin-bottom:6px">The dates to know</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${dates}</table></td></tr>` : ""}
  <tr><td style="padding:20px 24px 8px" align="center">
    <a href="${esc(postUrl)}" style="display:inline-block;background:${BRASS};color:#fbf6ea;font:600 16px ${SANS};text-decoration:none;padding:14px 28px;border-radius:999px">Read the whole week</a>
  </td></tr>
  <tr><td style="padding:4px 24px 24px" align="center">
    ${appLaunched()
      ? `<a href="${esc(origin)}/welcome" style="font:600 14px ${SANS};color:${BRASS}">Open my chart in Mapped</a>`
      : `<a href="${esc(origin)}/glossary" style="font:600 14px ${SANS};color:${BRASS}">New to a term? Look it up in the glossary</a>`}
  </td></tr>
  <tr><td style="padding:16px 24px 24px;border-top:1px solid #e2dacb;font:12px/1.6 ${SANS};color:${MUTED};text-align:center">
    You're getting this because you signed up for Mapped's Weekly Outlook.<br>
    <a href="${esc(links.manage)}" style="color:${MUTED}">Change my signs</a> · <a href="${esc(links.unsubscribe)}" style="color:${MUTED}">Unsubscribe</a><br>
    ${esc(postalAddress)}
  </td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    name ? `Your week, ${name}` : "Your week ahead",
    `${post.week_label}${line ? ` · ${line}` : ""}`,
    "",
    post.intro,
    "",
    ...(cards.length
      ? cards.flatMap((c) => [`${c.heading}: ${c.sign}`, c.body, ...(c.moonNote ? [c.moonNote] : []), ""])
      : [`Add your Sun, Moon and Rising and part of this email will be written for your signs: ${links.manage}`, ""]),
    ...(post.dates_to_know.length ? ["The dates to know:", ...post.dates_to_know.map((d) => `- ${d}`), ""] : []),
    `Read the whole week: ${postUrl}`,
    "",
    `Change my signs: ${links.manage}`,
    `Unsubscribe: ${links.unsubscribe}`,
    postalAddress,
  ].join("\n");

  return { html, text };
}

export function confirmEmail(confirmUrl: string, postalAddress: string) {
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#e4dcc9">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${PAPER};border-radius:16px">
<tr><td style="padding:28px 24px 8px;text-align:center"><div style="font:italic 400 26px ${SERIF};color:${INK}">mapped.</div>
<div style="font:400 30px/1.1 ${SERIF};color:${INK};margin-top:14px">One tap and you're in.</div></td></tr>
<tr><td style="padding:8px 28px 18px;font:15.5px/1.6 ${SANS};color:#3a3528;text-align:center">Tap the button to start getting the Weekly Outlook every Sunday morning, written for your Sun, Moon and Rising. If you didn't ask for this, you can ignore this email and you won't hear from us again.</td></tr>
<tr><td align="center" style="padding:0 24px 26px"><a href="${esc(confirmUrl)}" style="display:inline-block;background:${BRASS};color:#fbf6ea;font:600 16px ${SANS};text-decoration:none;padding:14px 28px;border-radius:999px">Yes, send me my week</a></td></tr>
<tr><td style="padding:14px 24px 22px;border-top:1px solid #e2dacb;font:12px/1.6 ${SANS};color:${MUTED};text-align:center">${esc(postalAddress)}</td></tr>
</table></td></tr></table></body></html>`;
  const text = `Tap this link to start getting Mapped's Weekly Outlook every Sunday morning, written for your Sun, Moon and Rising:\n${confirmUrl}\n\nIf you didn't ask for this, ignore this email and you won't hear from us again.\n\n${postalAddress}`;
  return { html, text, subject: "Confirm the Weekly Outlook from Mapped" };
}
