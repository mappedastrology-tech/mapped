/**
 * The "change my signs" page's data, by the token from an email.
 *   GET  ?token=…  → { email (partly hidden), sun, moon, rising, first_name, status }
 *   POST { token, sun, moon, rising, first_name, resubscribe? }
 *
 * The token is the only key, so the address is shown partly hidden: anyone
 * holding a forwarded email can change the signs, but can't read the address.
 */
import { NextResponse } from "next/server";
import { serviceDb, isToken, cleanName } from "@/lib/newsletter/db";
import { normalizeSign } from "@/lib/newsletter/personalize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function hide(email: string): string {
  const [user, domain] = email.split("@");
  return `${user.slice(0, 2)}${"•".repeat(Math.max(1, user.length - 2))}@${domain}`;
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!isToken(token)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { data, error } = await serviceDb().from("newsletter_subscribers")
    .select("email, sun, moon, rising, first_name, status").eq("token", token).maybeSingle();
  if (error) return NextResponse.json({ error: "Try again" }, { status: 503 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ...data, email: hide(data.email) });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Bad request" }, { status: 400 }); }
  if (!isToken(body.token)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const sun = normalizeSign(body.sun);
  const update: Record<string, unknown> = {
    sun, moon: normalizeSign(body.moon), rising: normalizeSign(body.rising), first_name: cleanName(body.first_name),
  };
  const db = serviceDb();
  // Coming back after unsubscribing works only for an address that was
  // confirmed once; an address never confirmed still needs the email link.
  if (body.resubscribe === true) {
    const { data: row } = await db.from("newsletter_subscribers").select("confirmed_at").eq("token", body.token).maybeSingle();
    if (row?.confirmed_at) Object.assign(update, { status: "active", unsubscribed_at: null });
  }
  const { data, error } = await db.from("newsletter_subscribers").update(update).eq("token", body.token).select("status");
  if (error) return NextResponse.json({ error: "That didn't save. Please try again." }, { status: 503 });
  if (!data?.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true, status: data[0].status });
}
