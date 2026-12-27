/**
 * POST /api/notifications/device — this iPhone's alerts belong to the person
 * signed in on it now.
 *
 * Body: { token } (the APNs device token)   Headers: Authorization: Bearer …
 *
 * A phone has one token, whoever is signed in. Saved from the app itself, a
 * second person on the same phone was refused: the row still belonged to the
 * first (their sign-in ran out, or they signed out offline), and the database
 * rules rightly keep one person's rows out of another's reach. So the second
 * person couldn't turn alerts on, and went on getting the first person's.
 */
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAuthedUserId } from "@/lib/apiAuth";
import { checkRateLimitDurable } from "@/lib/rateLimit";
import { withCors, corsPreflight } from "@/lib/cors";

async function handlePOST(request: Request) {
  const userId = await getAuthedUserId(request);
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { token } = (await request.json().catch(() => ({}))) as { token?: unknown };
  if (typeof token !== "string" || !/^[0-9a-fA-F]{32,200}$/.test(token)) {
    return NextResponse.json({ error: "Not a device token" }, { status: 400 });
  }
  const { allowed } = await checkRateLimitDurable(`push-device:${userId}`, 20, 60 * 60 * 1000);
  if (!allowed) return NextResponse.json({ error: "Too many tries. Please try again later." }, { status: 429 });

  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { error } = await admin.from("push_subscriptions").upsert({
    user_id: userId,
    endpoint: `apns:${token}`,
    keys_p256dh: "",
    keys_auth: "",
    created_at: new Date().toISOString(),
  }, { onConflict: "endpoint" });
  if (error) {
    console.error("[notifications/device] could not save:", error.message);
    return NextResponse.json({ error: "Could not save" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}

export const OPTIONS = corsPreflight;
export const POST = withCors(handlePOST);
